import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { THEMES } from '../web/worlds/architecture.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';
import { emotionLayout } from '../web/worlds/layout-emotion.js';
import { marioLayout } from '../web/worlds/layout-mario.js';
import { frozenLayout } from '../web/worlds/layout-frozen.js';
import { makeModel } from '../web/worlds/people.js';
import { decorateFilmVisualPass } from '../web/worlds/film-visual-pass.js';

const targets = [
  ['wizard', hogwartsLayout.byId.great],
  ['spirit', spiritedLayout.byId.lobby],
  ['emotion', emotionLayout.byId.headquarters],
  ['mario', marioLayout.byId.mushroom],
  ['frozen', frozenLayout.byId.iceHall],
];

test('다섯 영화의 비주얼 추가물이 실제 월드 생성 파이프라인에 연결됨', () => {
  for (const [world, area] of targets) {
    assert.ok(area, `missing representative room for ${world}`);
    const group = new THREE.Group();
    const s = createStage(group, []);
    s.label = () => new THREE.Object3D();
    const ctx = { area, theme: THEMES[area.theme], s,
      features: [], interactables: [], trainBodies: [] };
    const originalGates = JSON.stringify(area.gates);
    decorateFilmVisualPass(ctx, world);
    assert.equal(group.userData.filmVisualPass, world, world);
    assert.ok(group.getObjectByName(`Movie-specific art finish · ${world}`), world);
    assert.equal(JSON.stringify(area.gates), originalGates, world);
    assert.equal(s.colliders.length, 0, world);
  }
});

test('새 얼굴·헤어와 의상 디테일은 기존 머리/몸 관절에만 연결됨', () => {
  const group = new THREE.Group();
  const s = createStage(group, []);
  const look = { face: 'soft', hair: 'long', eyes: 'wide', eyeColor: '#597e8b' };
  const avatar = makeModel(s, 'player-wizard', 'human',
    ['#63719a', '#e4bfa3', '#47352e'], 1.55, { style: look, trim: '#e0bd88' });
  const face = avatar.root.getObjectByName('Unified smooth face');
  const outfit = avatar.root.getObjectByName('Tailored costume contour');
  assert.ok(face && outfit);
  const firstHead = face.parent;
  avatar.pose(.016, 'walk', .3, .2, false, 'happy');
  assert.equal(face.parent, firstHead);
  assert.equal(look.hair, 'long');
});
