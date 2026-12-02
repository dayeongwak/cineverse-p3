import * as THREE from 'three';

// Player-only, original procedural character art. These meshes are attached
// to the existing joints; nothing in this module changes gameplay/collisions.
const sphere = new THREE.SphereGeometry(1, 24, 16);
const collarTube = new THREE.TorusGeometry(1, .045, 8, 32);

const tint = (color, mix, amount) => new THREE.Color(color).lerp(new THREE.Color(mix), amount);
const mat = (color, type = 'cloth') => {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0,
    roughness: type === 'hair' ? .49 : type === 'pearl' ? .27 : .78,
    sheen: type === 'pearl' ? .08 : .28,
    sheenColor: new THREE.Color('#fff4e6'),
    clearcoat: type === 'hair' ? .18 : type === 'pearl' ? .44 : .06,
  });
  return material;
};

function attach(parent, geometry, material, name, position = null, scale = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position) mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// A continuous, tapered surface; unlike loose ellipsoids the sleeve/trouser
// has no round caps or visible seams halfway down the limb.
function taperedPath(points, radiusX, radiusZ, parent, material, name, segments = 16) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const rings = 16;
  const vertices = [];
  const indices = [];
  const uvs = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = curve.getPoint(t);
    // Soft shoulder/hip start, gentle wrist/ankle taper.
    const rx = THREE.MathUtils.lerp(radiusX[0], radiusX[1], t) * (1 + .045 * Math.sin(Math.PI * t));
    const rz = THREE.MathUtils.lerp(radiusZ[0], radiusZ[1], t) * (1 + .045 * Math.sin(Math.PI * t));
    for (let j = 0; j <= segments; j++) {
      const angle = j / segments * Math.PI * 2;
      vertices.push(center.x + rx * Math.cos(angle), center.y, center.z + rz * Math.sin(angle));
      uvs.push(j / segments, t);
      if (i < rings && j < segments) {
        const a = i * (segments + 1) + j;
        indices.push(a, a + 1, a + segments + 1, a + 1, a + segments + 2, a + segments + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = attach(parent, geo, material, name);
  mesh.userData.avatarOwnedGeometry = true;
  return mesh;
}

function flowingStrand(parent, color, name, coords, radii = [.06, .017]) {
  const curve = new THREE.CatmullRomCurve3(coords.map(p => new THREE.Vector3(...p)));
  const rings = 20;
  const sides = 9;
  const frames = curve.computeFrenetFrames(rings, false);
  const pos = [], uv = [], ix = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const p = curve.getPoint(t);
    const radius = THREE.MathUtils.lerp(radii[0], radii[1], t) * (.76 + .24 * Math.sin(Math.PI * t));
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2;
      const offset = frames.normals[i].clone().multiplyScalar(Math.cos(a) * radius)
        .addScaledVector(frames.binormals[i], Math.sin(a) * radius);
      pos.push(p.x + offset.x, p.y + offset.y, p.z + offset.z);
      uv.push(j / sides, t);
      if (i < rings && j < sides) {
        const k = i * (sides + 1) + j;
        ix.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  const mesh = attach(parent, g, mat(color, 'hair'), name);
  mesh.userData.avatarOwnedGeometry = true;
  return mesh;
}

export function playerBottomColor(scope, outfitColor, style = null) {
  const anchors = {
    lobby: '#725b73',
    wizard: '#646573',
    spirit: '#72534f',
    emotion: '#5e5fa1',
    mario: '#426aa9',
    frozen: '#2c405c',
  };
  const mix = anchors[scope] ?? '#40465d';
  const amount = style?.outfit === 'casual' ? 0.72 : (scope === 'wizard' || scope === 'frozen' ? 0.78 : 0.65);
  return '#' + tint(outfitColor, mix, amount).getHexString();
}

export function makePlayerSleeve(shoulder, outfitColor, side, surface) {
  const sleeve = taperedPath([
    [0, .085, 0], [side * .016, -.18, 0], [side * .032, -.40, .003], [side * .035, -.53, .014],
  ], [.117, .071], [.125, .072], shoulder, surface(outfitColor), 'Seamless tapered sleeve');
  const cuffColor = '#' + tint(outfitColor, '#fff6ef', .20).getHexString();
  attach(shoulder, sphere, surface(cuffColor), 'Player sleeve cuff', [side * .035, -.46, .020], [.074, .026, .070]);
  sleeve.userData.playerPart = 'sleeve';
  return sleeve;
}

export function makePlayerTrouser(leg, trouserColor, surface) {
  const mesh = taperedPath([
    [0, .085, 0], [0, -.13, 0], [.008, -.34, -.007], [.004, -.62, .007],
  ], [.125, .076], [.137, .074], leg, surface(trouserColor), 'Continuous tapered trouser');
  attach(leg, sphere, surface('#' + tint(trouserColor, '#d7dceb', .18).getHexString()), 'Player ankle cuff', [0, -.57, .02], [.082, .026, .074]);
  mesh.userData.playerPart = 'trouser';
  return mesh;
}

export function makePlayerShoe(leg, shoeColor) {
  const sole = tint(shoeColor, '#29293a', .30);
  const upper = mat(shoeColor, 'cloth');
  // The toe is one smooth shoe, not an exposed rectangular box.
  attach(leg, sphere, upper, 'Rounded player shoe', [0, -.663, .079], [.105, .086, .197]);
  attach(leg, sphere, mat(sole, 'cloth'), 'Shoe soft sole', [0, -.727, .084], [.108, .029, .202]);
}

function smallCurve(parent, name, points, color, radius = .009) {
  const g = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))),
    Math.max(8, points.length * 6), radius, 6, false);
  const obj = attach(parent, g, mat(color, 'pearl'), name);
  obj.userData.avatarOwnedGeometry = true;
  return obj;
}

export function stylePlayerCostume({ torso, style, scope, outfit, traits }) {
  const trim = scope === 'wizard' ? '#d8c49b'
    : scope === 'frozen' ? '#def2f5'
      : scope === 'mario' ? '#f6e6ae' : '#fff0e5';
  const chosen = style?.outfit === 'casual' ? tint(outfit, '#ffffff', .21).getStyle() : trim;
  const pearl = mat(chosen, 'pearl');
  // Rounded neckline follows the underlying tailored torso profile.
  smallCurve(torso, 'Tailored neckline', [
    [-.143, .615, .195], [-.097, .625, .226], [0, .592, .241],
    [.097, .625, .226], [.143, .615, .195],
  ], chosen, .014);
  smallCurve(torso, 'Front jacket piping', [
    [0, .567, .242], [0, .45, .259], [0, .29, .258], [0, .10, .245],
  ], tint(chosen, outfit, .34).getStyle(), .007);
  for (const y of [.41, .25, .10]) {
    attach(torso, sphere, pearl, 'Soft pearl button', [0, y, .264 - (y < .18 ? .013 : 0)], [.016, .017, .011]);
  }
  // A real floating garment edge breaks up the unified body's one-piece look.
  const waistBand = attach(torso, new THREE.TorusGeometry(.305, .016, 9, 32),
    mat(tint(outfit, '#242b3d', .37), 'cloth'), 'Separate jacket waist band', [0, -.095, 0], [1, .84, 1]);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.userData.avatarOwnedGeometry = true;
  smallCurve(torso, 'Tailored waist seam', [
    [-.17, -.05, .16], [-.10, -.025, .20], [0, -.015, .215], [.10, -.025, .20], [.17, -.05, .16],
  ], tint(outfit, '#fff1e4', .18).getStyle(), .010);
  smallCurve(torso, 'Tailored hem seam', [
    [-.13, -.22, .14], [-.08, -.24, .16], [0, -.25, .17], [.08, -.24, .16], [.13, -.22, .14],
  ], tint(outfit, '#2f2634', .22).getStyle(), .011);
  if (style?.outfit === 'casual') {
    // Thin curved cardigan borders rather than two thick rectangular panels.
    for (const side of [-1, 1]) {
      smallCurve(torso, 'Cardigan curved hem', [
        [side*.10, .47, .235], [side*.128, .27, .230], [side*.145, .07, .215],
        [side*.13, -.15, .182], [side*.10, -.28, .137],
      ], chosen, .012);
    }
  } else if (scope === 'lobby') {
    // One tiny bow brooch: elegant, not a pile of floating geometric decorations.
    const bowColor = tint(outfit, '#f9e0d8', .58);
    const bow = mat(bowColor, 'cloth');
    const a = attach(torso, sphere, bow, 'Small fabric bow left', [-.12, .32, .253], [.048, .026, .012]);
    const b = attach(torso, sphere, bow, 'Small fabric bow right', [-.04, .32, .259], [.048, .026, .012]);
    a.rotation.z = -.27; b.rotation.z = .27;
    attach(torso, sphere, pearl, 'Bow center', [-.08, .32, .269], [.014, .015, .011]);
  } else if (scope === 'frozen') {
    // Subtle metallic snowflake, anchored to the chest seam.
    for (let i=0;i<6;i++) {
      const a = i*Math.PI/3;
      smallCurve(torso, 'Snowflake stitch', [
        [.135, .43, .248], [.135+Math.cos(a)*.033, .43+Math.sin(a)*.033, .251],
      ], chosen, .005);
    }
  }
  if (traits?.cloak) {
    // Back cloak is curved, tapered cloth rather than a stiff rectangular slab.
    const cape = new THREE.CylinderGeometry(.27, .43, .87, 24, 1, true,
      Math.PI * .20, Math.PI * 1.60);
    const capeMesh = attach(torso, cape, mat(tint(outfit,'#242338',.30)), 'Draped school cape',
      [0, -.105, -.108]);
    capeMesh.rotation.y = Math.PI;
    capeMesh.material.side = THREE.DoubleSide;
    capeMesh.userData.avatarOwnedGeometry = true;
  }
  if (traits?.scarf) {
    const fabric = mat(traits.scarf, 'cloth');
    const ring = attach(torso, collarTube, fabric, 'Soft knitted scarf collar', [0, .646, 0], [.148, .160, .204]);
    ring.rotation.x = Math.PI / 2;
    smallCurve(torso, 'Soft scarf end', [
      [.094, .605, .20], [.13, .47, .232], [.14, .33, .246], [.15, .23, .24],
    ], traits.scarf, .044);
  }
}

// A draped continuous back curtain replaces the old "separate noodles" look.
// All sections share edges, so no detached hair beads appear during head turns.
function sculptedHairCurtain(head, hairColor, width, depth, length, cut) {
  const lower = cut === 'bob' ? -.34 : cut === 'braid' ? -.24
    : cut === 'twin' ? -.14 : cut === 'long' ? -.63 : -.095;
  const upper = .24 + length * .20;
  const across = 30, rows = 18;
  const p = [], uv = [], indices = [];
  for (let y = 0; y <= rows; y++) {
    const t = y / rows;
    const yy = THREE.MathUtils.lerp(upper, lower, t);
    const sweep = .032 * Math.sin(Math.PI * t);
    for (let j = 0; j <= across; j++) {
      const q = j / across;
      const a = Math.PI * (.07 + q * .86);
      const radius = width * (1.075 + .025 * Math.sin(t * 5 + q * 9));
      const x = Math.cos(a) * radius;
      const z = -Math.sin(a) * depth * (.97 + t * .28) - .025 * t;
      p.push(x + sweep * (q - .5), yy + .015 * t * Math.sin(q * 9), z);
      uv.push(q, t);
      if (j < across && y < rows) {
        const a0 = y * (across + 1) + j;
        indices.push(a0, a0 + across + 1, a0 + 1,
          a0 + 1, a0 + across + 1, a0 + across + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = mat(hairColor, 'hair');
  material.side = THREE.DoubleSide;
  const curtain = attach(head, geometry, material, 'Continuous layered hairstyle curtain');
  curtain.userData.avatarOwnedGeometry = true;
  return curtain;
}

// Hair follows the actual head mesh. A common scalp cap is already present:
// these strands add silhouette and shine without replacing eyes or expressions.
export function stylePlayerHair({ head, style, hairColor, faceWidth, faceLength, faceDepth }) {
  const cut = style?.hair || 'short';
  const hair = new THREE.Color(hairColor);
  const sheen = tint(hair, '#f6d9c2', .16);
  const strand = (name, coords, radii) => flowingStrand(head, hair, name, coords, radii);
  const w = faceWidth, d = faceDepth, l = faceLength;
  sculptedHairCurtain(head, hair, w, d, l, cut);
  for (const side of [-1, 1]) {
    // Side fringe hugs the scalp and turns toward the cheek, leaving eyes clear.
    strand('Silky connected face-framing lock', [
      [side*w*.75, l*.79+.08, d*.48],
      [side*w*.94, l*.49+.07, d*.54],
      [side*w*.99, .075, d*.44],
      [side*w*.96, cut==='short' ? -.085 : -.14, d*.33],
    ], [.052, .022]);
    if (cut==='bob' || cut==='braid' || cut==='twin') {
      strand('Soft side hair curtain', [
        [side*w*.82, .25, -d*.36],
        [side*w*1.12, .055, -d*.54],
        [side*w*1.08, -.18, -d*.49],
        [side*w*.86, -.37, -d*.38],
      ], [.098, .054]);
    }
  }
  // Natural side-swept bangs are attached at the hairline, not hovering over eyes.
  for (let i=0;i<2;i++) {
    const x = -.075 + i*.11;
    strand('Soft feathered front fringe', [
      [x-.015, .08+l*.95, d*.27],
      [x+.018, .08+l*.83, d*.52],
      [x+.045, .08+l*.70, d*.62],
    ], [.024, .008]);
  }
  // Slim glint curves create a brushed-hair look, subtle enough for dark hair.
  for (const side of [-1, 1]) {
    flowingStrand(head, sheen, 'Hair highlight strand', [
      [side*w*.82, l*.81+.08, d*.49],
      [side*w*.98, .08+l*.40, d*.56],
      [side*w*.99, .045, d*.50],
    ], [.008, .003]);
  }
  const bunMaterial = mat(hair, 'hair');
  const makeBun = (name, xyz, sizes) => attach(head, sphere, bunMaterial, name, xyz, sizes);
  if (cut==='twin') {
    for (const side of [-1, 1]) {
      makeBun('Twin rounded hair bun', [side*w*1.06, .08+l*.74, -d*.32], [.145,.146,.139]);
      // Tiny satin bow ties, attached to each bun rather than detached pearls.
      const ribbon = mat(tint(hair,'#f3c5cf',.60),'cloth');
      const a=attach(head,sphere,ribbon,'Twin hair ribbon', [side*w*1.16,.08+l*.70,d*.05],[.057,.029,.025]);
      a.rotation.z=side*.42;
    }
  } else if (cut==='bun') {
    makeBun('Elegant low hair bun', [0, .115, -d*1.18], [.185,.170,.157]);
    strand('Hair twist flowing into bun', [[-.15,.285,-d*.6],[-.04,.22,-d*.91],[.05,.14,-d*1.26]], [.045,.018]);
  } else if (cut==='braid') {
    const back = -d*1.04;
    // One continuous braided silhouette with two intertwined embossed strands.
    for(let k=0;k<2;k++) {
      const phase=k*Math.PI;
      const pts=Array.from({length:9},(_,i)=>{
        const t=i/8;
        return [Math.cos(t*Math.PI*7+phase)*.053, .08-t*.51, back-t*.025];
      });
      strand('Woven continuous braid',pts,[.047,.019]);
    }
    attach(head,sphere,mat(tint(hair,'#e7bbad',.52),'cloth'),'Braid tie', [0,-.445,back-.012],[.06,.028,.058]);
  } else if(cut==='bob') {
    for(const side of [-1,1]) {
      strand('Soft bob curled end', [
        [side*w*1.02,-.18,-d*.40],[side*w*1.05,-.29,-d*.35],
        [side*w*.84,-.37,-d*.18],
      ], [.074,.042]);
    }
  } else if(cut==='long') {
    for(const side of [-1,1]) {
      strand('Long wavy face frame', [
        [side*w*.90,.24,-d*.22], [side*w*1.08,.04,-d*.30],
        [side*w*1.00,-.28,-d*.18], [side*w*.84,-.56,-d*.05],
      ], [.072,.028]);
      strand('Back long wave', [
        [side*w*.46,.16,-d*.62], [side*w*.58,-.10,-d*.72],
        [side*w*.42,-.40,-d*.56], [side*w*.30,-.66,-d*.42],
      ], [.095,.038]);
    }
  }
}
