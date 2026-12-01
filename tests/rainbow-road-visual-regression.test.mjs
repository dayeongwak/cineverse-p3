import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const kartSource = fs.readFileSync(new URL('../web/worlds/mario-kart.js', import.meta.url), 'utf8');
const avatarSource = fs.readFileSync(new URL('../web/worlds/player-avatar.js', import.meta.url), 'utf8');

test('rainbow road keeps the kart visibly above the surface and includes a seated driver', () => {
  assert.match(kartSource, /hover = \.055/);
  assert.match(kartSource, /const driverRig = new THREE\.Group\(\)/);
  assert.match(kartSource, /Keep a seated driver visible above the kart/);
});

test('player avatar is hidden while driving the kart so the character cannot clip through the road', () => {
  assert.match(avatarSource, /function syncKartVisibility\(/);
  assert.match(avatarSource, /const driving = nextAction === 'drive'/);
  assert.match(avatarSource, /visual\?\.root\) visual\.root\.visible = !driving/);
  assert.match(avatarSource, /backpack\?\.root\) backpack\.root\.visible = !driving/);
});
