import * as THREE from 'three';

// King's Cross is laid out with the railway travelling north/south (Z).
// A separate horizontal Hogwarts Express platform keeps the existing boarding
// controller's two door positions exactly as they were.
export const KINGS_CROSS_TRACKS = Object.freeze([
  -34.2, -26.6, -19.0, -11.4, -3.8,
  3.8, 11.4, 19.0, 26.6, 34.2,
]);
export const NINE_THREE_QUARTERS = Object.freeze({ x: 30.4, side: 'N' });
export const PLATFORM_NINE_SIGN_X = 28.8;
export const PLATFORM_TEN_SIGN_X = 32.0;
export const STATION_RAIL_OPENINGS = Object.freeze(
  KINGS_CROSS_TRACKS.map(x => Object.freeze({ offset: x, width: 3.75 })),
);

const P = {
  iron: '#30343b', rail: '#aeb8ba', sleepers: '#806450',
  ballast: '#5b5754', cream: '#d6c9b5', edge: '#e1c27f',
  brick: '#8a645b', crimson: '#862e39', brass: '#caa56e',
};

function cube(s, color, x, y, z, w, h, d, parent = s.group) {
  const obj = s.box(color, x, y, z, w, h, d, parent);
  obj.castShadow = false;
  return obj;
}
function batch(s, parent, color, size, positions) {
  if (!positions.length) return;
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(...size), s.paint(color), positions.length,
  );
  const tmp = new THREE.Object3D();
  positions.forEach(([x, y, z], i) => {
    tmp.position.set(x, y, z);
    tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

// Rails top out at y=.16. Raised platform decks top out at y=.42.
// These are visual step changes: the legacy 2-D walking plane remains y=0.
export function railwayTrack(s, x, z, length, alongZ = true) {
  const root = new THREE.Group();
  root.name = 'Railway track · recessed ballast sleepers and rails';
  root.position.set(x, 0, z);
  root.rotation.y = alongZ ? -Math.PI / 2 : 0;
  s.group.add(root);
  cube(s, '#514b4b', 0, -.045, 0, length, .12, 3.23, root);
  cube(s, P.ballast, 0, .024, 0, length, .04, 3.10, root);
  const sleepers = [];
  for (let offset = -length / 2 + .35; offset <= length / 2 - .3; offset += .62) {
    sleepers.push([offset, .068, 0]);
  }
  batch(s, root, P.sleepers, [.32, .105, 2.65], sleepers);
  for (const side of [-1, 1]) {
    cube(s, P.rail, 0, .138, side * .91, length, .09, .105, root);
    cube(s, '#e4d9c4', 0, .185, side * .91, length, .025, .108, root);
  }
  return root;
}

function platform(s, x, z, width, depth, edges = []) {
  const root = new THREE.Group();
  root.name = 'Raised station platform';
  s.group.add(root);
  cube(s, '#a89885', x, .14, z, width, .37, depth, root);
  cube(s, '#d4c4af', x, .339, z, width, .16, depth, root);
  for (const sign of edges) {
    const edge = x + sign * width / 2;
    cube(s, '#f0dcaf', edge, .424, z, .19, .065, depth, root);
    cube(s, '#bea36b', edge - sign * .20, .430, z, .045, .027, depth, root);
  }
  return root;
}

function wheel(s, parent, x, z, radius, y = .59) {
  for (const side of [-1, 1]) {
    const zz = z + side * 1.075;
    const disk = s.mesh(new THREE.CylinderGeometry(radius, radius, .16, 22),
      s.paint(P.iron), x, y, zz, 1, 1, 1, parent);
    disk.rotation.x = Math.PI / 2;
    const rim = s.mesh(new THREE.TorusGeometry(radius * .78, .042, 8, 26),
      s.paint(P.brass), x, y, zz + side * .092, 1, 1, 1, parent);
    rim.castShadow = false;
  }
}
function boiler(s, parent, x, y, r, len, color) {
  const cylinder = s.mesh(new THREE.CylinderGeometry(r, r, len, 30),
    s.paint(color), x, y, 0, 1, 1, 1, parent);
  cylinder.rotation.z = Math.PI / 2;
  return cylinder;
}
function engine(s, parent, offset, color) {
  const root = new THREE.Group();
  root.name = 'Detailed steam locomotive';
  root.position.x = offset;
  parent.add(root);
  boiler(s, root, -.65, 1.78, .84, 4.18, color);
  for (const x of [-2.45, -1.25, -.25, 1.07]) {
    const ring = s.mesh(new THREE.TorusGeometry(.85, .035, 8, 30),
      s.paint(P.brass), x, 1.78, 0, 1, 1, 1, root);
    ring.rotation.y = Math.PI / 2;
    ring.castShadow = false;
  }
  boiler(s, root, -2.91, 1.78, .88, .44, P.iron);
  boiler(s, root, -3.15, 1.78, .55, .06, P.brass);
  s.glow('#f4dfa3', -3.23, 1.8, 0, .19, root);
  cube(s, '#3f363c', 2.02, 1.99, 0, 1.57, 2.18, 2.18, root);
  cube(s, color, 2.0, 1.07, 0, 1.72, .66, 2.24, root);
  cube(s, '#303239', 2.0, 3.21, 0, 1.98, .2, 2.5, root);
  for (const side of [-1, 1]) {
    cube(s, P.brass, 2.04, 2.35, side * 1.10, .9, .77, .07, root);
    cube(s, '#a2c3ce', 2.04, 2.35, side * 1.155, .72, .62, .02, root);
  }
  s.column(P.iron, -1.78, 3.22, 0, .25, 1.35, root);
  s.cone('#4a4143', -1.78, 4.01, 0, .39, .3, root);
  s.column('#bca477', .42, 2.89, 0, .14, .31, root);
  cube(s, P.iron, -.15, .44, 0, 5.58, .30, 2.22, root);
  for (const at of [-1.9, -.7, .55, 1.55]) wheel(s, root, at, 0, .48);
  for (const side of [-1, 1]) {
    cube(s, '#c7ac84', -.2, .67, side * 1.20, 3.66, .06, .075, root);
  }
  const puffs = [];
  for (let i = 0; i < 5; i++) {
    const puff = s.ball('#d8dad8', -1.78, 4.0, 0, .22, .13, .22, root);
    puff.castShadow = false;
    puff.material = new THREE.MeshBasicMaterial({ color: '#d7dce0', transparent: true,
      opacity: .26, depthWrite: false });
    puffs.push(puff);
  }
  s.effects.push(time => puffs.forEach((p, i) => {
    const t = (time * .20 + i / puffs.length) % 1;
    p.position.set(-1.78 + t * .38, 4.0 + t * 2.5, Math.sin(time + i) * .20);
    p.scale.setScalar(.16 + t * .7);
    p.material.opacity = .26 * (1 - t);
  }));
  return root;
}
function tender(s, parent, offset, color) {
  const root = new THREE.Group();
  root.name = 'Train tender · coal wagon';
  root.position.x = offset;
  parent.add(root);
  cube(s, P.iron, 0, .49, 0, 2.55, .30, 2.22, root);
  cube(s, color, 0, 1.44, 0, 2.75, 1.59, 2.28, root);
  cube(s, '#312f35', 0, 2.33, 0, 2.60, .18, 2.15, root);
  for (let i = 0; i < 12; i++) s.ball('#292b30', -.94 + (i % 6) * .37,
    2.45 + .08 * (i % 3), i < 6 ? -.41 : .43, .20, .13, .18, root);
  for (const x of [-.76, .76]) wheel(s, root, x, 0, .31, .41);
  return root;
}
function coach(s, parent, offset, color, length = 6.35) {
  const root = new THREE.Group();
  root.name = 'Train carriage · passenger coach';
  root.position.x = offset;
  parent.add(root);
  cube(s, P.iron, 0, .47, 0, length - .2, .28, 2.25, root);
  cube(s, color, 0, 1.82, 0, length, 2.49, 2.28, root);
  cube(s, '#31333a', 0, 3.19, 0, length + .14, .23, 2.48, root);
  for (const side of [-1, 1]) {
    cube(s, P.brass, 0, 1.03, side * 1.16, length - .1, .05, .055, root);
    cube(s, '#cbb993', 0, 2.94, side * 1.17, length - .1, .055, .055, root);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 1.1;
      cube(s, '#c9b596', x, 2.22, side * 1.16, .81, .82, .055, root);
      const glass = cube(s, '#8fb5ca', x, 2.22, side * 1.20, .72, .71, .018, root);
      glass.material = new THREE.MeshPhysicalMaterial({ color: '#a7cad8',
        metalness: .08, roughness: .2, transparent: true, opacity: .84, depthWrite: false });
    }
    cube(s, P.iron, 0, 1.83, side * 1.193, .05, 2.48, .025, root);
  }
  for (const x of [-length * .31, length * .31]) wheel(s, root, x, 0, .32, .42);
  return root;
}
function connector(s, parent, from, to) {
  const d = to - from;
  if (d <= .005) return;
  const link = cube(s, '#38383c', (from + to) / 2, 1.58, 0, d + .03, 1.36, 1.96, parent);
  link.name = 'Articulated bellows connection';
  for (const side of [-1, 1]) {
    cube(s, '#93857b', (from + to) / 2, 1.62, side * .98, d + .01, .09, .045, parent);
  }
  cube(s, P.iron, (from + to) / 2, .46, 0, d + .05, .20, .3, parent);
}
export function fullStationTrain(s, trackX, options = {}) {
  const root = new THREE.Group();
  root.name = 'Full station train';
  root.position.set(trackX, 0, 0);
  root.rotation.y = -Math.PI / 2;
  s.group.add(root);
  const engineX = -14.15;
  engine(s, root, engineX, options.color ?? P.crimson);
  // Engine ends at -11.2, tender starts at -10.99
  connector(s, root, -11.15, -10.99);
  tender(s, root, -9.61, options.color ?? P.crimson);
  const first = -5.02;
  connector(s, root, -8.23, first - 6.35 / 2);
  coach(s, root, first, options.coach ?? '#6d7884');
  const next = 1.55;
  connector(s, root, first + 6.35 / 2, next - 6.35 / 2);
  coach(s, root, next, options.coach ?? '#6d7884');
  const rear = 8.12;
  connector(s, root, next + 6.35 / 2, rear - 6.35 / 2);
  coach(s, root, rear, options.coach ?? '#6d7884');
  const end = 14.28;
  connector(s, root, rear + 6.35 / 2, end - 5.7 / 2);
  coach(s, root, end, options.coach ?? '#6d7884', 5.7);

  // The assembled locomotive + tender + four coaches used to be visual meshes
  // only, so the ground-plane player could walk straight through them.
  // Local train X becomes world Z after the -90 degree rotation. Its visible
  // silhouette spans about z=-17.4..17.1 and x=trackX +/- 1.3.
  // One continuous hull also closes tiny gaps between the coupled carriages.
  // It deliberately does NOT cover the 9¾ passage at x=30.4 between tracks.
  s.solid(trackX, -.13, 2.72, 34.9, 3.65);
  return root;
}

function canopy(s, width, depth) {
  const roof = new THREE.Group();
  roof.name = 'King’s Cross iron-and-glass train shed';
  s.group.add(roof);
  for (const z of [-20, -13, -6, 1, 8, 15, 20]) {
    for (const side of [-1, 1]) {
      const x = side * (width / 2 - 1.5);
      s.column('#4a4e54', x, 3.61, z, .13, 7.22, roof);
      const beam = cube(s, '#5d6065', x / 2, 7.06, z, Math.abs(x), .13, .12, roof);
      beam.rotation.z = side * -.08;
    }
    cube(s, '#59616d', 0, 7.68, z, width - 3.1, .13, .16, roof);
  }
  const glazing = new THREE.MeshPhysicalMaterial({ color: '#aec1cb', transparent: true,
    opacity: .19, roughness: .23, metalness: .08, depthWrite: false });
  for (let x = -width / 2 + 3; x < width / 2 - 2; x += 3.8) {
    const pane = s.mesh(new THREE.PlaneGeometry(3.54, depth - 2.2), glazing,
      x, 7.75, 0, 1, 1, 1, roof);
    pane.rotation.x = -Math.PI / 2;
    pane.castShadow = false;
  }
  return roof;
}
function stationSign(s, x, z, text, width = 2.3) {
  const root = new THREE.Group();
  root.name = `Platform pillar ${text}`;
  s.group.add(root);
  cube(s, P.brick, x, 2.65, z, 1.60, 5.30, 1.60, root);
  cube(s, P.cream, x, 5.32, z, 1.89, .25, 1.89, root);
  cube(s, '#292c34', x, 4.29, z + 1.23, width + .55, .88, .13, root);
  s.label(text, x, 4.30, z + 1.50, width, '#fff3d5', root);
  return root;
}
function portalPillar(ctx, gate, inside = false) {
  const { s } = ctx;
  // King's Cross must NOT advertise a separate 9¾ platform: the passage is
  // an ordinary-looking brick support BETWEEN the existing 9 and 10 signs.
  // The underlying magic gate is intentionally left untouched and collidable
  // only through the normal scene boundary, so walking into it still works.
  const x = gate.x;
  const z = gate.z + (inside ? -.62 : .62);
  const root = new THREE.Group();
  root.name = inside
    ? 'Platform 9¾ pass-through brick pillar'
    : 'Unmarked brick barrier between platforms 9 and 10';
  s.group.add(root);
  cube(s, P.brick, x, 2.65, z, 1.60, 5.30, 1.60, root);
  cube(s, P.cream, x, 5.32, z, 1.89, .25, 1.89, root);

  // Only AFTER crossing into the magical platform do visible 9¾ signs appear.
  if (inside) {
    const faceZ = z - .84;
    cube(s, '#292b30', x, 3.75, faceZ, 3.05, .94, .11, root);
    const label = s.label('9¾', x, 3.76, faceZ - .18, 2.55, '#ffe1a0', root);
    label.name = '9¾ brick pillar marker';
    ctx.features.push({ label: '9¾ 승강장 출입구', x,
      z: z - 1.0, color: '#ffe2a0' });
  }
  return root;
}

export function buildKingsCrossRailway(ctx) {
  const { s, area } = ctx;
  if (s.group.userData.railwayRebuilt) return;
  s.group.userData.railwayRebuilt = true;
  // Ten authentic rail lanes, nine central islands plus two outer edges.
  for (const x of KINGS_CROSS_TRACKS) railwayTrack(s, x, 0, area.depth + 15);
  for (let i = 0; i < KINGS_CROSS_TRACKS.length - 1; i++) {
    const x = (KINGS_CROSS_TRACKS[i] + KINGS_CROSS_TRACKS[i + 1]) / 2;
    platform(s, x, 0, 3.92, area.depth - 1.4, [-1, 1]);
  }
  platform(s, -41.0, 0, 4.15, area.depth - 1.4, [1]);
  platform(s, 41.0, 0, 4.15, area.depth - 1.4, [-1]);
  fullStationTrain(s, KINGS_CROSS_TRACKS[8], { color: P.crimson, coach: '#6c7683' });
  fullStationTrain(s, KINGS_CROSS_TRACKS[9], { color: '#575f66', coach: '#6a746c' });
  canopy(s, area.width, area.depth);
  for (let i = 0; i < 8; i++) {
    const x = i === 0 ? -41 : (KINGS_CROSS_TRACKS[i - 1] + KINGS_CROSS_TRACKS[i]) / 2;
    stationSign(s, x, -15.0, String(i + 1));
  }
  // In the film/book logic, platforms 9 and 10 sit on either side of a
  // perfectly ordinary brick barrier. That central barrier is the hidden
  // entrance to platform 9¾, so the visible station should only show 9 and 10.
  stationSign(s, PLATFORM_NINE_SIGN_X, -15.0, '9', 1.9);
  stationSign(s, PLATFORM_TEN_SIGN_X, -15.0, '10', 1.9);
  const gate = area.gates.find(g => g.target === 'platform' && g.effect === 'magic');
  if (gate) portalPillar(ctx, gate);
  ctx.features.push({ label: '1–10번 승강장 · 9번과 10번 사이 비밀 통로', x: 0, z: -13.5,
    color: '#eacda3' });
}

export function buildMagicPlatformRailway(ctx) {
  const { s, area } = ctx;
  if (s.group.userData.railwayRebuilt) return;
  s.group.userData.railwayRebuilt = true;
  railwayTrack(s, 0, -5.2, area.width + 7.5, false);
  const deck = new THREE.Group();
  deck.name = 'Platform 9¾ raised boarding deck';
  s.group.add(deck);
  cube(s, '#b9a38c', 0, .13, 5.77, area.width - .75, .36, 13.7, deck);
  cube(s, '#d7c6ac', 0, .335, 5.77, area.width - .75, .10, 13.7, deck);
  cube(s, '#f0dfa9', 0, .42, -1.07, area.width - .75, .055, .16, deck);
  canopy(s, area.width, area.depth);
  const train = new THREE.Group();
  train.name = 'Hogwarts Express · locomotive tender and connected carriages';
  train.position.z = -5.2;
  s.group.add(train);
  engine(s, train, -11.45, P.crimson);
  tender(s, train, -6.45, P.crimson);
  // Preserve the *animated*, interactive coaches at x = -0.7 and 5.35.
  connector(s, train, -5.07, -3.70);
  connector(s, train, 8.24, 8.70);
  coach(s, train, 11.30, P.crimson, 5.2);

  // The interactive coaches at x=-0.70 / 5.35 get collision boxes from
  // createTrainBoards(). These *other* visible train parts had none.
  // Protect the steam engine, coal tender, bellows and final carriage,
  // leaving the front side of the two E-boarding doors unobstructed.
  const staticTrainHulls = [
    [-11.62, 6.26, 2.64], // locomotive, including the driving cab
    [-6.45, 2.78, 2.53],  // coal tender
    [-4.385, 1.43, 2.06], // bellows to first boardable coach
    [8.47, .56, 2.06],    // bellows from second boardable coach
    [11.30, 5.24, 2.54],  // unboardable rear carriage
  ];
  for (const [x, width, depth] of staticTrainHulls) {
    s.solid(x, -5.2, width, depth, 3.7);
  }

  stationSign(s, -11.0, 8.7, '9¾', 2.6);
  stationSign(s, 11.1, 8.7, '9¾', 2.6);
  const entry = area.gates.find(g => g.target === 'kingsCross' && g.effect === 'magic');
  if (entry) portalPillar(ctx, entry, true);
  ctx.features.push({ label: '호그와트 급행열차 · 객차 탑승', x: .2, z: -1.6,
    color: '#ffdfa8' });
}
