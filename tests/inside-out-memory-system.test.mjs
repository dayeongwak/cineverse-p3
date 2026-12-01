import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { createRileyView } from '../web/worlds/riley-view.js';
import {
  MEMORY_STORAGE_KEY, MEMORY_SHOTS, MEMORY_EMOTIONS, MEMORY_MOMENTS,
  MAX_MEMORY_ORBS, normalizeEmotionMix, dominantMemoryEmotion,
  memoryOrbColors, createMomentMemory, memoryIslandLevels, memoryArchiveMission,
  createMemoryOrbShader, createMemoryOrbStore, buildMemoryTransmissionPipe,
  buildInsideOutHeadquartersMemorySystem, buildInsideOutLongTermArchive,
} from '../web/worlds/inside-out-memory-system.js';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value) };
}
function fakeContext(id = 'headquarters') {
  const group = new THREE.Group();
  const s = createStage(group, []);
  s.label = () => new THREE.Sprite();
  const screen = {
    next() {},
    selectMemory(item) { this.played = item; },
  };
  return { area: { id }, s, group, interactables: [], features: [], screen };
}
function countByName(group, name) {
  let found = 0;
  group.traverse(object => { if (object.name === name) found++; });
  return found;
}

test('기억 장면과 감정 구슬 색상이 각 장면/감정을 구분', () => {
  assert.equal(MEMORY_SHOTS.length, 5);
  assert.deepEqual(MEMORY_SHOTS.slice(0,3), ['가족과 저녁 식사', '샌프란시스코 학교', '하키 링크 위']);
  assert.deepEqual(MEMORY_SHOTS.slice(3), ['새 친구들과 공원', '새집에 이사 온 날']);
  assert.equal(MEMORY_MOMENTS.length,5);
  assert.ok(MEMORY_EMOTIONS.length >= 5);
  assert.equal(new Set(MEMORY_EMOTIONS.map(emotion => emotion.color)).size,
    MEMORY_EMOTIONS.length);
});

test('선택한 장면·감정·기억 내용을 구슬에 저장하고 새로 열어도 복원', () => {
  const storage = fakeStorage();
  const store = createMemoryOrbStore(storage);
  const item = store.capture({ shotIndex: 2, emotion: 'joy', title: '첫 하키 경기', note: '함께 뛰었던 즐거운 시간' });
  assert.equal(item.id, 'orb-1');
  assert.equal(item.shotIndex, 2);
  assert.equal(item.emotion, 'joy');
  assert.equal(store.selected().title, '첫 하키 경기');
  assert.ok(storage.data.has(MEMORY_STORAGE_KEY));
  const recovered = createMemoryOrbStore(storage);
  assert.deepEqual(recovered.selected(), item);
});

test('기억 구슬 선택·파이프 전송·장기 저장 상태가 중복 없이 보존', () => {
  const storage = fakeStorage();
  const store = createMemoryOrbStore(storage);
  const first = store.capture({ shotIndex: 0, emotion: 'sadness' });
  const second = store.capture({ shotIndex: 1, emotion: 'anger' });
  assert.equal(store.select(first.id).id, first.id);
  assert.equal(store.send(first.id).sent, true);
  assert.equal(store.send(first.id), null);
  assert.equal(store.selected().id, first.id);
  const recovered = createMemoryOrbStore(storage);
  assert.equal(recovered.list().filter(item => item.sent).length, 1);
  assert.equal(recovered.list().find(item => item.id === second.id).sent, false);
  assert.equal(recovered.remove(first.id), true);
  assert.equal(recovered.remove(first.id), false);
  assert.equal(recovered.list().length, 1);
});

test('메모리 저장 개수 제한 및 저장 데이터 유효성 검사', () => {
  const storage = fakeStorage();
  const store = createMemoryOrbStore(storage);
  assert.equal(store.capture({ shotIndex: -1 }), null);
  assert.equal(store.capture({ shotIndex: 999 }), null);
  for (let i = 0; i < MAX_MEMORY_ORBS; i++) assert.ok(store.capture({ title: `기억${i}` }));
  assert.equal(store.capture({ title: '초과' }), null);
  const corrupted = createMemoryOrbStore(fakeStorage({ [MEMORY_STORAGE_KEY]: '{broken json' }));
  assert.deepEqual(corrupted.list(), []);
});

test('기억 구슬 저장 선반·재생 화면·장기 저장 파이프 설치', () => {
  const ctx = fakeContext();
  const api = buildInsideOutHeadquartersMemorySystem(ctx);
  assert.equal(ctx.group.getObjectByName('감정 본부 기억 구슬 선반')?.isGroup, true);
  assert.equal(countByName(ctx.group, '기억 구슬 전송 투명 파이프'), 1);
  assert.ok(ctx.interactables.some(item => String(item.label).includes('저장하고')));
  assert.ok(ctx.interactables.some(item => typeof item.label === 'function'));
  assert.equal(buildInsideOutHeadquartersMemorySystem(ctx), api);
  const saved = { title: '기억 재생', shotIndex: 1, emotion: 'sadness' };
  ctx.screen.selectMemory(saved);
  assert.deepEqual(ctx.screen.played, saved);
});

test('파이프로 구슬을 보내면 전송 애니메이션이 끝날 때까지 이동', () => {
  const ctx = fakeContext();
  // Test the geometry independent from DOM and from stored-memory UI.
  const store = createMemoryOrbStore(fakeStorage());
  const orb = store.capture({ title: '멋진 기억', emotion: 'joy' });
  const pipe = buildMemoryTransmissionPipe(ctx, store);
  assert.ok(countByName(ctx.group, '파이프 금속 연결 고리') >= 10);
  assert.equal(pipe.inTransit, 0);
  assert.equal(pipe.send('unknown-memory'), null);
  assert.ok(pipe.send(orb.id));
  assert.equal(store.selected().sent, true);
  assert.equal(pipe.inTransit, 1);
  ctx.s.effects.forEach(effect => effect(10));
  ctx.s.effects.forEach(effect => effect(11));
  assert.equal(pipe.inTransit, 1);
  ctx.s.effects.forEach(effect => effect(14));
  assert.equal(pipe.inTransit, 0);
});

test('장기 기억 저장소에 도착한 구슬 선반과 기록 조회 기능', () => {
  const ctx = fakeContext('longterm');
  buildInsideOutLongTermArchive(ctx);
  buildInsideOutLongTermArchive(ctx);
  assert.equal(countByName(ctx.group, '장기 기억 저장 구슬 선반'), 1);
  assert.equal(countByName(ctx.group, '기쁨 기억 분류 선반'), 1);
  assert.equal(countByName(ctx.group, '슬픔 기억 분류 선반'), 1);
  assert.equal(countByName(ctx.group, '분노 기억 분류 선반'), 1);
  assert.ok(ctx.interactables.some(item => String(item.label).includes('장기 기억')));
});


test('저장한 장면과 감정이 라일리 3D 화면의 영상 선택에 반영', () => {
  const ctx = fakeContext();
  const view = createRileyView(ctx.s, 0, 4.93, -10.69);
  assert.equal(view.shotIndex, 0);
  view.selectMemory({ shotIndex: 2, emotion: 'sadness' });
  assert.equal(view.shotIndex, 2);
  assert.equal(view.title, MEMORY_SHOTS[2]);
  assert.equal(view.emotion, 'sadness');
  view.next();
  assert.equal(view.shotIndex, 3);
  view.next();
  view.next();
  assert.equal(view.shotIndex, 0);
});


test('자동 사건 생성은 입력 없이도 5개의 라일리 장면을 다루며 반복 기록은 중복하지 않음', () => {
  const store = createMemoryOrbStore(fakeStorage());
  for (const scene of MEMORY_MOMENTS) {
    const saved = store.captureMoment(scene.id, 'hopeful');
    assert.ok(saved?.automatic);
    assert.equal(saved.shotIndex, scene.shotIndex);
    assert.equal(saved.emotion, 'joy');
    assert.equal(store.captureMoment(scene.id, 'hopeful').id, saved.id);
  }
  const sad = store.captureMoment('hockey', 'difficult');
  assert.equal(sad.emotion,'sadness');
  assert.equal(Object.keys(sad.emotionMix).length,3);
  assert.equal(store.list().length,6);
  assert.equal(createMomentMemory('not-a-scene'),null);
});

test('혼합 감정은 색 두 개를 생성하고 가장 큰 비율의 감정을 정확히 선택', () => {
  const mix = normalizeEmotionMix({joy:60,sadness:40,garbage:100});
  assert.equal(mix.joy,.6);
  assert.equal(mix.sadness,.4);
  assert.equal(dominantMemoryEmotion(mix),'joy');
  assert.deepEqual(memoryOrbColors({emotion:'joy',emotionMix:mix}), ['#ffd75d','#77c9ff']);
  const shader=createMemoryOrbShader({emotion:'joy',emotionMix:mix});
  assert.equal(shader.isShaderMaterial,true);
  assert.ok(shader.uniforms.uBlend.value>.5);
  assert.ok(shader.fragmentShader.includes('ripple'));
  shader.dispose();
});

test('파이프는 실제 도착 전에 도착 처리하지 않고 끝나면 미션 기록에 반영', () => {
  const store=createMemoryOrbStore(fakeStorage());
  const ctx=fakeContext();
  const record=store.capture({shotIndex:2,emotion:'joy',emotionMix:{joy:.7,sadness:.3}});
  const pipe=buildMemoryTransmissionPipe(ctx,store);
  assert.equal(countByName(ctx.group,'파이프 내부 이동하는 에너지 입자'),15);
  pipe.send(record.id);
  assert.equal(store.selected().sent,true);
  assert.equal(store.selected().arrived,false);
  ctx.s.effects.forEach(fn=>fn(10));
  ctx.s.effects.forEach(fn=>fn(12));
  assert.equal(store.selected().arrived,false);
  ctx.s.effects.forEach(fn=>fn(14.5));
  assert.equal(store.selected().arrived,true);
  assert.equal(store.mission().archived,1);
});

test('장기 기억 감정 분류와 핵심 기억은 저장되고 섬 공명도 변경됨', () => {
  const storage=fakeStorage();
  const store=createMemoryOrbStore(storage);
  const record=store.capture({shotIndex:0,emotion:'joy',emotionMix:{joy:.6,sadness:.4}});
  assert.equal(store.setCore(record.id),false);
  assert.equal(store.classify(record.id,'joy'),false);
  store.send(record.id);
  assert.equal(store.setCore(record.id),false);
  store.markArrived(record.id);
  assert.equal(store.classify(record.id,'anger'),false);
  assert.equal(store.classify(record.id,'joy'),true);
  assert.equal(store.classify(record.id,'joy'),false);
  assert.equal(store.setCore(record.id),true);
  assert.equal(store.islands().family,1);
  assert.equal(store.mission().cores,1);
  const duplicate=store.capture({shotIndex:0,emotion:'sadness'});
  store.send(duplicate.id);
  store.markArrived(duplicate.id);
  assert.equal(store.setCore(duplicate.id),false);
  const renewed=createMemoryOrbStore(storage);
  assert.equal(renewed.list().find(item=>item.id===record.id).core,true);
  assert.equal(renewed.list().find(item=>item.id===record.id).sorted,true);
});

test('핵심 기억 3개·혼합 2개·분류 2개면 장기 기억 미션을 완수', () => {
  const store=createMemoryOrbStore(fakeStorage());
  for(let index=0;index<3;index++) {
    const item=store.capture({shotIndex:index,emotion:'joy',emotionMix:{joy:.6,sadness:.4}});
    store.send(item.id);
    store.markArrived(item.id);
    store.classify(item.id,'joy');
    store.setCore(item.id);
  }
  const mission=store.mission();
  assert.equal(mission.complete,true);
  assert.equal(mission.scenes,3);
  assert.equal(mission.cores,3);
  assert.equal(store.islands().hockey,1);
  assert.equal(store.islands().friendship,1);
  assert.equal(store.islands().honesty,1);
  assert.equal(store.islands().play,1);
});

