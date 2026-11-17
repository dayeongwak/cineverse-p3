import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createStage} from '../web/worlds/stage.js';
import {CAST} from '../web/worlds/cast.js';
import {makeCastActor,poseCastActor} from '../web/worlds/people.js';
import {STAGE8_FACE_IDS} from '../web/worlds/hero-face-sculpt.js';

if (!globalThis.document) globalThis.document={createElement(kind) {
 assert.equal(kind,'canvas');
 return {width:128,height:128,getContext:()=>({beginPath(){},arc(){},fill(){},fillText(){},
 set fillStyle(_){},set font(_){},set textAlign(_){},set textBaseline(_){}})};
}};

function actorFor(id) {
  for(const [world,entries] of Object.entries(CAST)){
    const row=entries.find(entry=>entry[0]===id);
    if(row)return makeCastActor(createStage(new THREE.Group(),[]),row,undefined,0);
  }
  throw Error('Unknown film character '+id);
}

test('8단계 12명 대표 얼굴 모델이 기존 Head 관절에 부착되고 움직임을 유지',()=>{
  assert.equal(STAGE8_FACE_IDS.length,12);
  for(const id of STAGE8_FACE_IDS){
    const actor=actorFor(id);
    const root=actor.model.getObjectByName('Stage8 face (head)');
    assert.ok(root,`${id}: missing face sculpt`);
    const expressions=root.getObjectByName('Stage8 expression mouth');
    assert.ok(expressions,`${id}: missing expression mouth`);
    assert.equal(expressions.children.length,5,`${id}: need 5 3D expressions`);
    let count=0;
    root.traverse(node=>{
      if(!node.isMesh)return;
      count++;
      assert.ok(node.material.isMeshPhysicalMaterial,`${id}: expected PBR face material`);
      assert.ok(node.geometry.attributes.position.count>0,`${id}: empty geometry`);
      const positions=node.geometry.attributes.position.array;
      assert.ok(Array.from(positions).every(Number.isFinite),`${id}: non-finite geometry`);
    });
    assert.ok(count>=13,`${id}: too little facial geometry (${count})`);
    for(const [time,action,mood] of [
      [0,'look','calm'],[.25,'talk','happy'],[.50,'greet','sad'],
      [.75,'walk','angry'],[1,'ice','surprised'],[1.2,'look','nervous']
    ]){
      actor.mood=mood;
      poseCastActor(actor,1/60,time,action,0);
      assert.equal(expressions.children.filter(node=>node.visible).length,1,`${id} ${mood} not exclusive`);
      assert.ok(Number.isFinite(actor.model.rotation.y),`${id}: broken movement`);
    }
    root.visible=false;
    actor.mood='happy';
    poseCastActor(actor,1/60,2,'talk',0);
    assert.equal(root.visible,false,`${id}: studio compare toggle regression`);
    root.visible=true;
    poseCastActor(actor,1/60,3,'talk',0);
    assert.equal(root.visible,true);
  }
});

test('8단계 얼굴 확대와 3개 버전 비교 UI가 캐릭터 스튜디오에 연결',()=>{
  const html=readFileSync(new URL('../character-studio.html',import.meta.url),'utf8');
  const js=readFileSync(new URL('../web/character-studio.js',import.meta.url),'utf8');
  const css=readFileSync(new URL('../web/character-studio.css',import.meta.url),'utf8');
  for(const value of ['before','after','face'])assert.ok(html.includes(`value="${value}"`));
  assert.match(html,/id="face-zoom"/);
  assert.match(js,/Stage8 face \(head\)/);
  assert.match(js,/faceZoom\.checked/);
  assert.match(css,/face-toggle/);
  assert.match(js,/signatureVisible\(hero,variant\(\)\)/);
});
