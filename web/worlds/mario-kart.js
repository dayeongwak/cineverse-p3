
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { emblem, ribbonStar } from './mario-props.js';
import { rainbowWidthAt, isOffRainbowRoad, rainbowRank } from './rainbow-race-rules.js';
import { hasRainbowGuard, resolveRainbowEdge, rainbowSafeLateral } from './rainbow-guard-rules.js';
import { FILM_RAINBOW_RACERS, createFilmRacer, filmRivalPace, filmRivalLane } from './mario-film-racers.js';
import { recoveryOnRainbow, spacedRainbowRival } from './rainbow-kart-spacing.js';
import { createRainbowAmbush } from './rainbow-ambush.js';
import { MAX_RAINBOW_HEALTH, RAINBOW_DODGE_DURATION, RAINBOW_DODGE_COOLDOWN, RAINBOW_HIT_GRACE, healthAfterAmbush } from './rainbow-ambush-rules.js';
import { createRainbowItemBoxes, createRainbowItemProjectiles } from './rainbow-item-boxes.js';
import { RAINBOW_ITEMS, ITEM_ROULETTE_SECONDS, ITEM_STAR_SECONDS, ITEM_MUSHROOM_SECONDS, rollRainbowItem, selectShellTarget } from './rainbow-item-rules.js';
export { rainbowWidthAt } from './rainbow-race-rules.js';

const WIDTH = 7.65;
const SEGMENTS = 1040; // Longer track: keep geometry in a few batched meshes.
const START = [0, .115, 15.45];
const EXIT = [1.72, 0, 19.38];
const DRIVING_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyF',
]);
// One scenic lap with steep climbs, S-bends, tight hairpins and narrow sky bridges.
// The curve is closed so players can still drive recreational laps after the story.
const curve = new THREE.CatmullRomCurve3([
  START,
  [0, .5, 4], [5, 2.4, -16], [19, 5.0, -29], [35, 8.0, -32],
  [48, 12.3, -23], [48, 15.4, -6], [37, 17.0, 9], [20, 17.5, 11],
  [12, 20.2, 26], [17, 24.4, 46], [33, 26.3, 56], [50, 24.2, 49],
  [61, 20.7, 28], [71, 17.6, 6], [89, 19.7, -10], [101, 22.5, -31],
  [99, 27.2, -53], [82, 30.7, -66], [61, 31.5, -64], [47, 28.0, -50],
  [30, 23.6, -55], [12, 20.6, -72], [-11, 17.8, -77], [-31, 14.6, -70],
  [-46, 12.2, -48], [-47, 10.0, -26], [-34, 7.6, -9], [-21, 5.2, 3],
  [-29, 4.9, 22], [-45, 7.0, 39], [-50, 9.7, 57], [-38, 11.3, 72],
  [-17, 9.8, 69], [-5, 6.7, 55], [4, 4.0, 39], [2, 1.1, 25],
].map(point => new THREE.Vector3(...point)), true, 'catmullrom', .53);
curve.arcLengthDivisions = 3000;
const TRACK_LENGTH = curve.getLength();
export const RAINBOW_RIVALS = FILM_RAINBOW_RACERS;
const padAt = [.095, .35, .628, .865];
export function rainbowTrackLength() { return TRACK_LENGTH; }

// Build the rendered track from exact, evenly spaced arc-length samples.
// Cars read interpolated points from THESE SAME samples instead of separate
// Catmull-Rom evaluations: this prevents their wheels intersecting the mesh
// on slopes, hairpins, narrow bridges and banking transitions.
const trackUp = new THREE.Vector3();
const trackRight = new THREE.Vector3();
const trackMatrix = new THREE.Matrix4();
function curveSample(u, position, forward, side) {
  const phase = THREE.MathUtils.euclideanModulo(u, 1);
  curve.getPointAt(phase, position);
  curve.getTangentAt(phase, forward).normalize();
  trackRight.set(forward.z, 0, -forward.x).normalize();
  if (trackRight.lengthSq() < .00001) trackRight.set(1, 0, 0);
  trackUp.crossVectors(forward, trackRight).normalize();
  const banking = .24 * Math.sin(phase * Math.PI * 11)
    * THREE.MathUtils.smoothstep(Math.min(phase, 1 - phase), .007, .085);
  side.copy(trackRight).multiplyScalar(-Math.cos(banking));
  side.addScaledVector(trackUp, Math.sin(banking)).normalize();
}

const samples = Array.from({length: SEGMENTS + 1}, (_, index) => {
  const center = new THREE.Vector3(), tangent = new THREE.Vector3(), side = new THREE.Vector3();
  curveSample(index / SEGMENTS, center, tangent, side);
  return {center, side, u: index / SEGMENTS};
});

function roadFrame(u, position, forward, side) {
  const scaled = THREE.MathUtils.euclideanModulo(u, 1) * SEGMENTS;
  const index = Math.min(SEGMENTS - 1, Math.floor(scaled));
  const t = scaled - index;
  const a = samples[index], b = samples[index + 1];
  position.copy(a.center).lerp(b.center, t);
  forward.copy(b.center).sub(a.center).normalize();
  side.copy(a.side).lerp(b.side, t);
  // Banked side is perpendicular to the road's current segment, even uphill.
  side.addScaledVector(forward, -side.dot(forward)).normalize();
}

// Cached vertex positions of the SAME visible ribbon triangles. Query only
// the few segments around a wheel; do not cast thousands of full-scene rays.
let rainbowSurfaceVertices = null;
const tyreContact = new THREE.Vector3();
function contactTriangleHeight(a, b, c, x, z) {
  const vertices = rainbowSurfaceVertices;
  const ax = vertices[a*3], ay = vertices[a*3+1], az = vertices[a*3+2];
  const bx = vertices[b*3], by = vertices[b*3+1], bz = vertices[b*3+2];
  const cx = vertices[c*3], cy = vertices[c*3+1], cz = vertices[c*3+2];
  const abx=bx-ax, abz=bz-az, acx=cx-ax, acz=cz-az;
  const px=x-ax, pz=z-az;
  const denom=abx*acz-acx*abz;
  if (Math.abs(denom) < 1e-9) return null;
  const v=(px*acz-acx*pz)/denom;
  const w=(abx*pz-px*abz)/denom;
  // Three.js floats store the mesh positions; accept a tiny edge tolerance.
  if (v < -.0003 || w < -.0003 || v+w > 1.0003) return null;
  return ay + v*(by-ay) + w*(cy-ay);
}
function contactRoadHeight(x, z, u) {
  if (!rainbowSurfaceVertices) return null;
  const i0=Math.floor(THREE.MathUtils.euclideanModulo(u,1)*SEGMENTS);
  // The wheel is at most .565 units in front of/behind the kart centre.
  // Nearby triangles (not overlapping flyovers) are the contact surface.
  for (let offset=-6; offset<=6; offset++) {
    const i=THREE.MathUtils.euclideanModulo(i0+offset,SEGMENTS);
    const a=2*i, b=a+1, c=a+2, d=a+3;
    const h1=contactTriangleHeight(a,c,b,x,z);
    if (h1 !== null) return h1;
    const h2=contactTriangleHeight(b,c,d,x,z);
    if (h2 !== null) return h2;
  }
  return null;
}
function putKartOnRoad(root, center, forward, side, lateral = 0, hover = .055, u = null) {
  // Local +Z is travel direction. Local +X is the right wheel axis;
  // signed lateral offset uses -right, so the basis must agree with it.
  trackRight.copy(side).negate();
  trackUp.crossVectors(forward, trackRight).normalize();
  trackRight.crossVectors(trackUp, forward).normalize();
  trackMatrix.makeBasis(trackRight, trackUp, forward);
  root.quaternion.setFromRotationMatrix(trackMatrix);
  root.position.copy(center).addScaledVector(side, lateral).addScaledVector(trackUp, hover);

  // Exactly check the bottom of all four wheels against the triangles being
  // rendered, not an approximate centre-line height. Banking, narrow turns
  // and triangle seams therefore cannot visually swallow a tyre.
  if (!Number.isFinite(u)) return;
  let requiredRise = 0;
  for (const longitudinal of [-.52, .565]) for (const x of [-.631, .631]) {
    tyreContact.set(x, .014, longitudinal).applyQuaternion(root.quaternion)
      .add(root.position);
    const wheelU=THREE.MathUtils.euclideanModulo(u+longitudinal/TRACK_LENGTH,1);
    const surfaceY=contactRoadHeight(tyreContact.x, tyreContact.z, wheelU);
    if (surfaceY !== null) requiredRise=Math.max(requiredRise,surfaceY+.035-tyreContact.y);
  }
  root.position.y += requiredRise;
}
function ribbonGeometry(left, right, height, frames = samples) {
  const positions = [], texcoords = [], indices = [];
  const normal = new THREE.Vector3(), tangent = new THREE.Vector3();
  for (const [i, frame] of frames.entries()) {
    const before = frames[Math.max(0, i - 1)].center;
    const after = frames[Math.min(frames.length - 1, i + 1)].center;
    tangent.copy(after).sub(before).normalize();
    normal.crossVectors(frame.side, tangent).normalize();
    for (const lane of [left, right]) {
      const offset = typeof lane === 'function' ? lane(frame.u) : lane;
      const p = frame.center.clone().addScaledVector(frame.side, offset).addScaledVector(normal, height);
      positions.push(p.x, p.y, p.z);
      texcoords.push(lane === left ? 0 : 1, frame.u);
    }
    if (i >= frames.length - 1) continue;
    const a = i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setIndex(indices);
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mesh.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2));
  mesh.computeVertexNormals();
  return mesh;
}

// Guard geometry uses the SAME 1,040 sampled road frames, bank angle and width
// as the kart. Quads are skipped at danger gaps (not hidden by opacity), so the
// visible rail agrees with the gameplay collision rule at every point.
function guardPanelGeometry(sign, low = .07, high = .48) {
  const positions = [], indices = [];
  const normal = new THREE.Vector3(), forward = new THREE.Vector3();
  for (let i = 0; i <= SEGMENTS; i++) {
    const frame = samples[i];
    forward.copy(samples[Math.min(SEGMENTS, i + 1)].center)
      .sub(samples[Math.max(0, i - 1)].center).normalize();
    normal.crossVectors(frame.side, forward).normalize();
    const lane = sign * (rainbowWidthAt(frame.u) / 2 + .035);
    for (const h of [low, high]) {
      const p = frame.center.clone().addScaledVector(frame.side, lane).addScaledVector(normal, h);
      positions.push(p.x, p.y, p.z);
    }
    if (i > 0 && hasRainbowGuard((i - .5) / SEGMENTS)) {
      const a = (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function buildRainbowGuards(s) {
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: '#e3d8ec', metalness: .47, roughness: .35,
    emissive: '#27203e', emissiveIntensity: .18, side: THREE.DoubleSide,
  });
  const topMaterial = new THREE.MeshBasicMaterial({
    color: '#f9e9b7', side: THREE.DoubleSide,
  });
  for (const sign of [-1, 1]) {
    const wall = new THREE.Mesh(guardPanelGeometry(sign), wallMaterial);
    wall.name = sign < 0 ? 'Rainbow left collision guard' : 'Rainbow right collision guard';
    wall.castShadow = wall.receiveShadow = false;
    s.group.add(wall);
    const lip = new THREE.Mesh(guardPanelGeometry(sign, .44, .51), topMaterial);
    lip.name = 'Rainbow subtle guard handrail';
    lip.castShadow = false;
    s.group.add(lip);
  }
  // One instanced draw call for the stanchions, not hundreds of meshes/lights.
  const slots = [];
  for (let i = 0; i < SEGMENTS; i += 12) {
    if (hasRainbowGuard(i / SEGMENTS)) for (const sign of [-1, 1]) slots.push([i, sign]);
  }
  const posts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.065, .09, .55, 7),
    new THREE.MeshStandardMaterial({color:'#d9c7e7',metalness:.38,roughness:.42}),
    slots.length
  );
  const dummy = new THREE.Object3D();
  const forward = new THREE.Vector3(), up = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 1, 0);
  slots.forEach(([i, sign], index) => {
    const frame = samples[i];
    forward.copy(samples[i+1].center).sub(samples[Math.max(0,i-1)].center).normalize();
    up.crossVectors(frame.side, forward).normalize();
    dummy.position.copy(frame.center)
      .addScaledVector(frame.side, sign * (rainbowWidthAt(frame.u)/2 + .045))
      .addScaledVector(up, .28);
    dummy.quaternion.setFromUnitVectors(axis, up);
    dummy.updateMatrix();
    posts.setMatrixAt(index, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;
  posts.name = 'Rainbow guardrail posts';
  posts.castShadow = posts.receiveShadow = false;
  s.group.add(posts);
}

function createGuardSparks(s) {
  const count = 18;
  const positions = new Float32Array(count * 3);
  const velocity = Array.from({length: count}, () => new THREE.Vector3());
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(positions, 3);
  geometry.setAttribute('position', attribute);
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color:'#ffe8b4', size:.18, transparent:true,opacity:.9,
    depthWrite:false, sizeAttenuation:true,
  }));
  points.name = 'Rainbow guard impact sparks';
  points.frustumCulled = false;
  points.visible = false;
  s.group.add(points);
  const origin = new THREE.Vector3();
  let elapsed = 0, lifetime = 0;
  return {
    burst(point, outward) {
      origin.copy(point);
      elapsed = 0;
      lifetime = .52;
      points.visible = true;
      for (let i=0; i<count; i++) {
        const a = i * Math.PI * (3 - Math.sqrt(5));
        velocity[i].set(Math.cos(a)*2.5 + outward*.6, 1.5+(i%5)*.58, Math.sin(a)*2.5);
      }
    },
    update(dt) {
      if (lifetime <= 0) return;
      elapsed += dt;
      lifetime -= dt;
      if (lifetime <= 0) { points.visible=false; return; }
      for (let i=0; i<count; i++) {
        const v=velocity[i], o=i*3;
        positions[o]=origin.x+v.x*elapsed;
        positions[o+1]=origin.y+v.y*elapsed-6.5*elapsed*elapsed;
        positions[o+2]=origin.z+v.z*elapsed;
      }
      attribute.needsUpdate = true;
    },
    reset(){ lifetime=0; points.visible=false; },
  };
}

function assembleKart(s, { color = '#e63a4c', label = 'M', name = 'Player kart' } = {}) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.name = name;
  root.add(chassis);
  s.group.add(root);
  const trim = '#ffe9b4', blue = '#2a4576', red = color;
  const bodyGeo = new RoundedBoxGeometry(1, 1, 1, 4, .24);
  const wheelGeo = new THREE.CylinderGeometry(.24, .24, .17, 22);
  const box = (color, x, y, z, w, h, d, parent = chassis) => s.mesh(bodyGeo, s.paint(color), x, y, z, w, h, d, parent);
  box(blue, 0, .295, 0, 1.24, .24, 1.65);
  box(red, 0, .427, .485, 1.03, .33, .70);
  box('#ff5c61', 0, .499, .768, .88, .19, .27);
  box(trim, 0, .375, .947, 1.065, .105, .12);
  box(blue, 0, .472, -.221, .62, .172, .625);
  box('#395493', 0, .62, -.496, .64, .389, .16).rotation.x = -.15;
  box(red, 0, .456, -.642, .98, .285, .379);
  emblem(s, chassis, label, red, 0, .495, .908, .259);
  const wheel = s.mesh(new THREE.TorusGeometry(.147, .031, 8, 24), s.paint('#343048'), 0, .682, .424, 1, 1, 1, chassis);
  wheel.rotation.x = -.43;
  box(trim, 0, .592, .336, .072, .156, .071).rotation.x = .28;
  for (const side of [-1, 1]) {
    const sideSkirt = box(red, side * .532, .405, -.123, .225, .219, .74);
    sideSkirt.rotation.y = side * .026;
    const light = s.ball('#ffe8a2', side * .281, .478, .908, .109, .061, .027, chassis);
    light.material = s.paint('#fff1a9', true);
    s.ball('#ff849c', side * .318, .482, -.836, .095, .058, .025, chassis).material = s.paint('#ff4562', true);
    s.column('#7b7793', side * .288, .321, -.852, .060, .19, chassis).rotation.x = Math.PI / 2;
  }
  const tyres = [];
  for (const x of [-.631, .631]) for (const z of [-.52, .565]) {
    const axle = new THREE.Group(), spin = new THREE.Group();
    axle.position.set(x, .254, z);
    chassis.add(axle);
    axle.add(spin);
    s.mesh(wheelGeo, s.paint('#282537'), 0, 0, 0, 1, 1, 1, spin).rotation.z = Math.PI / 2;
    s.column('#a9b2ca', Math.sign(x) * .091, 0, 0, .154, .026, spin).rotation.z = Math.PI / 2;
    s.column('#ffe7a0', Math.sign(x) * .108, 0, 0, .051, .028, spin).rotation.z = Math.PI / 2;
    tyres.push({ axle, spin, front: z > 0 });
  }
  // Keep the racing vehicle empty while parked and during the ride.
  // A permanently sculpted placeholder driver looks like an unwanted passenger.
  /* Permanent driver removed:
  // Keep a seated driver visible above the kart so the player never looks
  // like they are falling through the rainbow surface while racing.
  const driverRig = new THREE.Group();
  driverRig.position.set(0, .77, -.28);
  chassis.add(driverRig);
  const driverBody = s.box(name === 'Player kart' ? '#d23b45' : color, 0, 0, 0, .42, .34, .27, driverRig);
  driverBody.castShadow = false;
  const driverHead = s.ball('#f0c4a0', 0, .29, .02, .21, .23, .19, driverRig);
  driverHead.castShadow = false;
  const driverCap = s.ball(color, 0, .43, 0.01, .24, .10, .22, driverRig);
  driverCap.castShadow = false;
  const driverBrim = s.box(color, 0, .35, .15, .22, .035, .12, driverRig);
  driverBrim.castShadow = false;
  const moustache = s.box('#5a311f', 0, .22, .18, .18, .045, .06, driverRig);
  moustache.castShadow = false;
  const nose = s.ball('#efbf99', 0, .245, .22, .055, .055, .04, driverRig);
  nose.castShadow = false;
  */
  return { root, tyres, wheel, driverRig: null };
}

function driveSurface(s, ctx) {
  const uniforms = { time: { value: 0 } };
  const surface = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 street;
      void main(){
        street=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 street;
      void main(){
        float lane=street.x*6.;
        vec3 hue=vec3(.98,.045,.10);
        if(lane>1.)hue=vec3(.99,.25,.024);
        if(lane>2.)hue=vec3(.91,.70,.015);
        if(lane>3.)hue=vec3(.025,.67,.22);
        if(lane>4.)hue=vec3(.025,.45,.94);
        if(lane>5.)hue=vec3(.30,.115,.98);
        float panel=mix(.76,.97,mod(floor(street.y*128.)+floor(lane),2.));
        float cell=min(fract(lane),fract(street.y*128.));
        float pulse=pow(max(0.,sin(3.14159*(street.y*7.-time*.77))),8.);
        float glint=pow(max(0.,sin(lane*31.+street.y*1460.)),24.);
        vec3 base=hue*panel*(.73+.24*smoothstep(0.,.13,cell));
        gl_FragColor=vec4(mix(base,vec3(.94,.92,1.),pulse*.16+glint*.11),1.);
        #include <colorspace_fragment>
      }`,
  });
  const left = u => -rainbowWidthAt(u)/2;
  const right = u => rainbowWidthAt(u)/2;
  const road = s.mesh(ribbonGeometry(left, right, .005), surface, 0, 0, 0, 1, 1, 1);
  road.name = 'Rainbow Road surface';
  // Expose the exact visible triangles to walking collision queries.
  // The platform is Y=0, but the road climbs and passes above it.
  ctx.rainbowSurface = road;
  rainbowSurfaceVertices = road.geometry.getAttribute('position').array;
  road.castShadow = false;
  road.receiveShadow = false;
  const bed = s.mesh(ribbonGeometry(u => left(u) - .28, u => right(u) + .28, -.14), s.paint('#443a83'), 0, 0, 0, 1, 1, 1);
  bed.material.side = THREE.DoubleSide;
  bed.castShadow = false;
  for (const sign of [-1, 1]) {
    const edge = s.mesh(ribbonGeometry(u => sign * rainbowWidthAt(u)/2 - .072, u => sign * rainbowWidthAt(u)/2 + .072, .08),
      new THREE.MeshBasicMaterial({ color: '#ffedbc', side: THREE.DoubleSide }), 0, 0, 0, 1, 1, 1);
    edge.castShadow = false;
  }
  // 기존의 작은 보라색 직육면체는 트랙 위/출입구 주변에서
  // 뜬 장식처럼 보일 수 있다. 보행 영역을 침범하지 않는
  // 낮은 연속형 발광 가장자리로 대체한다.
  const borderGlow = new THREE.MeshBasicMaterial({
    color: '#bda4ef',
    transparent: true,
    opacity: .60,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const sign of [-1, 1]) {
    const strip = s.mesh(
      ribbonGeometry(u => sign * (rainbowWidthAt(u)/2 + .07), u => sign * (rainbowWidthAt(u)/2 + .19), .018),
      borderGlow, 0, 0, 0, 1, 1, 1
    );
    strip.name = 'Rainbow Road flush edge light';
    strip.castShadow = false;
    strip.receiveShadow = false;
  }
  for (const pad of padAt) {
    const frames = samples.slice(Math.round(pad * SEGMENTS) - 2, Math.round(pad * SEGMENTS) + 3);
    const strip = s.mesh(ribbonGeometry(-1.75, 1.75, .031, frames), s.paint('#ff93e9', true), 0, 0, 0, 1, 1, 1);
    strip.material.side = THREE.DoubleSide;
    strip.castShadow = false;
  }
  buildRainbowGuards(s);
  s.effects.push(t => { uniforms.time.value = t; });
}

export function drivingKey(code) {
  return DRIVING_KEYS.has(code);
}

export function buildRainbowTrack(ctx) {
  const { s } = ctx;
  driveSurface(s, ctx);
  const arch = s.group;
  for (const x of [-4.64, 4.64]) {
    s.box('#ead7ff', x, 1.548, 16.82, .62, 3.10, .66);
    s.box('#ab81e3', x, 1.66, 16.48, .144, 2.71, .07);
    s.ball('#fff0bd', x, 3.30, 16.82, .268);
  }
  s.box('#7355ab', 0, 3.69, 16.82, 10.05, .83, .47);
  ribbonStar(s, -4.36, 3.64, 17.09, .25, '#ffe681', arch);
  ribbonStar(s, 4.36, 3.64, 17.09, .25, '#ffe681', arch);
  s.label('레인보우 로드', 0, 3.67, 17.1, 6.41, '#fff2d5', arch);
  const startTiles = [[], []];
  for (let i = 0; i < 14; i++)for (let j = 0; j < 2; j++)startTiles[(i + j) % 2].push([-3.57 + i * .55, .148, 16.10 + j * .36]);
  s.repeatBoxes('#fff3d8', [.55, .041, .37], startTiles[0]);
  s.repeatBoxes('#6f50a8', [.55, .041, .37], startTiles[1]);
  // Lightweight rainbow hoops make difficult turns easy to read from the kart.
  // They never act as invisible walls: driving over the real surface edge fails.
  const hoopGeometry = new THREE.TorusGeometry(2.80, .095, 8, 40);
  const hoopMaterials = ['#ffd9f4','#a7ebff','#e7bbff','#ffe69b'].map(color =>
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.83,depthWrite:false}));
  const hoopCenter = new THREE.Vector3(), hoopForward = new THREE.Vector3(), hoopSide = new THREE.Vector3();
  for (const [i, u] of [.17,.435,.68,.83].entries()) {
    roadFrame(u, hoopCenter, hoopForward, hoopSide);
    const hoop = new THREE.Mesh(hoopGeometry, hoopMaterials[i]);
    hoop.position.copy(hoopCenter);
    hoop.position.y += 2.74;
    hoop.rotation.y = Math.atan2(hoopForward.x, hoopForward.z);
    hoop.castShadow = hoop.receiveShadow = false;
    hoop.name = `좁은 하늘다리 경고링 ${i+1}`;
    s.group.add(hoop);
  }
  // One instanced draw call for floating sparkles around the long sky road.
  const starGeometry = new THREE.OctahedronGeometry(.18, 0);
  const starMaterial = new THREE.MeshBasicMaterial({color:'#e7d9ff',transparent:true,opacity:.68});
  const stars = new THREE.InstancedMesh(starGeometry, starMaterial, 128);
  const starMatrix = new THREE.Matrix4(), starPosition = new THREE.Vector3();
  for(let i=0;i<128;i++){
    const u=i/128;
    roadFrame(u, starPosition, hoopForward, hoopSide);
    starPosition.addScaledVector(hoopSide, (i%2 ? 1 : -1)*(5.6+(i*17%16)*.55));
    starPosition.y += 2.6+(i*13%19)*.23;
    starMatrix.makeTranslation(starPosition.x,starPosition.y,starPosition.z);
    stars.setMatrixAt(i,starMatrix);
  }
  stars.instanceMatrix.needsUpdate = true;
  stars.castShadow = false;
  stars.name = 'Rainbow Road floating starlights';
  s.group.add(stars);
  const kart = assembleKart(s);
  const rivals = RAINBOW_RIVALS.map(spec => {
    // Each NPC racer has a recognizable character, vehicle and driving style.
    const model = createFilmRacer(s, spec);
    model.root.visible = false;
    return { ...spec, model, distance: 0, elapsed: null };
  });
  ctx.kart = createKartDrive(kart, rivals, s);
  ctx.features.push({ x: START[0], z: START[2], label: '레인보우 로드 · 레이싱 시작', color: '#f7d381' });
  ctx.features.push({ x: 30, z: -54, label: '구름 위 급커브', color: '#fdabe4' });
  ctx.features.push({ x: -46, z: -48, label: '좁은 하늘다리', color: '#b7a6ff' });
}

function createKartDrive(kart, rivals, s) {
  const ambush = createRainbowAmbush(s, roadFrame, TRACK_LENGTH, rainbowWidthAt);
  const itemBoxes = createRainbowItemBoxes(s, roadFrame, TRACK_LENGTH, rainbowWidthAt);
  const itemShots = createRainbowItemProjectiles(s, roadFrame, TRACK_LENGTH, rainbowWidthAt);
  const guardSparks = createGuardSparks(s);
  // Lightweight single-mesh aura: communicates that the star protects the kart.
  const starAura = new THREE.Mesh(
    new THREE.TorusGeometry(.92, .055, 5, 32),
    new THREE.MeshBasicMaterial({color:'#ffe16b',transparent:true,opacity:.82,depthWrite:false}),
  );
  starAura.rotation.x = Math.PI / 2;
  starAura.position.y = .68;
  starAura.visible = false;
  starAura.castShadow = false;
  kart.root.add(starAura);
  const position = new THREE.Vector3(), heading = new THREE.Vector3(), side = new THREE.Vector3();
    const cameraAt = new THREE.Vector3(), cameraGoal = new THREE.Vector3(), cameraLook = new THREE.Vector3();
  const upcoming = new THREE.Vector3();
  const cameraBack = new THREE.Vector3(), cameraBackForward = new THREE.Vector3(), cameraBackSide = new THREE.Vector3();
  const cameraAhead = new THREE.Vector3(), cameraAheadForward = new THREE.Vector3(), cameraAheadSide = new THREE.Vector3();
  const cameraNormal = new THREE.Vector3(), cameraRight = new THREE.Vector3();
  const fallVelocity = new THREE.Vector3();
  const fallForward = new THREE.Vector3(), fallOutward = new THREE.Vector3();
  const guardPoint = new THREE.Vector3();
  let guardCooldown = 0;
  const botCenter = new THREE.Vector3(), botForward = new THREE.Vector3(), botSide = new THREE.Vector3();
  let distance = 0, lateral = 0, speed = 0, steering = 0, lap = 0, lapClock = 0, boost = 0;
  let driver = null, state = 'ready', dropTime = 0, pendingResult = null, fallingReason = 'fall';
  let countdown = 0, goTime = 0;
  let lastSafeDistance = 0, lastSafeLateral = 0;
  let passenger = null;
  const driverOffset = new THREE.Vector3(-.13, .26, -.19);
  const riderWorld = new THREE.Vector3();
  let health = MAX_RAINBOW_HEALTH, dodgeTime = 0, dodgeCooldown = 0, dodgeHeld = false;
  let hitGrace = 0, hitTime = 0, hitMessage = '', enemyWarning = '', attackWave = 0;
  let heldItem = null, queuedItem = null, rouletteTime = 0, itemUseHeld = false;
  let starTime = 0, itemMessage = '', itemMessageTime = 0, collectedBoxes = 0;

  function useItem() {
    if (!heldItem || state !== 'racing') return;
    const used = heldItem;
    heldItem = null;
    if (used === 'mushroom') {
      boost = Math.max(boost, ITEM_MUSHROOM_SECONDS);
      speed = Math.max(speed, 22);
      itemMessage = '🍄 버섯 대시! 속도가 올라갔어';
    } else if (used === 'star') {
      starTime = ITEM_STAR_SECONDS;
      boost = Math.max(boost, ITEM_STAR_SECONDS);
      itemMessage = '⭐ 스타! 5초 동안 공격 무적';
    } else {
      const target = used === 'red' ? selectShellTarget(rivals, distance, lateral, 'red') : null;
      itemShots.launch(used, distance, lateral, target?.id ?? null);
      itemMessage = used === 'banana' ? '🍌 뒤쪽에 바나나 설치!' :
        used === 'red' ? '🔴 빨간 등껍질 발사!' : '🐢 초록 등껍질 발사!';
    }
    itemMessageTime = 2.3;
  }

  function place() {
    // Finish-line placement must not wrap around to the start of this closed curve.
    roadFrame(Math.min(.999999, distance / TRACK_LENGTH), position, heading, side);
    putKartOnRoad(kart.root, position, heading, side, lateral, .055,
      Math.min(.999999, distance / TRACK_LENGTH));
    // The seated player uses the same road altitude, not a separate Y guess.
    if (driver) {
      driver.pos.copy(riderWorld.copy(driverOffset).applyQuaternion(kart.root.quaternion).add(kart.root.position));
      driver.obj.rotation.y = Math.atan2(heading.x, heading.z);
    }
  }

  function updateTrackCamera(dt, snap = false) {
    // Follow positions ON the road behind and ahead of the kart, not a naive
    // world-space offset that can swing under a steep slope or tight hairpin.
    const behind = Math.max(0, distance - (5.3 + Math.max(0,speed) * .08));
    const ahead = Math.min(TRACK_LENGTH - .001, distance + 4.2 + Math.max(0,speed)*.12);
    roadFrame(behind / TRACK_LENGTH, cameraBack, cameraBackForward, cameraBackSide);
    cameraRight.copy(cameraBackSide).negate();
    cameraNormal.crossVectors(cameraBackForward,cameraRight).normalize();
    cameraGoal.copy(cameraBack)
      .addScaledVector(cameraNormal, 2.8 + Math.min(1.0, Math.abs(speed)*.023));
    if (behind < .2) cameraGoal.addScaledVector(cameraBackForward, -4.2);
    roadFrame(ahead / TRACK_LENGTH, cameraAhead, cameraAheadForward, cameraAheadSide);
    cameraRight.copy(cameraAheadSide).negate();
    cameraNormal.crossVectors(cameraAheadForward,cameraRight).normalize();
    cameraGoal.y = Math.max(cameraGoal.y, cameraBack.y + 2.35);
    upcoming.copy(cameraAhead).addScaledVector(cameraNormal, 1.08);
    if (snap) {
      cameraAt.copy(cameraGoal);
      cameraLook.copy(upcoming);
    } else {
      cameraAt.lerp(cameraGoal, 1 - Math.exp(-6.4 * dt));
      cameraLook.lerp(upcoming, 1 - Math.exp(-8.2 * dt));
    }
  }

  function rememberSafeRoad() {
    const u = Math.min(.999999, distance / TRACK_LENGTH);
    if (Number.isFinite(distance) && Number.isFinite(lateral) &&
        Math.abs(lateral) <= rainbowSafeLateral(u) - .10) {
      lastSafeDistance = distance;
      lastSafeLateral = lateral;
    }
  }

  function recoverFromFall() {
    const u = Math.min(.999999, lastSafeDistance / TRACK_LENGTH);
    const checkpoint = recoveryOnRainbow(lastSafeDistance, lastSafeLateral, rainbowWidthAt(u) / 2);
    distance = checkpoint.distance;
    lateral = checkpoint.lateral;
    speed = steering = boost = 0;
    kart.root.rotation.set(0,0,0);
    fallVelocity.set(0,0,0);
    guardCooldown = .65;
    hitGrace = Math.max(hitGrace, 1.5);
    hitMessage = '도로 위로 복귀';
    hitTime = 1.1;
    state = 'racing';
    dropTime = 0;
    place();
    updateTrackCamera(1/60,true);
  }

  function beginFall(reason = 'fall') {
    state = 'falling';
    fallingReason = reason;
    dropTime = 0;
    boost = 0;
    speed = 0;
    place();
    fallForward.copy(heading);
    fallOutward.copy(side).multiplyScalar(lateral < 0 ? -1 : 1);
    fallVelocity.copy(fallForward).multiplyScalar(2.0)
      .addScaledVector(fallOutward, reason === 'fall' ? 2.2 : .2);
    fallVelocity.y = 1.1;
    guardSparks.burst(kart.root.position, Math.sign(lateral) || 1);
  }

  function start(player, pet = null) {
    if (driver) return false;
    driver = player;
    state = 'staged';
    countdown = goTime = 0;
    if (passenger) {passenger.removeFromParent(); passenger = null;}
    if (pet?.model) {
      try {
        passenger = cloneSkinned(pet.model);
        passenger.name = `${pet.name ?? '펫'} · 레인보우 로드 조수석`;
        passenger.position.set(.34, .37, -.30);
        passenger.rotation.set(0, 0, 0);
        passenger.scale.multiplyScalar(.48);
        passenger.scale.y *= .78; // pet sits compactly beside the driver
        kart.root.add(passenger);
      } catch (error) {
        passenger = null;
        console.warn('[CINEVERSE] 조수석 펫 복제 실패, 카트 탑승은 유지합니다.', error);
      }
    }

    distance = lateral = speed = steering = lap = lapClock = boost = dropTime = 0;
    lastSafeDistance = lastSafeLateral = 0;
    pendingResult = null; fallingReason='fall';
    health=MAX_RAINBOW_HEALTH; dodgeTime=dodgeCooldown=hitGrace=hitTime=0;
    dodgeHeld=false;hitMessage='';enemyWarning='';attackWave=0;
    ambush.reset();
    itemBoxes.reset(); itemShots.reset();
    heldItem = queuedItem = null; rouletteTime = starTime = itemMessageTime = 0;
    starAura.visible = false;
    guardCooldown = 0;
    guardSparks.reset();
    itemMessage = ''; collectedBoxes = 0; itemUseHeld = false;
    rivals.forEach(r => {
      r.stun = 0;
      r.distance = r.startOffset;
      r.elapsed = null;
      r.model.root.visible = true;
    });
    place();
    rememberSafeRoad();
    moveRivals(0); // Show film characters in the starting lineup immediately.
    updateTrackCamera(1 / 60, true);
    return true;
  }

  function beginCountdown() {
    if (!driver || state !== 'staged') return false;
    state = 'countdown'; countdown = 3.15;
    return true;
  }

  function stop() {
    const player = driver;
    driver = null;
    state = 'ready';
    countdown = goTime = 0;
    if (passenger) { passenger.removeFromParent(); passenger = null; }
    distance = lateral = speed = steering = lap = lapClock = boost = dropTime = 0;
    lastSafeDistance = lastSafeLateral = 0;
    for (const tyre of kart.tyres) {
      tyre.axle.rotation.y = 0;
      tyre.spin.rotation.x = 0;
    }
    kart.wheel.rotation.z = 0;
    kart.root.rotation.set(0, 0, 0);
    rivals.forEach(r => {
      r.distance = r.startOffset; r.elapsed = null; r.stun = 0;
      r.model.root.visible = true;
    });
    moveRivals(0); // Film racers remain visible at their starting grid.
    ambush.reset(); itemBoxes.reset(); itemShots.reset();
    heldItem = queuedItem = null; rouletteTime = starTime = itemMessageTime = 0;
    collectedBoxes = 0; itemMessage=''; itemUseHeld=false; starAura.visible=false;
    enemyWarning=''; hitMessage='';
    guardCooldown=0;
    guardSparks.reset();
    place();
    if (player) player.pos.set(...EXIT);
  }

  function moveRivals(dt) {
    const occupied = driver && state !== 'falling'
      ? [{distance,lateral}]
      : [];
    for (let i = 0; i < rivals.length; i++) {
      const bot = rivals[i];
      bot.stun = Math.max(0, (bot.stun ?? 0) - dt);
      if (bot.elapsed === null) {
        const u = bot.distance / TRACK_LENGTH;
        // Different, movie-inspired racing personalities; always continuous speed.
        const pace = filmRivalPace(bot, u, lapClock) * (bot.stun > 0 ? .19 : 1);
        bot.distance = Math.min(TRACK_LENGTH, bot.distance + pace * dt);
        if (bot.distance >= TRACK_LENGTH) bot.elapsed = lapClock;
      }
      let u = Math.min(.99998, bot.distance / TRACK_LENGTH);
      const width = rainbowWidthAt(u);
      const desiredLane = filmRivalLane(bot, u, lapClock, width);
      const spacing = spacedRainbowRival(bot.distance, desiredLane, width, occupied);
      bot.distance = Math.min(TRACK_LENGTH, spacing.distance);
      bot.lateral = spacing.lateral;
      u = Math.min(.99998, bot.distance / TRACK_LENGTH);
      roadFrame(u, botCenter, botForward, botSide);
      putKartOnRoad(bot.model.root, botCenter, botForward, botSide, bot.lateral, .055, u);
      if (bot.stun > 0) bot.model.chassis.rotation.z = .08 * Math.sin(lapClock * 23);
      else bot.model.chassis.rotation.z = 0;
      bot.model.animate(dt, lapClock, Math.sin(u * 32 + i) * .22);
      occupied.push({distance:bot.distance,lateral:bot.lateral});
    }
  }

  function update(dt, keys) {
    if (!driver) return null;
    dt = Math.min(Math.max(0, dt), .07);
    if (state === 'falling') {
      // A real falling trajectory with gravity, sideways momentum and a short
      // camera hold; never snap the cart onto a different road elevation.
      dropTime += dt;
      fallVelocity.y -= 21 * dt;
      kart.root.position.addScaledVector(fallVelocity, dt);
      kart.root.rotateZ(dt * 2.4);
      kart.root.rotateX(dt * .65);
      if (driver) driver.pos.copy(riderWorld.copy(driverOffset).applyQuaternion(kart.root.quaternion).add(kart.root.position));
      guardSparks.update(dt);
      cameraLook.lerp(kart.root.position, 1 - Math.exp(-2.7 * dt));
      if (dropTime >= .78) {
        if (fallingReason === 'fall') {
          // Resume this same race at the last valid piece of road, not the start.
          recoverFromFall();
        } else {
          state = 'failed';
          pendingResult ||= {type:'ambush',reason:'쿠파 군단 공격으로 카트 파손',time:lapClock};
        }
      }
      return null;
    }
    if (state === 'staged' || state === 'countdown') {
      if (state === 'countdown') {
        countdown = Math.max(0, countdown - dt);
        if (countdown === 0) { state = 'racing'; goTime = .32; }
      }
      place();
      moveRivals(0);
      updateTrackCamera(dt);
      return null;
    }
    if (state !== 'racing') return null;
    goTime = Math.max(0, goTime - dt);
    guardSparks.update(dt);
    guardCooldown = Math.max(0, guardCooldown - dt);
    const has = (...codes) => codes.some(code => keys?.has(code));
    const throttle = Number(has('KeyW', 'ArrowUp')) - Number(has('KeyS', 'ArrowDown'));
    const turn = Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft'));
    boost = Math.max(0, boost - dt);
    dodgeTime=Math.max(0,dodgeTime-dt);
    dodgeCooldown=Math.max(0,dodgeCooldown-dt);
    hitGrace=Math.max(0,hitGrace-dt);
    hitTime=Math.max(0,hitTime-dt);
    itemMessageTime=Math.max(0,itemMessageTime-dt);
    starTime=Math.max(0,starTime-dt);
    starAura.visible = starTime > 0;
    if (starAura.visible) {
      starAura.rotation.z += dt * 5;
      starAura.material.opacity = .62 + .30 * Math.sin(lapClock * 12) ** 2;
    }
    if (rouletteTime > 0) {
      rouletteTime = Math.max(0, rouletteTime - dt);
      if (!rouletteTime) {
        heldItem = queuedItem;
        queuedItem = null;
        itemMessage = `${RAINBOW_ITEMS[heldItem].icon} ${RAINBOW_ITEMS[heldItem].name} 획득! Q / F로 사용`;
        itemMessageTime = 2.8;
      }
    }
    const itemPressed = has('KeyQ','KeyF');
    if (itemPressed && !itemUseHeld) useItem();
    itemUseHeld = itemPressed;
    const dodgePressed=has('ShiftLeft','ShiftRight');
    if(dodgePressed && !dodgeHeld && dodgeCooldown<=0){
      dodgeTime=RAINBOW_DODGE_DURATION;
      dodgeCooldown=RAINBOW_DODGE_COOLDOWN;
      // Quick evasive lean, but never a teleport across the road edge.
      const dodgeDirection=turn || (lateral<0?1:-1);
      const maxLane=rainbowSafeLateral(distance/TRACK_LENGTH);
      lateral=THREE.MathUtils.clamp(lateral+dodgeDirection*.55,-maxLane,maxLane);
      speed=Math.max(speed,14);
    }
    dodgeHeld=dodgePressed;
    const brake = has('Space');
    const goal = brake ? 0 : throttle * (throttle < 0 ? 4.6 : starTime > 0 ? 27.4 : boost > 0 ? 24.5 : 17.2);
    speed = THREE.MathUtils.damp(speed, goal, brake ? 9 : throttle ? 2.15 : 2.4, dt);
    if (Math.abs(speed) < .015) speed = 0;
    steering = THREE.MathUtils.damp(steering, turn, 11, dt);
    const u = THREE.MathUtils.euclideanModulo(distance / TRACK_LENGTH, 1);
    // Lean into the bends: sharp curves naturally push the kart outward.
    // Counter-steer to stay on the narrow bridges. Clamp the force for fair control.
    roadFrame(u, position, heading, side);
    curve.getTangentAt((u + .006) % 1, upcoming);
    const curvature = (heading.x * upcoming.z - heading.z * upcoming.x) / (TRACK_LENGTH * .006);
    const outwardDrift = THREE.MathUtils.clamp(curvature * speed * speed * .18, -1.48, 1.48);
    lateral += (steering * Math.abs(speed) * .225 + outwardDrift) * dt;
    const before = distance;
    distance = Math.max(0, distance + speed * dt);
    lapClock += dt;
    // Check both midpoint and endpoint: a fast frame must not jump over a
    // short unguarded gap between two rail sections.
    const midEdge = resolveRainbowEdge(lateral, (before + distance) / (2 * TRACK_LENGTH));
    const edge = resolveRainbowEdge(lateral, Math.min(.999999, distance / TRACK_LENGTH));
    if (midEdge.kind === 'fall' || edge.kind === 'fall') {
      beginFall('fall');
      return null;
    }
    if (edge.kind === 'guard' || midEdge.kind === 'guard') {
      lateral = edge.kind === 'guard' ? edge.lateral : midEdge.lateral;
      if (guardCooldown <= 0) {
        hitMessage = '가드레일 접촉 · 속도 감소';
        hitTime = .80;
        roadFrame(distance / TRACK_LENGTH, position, heading, side);
        guardPoint.copy(position).addScaledVector(side,
          Math.sign(lateral) * rainbowWidthAt(distance / TRACK_LENGTH) / 2);
        guardSparks.burst(guardPoint, Math.sign(lateral) || 1);
        speed *= .67;
        guardCooldown = .46;
      }
    }
    moveRivals(dt);
    for (const hit of itemShots.update(dt, rivals)) {
      itemMessage = `💥 ${hit.name}에게 ${RAINBOW_ITEMS[hit.kind]?.name ?? '아이템'} 명중!`;
      itemMessageTime = 2;
    }
    const picked = itemBoxes.update(dt, before, distance, lateral,
      !heldItem && !queuedItem && rouletteTime <= 0);
    if (picked) {
      queuedItem = rollRainbowItem(1 + rivals.filter(r=>r.distance > distance).length);
      rouletteTime = ITEM_ROULETTE_SECONDS;
      collectedBoxes += 1;
      itemMessage = '🎁 아이템 상자 획득! 룰렛 중...';
      itemMessageTime = ITEM_ROULETTE_SECONDS;
    }
    const attack=ambush.update(dt,distance,lateral,dodgeTime>0||hitGrace>0||starTime>0);
    enemyWarning=attack.warning;
    attackWave=attack.wave;
    if(attack.impact && starTime <= 0){
      health=healthAfterAmbush(health,attack.impact);
      hitTime=.95;
      hitGrace=RAINBOW_HIT_GRACE;
      hitMessage=attack.impact==='blue'?'💥 파란 등껍질 직격!':
        attack.impact==='bullet'?'💥 쿠파 포탄에 맞았어!':'💥 등껍질 공격!';
      speed*=.37;
      boost=0;
      if(health<=0){
        beginFall('ambush');
        return null;
      }
    }
    // Edge detection already ran before pickups/ambushes, so neither items
    // nor an off-road kart may survive one frame beyond the collision edge.
    for (const pad of padAt) {
      if (before < pad * TRACK_LENGTH && distance >= pad * TRACK_LENGTH && Math.abs(lateral) < 1.8) {
        boost = 1.0;
        speed = Math.max(speed, 17.6);
      }
    }
    let completed = null;
    if (distance >= TRACK_LENGTH) {
      distance = TRACK_LENGTH;
      lap = 1;
      const rank = 1 + rivals.filter(r => r.elapsed !== null).length;
      pendingResult = {type:'finish',rank,time:lapClock, names: rivals.map(r => r.name)};
      state = 'finished';
      completed = lapClock;
    }
    place();
    rememberSafeRoad();
    for (const { axle, spin, front: wheelFront } of kart.tyres) {
      axle.rotation.y = wheelFront ? -steering * .36 : 0;
      spin.rotation.x += speed * dt / .24;
    }
    kart.wheel.rotation.z = -steering * .45;
    updateTrackCamera(dt);
    return completed;
  }

  place();
  // Peach is a real named racer and appears on the starting grid before boarding.
  rivals.forEach(r => { r.distance = r.startOffset; r.model.root.visible = true; });
  moveRivals(0);
  return {
    start, beginCountdown, stop, update,
    launch: START,
    mapPoints: samples.filter((_, i) => i % 8 === 0).map(({ center }) => [center.x, center.z]),
    get driving() { return driver !== null; },
    get countdownSeconds() { return countdown; },
    get goSeconds() { return goTime; },
    get raceReady() { return state === 'staged'; },
    get passengerVisible() { return Boolean(passenger?.parent); },
    get speed() { return speed; },
    get lap() { return lap; },
    get boost() { return boost > 0; },
    get health() { return health; },
    get item() { return heldItem; },
    get itemRoulette() { return rouletteTime > 0; },
    get rouletteProgress() { return rouletteTime / ITEM_ROULETTE_SECONDS; },
    get itemMessage() { return itemMessageTime > 0 ? itemMessage : ''; },
    get starActive() { return starTime > 0; },
    get collectedBoxes() { return collectedBoxes; },
    get maxHealth() { return MAX_RAINBOW_HEALTH; },
    get dodgeActive() { return dodgeTime>0; },
    get dodgeCooldown() { return dodgeCooldown; },
    get guardWarning() { return !hasRainbowGuard(Math.min(.9999, (distance + 7) / TRACK_LENGTH)) ? '⚠ 앞쪽은 가드 없는 좁은 구간' : ''; },
    get enemyWarning() { return enemyWarning; },
    get attackWave() { return attackWave; },
    get hitMessage() { return hitTime>0?hitMessage:''; },
    get lapClock() { return lapClock; },
    get progress() { return Math.min(1, distance / TRACK_LENGTH); },
    get width() { return rainbowWidthAt(distance / TRACK_LENGTH); },
    get positionRank() { return rainbowRank(distance, rivals); },
    get rivalCount() { return rivals.length; },
    get opponents() { return rivals.map(r => ({name:r.name, progress:r.distance/TRACK_LENGTH, finished:r.elapsed!==null})); },
    get status() { return state; },
    takeResult() {const value=pendingResult;pendingResult=null;return value;},
    poseCamera(camera) {
      camera.up.set(0, 1, 0); // No unintended bank-roll on steep turns.
      camera.position.copy(cameraAt);
      camera.lookAt(cameraLook);
      camera.updateMatrixWorld();
    },
  };
}

export function createKartHud() {
  // Keep the new item slot readable without recreating earlier HUD overlaps.
  if (!document.getElementById('rainbow-item-hud-responsive')) {
    const responsive = document.createElement('style');
    responsive.id = 'rainbow-item-hud-responsive';
    responsive.textContent = `
      @media (max-width: 600px), (max-height: 480px) {
        .kart-hud {padding:6px 9px!important;gap:3px!important;}
        .kart-hud .rainbow-opponent-progress {display:none!important;}
        .kart-hud .rainbow-controls {font-size:10px!important;}
      }
    `;
    document.head.append(responsive);
  }
  const panel = document.createElement('section');
  panel.className = 'kart-hud';
  panel.hidden = true;
  panel.setAttribute('aria-label', '레인보우 로드 레이스 순위와 진행률');
  panel.style.cssText = 'min-width:0;max-width:min(440px,calc(100vw - 24px));border-color:#dcbeffb3;background:#211a41ed;';
  const stats = document.createElement('strong');
  const bar = document.createElement('div');
  bar.style.cssText = 'height:6px;background:#ffffff32;border-radius:99px;overflow:hidden;';
  const fill = document.createElement('div');
  fill.style.cssText = 'height:100%;width:0%;background:linear-gradient(90deg,#fe92bc,#ffe58c,#99ffca,#a6b7ff);';
  bar.append(fill);
  const rivals = document.createElement('span');
  rivals.className = 'rainbow-opponent-progress';
  rivals.style.cssText='font-size:11px;color:#e4d8ff;line-height:1.45;white-space:normal;';
  const health = document.createElement('span');
  health.style.cssText='font-size:12px;color:#fff1cc;font-weight:750;';
  const alert = document.createElement('span');
  alert.style.cssText='font-size:12px;color:#ffb4a9;font-weight:750;min-height:16px;';
  const item = document.createElement('div');
  item.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;padding:5px 9px;border:1px solid #ffeaa762;border-radius:9px;background:#3c2858;color:#ffefc7;font-size:12px;font-weight:800;min-height:24px;';
  item.setAttribute('aria-live','polite');
  const controls = document.createElement('span');
  controls.className = 'rainbow-controls';
  controls.textContent = 'W 가속 · A/D 조향 · Q/F 아이템 · Shift 회피 · Space 브레이크 · E 하차';
  controls.style.cssText='font-size:11px;color:#e6dbff;';
  panel.append(stats,bar,item,health,alert,rivals,controls);
  document.body.append(panel);
  return {
    show(drive, best) {
      panel.hidden = false;
      const time = drive.lapClock.toFixed(1);
      const record = best === null ? '' : ' · 기록 ' + best.toFixed(1) + '초';
      const next = drive.status === 'falling' ? '⚠ 카트 추락 중! (공격 또는 코스 이탈)' :
        `🏁 ${drive.positionRank}/${drive.rivalCount+1}위 · ${Math.round(drive.progress*100)}% · ${Math.abs(drive.speed*3.6).toFixed(0)} km/h · ${time}초${record}`;
      if (stats.textContent !== next) stats.textContent = next;
      fill.style.width=`${Math.round(drive.progress*100)}%`;
      const life=`❤️ ${'♥'.repeat(drive.health)}${'♡'.repeat(drive.maxHealth-drive.health)}`+
        (drive.dodgeActive?' · ✨ 회피 중':drive.dodgeCooldown>0?` · 회피 ${drive.dodgeCooldown.toFixed(1)}초`:' · Shift 회피 가능');
      if(health.textContent!==life)health.textContent=life;
      const icons = ['🍄','🐢','🔴','🍌','⭐'];
      const slot = drive.itemRoulette ?
        `${icons[Math.floor((1 - drive.rouletteProgress) * 19) % icons.length]} 아이템 룰렛 중...` :
        drive.item ? `${RAINBOW_ITEMS[drive.item].icon} ${RAINBOW_ITEMS[drive.item].name} · Q / F 사용` :
          '🎁 ? 상자를 먹어 아이템을 획득해!';
      if (item.textContent !== slot) item.textContent = slot;
      item.style.borderColor=drive.starActive ? '#ffe45b' : '#ffeaa762';
      const attackText=drive.hitMessage||drive.guardWarning||drive.itemMessage||drive.enemyWarning||
        (drive.attackWave>0?'🐢 쿠파 군단을 조심해!':'🏎️ 곧 쿠파 군단이 습격해!');
      if(alert.textContent!==attackText)alert.textContent=attackText;
      const roster = drive.opponents.map(r => `${r.name} ${Math.round(r.progress*100)}%`).join(' · ');
      if (rivals.textContent !== roster) rivals.textContent = roster;
    },
    hide() { panel.hidden = true; },
  };
}
