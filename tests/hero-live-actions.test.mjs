import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { createNpcRoutines } from '../web/worlds/npc-routines.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';
import { createHeroActionDirector, partnerFor, partnerTarget } from '../web/worlds/hero-action-director.js';
import { COOPERATIVE_TASKS, QUIDDITCH_HOOPS, JUMP_PLATFORMS, createHeroAdventures } from '../web/worlds/hero-adventures.js';

function makeDirector() {
  return createHeroActionDirector({stations: COOPERATIVE_TASKS, platforms: JUMP_PLATFORMS, hoops: QUIDDITCH_HOOPS});
}
function makeContext(world,area,x=0,z=0) {
  const group = new THREE.Group();
  return {world,area,room:{group},player:{pos:new THREE.Vector3(x,0,z)}};
}

test('다섯 영화의 대표 활동이 기존 주인공과 연결됨', () => {
  for (const [type,world,actor] of [
    ['quidditch','wizard','harry'], ['chores','spirit','chihiro'],
    ['memoryPuzzle','emotion','joy'], ['jump','mario','mario'],
    ['kart','mario','peach'], ['icePuzzle','frozen','elsa']
  ]) {
    assert.equal(partnerFor(type).world,world);
    assert.equal(partnerFor(type).id,actor);
  }
  assert.equal(partnerFor('invalid'), null);
});

test('스테이션·점프·퀴디치 위치를 실제 활동 데이터에서 읽음', () => {
  const params={stations:COOPERATIVE_TASKS,platforms:JUMP_PLATFORMS,hoops:QUIDDITCH_HOOPS,player:{pos:new THREE.Vector3(5,0,7)}};
  assert.ok(partnerTarget('chores',0,params).x < partnerTarget('chores',1,params).x);
  assert.equal(partnerTarget('jump',2,params).y,JUMP_PLATFORMS[2].y + .025);
  assert.ok(partnerTarget('quidditch',1,params).y > 0);
  assert.equal(partnerTarget('kart',0,params).x,7.45);
});

test('협동 중 주인공 지시가 하나만 생성되며 스테이션 간 부드럽게 이동함', () => {
  const director=makeDirector(),ctx=makeContext('spirit','baths');
  const challenge={type:'chores',stage:0};
  const first=director.update(ctx,challenge,.016);
  assert.equal(first.id,'chihiro');
  assert.equal(first.source,'hero-action-director');
  assert.equal(ctx.room.group.getObjectByName('Hero companion action effects')?.visible,true);
  const original=first.x;
  challenge.stage=1;
  const next=director.update(ctx,challenge,.016);
  assert.ok(next.x > original && next.x-original < .1, 'does not teleport between stations');
  for(let i=0;i<100;i++)director.update(ctx,challenge,.05);
  assert.ok(ctx.room.group.userData.heroScene.x > 2);
  assert.equal(ctx.room.group.children.filter(c=>c.name==='Hero companion action effects').length,1);
});

test('완료 후 잠깐 응원하고 취소·다른 세계 이동 시 전부 정리', () => {
  const director=makeDirector(),ctx=makeContext('frozen','iceHall');
  director.update(ctx,{type:'icePuzzle',stage:2},.016);
  director.stationDone();
  assert.equal(director.update(ctx,{type:'icePuzzle',stage:2},.016).action,'ice');
  director.completed();
  assert.equal(director.update(ctx,null,.016).action,'greet');
  for(let i=0;i<60;i++)director.update(ctx,null,.05);
  assert.equal(ctx.room.group.userData.heroScene,undefined);
  director.update(ctx,{type:'icePuzzle',stage:0},.016);
  director.reset();
  assert.equal(ctx.room.group.userData.heroScene,undefined);
  assert.equal(ctx.room.group.getObjectByName('Hero companion action effects').visible,false);
});

test('기존 NPC 모델을 재사용하고 같은 캐릭터를 중복 생성하지 않음', () => {
  const ctx=makeContext('spirit','baths');
  const room=ctx.room;
  room.area=spiritedLayout.byId.baths;
  room.colliders=[];
  room.s=createStage(room.group,room.colliders);
  let visitors=[];
  room.cast={setVisitors(v){visitors=v;}};
  const baseRoster=new Map(Object.keys(spiritedLayout.byId).map(id=>[id,[]]));
  const routines=createNpcRoutines('spirit',spiritedLayout,baseRoster,()=>room);
  const director=makeDirector();
  const scene=director.update(ctx,{type:'chores',stage:0},.016);
  routines.update(room,.016,.016,null,ctx.player.pos);
  assert.equal(visitors.filter(actor=>actor.id==='chihiro').length,1);
  const actor=visitors.find(actor=>actor.id==='chihiro');
  assert.equal(actor.activity,scene.activity);
  assert.equal(actor.model.position.x,scene.x);
  director.reset();
  routines.update(room,.016,.032,null,ctx.player.pos);
  assert.equal(room.group.userData.heroScene,undefined);
});

class FakeElement {
  constructor(){this.hidden=false;this.style={};this.children=[];this.textContent='';this.events={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=[...children];}
  setAttribute(){}
  addEventListener(event,callback){this.events[event]=callback;}
  focus(){}
  click(){this.events.click?.();}
  get firstElementChild(){return this.children[0]??null;}
}
function withDocument(run){
  const before=globalThis.document;
  globalThis.document={body:{append(){}},createElement(){return new FakeElement();}};
  try{return run();}finally{globalThis.document=before;}
}
test('기존 활동 시작과 취소가 동행 연출을 연결·해제함',()=>withDocument(()=>{
  const ctx=makeContext('emotion','headquarters');
  const progress={state:{},save(){}};
  const adventures=createHeroAdventures({progress,notify(){},context:()=>ctx,guide(){return true;},startBroom(){return true;},startKart(){return true;}});
  assert.equal(adventures.startChallenge('memoryPuzzle'),true);
  adventures.update(.016);
  assert.equal(ctx.room.group.userData.heroScene.id,'joy');
  adventures.activateCoop('memoryPuzzle',0);
  adventures.update(.016);
  assert.ok(ctx.room.group.userData.heroScene);
  adventures.stopChallenge('활동을 취소했어.');
  assert.equal(ctx.room.group.userData.heroScene,undefined);
}));

test('퀴디치·점프·카트·수건·기억·눈꽃 모든 현장에 주인공이 표시됨', () => {
  const list=[['wizard','pitch','quidditch','harry'],['mario','jungle','jump','mario'],
    ['mario','rainbow','kart','peach'],['spirit','baths','chores','chihiro'],
    ['emotion','headquarters','memoryPuzzle','joy'],['frozen','iceHall','icePuzzle','elsa']];
  for(const [world,area,type,id] of list){
    const ctx=makeContext(world,area);
    const director=makeDirector();
    const scene=director.update(ctx,{type,stage:0},.016);
    assert.equal(scene.id,id);
    assert.equal(ctx.room.group.userData.heroScene.id,id);
    assert.equal(ctx.room.group.getObjectByName('Hero companion action effects').visible,true);
    director.reset();
    assert.equal(ctx.room.group.userData.heroScene,undefined);
  }
});
