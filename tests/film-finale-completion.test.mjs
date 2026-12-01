import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { FINALE_QUESTS, finaleMissionRows, installFinaleMissions } from '../web/worlds/film-finale-quests.js';
import { createWorldSave } from '../web/worlds/world-save.js';

test('영화와 관계없는 3번 E 클릭 최종 미션은 세 세계에서 모두 사라짐',()=>{
  assert.equal(FINALE_QUESTS.length,0);
  for(const world of ['wizard','mario','frozen']) {
    const room={area:{id:'bowserAirship'},s:createStage(new THREE.Group(),[]),
      features:[],interactables:[]};
    installFinaleMissions(room,world,{});
    assert.equal(room.interactables.length,0);
    assert.equal(room.features.length,0);
    assert.deepEqual(finaleMissionRows(world,{}),[]);
  }
});
test('기존 세이브의 과거 미션 기록은 지워지지 않지만 신규 보상은 지급되지 않음',()=>{
  let saved=JSON.stringify({sceneQuests:['fm:bowserAirship:3'],rewarded:[]});
  const store=createWorldSave({getItem:()=>saved,setItem:(_,v)=>{saved=v;}});
  const before=store.state.coins;
  store.save();
  assert.equal(store.state.coins,before);
  assert.ok(store.state.sceneQuests.includes('fm:bowserAirship:3'));
});
