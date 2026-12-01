import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {
  addGreatHallHeroDetails,addPeachCastleHeroDetails,addIceHallHeroDetails,
  HERO_SCENE_BUDGETS,
} from '../web/worlds/hero-scene-detail-pass.js';
import {arrivalProfile} from '../web/worlds/cinematic-arrival.js';

const read=(name)=>readFileSync(new URL(`../web/worlds/${name}`,import.meta.url),'utf8');
function setup(builder) {
  const room=new THREE.Group(),effects=[];
  const decor=builder(room,effects);
  const meshes=[],lights=[];
  decor.traverse((node)=>{
    if(node.isMesh) meshes.push(node);
    if(node.isLight) lights.push(node);
  });
  return {room,decor,effects,meshes,lights};
}

test('Three hero passes integrate with the active scene builders and keep all colliders unchanged',()=>{
  for(const [file,call] of [
    ['layout-hogwarts.js',/addGreatHallHeroDetails\(s\.group, s\.effects\)/],
    ['layout-mario.js',/addPeachCastleHeroDetails\(root, s\.effects\)/],
    ['layout-frozen.js',/addIceHallHeroDetails\(s\.group, s\.effects\)/],
  ]) assert.match(read(file),call);
  assert.ok(Object.isFrozen(HERO_SCENE_BUDGETS));
  for(const builder of [addGreatHallHeroDetails,addPeachCastleHeroDetails,addIceHallHeroDetails]){
    const {room,decor,lights,meshes,effects}=setup(builder);
    assert.equal(room.children.length,1);
    assert.equal(decor.userData.pureDecoration,true);
    assert.equal(lights.length,2);
    assert.ok(lights.every(light=>light.isPointLight && !light.castShadow));
    assert.ok(meshes.length>=4);
    assert.ok(meshes.every(mesh=>!mesh.castShadow));
    assert.ok(meshes.some(mesh=>mesh.isInstancedMesh));
    for(const tick of effects){assert.doesNotThrow(()=>tick(21));}
  }
});

test('Great Hall creates reflective instanced goblets and subtle floor relief',()=>{
  const {meshes,decor}=setup(addGreatHallHeroDetails);
  const bowls=meshes.find(mesh=>mesh.name.includes('gold cup bowls'));
  assert.equal(bowls?.count,HERO_SCENE_BUDGETS.great.tablePlaceSettings);
  assert.ok(bowls.material.metalness>.65);
  const floor=meshes.find(mesh=>mesh.name.includes('floor marquetry'));
  assert.ok(floor.count>=15);
  assert.equal(decor.children.filter(node=>node.name.includes('contact-occlusion')).length,4);
});

test('Peach Castle has true extruded 3D crests and reflective finish without blocking doors',()=>{
  const {meshes,lights}=setup(addPeachCastleHeroDetails);
  assert.equal(meshes.find(mesh=>mesh.name.includes('raised rosettes')).count,16);
  const crests=meshes.filter(mesh=>mesh.name==='Bevelled royal star crest');
  assert.equal(crests.length,2);
  assert.ok(crests.every(mesh=>mesh.geometry.type==='ExtrudeGeometry'));
  assert.ok(crests.every(mesh=>Math.abs(mesh.position.x)>2.5));
  assert.ok(lights.every(light=>light.distance<=9));
});

test('Ice Hall reuses environment-map compatible PBR materials instead of planar reflection pass',()=>{
  const {meshes,decor,effects}=setup(addIceHallHeroDetails);
  const facets=meshes.find(mesh=>mesh.name.includes('iridescent facets'));
  const floor=meshes.find(mesh=>mesh.name.includes('specular panes'));
  assert.equal(facets.count,18);
  assert.ok(facets.material.isMeshPhysicalMaterial);
  assert.ok(facets.material.iridescence>.4);
  assert.ok(floor.material.clearcoat>.8);
  assert.equal(decor.children.filter(node=>node.name.includes('contact-occlusion')).length,2);
  assert.equal(effects.length,3);
  assert.ok(!meshes.some(mesh=>mesh.name.toLowerCase().includes('reflector')));
});

test('Hero rooms retain short film-specific lens moves and no camera takeover',()=>{
  const great=arrivalProfile('wizard','대연회장');
  const peach=arrivalProfile('mario','버섯 왕국 · 피치 성 광장');
  const ice=arrivalProfile('frozen','얼음궁전 눈꽃 홀');
  assert.ok(great.zoom>3 && great.duration<3.1);
  assert.ok(peach.zoom>3 && peach.duration<3.1);
  assert.ok(ice.zoom>3 && ice.duration<3.1);
});
