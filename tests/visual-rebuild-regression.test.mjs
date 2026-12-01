import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { faceIdentity, HERO_FACE_IDENTITY } from '../web/worlds/hero-face-identity.js';
import { summarizeVisualFrame } from '../web/visual-diagnostics.js';

const source = (file) => readFileSync(new URL(`../web/${file}`, import.meta.url), 'utf8');

test('8 signature faces have nonidentical jaw, cheek, nose and eye designs', () => {
  const actors=['harry','hermione','ron','mario','luigi','peach','elsa','anna'];
  assert.ok(actors.every(id => HERO_FACE_IDENTITY[id]));
  assert.equal(new Set(actors.map(id=>JSON.stringify(faceIdentity(id)))).size, actors.length);
  assert.equal(faceIdentity('random-extra').eyeSpace, 1);
  const face = source('worlds/smooth-face.js');
  assert.match(face, /sculptedGeometry\(width, length, depth, nose, id\)/);
  assert.match(face, /faceIdentity\(id\)\.eyeSpace/);
  assert.match(face, /identity\.jaw/);
});

test('featured human torsos have a shared curved surface while keeping existing rig', () => {
  const people = source('worlds/people.js');
  assert.match(people, /new THREE\.LatheGeometry/);
  assert.match(people, /Smooth tailored torso silhouette/);
  assert.match(people, /handSockets: \[leftHandSocket, handSocket\]/);
  assert.match(people, /handSocket, handSockets, gloves/);
});

test('Elsa spell emission tracks animated joint positions, not only fixed coordinates', () => {
  const palace = source('worlds/elsa-ice-palace.js');
  const arc = source('worlds/frozen-sisters-arc.js');
  assert.match(palace, /setCasterHands\(sockets\)/);
  assert.match(palace, /socket\.getWorldPosition\(casterWorldPoint\)/);
  assert.match(palace, /root\.worldToLocal\(casterLocalPoint\)/);
  assert.match(palace, /attr\.setXYZ\(j,/);
  assert.match(arc, /setCasterHands\?\.\(elsa\.handSockets\)/);
});

test('three landmark areas get physical-looking depth without extra walking colliders', () => {
  const hogwarts=source('worlds/layout-hogwarts.js');
  const mario=source('worlds/layout-mario.js');
  const frozen=source('worlds/layout-frozen.js');
  assert.match(hogwarts, /Hogwarts exterior massing/);
  assert.match(frozen, /full-depth wings/);
  assert.match(mario, /archFrame\(ctx, pane, width, height/);
  assert.match(mario, /PEACH_CASTLE\.doorX/);
});

test('film-specific material relief and cheap embroidery replace excessive stickers', () => {
  const art=source('worlds/hero-character-art.js');
  const material=source('worlds/material-library.js');
  assert.match(art, /gown embroidery/);
  assert.doesNotMatch(art, /i<12;i\+\+/);
  assert.match(material, /normalStrength: \.22/);
});

test('F8 diagnostic reads snapshots, validates counters and defaults hidden', () => {
  const d=summarizeVisualFrame({fps: 59.6,ratio: .9,calls: 320.4,
    triangles: 78122,geometries:23,textures:19,world:'mario',area:'mushroom'});
  assert.equal(d.fps,60);
  assert.equal(d.resolution,'0.90');
  assert.equal(d.calls,320);
  assert.equal(d.area,'mushroom');
  const main=source('main.js');
  assert.match(main, /createVisualDiagnostics\(renderer\)/);
  assert.match(main, /visualDiagnostics\.sample/);
  const ui=source('visual-diagnostics.js');
  assert.match(ui, /box\.hidden = true/);
  assert.match(ui, /e\.code !== 'F8'/);
});
