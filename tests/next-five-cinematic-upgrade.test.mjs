import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { filmColorFor } from '../web/worlds/film-color-bible.js';
import { GLASSES_SEQUENCE, glassesBeat } from '../web/cinema-glasses-flow.js';

const source = file => readFileSync(fileURLToPath(new URL('../web/' + file, import.meta.url)), 'utf8');

test('Mushroom Kingdom: bright clear blue daylight and vivid primary colors', () => {
  const mushroom = filmColorFor('mario', 'mushroom');
  assert.ok(mushroom.filter.saturation >= 1.20);
  assert.ok(mushroom.filter.brightness >= 1.0);
  assert.ok(mushroom.exposure >= .97);
  const lighting = source('worlds/film-lighting.js');
  assert.match(lighting, /marioMeadow:\s*domain\('#75c6f1', '#a4dff4'/);
  const garden = source('worlds/layout-mario.js');
  assert.match(garden, /const grass = '#35a844'/);
});

test('Physical glasses have a longer hand-to-face window, quiet captions and a wider shot', () => {
  assert.ok(GLASSES_SEQUENCE.puttingOnSeconds >= 1.2);
  const start = 8;
  assert.equal(glassesBeat(start+.4,start).phase,'wearing-glasses');
  assert.equal(glassesBeat(start+.8,start).reveal,0);
  assert.equal(glassesBeat(start+GLASSES_SEQUENCE.puttingOnSeconds+.01,start).glassesOn,true);
  const avatar = source('cinema-seated-avatar.js');
  assert.match(avatar, /handGlasses\.position\.set\(/);
  assert.match(avatar, /wornGlasses\.visible=p>\.36/);
  const room = source('cinema-screening-room.js');
  assert.match(room,/data-glasses-cue/);
  assert.doesNotMatch(room,/glassesCue\.hidden=beat\.phase!=='wearing-glasses'/);
  assert.match(room,/const faceView=new THREE.Vector3\(-3\.90/);
});

test('Cinema keeps requested left counters and right posters without creating extra decor boxes', () => {
  const lobby = source('cinema-lobby.js');
  const exhibits=source('cinema-exhibits.js');
  assert.match(lobby, /stand\.position\.set\(-21\.45/);
  assert.match(lobby, /wallCounter\(-12\.2,'BOX OFFICE'/);
  assert.match(lobby, /wallCounter\(1\.65,'POPCORN & SNACKS'/);
  assert.match(exhibits,/x: 23\.37, z: -13\.2, side: 'right'/);
  assert.match(exhibits,/x: 23\.37, z: -4\.9, side: 'right'/);
  assert.match(exhibits,/x: 23\.37, z: 3\.4, side: 'right'/);
  assert.match(lobby,/Warm service strip/);
  assert.match(lobby,/Right wall museum poster light/);
});

test('Three worlds: curated set dressing is hooked into actual rooms, not collision path', () => {
  const signature=source('worlds/film-signature-details.js');
  const architecture=source('worlds/architecture.js');
  for(const id of ['great','platform','mushroom','peachCastle','market','iceHall']) {
    assert.match(signature,new RegExp(`area\\.id==='${id}'`));
  }
  assert.match(architecture,/addFilmSignatureDetails\(ctx,world\)/);
  assert.doesNotMatch(signature, /addCollision\s*\(|s\.solid\s*\(/);
});

test('Player and NPC animation has head attention, breathing and refined face', () => {
  const actors=source('worlds/people.js');
  assert.match(actors,/const idleAttention = !playerLike/);
  assert.match(actors,/const conversationalAttention = !playerLike/);
  assert.match(actors,/torso\.scale\.y = lerpTo/);
  const face=source('worlds/smooth-face.js');
  assert.match(face,/Fine lower-lid definition/);
  assert.match(face,/soft lip highlight/);
});

test('Previous menu spacing and stable no-hot-reload default remain intact', () => {
  const hud=source('clean-hud.js');
  assert.match(hud,/mw-menu-settings-note\s*\{margin:8px 0 16px/);
  const pkg=JSON.parse(readFileSync(fileURLToPath(new URL('../package.json',import.meta.url)),'utf8'));
  assert.equal(pkg.scripts.dev, 'node start-game.mjs --open');
  assert.match(pkg.scripts['dev:hot'],/vite/);
});
