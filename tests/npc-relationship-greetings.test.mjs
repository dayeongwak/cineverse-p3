import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { createCast } from '../web/worlds/people.js';
import { createResidentBonds } from '../web/worlds/npc-friendship.js';
import {
  eligibleFriendlyVisitor, relationshipGreeting, greetingAction,
  friendshipInvitation,
} from '../web/worlds/npc-relationship-behavior.js';

function resident(id = 'mario-mushroom-1') {
  const parent = new THREE.Group();
  const model = new THREE.Group(); parent.add(model);
  return {id, name:'버섯 마을 주민', model, wait:100, floor:0};
}

test('친밀도 별 인사말은 NPC 기존 대사를 지우지 않고 추가된다', () => {
  const actor=resident(); const base='오늘 광장에 놀러 왔어?';
  assert.equal(relationshipGreeting(base,{level:0},actor),base);
  for(const level of [1,2,3]){
    const line=relationshipGreeting(base,{level},actor);
    assert.ok(line.endsWith(base));
    assert.ok(line.length>base.length);
  }
  assert.notEqual(relationshipGreeting(base,{level:2},actor),
    relationshipGreeting(base,{level:3},actor));
  assert.match(friendshipInvitation(actor,3),/손을 흔들어/);
  assert.match(friendshipInvitation(actor,1),/E로 이야기하기/);
  assert.equal(greetingAction(3),'celebrate');
});

test('친한 배경 NPC만 주기적으로 먼저 인사하며 스토리/방/쿨다운을 존중한다',()=>{
  const actor=resident();
  assert.equal(eligibleFriendlyVisitor(actor,'mario','mushroom',1,30),false);
  assert.equal(eligibleFriendlyVisitor(actor,'mario','mushroom',2,30),true);
  assert.equal(eligibleFriendlyVisitor(actor,'mario','castle',3,30),false);
  assert.equal(eligibleFriendlyVisitor({...actor,id:'peach'},'mario','mushroom',3,30),false);
  assert.equal(eligibleFriendlyVisitor(actor,'mario','mushroom',3,30,90),false);
  assert.equal(eligibleFriendlyVisitor(actor,'mario','mushroom',3,90,90),true);
  actor.followingPlayer=true;
  assert.equal(eligibleFriendlyVisitor(actor,'mario','mushroom',3,90),false);
});

test('친밀도 기록이 새 기능에도 그대로 연결되고 다른 영화와 섞이지 않는다',()=>{
  const memory = new Map();
  const bonds=createResidentBonds({storage:{
    getItem:key=>memory.get(key)??null,
    setItem:(key,value)=>memory.set(key,value),
  }});
  const actor=resident();
  bonds.meet('mario',actor);
  bonds.share({world:'mario',actorId:actor.id,actorName:actor.name,activityId:'star'});
  bonds.share({world:'mario',actorId:actor.id,actorName:actor.name,activityId:'coin'});
  assert.equal(eligibleFriendlyVisitor(actor,'mario','mushroom',bonds.level('mario',actor.id),10),true);
  assert.equal(bonds.level('frozen',actor.id),0);
});

test('실제 캐스트에서 자동 접근은 강제 대화가 아닌 안내만 실행되고 바쁜 동안 멈춘다',()=>{
  const stage=createStage(new THREE.Group(),[]);
  const stops=[[0,0,100,'look',0],[.8,.4,100,'look',0]];
  const row=['mario-mushroom-1','마을 친구','상인','human',
    ['#c3a3af','#e7bda2','#694936'],1.6,1.1,stops,'안녕',{}];
  const cast=createCast(stage,'mario',{},[row],new Set(),{
    areaId:'mushroom',readBondLevel:()=>2,
  });
  const actor=cast.actors[0];
  const priorDispatch=globalThis.dispatchEvent;
  const priorCustomEvent=globalThis.CustomEvent;
  class MockEvent { constructor(type,options={}){this.type=type;this.detail=options.detail;} }
  const invitations=[];
  globalThis.CustomEvent=MockEvent;
  globalThis.dispatchEvent=event=>{if(event.type==='movie-worlds-npc-invitation')invitations.push(event.detail);};
  try{
    const initialX=actor.model.position.x;
    for(let i=0;i<25;i++)cast.update(.12,100+i*.12,{x:4,z:0},0,{busy:true});
    assert.equal(invitations.length,0);
    assert.equal(actor.model.position.x,initialX);
    for(let i=0;i<100;i++)cast.update(.12,103+i*.12,{x:4,z:0},0,{busy:false});
    assert.equal(invitations.length,1);
    assert.equal(invitations[0].level,2);
    assert.equal(invitations[0].actor,actor);
    for(let i=0;i<80;i++)cast.update(.12,115+i*.12,{x:4,z:0},0,{busy:false});
    assert.equal(invitations.length,1,'짧은 시간 반복 초대 금지');
  }finally{
    globalThis.dispatchEvent=priorDispatch;
    globalThis.CustomEvent=priorCustomEvent;
  }
});
