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
  ['mario', 'jungle', 'jump', 'mario'],
  ['mario', 'rainbow', 'kart', 'peach'],
  ['frozen', 'iceHall', 'icePuzzle', 'elsa'],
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

test('마리오 시범은 실제 높이 변화가 있고, 퀴디치는 끝부분에 공 던지기 동작',()=>{
  const jump=buildDemonstration('jump',args);
  const yStart=sampleDemonstration(jump,0).y;
  const yFlight=sampleDemonstration(jump,jump.duration/4).y;
  assert.ok(yFlight>yStart+.5);
  const spell=buildDemonstration('quidditch',args);
  assert.equal(sampleDemonstration(spell,spell.duration*.90).action,'throw');
});

test('기존 NPC 모델 하나만 사용하여 6가지 시범을 재생·정리',()=>{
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

test('시범이 다른 지역으로 새어 나가지 않고, 취소 시 바로 원래 NPC로 복귀',()=>{
  const d=director(),c=context('frozen','iceHall');
  assert.equal(d.startDemonstration(c,'icePuzzle'),true);
  d.update(c,null,.03);
  assert.equal(d.cancelDemonstration(),true);
  assert.equal(d.cancelDemonstration(),false);
  assert.equal(c.room.group.userData.heroScene,undefined);
  assert.equal(d.startDemonstration(c,'quidditch'),false);
  d.startDemonstration(c,'icePuzzle');
  d.update(c,null,.03);
  d.update(context('frozen','market'),null,.03);
  assert.equal(d.demonstrating,false);
  assert.equal(c.room.group.userData.heroScene,undefined);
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
test('대화에서 시범 시작, Esc 취소, 미션 진행도 미변경',()=>{
  const old=globalThis.document;
  globalThis.document={createElement:()=>new FakeElement(),body:{append(){}}};
  try {
    const c=context('mario','jungle'), messages=[],state={marioJumpWins:0},progress={state,save(){throw Error('시범은 저장하면 안 됨');}};
    const game=createHeroAdventures({progress,notify:s=>messages.push(s),context:()=>c,guide:()=>true,startBroom:()=>true,startKart:()=>true});
    const options=game.chooseOffer({id:'mario'});
    const demo=options.find(([label])=>label.includes('시범'));
    assert.ok(demo);
    demo[1]();
    assert.equal(game.demonstrating,true);
    game.update(.1);
    assert.equal(c.room.group.userData.heroScene.id,'mario');
    assert.equal(game.key({code:'Escape',repeat:false}),true);
    assert.equal(game.demonstrating,false);
    assert.equal(state.marioJumpWins,0);
    assert.equal(c.room.group.userData.heroScene,undefined);
    game.leave();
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
