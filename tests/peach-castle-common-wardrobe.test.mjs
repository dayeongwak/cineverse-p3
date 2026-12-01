import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PEACH_CASTLE, nearPeachCastleDoor } from '../web/worlds/peach-castle-entry.js';

const read = (name) => readFileSync(new URL('../web/' + name, import.meta.url), 'utf8');

test('all movie worlds use the same on-screen wardrobe, no unclear 3D booths', () => {
  const wardrobe = read('worlds/wardrobe-panel.js');
  assert.match(wardrobe, /'lobby', 'wizard', 'spirit', 'emotion', 'mario', 'frozen'/);
  assert.match(wardrobe, /area: 'screen-only'/);
  assert.match(wardrobe, /ACTIVE_WARDROBE_WORLDS = Object\.freeze\(\[/);
  assert.match(wardrobe, /'lobby', 'wizard', 'mario', 'frozen'/);
  assert.match(wardrobe, /open\(avatar\?\.currentScope \?\? 'lobby'\)/);
  assert.match(wardrobe, /!ACTIVE_WARDROBE_WORLDS\.includes\(avatar\?\.currentScope/);
  assert.doesNotMatch(wardrobe, /new THREE\.PlaneGeometry\(1\.18, 1\.67\)/);
  assert.match(wardrobe, /kart-hud:not\(\[hidden\]\)/);
});

test('castle front entrance is inside the plaza and supports E interaction', () => {
  assert.ok(PEACH_CASTLE.rootZ < 0 && PEACH_CASTLE.rootZ > -11);
  const doorZ = PEACH_CASTLE.rootZ + PEACH_CASTLE.porchLocalZ;
  assert.ok(Math.abs(doorZ - PEACH_CASTLE.useZ) < PEACH_CASTLE.useRadius);
  assert.equal(nearPeachCastleDoor('mario', 'mushroom', 0, 0, PEACH_CASTLE.useZ), true);
  assert.equal(nearPeachCastleDoor('mario', 'mushroom', 0, 1.2, PEACH_CASTLE.useZ), true);
  assert.equal(nearPeachCastleDoor('mario', 'mushroom', 0, 6, PEACH_CASTLE.useZ), false);
  assert.equal(nearPeachCastleDoor('wizard', 'mushroom', 0, 0, PEACH_CASTLE.useZ), false);
  assert.equal(nearPeachCastleDoor('mario', 'peachCastle', 0, 0, PEACH_CASTLE.useZ), false);
  assert.equal(nearPeachCastleDoor('mario', 'mushroom', 1, 0, PEACH_CASTLE.useZ), false);
  assert.equal(nearPeachCastleDoor('mario', 'mushroom', 0, NaN, PEACH_CASTLE.useZ), false);
  const portal = read('portal-travel-core.js');
  assert.match(portal, /nearPeachCastleDoor\(active\?\.id, room\.area\.id/);
  assert.match(portal, /gate\.target === PEACH_CASTLE\.entranceTarget/);
  assert.match(portal, /E · 피치 성 정문으로 들어가기/);
  assert.match(portal, /startPassage\(palaceGate\)/);
});

test('Peach Castle is a complete 3D landmark with side/rear routes and no giant blocking base', () => {
  const castle = read('worlds/layout-mario.js');
  assert.match(castle, /root\.position\.set\(0, 0, PEACH_CASTLE\.rootZ\)/);
  assert.match(castle, /Corner towers: front and rear/);
  assert.match(castle, /Rear volume so the castle still looks complete/);
  assert.match(castle, /Central keep lower walls leave a real passage-sized gap/);
  assert.match(castle, /s\.solid\(side \* 5\.85, PEACH_CASTLE\.rootZ \+ \.05/);
  assert.match(castle, /s\.box\('#ead2ad', side \* 14\.0/);
  assert.doesNotMatch(castle, /s\.solid\(0, -10\.2, 21\.8, 13\.4, \.68\)/);
  assert.match(castle, /link\(end\('mushroom', 'N'\), end\('peachCastle', 'S'\)/);
  assert.ok(PEACH_CASTLE.rootZ - 6.44 > -18, 'rear castle remains inside area bounds');
});

test('Peach and main racers have stylized film cues without mouth-level gems', () => {
  const peach = read('worlds/mario-people.js');
  const art = read('worlds/hero-character-art.js');
  const looks = read('worlds/focused-cast-proportions.js');
  assert.match(peach, /One cohesive pink dress/);
  assert.match(peach, /Gold hair is mainly behind the head/);
  assert.match(peach, /const longLock=s\.mesh\(new THREE\.TubeGeometry\(lockCurve/);
  assert.match(peach, /createSmoothFace\(/);
  assert.match(art, /Princess dress brooch/);
  assert.doesNotMatch(art, /for\(let i=0;i<7;i\+\+\) \{\s*const a=i\*2\.399;/);
  assert.match(looks, /mario: \{body: \[1\.08/);
  assert.match(looks, /peach: \{body: \[\.93/);
});
