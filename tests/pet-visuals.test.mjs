import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { PET_TYPES, PET_COSTUMES, readPetChoice, makePetCostume } from '../web/worlds/pet-companion.js';
import { decorateCinematicDetails } from '../web/worlds/cinematic-polish.js';
import { polishNpcModel } from '../web/worlds/npc-surface-polish.js';
import { createStage } from '../web/worlds/stage.js';

const areas = { wizard: 'great', spirit: 'bridge', emotion: 'headquarters', mario: 'mushroom', frozen: 'market' };
test('5종 펫 GLB 애니메이션 모델이 모두 존재함', () => {
  assert.equal(Object.keys(PET_TYPES).length, 5);
  for (const entry of Object.values(PET_TYPES)) {
    assert.ok(existsSync(new URL('../assets/models/cube-pets/' + entry.file, import.meta.url)));
  }
});
test('세 영화 세계의 펫 의상과 로비의 기본 외형이 유지됨', () => {
  for (const key of ['lobby','wizard','mario','frozen']) {
    assert.ok(PET_COSTUMES[key]);
    const costume = makePetCostume(key, .73, .89);
    let meshes = 0;
    costume.traverse(o => { if (o.isMesh) meshes++; });
    assert.ok(key==='lobby'?meshes===0:meshes>=3,key);
  }
});
test('펫 선택 저장값이 손상되어도 안전하게 기본값 복원', () => {
  assert.deepEqual(readPetChoice({ getItem: () => '{not json' }), { type: 'dog', name: '몽이' });
  assert.deepEqual(readPetChoice({ getItem: () => JSON.stringify({ type: 'fox', name: '별이' }) }), { type: 'fox', name: '별이' });
});
test('각 영화 대표 장소에 추가 3D 모델이 생성되고 애니메이션 등록', () => {
  for (const [world, area] of Object.entries(areas)) {
    const group = new THREE.Group();
    const s = createStage(group, []);
    const ctx = { area: { id: area }, s };
    const count = decorateCinematicDetails(ctx, world);
    assert.ok(count > 0, world);
    assert.ok(group.children.length > count / 2, world);
    assert.equal(group.userData.cinematicDetails.world, world);
    for (const effect of s.effects) effect(.2);
  }
});
test('NPC의 각진 3D 메시에 라운딩·PBR 재질 적용', () => {
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({color:'#6e86b4'}));
  mesh.scale.set(.5, .8, .6);
  root.add(mesh);
  assert.equal(polishNpcModel(root), 1);
  assert.equal(mesh.material.type, 'MeshPhysicalMaterial');
  assert.equal(mesh.geometry.constructor.name, 'RoundedBoxGeometry');
});
