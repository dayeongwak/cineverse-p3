import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

import { FIXTURES } from '../web/worlds/fixture-catalog.js';
import { createStage } from '../web/worlds/stage.js';
import { installInteractiveFixtures } from '../web/worlds/interactive-fixtures.js';
import { createWorldSave } from '../web/worlds/world-save.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';
import { emotionLayout } from '../web/worlds/layout-emotion.js';
import { marioLayout } from '../web/worlds/layout-mario.js';
import { frozenLayout } from '../web/worlds/layout-frozen.js';

const layouts = {
  wizard: hogwartsLayout,
  spirit: spiritedLayout,
  emotion: emotionLayout,
  mario: marioLayout,
  frozen: frozenLayout,
};

// Node 환경에는 Canvas가 없으므로 글자 스프라이트 생성에 필요한 2D 메서드만 대체한다.
if (!globalThis.document) {
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      return {
        width: 0, height: 0,
        getContext: () => ({
          fillRect() {}, strokeRect() {}, fillText() {},
          set fillStyle(v) {}, set strokeStyle(v) {},
          set lineWidth(v) {}, set font(v) {},
          set textAlign(v) {}, set textBaseline(v) {},
        }),
      };
    },
  };
}

function makeRoom(id) {
  const group = new THREE.Group();
  const colliders = [];
  const s = createStage(group, colliders);
  return {
    group, s, colliders,
    area: { id },
    features: [], interactables: [],
  };
}

test('다섯 영화 세계의 14개 소품이 중복 없이 실제 구역 안에 배치됨', () => {
  const ids = new Set();
  let total = 0;
  assert.deepEqual(Object.keys(FIXTURES), Object.keys(layouts));
  for (const [world, fixtures] of Object.entries(FIXTURES)) {
    for (const spec of fixtures) {
      assert.ok(!ids.has(spec.id), `${spec.id} 중복`);
      ids.add(spec.id);
      const area = layouts[world].byId[spec.area];
      assert.ok(area, `${world}/${spec.area} 실제 구역 확인`);
      assert.ok(Math.abs(spec.x) < area.width / 2, `${spec.id} X 경계`);
      assert.ok(Math.abs(spec.z) < area.depth / 2, `${spec.id} Z 경계`);
      total += 1;
    }
  }
  assert.equal(total, 14);
});

test('모든 소품에서 E 상호작용, 실제 메시 생성, 켜짐/꺼짐 저장 및 복원', () => {
  for (const [world, fixtures] of Object.entries(FIXTURES)) {
    for (const spec of fixtures) {
      const state = { fixtures: {} };
      let saves = 0;
      let notices = 0;
      let focused = 0;
      const progress = { state, save: () => saves++ };
      const room = makeRoom(spec.area);
      installInteractiveFixtures(room, world, progress,
        () => notices++, () => focused++);
      assert.equal(room.interactables.length, 1, spec.id);
      assert.ok(room.group.getObjectByName('Interactable ' + spec.name), spec.id);
      assert.match(room.interactables[0].label(), /E/);
      for (const frame of [0, .016, .033]) {
        for (const update of room.s.effects) update(frame);
      }
      room.interactables[0].run();
      for (const frame of [.05, .3, .5, 1]) {
        for (const update of room.s.effects) update(frame);
      }
      assert.equal(state.fixtures[spec.id], true, `${spec.id} 켜짐`);
      assert.equal(saves, 1);
      assert.equal(notices, 1);
      assert.equal(focused, 1);
      assert.ok(room.group.userData.fixtureEvent?.serial > 0, 'NPC 반응 이벤트');
      const effect = room.group.getObjectByName('Active effect - ' + spec.id);
      if (effect) assert.equal(effect.visible, true, `${spec.id} 효과 켜짐`);

      const reopened = makeRoom(spec.area);
      installInteractiveFixtures(reopened, world, progress, () => {});
      assert.ok(reopened.interactables[0].label(), `${spec.id} 복원`);
      for (const update of reopened.s.effects) update(2);
      const loadedEffect = reopened.group.getObjectByName('Active effect - ' + spec.id);
      if (loadedEffect) assert.equal(loadedEffect.visible, true, `${spec.id} 효과 복원`);
      room.interactables[0].run();
      assert.equal(state.fixtures[spec.id], false, `${spec.id} 꺼짐`);
    }
  }
});

test('기존 코인·선물·의상 데이터는 소품 상태 저장 후에도 유지됨', () => {
  let snapshot = JSON.stringify({
    fixtures: { 'ice-switch': true },
    marioCoins: ['fountain', 'palace'], marioSpent: 2,
    items: { 'gift-feather': { place: 'bag' } },
    mood: 'happy',
  });
  const storage = {
    getItem(key) { assert.equal(key, 'movie-worlds-progress-v1'); return snapshot; },
    setItem(key, value) { assert.equal(key, 'movie-worlds-progress-v1'); snapshot = value; },
  };
  const { state, save } = createWorldSave(storage);
  assert.equal(state.fixtures['ice-switch'], true);
  assert.equal(state.items['gift-feather'].place, 'bag');
  assert.equal(state.marioSpent, 2);
  assert.equal(state.mood, 'happy');
  save();
  assert.equal(JSON.parse(snapshot).marioCoins.length, 2);
});

test('영화관의 다섯 영화 포스터와 이전 세계 이름 제거', () => {
  const source = readFileSync(new URL('../web/cinema-exhibits.js', import.meta.url), 'utf8');
  for(const id of ['wizard','spirit','emotion','mario','frozen'])
    assert.match(source, new RegExp(`id: '${id}'`));
  assert.doesNotMatch(source, /ANIMAL CITY|FOOD STORM/);
  assert.match(source, /createCinemaExhibits/);
});
