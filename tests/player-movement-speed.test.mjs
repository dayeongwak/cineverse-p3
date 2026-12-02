import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeMovementSpeed, readMovementSpeed, MOVEMENT_SPEED_OPTIONS } from '../web/player-movement-settings.js';

const source = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
test('movement speed settings allow four safe presets and reject invalid values', () => {
  assert.deepEqual(MOVEMENT_SPEED_OPTIONS, [0.75,1,1.25,1.5]);
  assert.equal(normalizeMovementSpeed('1.25'),1.25);
  assert.equal(normalizeMovementSpeed('100'),1);
  assert.equal(normalizeMovementSpeed(undefined),1);
});
test('saved movement choice is restored without accessing a real browser', () => {
  assert.equal(readMovementSpeed({getItem:()=>JSON.stringify({movementSpeed:1.5})}),1.5);
  assert.equal(readMovementSpeed({getItem:()=>'{broken'}),1);
  assert.equal(readMovementSpeed({getItem:()=>null}),1);
});
test('player movement uses faster defaults, collision-safe movement, live setting', () => {
  const actors=source('actors.js');
  assert.match(actors,/static WALK = 3\.4; static SPRINT = 6\.5/);
  assert.match(actors,/moveCircleSwept\(this\.obj\.position/);
  assert.match(actors,/readMovementSpeed\(\)/);
  assert.match(actors,/movie-worlds-movement-speed-changed/);
  assert.match(actors,/\* multiplier/);
});
test('F2 game settings show accessible four-choice movement control and persist changes', () => {
  const settings=source('worlds/game-progression.js');
  assert.match(settings,/id="mw-movement-speed"/);
  assert.match(settings,/movementSpeed: normalizeMovementSpeed\(movement.value\)/);
  assert.match(settings,/CustomEvent\('movie-worlds-movement-speed-changed'/);
});
