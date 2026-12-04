import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createResidentBonds, bondTier, normalizeResidentBonds} from '../web/worlds/npc-friendship.js';
import {companionChoices, resolveCompanionChoice} from '../web/worlds/npc-companion-activities.js';
import {createCinemaMemoryGallery, memoryGallerySummary} from '../web/cinema-memory-gallery.js';
import {normalizeJourneyAlbum} from '../web/worlds/journey-album.js';
import {createNpcCompanionWalk} from '../web/worlds/npc-companion-walk.js';

function storage(){
 const data=new Map();return {getItem:key=>data.get(key)??null,
   setItem:(key,value)=>data.set(key,value), data};
}
function actor(){const model=new THREE.Group();new THREE.Group().add(model);
 const handSocket=new THREE.Group();model.add(handSocket);
 return {id:'mario-mushroom-1',name:'마을 친구',floor:0,height:1.5,model,handSocket,
   wait:0,stride:0,action:'look',phase:0,stops:[[0,0],[2,1]],pose(){}};
}
function room(){return {area:{id:'mushroom',width:30,depth:30,gates:[]},
  features:[{label:'마을 광장',x:7,z:0}],colliders:[],group:new THREE.Group()};}

test('friendship remembers per-NPC encounters and unique activities across reloads',()=>{
 const st=storage();const friends=createResidentBonds({storage:st});
 const a=actor();assert.equal(friends.meet('mario',a),true);
 assert.equal(friends.meet('mario',a),false);
 assert.equal(friends.get('mario',a.id).points,1);
 const share=id=>friends.share({world:'mario',actorId:a.id,actorName:a.name,activityId:id});
 assert.equal(share('star'),true);assert.equal(share('star'),false);
 assert.equal(friends.level('mario',a.id),1);
 assert.equal(share('coin'),true);assert.equal(friends.level('mario',a.id),2);
 assert.equal(friends.get('mario',a.id).name,'마을 친구');
 assert.equal(friends.entries().length,1);
 const restored=createResidentBonds({storage:st});
 assert.equal(restored.get('mario',a.id).points,3);
 assert.equal(restored.level('wizard',a.id),0);
 assert.equal(restored.level('mario','wrong-resident'),0);
});

test('special outing stays locked before close friendship and unlocks as a fourth choice',()=>{
 for(const world of ['wizard','mario','frozen']){
   assert.equal(companionChoices(world).length,3);
   assert.equal(companionChoices(world,1).length,3);
   const choices=companionChoices(world,2);
   assert.equal(choices.length,4);
   assert.equal(choices[3].minLevel,2);
   assert.equal(resolveCompanionChoice(world,choices[3].id)?.memory,choices[3].memory);
 }
});

test('legacy memory album survives; friendship memory is an additional valid activity',()=>{
 const raw={visits:[{world:'wizard',area:'hall'}],activities:[
  {world:'frozen',area:'market',id:'friendship-aurora',actor:'친구',date:'2026-11-30'}]};
 const data=normalizeJourneyAlbum(raw);
 assert.equal(data.visits.length,1);
 assert.equal(data.activities[0].id,'friendship-aurora');
 assert.equal(memoryGallerySummary(data).find(x=>x.world==='frozen').moments,1);
});

test('gallery summary never invents memories and is divided by each world',()=>{
 const empty=memoryGallerySummary({});
 assert.deepEqual(empty.map(x=>x.moments),[0,0,0]);
 const records={visits:[{world:'mario'},{world:'mario'}],
   activities:[{world:'mario'},{world:'frozen'}],photos:[{world:'wizard'}]};
 assert.deepEqual(memoryGallerySummary(records).map(x=>[x.visits,x.moments,x.photos]),
  [[0,0,1],[2,1,0],[0,1,0]]);
});

test('physical gallery frames are real 3D meshes with no colliders and refresh textures',()=>{
 const original=globalThis.document;
 globalThis.document={createElement:tag=>{
   assert.equal(tag,'canvas');
   return {width:0,height:0,getContext(){return {
    fillRect(){},strokeRect(){},fillText(){},set fillStyle(v){},set textAlign(v){},
    set lineWidth(v){},set strokeStyle(v){},set font(v){}
   };}};
 }};
 try{
  const lobby=new THREE.Group();const gallery=createCinemaMemoryGallery(lobby);
  assert.equal(lobby.getObjectByName('CINEVERSE Memory Gallery')?.children.length,6);
  assert.equal(gallery.nearest(new THREE.Vector3(21.7,0,11.60))!==null,true);
  assert.equal(gallery.nearest(new THREE.Vector3(0,0,0)),null);
  gallery.setSource(()=>({activities:[{world:'wizard'}]}));
  assert.equal(gallery.summary()[0].moments,1);
  gallery.dispose();assert.equal(lobby.children.length,0);
 }finally{globalThis.document=original;}
});

test('shared outing keeps old companion method signature and accepts dynamic friendship',()=>{
 const a=actor();const r=room();const bond=createResidentBonds({storage:storage()});
 const guide=createNpcCompanionWalk(r,'mario',()=>{},(world,id)=>bond.level(world,id));
 assert.equal(guide.start(a),true);
 assert.equal(guide.current,a);
 assert.ok(guide.options(a,true,new THREE.Vector3(1,0,0)).length>=1);
 guide.stop();
 assert.equal(guide.current,null);
 assert.equal(bondTier(3).level,2);
 assert.deepEqual(normalizeResidentBonds({"bad/value":{met:true}}),{});
});

test('actual guide controller rejects a locked bonus, permits it for a close friend',()=>{
 const original=globalThis.dispatchEvent;
 const bus=new EventTarget();globalThis.dispatchEvent=bus.dispatchEvent.bind(bus);
 const records=[];
 bus.addEventListener('cineverse-companion-activity-record',event=>records.push(event.detail));
 try{
  for(const level of [0,2]){
   const a=actor(),r=room();let prompt=null;
   const onStart=event=>{prompt=event.detail;event.preventDefault();};
   bus.addEventListener('cineverse-companion-activity-start',onStart);
   const guide=createNpcCompanionWalk(r,'mario',()=>{},()=>level);
   assert.equal(guide.guide(a,{x:0,z:0}),true);
   let time=0;
   for(let i=0;i<180&&!prompt;i++){
    time+=.08;
    guide.update(.08,time,{x:a.model.position.x+2,z:0});
   }
   assert.ok(prompt);
   assert.equal(prompt.bondLevel,level);
   assert.equal(prompt.choose('friendship-star'),level===2);
   if(level===0)prompt.skip();
   guide.stop();bus.removeEventListener('cineverse-companion-activity-start',onStart);
  }
  assert.deepEqual(records.map(x=>x.activityId),['friendship-star']);
 }finally{globalThis.dispatchEvent=original;}
});
