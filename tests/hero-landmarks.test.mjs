import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { decorateHeroLandmarks } from '../web/worlds/hero-landmarks.js';

const targets = {
 wizard: { id:'great',width:22,depth:28 },
 spirit: { id:'boiler',width:18,depth:20 },
 emotion: { id:'headquarters',width:27,depth:24 },
 mario: { id:'peachCastle',width:27,depth:26 },
 frozen: { id:'iceHall',width:24,depth:24 },
};

test('대표 장소 5곳에 벽면/천장 기반 3D 장식과 조명 메쉬가 추가됨',()=>{
 for (const [world,area] of Object.entries(targets)) {
  const group=new THREE.Group(), colliders=[];
  const stage=createStage(group,colliders);
  const result=decorateHeroLandmarks({s:stage,area},world);
  assert.ok(result>6,world);
  assert.equal(group.userData.heroLandmarks.count,result);
  assert.equal(colliders.length,0,'new landmark should not block walking');
  for(const effect of stage.effects)effect(1.05);
  let physical=0,transparent=0;
  group.traverse(obj=>{
   if(obj.isMesh && obj.material.isMeshPhysicalMaterial)physical++;
   if(obj.isMesh&&obj.material.transparent)transparent++;
  });
  assert.ok(physical>0,world);
 }
});
