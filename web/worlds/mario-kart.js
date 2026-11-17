
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { emblem, ribbonStar } from './mario-props.js';

const WIDTH = 7.92;
const SEGMENTS = 300;
const START = [0, .115, 15.45];
const EXIT = [1.72, 0, 19.38];
const DRIVING_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space',
]);
const curve = new THREE.CatmullRomCurve3([
  START, [0, .44, 5.5], [7, 2.8, -6], [21, 5.7, -17], [23.5, 8.2, -26],
  [10.5, 10.3, -31], [-6, 8.55, -26], [-19, 5.95, -21], [-26, 3.14, -11],
  [-25, 1, .25], [-18, -1.1, 13], [-8, -.61, 22.62], [-1.1, .06, 22.45],
].map(point => new THREE.Vector3(...point)), true);
curve.arcLengthDivisions = 1100;
const TRACK_LENGTH = curve.getLength();
const padAt = [.142, .526, .796];

function roadFrame(u, position, forward, side) {
  const phase = THREE.MathUtils.euclideanModulo(u, 1);
  curve.getPointAt(phase, position);
  curve.getTangentAt(phase, forward);
  const banking = .14 * Math.sin(phase * Math.PI * 6) * THREE.MathUtils.smoothstep(Math.min(phase, 1 - phase), .007, .085);
  side.set(-forward.z, 0, forward.x).normalize().multiplyScalar(Math.cos(banking));
  side.y = Math.sin(banking);
}

const samples = Array.from({ length: SEGMENTS + 1 }, (_, index) => {
  const center = new THREE.Vector3(), tangent = new THREE.Vector3(), side = new THREE.Vector3();
  roadFrame(index / SEGMENTS, center, tangent, side);
  return { center, side };
});

function ribbonGeometry(left, right, height, frames = samples) {
  const positions = [], texcoords = [], indices = [];
  for (const [i, frame] of frames.entries()) {
    for (const lane of [left, right]) {
      const p = frame.center.clone().addScaledVector(frame.side, lane);
      positions.push(p.x, p.y + height, p.z);
      texcoords.push(lane === left ? 0 : 1, i / (frames.length - 1));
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

function assembleKart(s) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.name = 'Player kart';
  root.add(chassis);
  s.group.add(root);
  const trim = '#ffe9b4', blue = '#2a4576', red = '#e63a4c';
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
  emblem(s, chassis, 'M', red, 0, .495, .908, .259);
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
  return { root, tyres, wheel };
}

function driveSurface(s) {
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
  const half = WIDTH / 2;
  const road = s.mesh(ribbonGeometry(-half, half, .005), surface, 0, 0, 0, 1, 1, 1);
  road.name = 'Rainbow Road surface';
  road.castShadow = false;
  road.receiveShadow = false;
  const bed = s.mesh(ribbonGeometry(-half - .29, half + .29, -.14), s.paint('#443a83'), 0, 0, 0, 1, 1, 1);
  bed.material.side = THREE.DoubleSide;
  bed.castShadow = false;
  for (const sign of [-1, 1]) {
    const edge = s.mesh(ribbonGeometry(sign * half - .084, sign * half + .084, .13),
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
      ribbonGeometry(sign * (half + .11), sign * (half + .24), .022),
      borderGlow, 0, 0, 0, 1, 1, 1
    );
    strip.name = 'Rainbow Road flush edge light';
    strip.castShadow = false;
    strip.receiveShadow = false;
  }
  for (const pad of padAt) {
    const frames = samples.slice(Math.round(pad * SEGMENTS) - 2, Math.round(pad * SEGMENTS) + 3);
    const strip = s.mesh(ribbonGeometry(-2.2, 2.2, .031, frames), s.paint('#ff93e9', true), 0, 0, 0, 1, 1, 1);
    strip.material.side = THREE.DoubleSide;
    strip.castShadow = false;
  }
  s.effects.push(t => { uniforms.time.value = t; });
}

export function drivingKey(code) {
  return DRIVING_KEYS.has(code);
}

export function buildRainbowTrack(ctx) {
  const { s } = ctx;
  driveSurface(s);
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
  const kart = assembleKart(s);
  ctx.kart = createKartDrive(kart);
  ctx.features.push({ x: START[0], z: START[2], label: '레인보우 로드 출발대', color: '#f7d381' });
}

function createKartDrive(kart) {
  const position = new THREE.Vector3(), heading = new THREE.Vector3(), side = new THREE.Vector3();
  const facing = new THREE.Vector3(), front = new THREE.Vector3();
  const cameraAt = new THREE.Vector3(), cameraGoal = new THREE.Vector3(), cameraLook = new THREE.Vector3();
  let distance = 0, lateral = 0, speed = 0, steering = 0, lap = 0, lapClock = 0, boost = 0;
  let driver = null;

  function place() {
    roadFrame(distance / TRACK_LENGTH, position, heading, side);
    position.addScaledVector(side, lateral);
    facing.copy(heading).addScaledVector(side, steering * .43).normalize();
    kart.root.position.copy(position);
    const yaw = Math.atan2(facing.x, facing.z);
    kart.root.rotation.set(-Math.asin(facing.y), yaw, -side.y * .72, 'YXZ');
    if (driver) {
      driver.pos.copy(position);
      driver.pos.y += .368;
      driver.obj.rotation.y = yaw;
    }
  }

  function start(player) {
    driver = player;
    lapClock = 0;
    place();
    cameraAt.copy(position).addScaledVector(facing, -5.05);
    cameraAt.y += 2.66;
    cameraLook.copy(position).addScaledVector(heading, 4.1);
    cameraLook.y += .93;
  }

  function stop() {
    const player = driver;
    driver = null;
    distance = lateral = speed = steering = lap = lapClock = boost = 0;
    for (const tyre of kart.tyres) {
      tyre.axle.rotation.y = 0;
      tyre.spin.rotation.x = 0;
    }
    kart.wheel.rotation.z = 0;
    place();
    if (player) player.pos.set(...EXIT);
  }

  function update(dt, keys) {
    const has = (...codes) => codes.some(code => keys?.has(code));
    const throttle = Number(has('KeyW', 'ArrowUp')) - Number(has('KeyS', 'ArrowDown'));
    const turn = Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft'));
    boost = Math.max(0, boost - dt);
    const brake = has('Space');
    const goal = brake ? 0 : throttle * (throttle < 0 ? 4.4 : boost > 0 ? 22 : 15.6);
    speed = THREE.MathUtils.damp(speed, goal, brake ? 9 : throttle ? 1.85 : 2.4, dt);
    if (Math.abs(speed) < .015) speed = 0;
    steering = THREE.MathUtils.damp(steering, turn, 11, dt);
    lateral += steering * speed * .37 * dt;
    const laneLimit = WIDTH / 2 - .81;
    if (Math.abs(lateral) > laneLimit) {
      lateral = THREE.MathUtils.clamp(lateral, -laneLimit, laneLimit);
      speed *= Math.exp(-2.7 * dt);
    }
    const before = distance;
    distance += speed * dt;
    lapClock += dt;
    for (const pad of padAt) {
      const previous = Math.floor(before / TRACK_LENGTH - pad);
      const current = Math.floor(distance / TRACK_LENGTH - pad);
      if (current > previous && Math.abs(lateral) < 2.12) {
        boost = .87;
        speed = Math.max(speed, 17.2);
      }
    }
    let completed = null;
    if (distance >= (lap + 1) * TRACK_LENGTH) {
      lap++;
      completed = lapClock;
      lapClock = 0;
    }
    place();
    for (const { axle, spin, front } of kart.tyres) {
      axle.rotation.y = front ? -steering * .36 : 0;
      spin.rotation.x += speed * dt / .24;
    }
    kart.wheel.rotation.z = -steering * .45;
    front.copy(heading).setY(0).normalize();
    cameraGoal.copy(position).addScaledVector(front, -5.15 - Math.max(0, speed) * .073);
    cameraGoal.y += 2.62;
    cameraAt.lerp(cameraGoal, 1 - Math.exp(-6.8 * dt));
    cameraGoal.copy(position).addScaledVector(heading, 4.0 + Math.max(0, speed) * .13);
    cameraGoal.y += .88;
    cameraLook.lerp(cameraGoal, 1 - Math.exp(-7.2 * dt));
    return completed;
  }

  place();
  return {
    start, stop, update,
    launch: START,
    mapPoints: samples.filter((_, i) => i % 5 === 0).map(({ center }) => [center.x, center.z]),
    get driving() { return driver !== null; },
    get speed() { return speed; },
    get lap() { return lap; },
    get boost() { return boost > 0; },
    get lapClock() { return lapClock; },
    poseCamera(camera) {
      camera.position.copy(cameraAt);
      camera.lookAt(cameraLook);
      camera.updateMatrixWorld();
    },
  };
}

export function createKartHud() {
  const panel = document.createElement('section');
  panel.className = 'kart-hud';
  panel.hidden = true;
  panel.setAttribute('aria-label', '카트 주행 정보');
  const stats = document.createElement('strong'), controls = document.createElement('span');
  controls.textContent = 'WASD 또는 방향키 · Space 브레이크 · E 하차';
  panel.append(stats, controls);
  document.body.append(panel);
  return {
    show(drive, best) {
      panel.hidden = false;
      const time = drive.lapClock.toFixed(1);
      const record = best === null ? '' : ' · 최고 ' + best.toFixed(1) + '초';
      const next = (drive.boost ? '부스트 · ' : '') + Math.abs(drive.speed * 3.6).toFixed(0) + ' km/h · ' + (drive.lap + 1) + '랩 ' + time + '초' + record;
      if (stats.textContent !== next) stats.textContent = next;
    },
    hide() { panel.hidden = true; },
  };
}
