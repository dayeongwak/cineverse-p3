import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { decorateFilmSetpieces } from '../web/worlds/film-setpieces.js';
import { createRenderBudget, initialPixelRatio, portalPreviewInterval } from '../web/worlds/render-budget.js';
import { choosePetHint, passivePetDiscovery, PET_WORLD_HINTS } from '../web/worlds/pet-abilities.js';

const landmarks = [
  ['wizard', 'great', 22, 28], ['spirit', 'boiler', 18, 20],
  ['emotion', 'headquarters', 27, 24], ['mario', 'peachCastle', 27, 26],
  ['frozen', 'iceHall', 24, 24],
];

test('5개 영화별 대표 장소에 입체 건축물과 애니메이션이 생성되며 길은 차단하지 않는다', () => {
  for (const [world, id, width, depth] of landmarks) {
    const group = new THREE.Group();
    const colliders = [];
    const stage = createStage(group, colliders);
    const room = { area: { id, width, depth }, s: stage };
    const count = decorateFilmSetpieces(room, world);
    assert.ok(count >= 8, `${world} has new landmark`);
    assert.equal(colliders.length, 0, `${world} doesn't block movement`);
    assert.equal(group.userData.landmarkSetpiece.area, id);
    let meshCount = 0;
    group.traverse(obj => { if (obj.isMesh || obj.isInstancedMesh) meshCount++; });
    assert.ok(meshCount >= 6, `${world} generated 3D meshes`);
    for (const effect of stage.effects) { effect(0); effect(1.5); }
    assert.equal(group.userData.landmarkSetpiece.world, world);
  }
});

test('비대상 장소에서는 추가 생성 없음', () => {
  const group = new THREE.Group();
  const stage = createStage(group, []);
  assert.equal(decorateFilmSetpieces({ area: { id: 'library' }, s: stage }, 'wizard'), 0);
  assert.equal(group.children.length, 0);
});

test('해상도 예산은 저메모리 환경과 지속적인 프레임 저하에 반응하며 튀지 않는다', () => {
  assert.equal(initialPixelRatio(2, 2), 1.05);
  assert.equal(initialPixelRatio(2, 4), 1.25);
  assert.equal(initialPixelRatio(2, 16), 1.5);
  const calls = [];
  const budget = createRenderBudget({ setPixelRatio(value) { calls.push(value); } }, { devicePixelRatio: 2, deviceMemory: 8 });
  assert.equal(budget.ratio, 1.5);
  for (let i = 0; i < 3; i++) assert.equal(budget.sample(20, .5), false);
  assert.equal(budget.ratio, 1.5);
  assert.equal(budget.sample(20, .5), true);
  assert.equal(budget.ratio, 1.35);
  assert.equal(budget.sample(20, .5, false), false);
  for (let i = 0; i < 11; i++) budget.sample(60, .5);
  assert.equal(budget.ratio, 1.35); // cooldown prevents immediate GPU resize
  for (let i = 0; i < 11; i++) budget.sample(60, .5);
  assert.ok(budget.ratio <= 1.5);
  assert.ok(calls.length < 5);
});

test('포털은 플레이어가 멀수록 적은 횟수 렌더링', () => {
  assert.ok(portalPreviewInterval(15) > portalPreviewInterval(5));
  assert.equal(portalPreviewInterval(Infinity), 72);
});

test('펫 5종 고유 탐색 역할 + 세계별 이펙트 색과 설명', () => {
  const targets = [
    { x: 4, z: 1, name: '마법 지팡이', kind: 'item' },
    { x: 4, z: 2, name: '헤르미온느', kind: 'npc' },
    { x: 2, z: 4, name: '비밀 장소', kind: 'place' },
  ];
  assert.equal(choosePetHint('dog', 'wizard', targets).kind, 'item');
  assert.equal(choosePetHint('fox', 'wizard', targets).kind, 'npc');
  assert.equal(choosePetHint('cat', 'wizard', targets).kind, 'place');
  assert.equal(passivePetDiscovery('dog', 'wizard', [{ x: 2, z: 0, name: '마법책', kind: 'item' }]).name, '마법책');
  assert.equal(passivePetDiscovery('fox', 'wizard', [{ x: 2, z: 0, name: '마법책', kind: 'item' }]), null);
  assert.equal(Object.keys(PET_WORLD_HINTS).length, 6);
  assert.equal(choosePetHint('bunny', 'wizard', [{ x: NaN, z: 1, name: '오류', kind: 'item' }]), null);
});

test('대표 캐릭터 얼굴의 큰 메시만 고해상도 구면과 PBR 재질로 개선', async () => {
  const { refineHeroHead, REFINED_HERO_IDS } = await import('../web/worlds/hero-model-refinement.js');
  assert.equal(REFINED_HERO_IDS.length, 12);
  const head = new THREE.Group();
  const face = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#e5bb9d' }));
  face.position.y = .07;
  face.scale.set(.28, .34, .29);
  head.add(face);
  const tiny = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial());
  tiny.scale.setScalar(.025);
  head.add(tiny);
  assert.equal(refineHeroHead('harry', head), 1);
  assert.ok(face.geometry.attributes.position.count > 400);
  assert.equal(face.material.type, 'MeshPhysicalMaterial');
  assert.equal(tiny.geometry.attributes.position.count, 221);
  assert.equal(refineHeroHead('unrelated-student', head), 0);
});
