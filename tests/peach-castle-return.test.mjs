import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PEACH_CASTLE } from '../web/worlds/peach-castle-entry.js';
import { safeRoomArrival, safeArrivalNearVisibleDoor, isArrivalClear } from '../web/worlds/navigation-safety.js';

const source = readFileSync(fileURLToPath(new URL('../web/portal-travel-core.js', import.meta.url)), 'utf8');
const plaza = { width: 42, depth: 36 };
const northGate = { x: 0, z: -18, dx: 0, dz: -1, floor: 0, floorY: 0 };
const door = { x: PEACH_CASTLE.doorX, z: PEACH_CASTLE.useZ };

test('visible entry and return spawn are colocated, not at the north map edge', () => {
  assert.ok(Math.abs((PEACH_CASTLE.rootZ + PEACH_CASTLE.porchLocalZ) - door.z) < 1.5);
  const gateSpawn = safeRoomArrival(plaza, [], northGate, .35);
  const doorSpawn = safeArrivalNearVisibleDoor(plaza, [], door, .35);
  assert.deepEqual([doorSpawn.x, doorSpawn.z], [door.x, door.z]);
  assert.ok(Math.abs(gateSpawn.z - door.z) > 10, 'old boundary arrival would appear behind castle');
  assert.equal(doorSpawn.safe, true);
});

test('visible doorway arrival respects colliders, and can move slightly aside', () => {
  const colliders = [
    { type: 'box', lo: [-.38, door.z-.3], hi: [.38, door.z+.3] },
  ];
  const candidate = safeArrivalNearVisibleDoor(plaza, colliders, door, .35);
  assert.ok(candidate);
  assert.ok(isArrivalClear(plaza, colliders, candidate.x, candidate.z, .35));
  assert.ok(Math.hypot(candidate.x-door.x, candidate.z-door.z) <= 2.1);
});

test('fully blocked visible doorway falls back to conventional safe arrival', () => {
  const colliders = [{type:'box',lo:[-3,door.z-1],hi:[3,door.z+3]}];
  assert.equal(safeArrivalNearVisibleDoor(plaza, colliders, door, .35), null);
  const fallback = safeRoomArrival(plaza, colliders, northGate, .35);
  assert.ok(fallback?.safe);
});

test('special return only applies to Peach Castle to Mushroom Kingdom through their linked walk gate', () => {
  assert.match(source, /oldRoom\?\.area\.id === 'peachCastle' && id === 'mushroom'/);
  assert.match(source, /gate\?\.target === PEACH_CASTLE\.entranceTarget && gate\.mode === 'walk'/);
  assert.match(source, /safeArrivalNearVisibleDoor\(next\.area, next\.colliders, visibleDoorExit, player\.radius\)/);
  assert.match(source, /safeRoomArrival\(next\.area, next\.colliders, gate, player\.radius\)/);
});
