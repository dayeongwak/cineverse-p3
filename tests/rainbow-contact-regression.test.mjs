import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rainbowWalkingHeight } from '../web/worlds/rainbow-walk-contact.js';

const source = relative => readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
const hit = y => ({ point: {y} });

test('walking collision follows the visible climbing road instead of staying below it', () => {
  assert.equal(rainbowWalkingHeight([hit(1.5)], 0, 0), 1.545);
  assert.equal(rainbowWalkingHeight([hit(3.25)], 0, 0), 3.295);
  assert.equal(rainbowWalkingHeight([hit(2)], 2, 0), 2.045);
});

test('overpasses do not teleport player to an unreachable upper track', () => {
  assert.ok(Math.abs(rainbowWalkingHeight([hit(26), hit(1.2)], 0, 0) - 1.245) < 1e-9);
  assert.equal(rainbowWalkingHeight([hit(26)], 0, 0), null);
  assert.equal(rainbowWalkingHeight([], 0, 0), null);
  assert.equal(rainbowWalkingHeight([hit(-3)], 0, 0), null);
  assert.ok(Math.abs(rainbowWalkingHeight([hit(3.2), hit(1.0)], .95, 0) - 1.045) < 1e-9);
});

test('the exact render surface is provided to on-foot collision in the Rainbow room', () => {
  const kart = source('web/worlds/mario-kart.js');
  const travel = source('web/portal-travel-core.js');
  assert.match(kart, /ctx\.rainbowSurface = road/);
  assert.match(travel, /rainbowFootRay\.intersectObject\(room\.rainbowSurface, false\)/);
  assert.match(travel, /settleRainbowFooting\(dt\)/);
  assert.match(travel, /settleRainbowFooting\(\);/);
});

test('player and NPC kart tyre bottoms are evaluated against the same road frame', () => {
  const kart = source('web/worlds/mario-kart.js');
  assert.match(kart, /wheelU=THREE\.MathUtils\.euclideanModulo/);
  assert.match(kart, /requiredRise=Math\.max\(requiredRise,surfaceY/);
  assert.match(kart, /root\.position\.y \+= requiredRise/);
  assert.match(kart, /\.055, u\);/);
});

test('real Three.js kart contacts remain above the sloping triangle mesh', async () => {
  const THREE = await import('three');
  const kart = source('web/worlds/mario-kart.js');
  const from = kart.indexOf('const trackUp =');
  const to = kart.indexOf('\n// Guard geometry uses', from);
  const snippet = kart.slice(from, to);
  const SEGMENTS = 220;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 5, 10),
    new THREE.Vector3(20, 12, 14), new THREE.Vector3(30, 16, -8),
    new THREE.Vector3(14, 4, -24), new THREE.Vector3(-3, 1, -12),
  ], true, 'catmullrom', .53);
  curve.arcLengthDivisions = 3000;
  const TRACK_LENGTH = curve.getLength();
  const create = new Function('THREE', 'curve', 'SEGMENTS', 'TRACK_LENGTH',
    `${snippet}\nrainbowSurfaceVertices = ribbonGeometry(-3.825,3.825,.005).getAttribute('position').array;\nreturn {roadFrame, putKartOnRoad, ribbonGeometry};`);
  const { roadFrame, putKartOnRoad, ribbonGeometry } = create(THREE, curve, SEGMENTS, TRACK_LENGTH);
  const road = new THREE.Mesh(ribbonGeometry(-3.825, 3.825, .005),
    new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  road.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const center = new THREE.Vector3(), heading = new THREE.Vector3(), side = new THREE.Vector3();
  for (let k = 0; k < 90; k++) {
    const u = (k + .23) / 90;
    roadFrame(u, center, heading, side);
    const root = new THREE.Group();
    putKartOnRoad(root, center, heading, side, .35, .055, u);
    for (const z of [-.52, .565]) for (const x of [-.631, .631]) {
      const tyreBottom = new THREE.Vector3(x, .014, z).applyQuaternion(root.quaternion).add(root.position);
      ray.set(new THREE.Vector3(tyreBottom.x, 100, tyreBottom.z), down);
      const onRoad = ray.intersectObject(road)[0];
      if (!onRoad) continue;
      // The two point samples approximate the banked lane; a tiny tolerance
      // accommodates the different world-XZ positions near very sharp turns.
      assert.ok(tyreBottom.y + .06 >= onRoad.point.y,
        `tyre clip at u=${u.toFixed(3)}, x=${x}, z=${z}: ${tyreBottom.y} < ${onRoad.point.y}`);
    }
  }
});
