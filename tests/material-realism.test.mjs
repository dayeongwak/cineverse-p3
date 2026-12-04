import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { surfaceTextures, worldMaterial, inferSurfaceKind,
  SURFACE_PRESETS } from '../web/worlds/material-library.js';
import { createStage } from '../web/worlds/stage.js';
import { makeModel } from '../web/worlds/people.js';

const types = ['stone', 'brick', 'wood', 'metal', 'paint', 'fabric', 'leather',
  'ice', 'snow', 'earth', 'foliage', 'ceramic'];

test('재질별 색 변화·노멀·거칠기 맵을 생성하고 텍스처를 공유함', () => {
  for (const kind of types) {
    const maps = surfaceTextures(kind);
    assert.equal(surfaceTextures(kind), maps, `${kind}: cached texture set`);
    for (const name of ['map', 'heightMap', 'normalMap', 'roughnessMap']) {
      assert.ok(maps[name]?.isDataTexture, `${kind}: ${name}`);
      assert.equal(maps[name].image.width, 256);
      assert.equal(maps[name].wrapS, THREE.RepeatWrapping);
    }
    const material = worldMaterial('#aaaaaa', kind);
    assert.equal(material.map, maps.map);
    assert.equal(material.normalMap, maps.normalMap);
    assert.equal(material.roughnessMap, maps.roughnessMap);
    assert.ok(material.normalScale.x > 0);
    assert.ok(material.roughness > 0);
  }
});

test('표면별 알베도·노멀/거칠기 배열이 서로 다름', () => {
  const brick = surfaceTextures('brick');
  const metal = surfaceTextures('metal');
  const wood = surfaceTextures('wood');
  const fabric = surfaceTextures('fabric');
  assert.notDeepEqual(brick.heightMap.image.data, wood.heightMap.image.data);
  assert.notDeepEqual(metal.roughnessMap.image.data, fabric.roughnessMap.image.data);
  assert.notDeepEqual(wood.normalMap.image.data, brick.normalMap.image.data);
  assert.equal(brick.map.colorSpace, THREE.SRGBColorSpace);
  assert.notEqual(brick.normalMap.colorSpace, THREE.SRGBColorSpace);
  assert.ok(SURFACE_PRESETS.metal.metalness > SURFACE_PRESETS.stone.metalness);
  assert.ok(SURFACE_PRESETS.fabric.roughness > SURFACE_PRESETS.paint.roughness);
  assert.ok(metal.metalnessMap.isDataTexture);
});

test('킹스크로스의 벽돌·바닥재·레일·침목을 다르게 판정', () => {
  const s = createStage(new THREE.Group(), []);
  assert.equal(inferSurfaceKind('#8a645b'), 'brick');
  assert.equal(inferSurfaceKind('#aeb8ba'), 'metal');
  assert.equal(inferSurfaceKind('#806450'), 'wood');
  assert.equal(inferSurfaceKind('#5b5754'), 'earth');
  const glass = s.paint('#a0bde3', false, 'glass');
  const metal = s.paint('#aeb8ba');
  const fabric = s.paint('#d19b8e', false, 'fabric');
  assert.ok(glass.isMeshPhysicalMaterial && glass.transparent);
  assert.ok(metal.metalness > .8);
  assert.ok(fabric.metalness === 0);
  assert.equal(s.box('#dddddd', 0, 1, 0, 1, 2, 1, undefined, 'stone').material.name, 'Surface / stone');
});

test('옷과 가방은 천·가죽, 버클은 금속이며 글로우는 시간 시스템 유지', () => {
  const people = readFileSync(new URL('../web/worlds/people.js', import.meta.url), 'utf8');
  const bags = readFileSync(new URL('../web/worlds/backpack.js', import.meta.url), 'utf8');
  assert.match(people, /buildCharacterMaterial/);
  const s = createStage(new THREE.Group(), []);
  const hero = makeModel(s, 'player-wizard', 'human',
    ['#534a61', '#e8c5ad', '#4d3936'], 1.7, { style: { face:'round',hair:'long',eyes:'wide' } });
  let garment = null;
  hero.root.traverse(mesh => {
    if (mesh.material?.name === 'Character / wizard / outfit') garment = mesh.material;
  });
  assert.ok(garment?.isMeshPhysicalMaterial, 'character outfit uses PBR');
  assert.ok(garment.sheen > 0, 'fabric sheen is supported');
  assert.match(bags, /style === 'leather' \? 'leather'/);
  assert.match(bags, /mat\(c\.metal, 'metal'\)/);
  const glow = worldMaterial('#ffcd88', 'common', true);
  assert.ok(glow.emissiveIntensity > 0);
  assert.equal(glow.map, null);
});

test('영화 바닥과 벽의 기존 아트에 노멀/거칠기 맵을 추가함', () => {
  const source = readFileSync(new URL('../web/worlds/film-surfaces.js', import.meta.url), 'utf8');
  assert.match(source, /export function finishDetailMaps/);
  assert.match(source, /normalMap, roughnessMap/);
  assert.match(source, /map\.repeat\.set\(repeatU, repeatV\)/);
});
