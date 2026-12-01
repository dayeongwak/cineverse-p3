import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { chooseCompanionGuideStop, guideActivity } from '../web/worlds/npc-companion-guide.js';
import { createNpcCompanionWalk } from '../web/worlds/npc-companion-walk.js';
import fs from 'node:fs';

function background(x=0,z=0,id='mario-mushroom-1') {
  const model=new THREE.Group();model.position.set(x,0,z);
  const parent=new THREE.Group();parent.add(model);
  const handSocket=new THREE.Group();model.add(handSocket);
  return {id,name:'마을 주민',model,handSocket,height:1.5,floor:0,
    wait:4,stride:0,action:'look',phase:0,stops:[[0,0],[2,1]],pose(){}};
}
function scene(features=[{label:'버섯 마을 광장',x:7,z:0}]) {
  return {area:{id:'mushroom',width:30,depth:30,gates:[]},features,
    colliders:[],group:new THREE.Group()};
}

test('guide target selects an actual, reachable map landmark instead of inventing one',()=>{
  const goal=chooseCompanionGuideStop(scene(),background(),{x:0,z:0});
  assert.equal(goal?.label,'버섯 마을 광장');
  assert.equal(goal?.kind,'landmark');
  assert.ok(Math.hypot(goal.x-7,goal.z)<2);
  assert.ok(Math.hypot(goal.x,goal.z)>2);
});

test('guide stop avoids gate hotzones and remains inside the room',()=>{
  const r=scene([{label:'출입구 앞',x:12.8,z:0}]);
  r.area.gates=[{x:10,z:0,floor:0}];
  const target=chooseCompanionGuideStop(r,background(),{x:0,z:0});
  assert.ok(target);
  assert.ok(Math.abs(target.x)<14.15&&Math.abs(target.z)<14.15);
  assert.ok(Math.hypot(target.x-10,target.z)>2.4);
});

test('guide controls use only background residents and never hijack story actors',()=>{
  const r=scene();
  const notices=[];
  const guide=createNpcCompanionWalk(r,'mario',msg=>notices.push(msg));
  assert.equal(guide.guide(background(0,0,'peach'),{x:0,z:0}),false);
  const a=background();
  assert.equal(guide.options(a,true,{x:0,z:0}).length,2);
  assert.equal(guide.guide(a,{x:0,z:0}),true);
  assert.equal(guide.current,a);
  assert.equal(a.followingPlayer,true);
  assert.equal(guide.guideStatus.mode,'guide');
  assert.match(notices.at(-1),/안내/);
  assert.match(guide.options(a,true,{x:0,z:0})[0][0],/마치기/);
  guide.stop();
  assert.equal(a.followingPlayer,false);
  assert.equal(guide.guideStatus,null);
});

test('NPC pauses if player falls behind, resumes near player, and never teleports',()=>{
  const a=background();
  const guide=createNpcCompanionWalk(scene([{label:'멀리 있는 조형물',x:11,z:0}]),'mario');
  assert.equal(guide.guide(a,{x:0,z:0}),true);
  let time=1;
  for(let i=0;i<50;i++){time+=.08;guide.update(.08,time,{x:0,z:0});}
  const pausedX=a.model.position.x;
  assert.equal(guide.guideStatus.waiting,true);
  for(let i=0;i<10;i++){time+=.08;guide.update(.08,time,{x:0,z:0});}
  assert.equal(a.model.position.x,pausedX);
  guide.update(.08,time+.08,{x:pausedX,z:0});
  assert.equal(guide.guideStatus.waiting,false);
  assert.ok(a.model.position.x>=pausedX);
  guide.stop();
});

test('at the destination, play a film-specific activity then return to ordinary walking',()=>{
  const a=background();
  const guide=createNpcCompanionWalk(scene(),'mario');
  assert.equal(guide.guide(a,{x:0,z:0}),true);
  let time=0;
  const goal=chooseCompanionGuideStop(scene(),a,{x:0,z:0});
  let arrived=false;
  for(let i=0;i<180;i++) {
    time+=.08;
    const player={x:Math.min(goal.x,a.model.position.x+2),z:goal.z};
    guide.update(.08,time,player);
    if(guide.guideStatus?.mode==='activity'){arrived=true;break;}
  }
  assert.equal(arrived,true);
  assert.ok(a.handSocket.getObjectByName('Companion guided outing souvenir'));
  guide.update(.08,time+7,{x:goal.x,z:goal.z});
  assert.equal(guide.guideStatus,null);
  assert.equal(a.handSocket.getObjectByName('Companion guided outing souvenir'),undefined);
  assert.equal(guide.current,a);
  assert.equal(a.followingPlayer,true);
  guide.stop();
});

test('pause, room transition and guide cancellation do not strand a follower',()=>{
  const a=background(),m=createNpcCompanionWalk(scene(),'mario');
  m.guide(a,{x:0,z:0});
  const original=a.model.position.x;
  m.update(.1,1,{x:3,z:0},{busy:true});
  assert.equal(a.model.position.x,original);
  assert.equal(m.cancelGuide(),true);
  assert.equal(m.guideStatus,null);
  assert.equal(a.followingPlayer,true);
  m.stop();
  assert.equal(a.followingPlayer,false);
});

test('guided outings integrate with dialogue, cleanup, and silent ambient systems',()=>{
  const core=fs.readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
  const social=fs.readFileSync(new URL('../web/worlds/npc-social-life.js',import.meta.url),'utf8');
  assert.match(core,/companionWalk\?\.options\(actor, !story\.busy && !room\?\.kart\?\.driving, player\.pos\)/);
  assert.match(core,/npcGuideHint\.hidden = hideGuideHint/);
  assert.match(core,/oldRoom\.companionWalk\?\.stop\(\)/);
  assert.match(social,/!actor\.followingPlayer/);
  assert.equal(guideActivity('wizard').action,'book');
  assert.equal(guideActivity('frozen').action,'ice');
});
