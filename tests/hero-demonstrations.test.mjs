import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildDemonstration, sampleDemonstration, demonstrationInfo } from '../web/worlds/hero-demonstrations.js';
import { createHeroActionDirector } from '../web/worlds/hero-action-director.js';
import { COOPERATIVE_TASKS, JUMP_PLATFORMS, QUIDDITCH_HOOPS, createHeroAdventures } from '../web/worlds/hero-adventures.js';
import { createNpcRoutines } from '../web/worlds/npc-routines.js';
import { createStage } from '../web/worlds/stage.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';

const schedule = [
  ['wizard', 'pitch', 'quidditch', 'harry'],
  ['spirit', 'baths', 'chores', 'chihiro'],
  ['emotion', 'headquarters', 'memoryPuzzle', 'joy'],
  ['mario', 'rainbow', 'kart', 'peach'],
];
const director = () => createHeroActionDirector({ stations: COOPERATIVE_TASKS, platforms: JUMP_PLATFORMS, hoops: QUIDDITCH_HOOPS });
const context = (world,area) => ({world,area,room:{group:new THREE.Group()},player:{pos:new THREE.Vector3(0,0,4)}});
const args = {stations:COOPERATIVE_TASKS, platforms:JUMP_PLATFORMS, hoops:QUIDDITCH_HOOPS,player:{pos:new THREE.Vector3(0,0,4)}};

test('모든 영화 공동 활동에 실제 위치를 사용하는 시범 경로가 있음',()=>{
  for(const [, , type] of schedule){
    const script=buildDemonstration(type,args);
    assert.ok(script, type);
    assert.ok(script.points.length>=3);
    assert.ok(script.hint.length>10);
    assert.ok(script.points.every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
    const middle=sampleDemonstration(script,script.duration/2);
    assert.ok(middle.progress>0.4&&middle.progress<0.6);
    assert.equal(sampleDemonstration(script,script.duration+1).finished,true);
  }
  assert.equal(demonstrationInfo('unknown'),null);
  assert.equal(buildDemonstration('unknown',args),null);
});

test('퀴디치 시범은 실제 슛 동작이 있고 콩 점프 시범은 제거',()=>{
  assert.equal(buildDemonstration('jump',args),null);
  assert.equal(buildDemonstration('icePuzzle',args),null);
  const quidditch=buildDemonstration('quidditch',args);
  assert.equal(sampleDemonstration(quidditch,quidditch.duration*.90).action,'throw');
});

test('허용한 영화 연출은 원래 NPC 모델 하나로 재생·정리',()=>{
  for(const [world,area,type,id] of schedule){
    const ctx=context(world,area), d=director();
    assert.equal(d.startDemonstration(ctx,type),true);
    assert.equal(d.demonstrating,true);
    let first=d.update(ctx,null,.016);
    assert.equal(first.id,id);
    assert.equal(ctx.room.group.userData.heroScene.id,id);
    let last=first;
    for(let i=0;i<220&&d.demonstrating;i++){
      last=d.update(ctx,null,.05);
    }
    assert.equal(d.demonstrating,false);
    assert.equal(last.demonstrationFinished,type);
    assert.equal(ctx.room.group.userData.heroScene,undefined);
    assert.equal(ctx.room.group.children.filter(x=>x.name==='Hero companion action effects').length,1);
    assert.equal(ctx.room.group.getObjectByName('Hero companion action effects').visible,false);
  }
});

test('허용한 퀴디치 시범은 다른 지역으로 넘어갈 때 종료',()=>{
  const d=director(),c=context('wizard','pitch');
  assert.equal(d.startDemonstration(c,'quidditch'),true);
  d.update(c,null,.03);
  assert.equal(d.cancelDemonstration(),true);
  assert.equal(d.cancelDemonstration(),false);
  assert.equal(c.room.group.userData.heroScene,undefined);
  d.startDemonstration(c,'quidditch');
  d.update(c,null,.03);
  d.update(context('wizard','great'),null,.03);
  assert.equal(d.demonstrating,false);
});

test('실제 활동 시작 시 시범이 중단되고 공동 미션 동작이 시작됨',()=>{
  const d=director(),c=context('spirit','baths');
  d.startDemonstration(c,'chores');
  d.update(c,null,.1);
  assert.equal(d.demonstrating,true);
  const frame=d.update(c,{type:'chores',stage:0},.016);
  assert.equal(d.demonstrating,false);
  assert.equal(frame.id,'chihiro');
  d.reset();
});

test('실제 치히로 NPC와 시범 장면을 공유하여 중복 캐릭터 생성 방지',()=>{
  const c=context('spirit','baths'),room=c.room;
  room.area=spiritedLayout.byId.baths;room.colliders=[];
  room.s=createStage(room.group,room.colliders);
  let visitors=[];
  room.cast={setVisitors(v){visitors=v;}};
  const baseRoster=new Map(Object.keys(spiritedLayout.byId).map(id=>[id,[]]));
  const routines=createNpcRoutines('spirit',spiritedLayout,baseRoster,()=>room);
  const d=director();
  d.startDemonstration(c,'chores');
  d.update(c,null,.05);
  routines.update(room,.05,.05,null,c.player.pos);
  assert.equal(visitors.filter(x=>x.id==='chihiro').length,1);
  d.reset();
  routines.update(room,.05,.10,null,c.player.pos);
  assert.equal(room.group.userData.heroScene,undefined);
});

class FakeElement {
  constructor(){this.hidden=false;this.style={};this.children=[];this.textContent='';this.events={};}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  setAttribute(){}
  addEventListener(event,fn){this.events[event]=fn;}
  focus(){}
  get firstElementChild(){return this.children[0]??null;}
}
test('제거된 마리오 발판 미션과 시범은 대화 메뉴에 나타나지 않음',()=>{
  const old=globalThis.document;
  globalThis.document={createElement:()=>new FakeElement(),body:{append(){}}};
  try {
    const c=context('mario','jungle'),progress={state:{},save(){throw Error('no save')}};
    const game=createHeroAdventures({progress,notify:()=>{},context:()=>c,
      guide:()=>true,startBroom:()=>true,startKart:()=>true});
    assert.deepEqual(game.chooseOffer({id:'mario'}),[]);
    assert.equal(game.startDemonstration('jump'),false);
    assert.equal(game.startChallenge('jump'),false);
  } finally {globalThis.document=old;}
});

test('해리의 시범 슛에는 골대 방향으로 실제 이동하는 3D 공이 나타남',()=>{
  const d=director(),c=context('wizard','pitch');
  d.startDemonstration(c,'quidditch');
  for(let i=0;i<135;i++)d.update(c,null,.05);
  const effect=c.room.group.getObjectByName('Hero companion action effects');
  const ball=effect.children.find(x=>x.isMesh&&x.geometry?.type==='SphereGeometry');
  assert.ok(ball,'practice ball geometry exists');
  assert.equal(ball.visible,true);
  const before=ball.position.clone();
  d.update(c,null,.05);
  assert.ok(ball.position.distanceTo(before)>0);
  d.cancelDemonstration();
  assert.equal(effect.visible,false);
});
