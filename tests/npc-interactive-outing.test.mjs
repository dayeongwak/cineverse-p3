import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import { companionChoices, resolveCompanionChoice } from '../web/worlds/npc-companion-activities.js';
import { createNpcCompanionWalk } from '../web/worlds/npc-companion-walk.js';
import { chooseCompanionGuideStop, createCompanionActivityProp } from '../web/worlds/npc-companion-guide.js';
import { normalizeJourneyAlbum } from '../web/worlds/journey-album.js';

function actor() {
  const model=new THREE.Group();model.position.set(0,0,0);
  new THREE.Group().add(model);
  const handSocket=new THREE.Group();model.add(handSocket);
  return {id:'mario-mushroom-1',name:'마을 친구',model,handSocket,height:1.5,floor:0,
    wait:4,stride:0,action:'look',phase:0,stops:[[0,0],[2,1]],pose() {}};
}
function room() {
  return {area:{id:'mushroom',width:30,depth:30,gates:[]},
    features:[{label:'버섯 마을 광장',x:7,z:0}],colliders:[],group:new THREE.Group()};
}

test('each active film has exactly three distinct, meaningful cooperative choices',()=>{
  for(const world of ['wizard','mario','frozen']) {
    const choices=companionChoices(world);
    assert.equal(choices.length,3);
    assert.equal(new Set(choices.map(c=>c.id)).size,3);
    for(const choice of choices) {
      assert.ok(choice.name.length>4);
      assert.ok(choice.description.length>12);
      assert.ok(choice.memory.length>5);
      assert.equal(resolveCompanionChoice(world,choice.id),choice);
    }
  }
  assert.deepEqual(companionChoices('spirit'),[]);
  assert.equal(resolveCompanionChoice('mario','__unknown'),null);
});

test('the interactive activity waits for a real choice, changes physical souvenir, records only a valid choice',()=>{
  const r=room(), a=actor(), controller=createNpcCompanionWalk(r,'mario');
  const priorDispatch=globalThis.dispatchEvent;
  const bus=new EventTarget();
  globalThis.dispatchEvent=bus.dispatchEvent.bind(bus);
  let prompt=null, records=[];
  const start=event=>{prompt=event.detail;event.preventDefault();};
  bus.addEventListener('cineverse-companion-activity-start',start);
  bus.addEventListener('cineverse-companion-activity-record',ev=>records.push(ev.detail));
  try {
    assert.equal(controller.guide(a,{x:0,z:0}),true);
    const goal=chooseCompanionGuideStop(r,a,{x:0,z:0});
    let time=0;
    for(let i=0;i<180&&!prompt;i++) {
      time+=.08;
      controller.update(.08,time,{x:Math.min(goal.x,a.model.position.x+2),z:goal.z});
    }
    assert.ok(prompt,'a real landmark arrival should emit a choice prompt');
    assert.equal(prompt.actor,a);
    assert.equal(prompt.label,'버섯 마을 광장');
    assert.equal(controller.guideStatus.mode,'activity');
    controller.update(.08,time+200,{x:goal.x,z:goal.z});
    assert.equal(controller.guideStatus.mode,'activity','selection does not time out');
    assert.equal(prompt.choose('invalid'),false);
    assert.equal(records.length,0);
    assert.equal(prompt.choose('coin'),true);
    assert.equal(prompt.choose('star'),false,'same prompt cannot reward twice');
    assert.equal(controller.selectedActivity,'coin');
    assert.equal(records.length,1);
    assert.equal(records[0].activityId,'coin');
    assert.equal(records[0].world,'mario');
    assert.ok(a.handSocket.getObjectByName('Companion guided outing souvenir'));
    controller.update(.08,time+201,{x:goal.x,z:goal.z});
    controller.update(.08,time+209,{x:goal.x,z:goal.z});
    assert.equal(controller.guideStatus,null);
    assert.equal(controller.current,a,'NPC returns to ordinary follow after activity');
    assert.equal(a.handSocket.getObjectByName('Companion guided outing souvenir'),undefined);
  } finally {
    controller.stop();
    if(priorDispatch===undefined)delete globalThis.dispatchEvent;
    else globalThis.dispatchEvent=priorDispatch;
  }
});

test('cancel and scene transition remove modal activity without gifting a memory',()=>{
  const r=room(), a=actor(), controller=createNpcCompanionWalk(r,'mario');
  const bus=new EventTarget();
  const priorDispatch=globalThis.dispatchEvent;
  globalThis.dispatchEvent=bus.dispatchEvent.bind(bus);
  let prompt=null, ended=0, recorded=0;
  bus.addEventListener('cineverse-companion-activity-start',event=>{prompt=event.detail;event.preventDefault();});
  bus.addEventListener('cineverse-companion-activity-end',()=>ended++);
  bus.addEventListener('cineverse-companion-activity-record',()=>recorded++);
  try {
    controller.guide(a,{x:0,z:0});
    const goal=chooseCompanionGuideStop(r,a,{x:0,z:0});
    let time=0;
    for(let i=0;i<180&&!prompt;i++){
      time+=.08;controller.update(.08,time,{x:Math.min(goal.x,a.model.position.x+2),z:goal.z});
    }
    assert.ok(prompt);
    assert.equal(prompt.skip(),true);
    assert.equal(prompt.choose('coin'),false);
    assert.equal(controller.guideStatus,null);
    assert.equal(controller.current,a);
    assert.equal(recorded,0);
    assert.equal(ended,1);
    controller.stop();
    assert.equal(a.followingPlayer,false);
  } finally {
    controller.stop();
    if(priorDispatch===undefined)delete globalThis.dispatchEvent;
    else globalThis.dispatchEvent=priorDispatch;
  }
});

test('choice-specific geometry is attached to and freed from existing NPC hand socket',()=>{
  const a=actor();
  for(const [world,id] of [['wizard','lumos'],['wizard','feather'],['mario','mushroom'],['frozen','snowflake']]) {
    const prop=createCompanionActivityProp(a,world,id);
    const root=a.handSocket.getObjectByName('Companion guided outing souvenir');
    assert.ok(root);
    assert.ok(root.children.length>0);
    assert.doesNotThrow(()=>prop.update(2.5));
    prop.dispose();
    assert.equal(a.handSocket.getObjectByName('Companion guided outing souvenir'),undefined);
  }
});

test('existing albums migrate safely and activity stamps are bounded and unique',()=>{
  const old=normalizeJourneyAlbum({visits:[],people:[],photos:[]});
  assert.deepEqual(old.activities,[]);
  const normalized=normalizeJourneyAlbum({activities:[
    {world:'wizard',area:'great',id:'lumos',actor:'주민',date:'2026-11-30'},
    {world:'wizard',area:'great',id:'lumos',actor:'주민',date:'2026-12-01'},
    {world:'mario',area:'mushroom',id:'mushroom',actor:'주민',date:'2026-11-30'},
    {world:'frozen',area:'market',id:'bad-choice',actor:'주민'},
    {world:'mario',area:'../bad',id:'coin',actor:'주민'},
  ]});
  assert.equal(normalized.activities.length,2);
  assert.equal(normalized.activities[0].date,'2026-12-01');
});

test('game input and journey album are wired to interactive activity without replacing story dialogue',()=>{
  const main=fs.readFileSync(new URL('../web/main.js',import.meta.url),'utf8');
  const core=fs.readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
  const album=fs.readFileSync(new URL('../web/worlds/journey-album.js',import.meta.url),'utf8');
  assert.match(main,/companionActivityPanel\.handleKey\(e\)/);
  assert.match(main,/journeyAlbum\.recordActivity\(event\.detail\)/);
  assert.match(core,/cineverse-companion-activity-open/);
  assert.match(album,/function recordActivity\(detail\)/);
  assert.match(core,/story\.dialogueOptions\(actor\)/);
});
