import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createStage} from '../web/worlds/stage.js';
import {CAST} from '../web/worlds/cast.js';
import {makeCastActor,poseCastActor} from '../web/worlds/people.js';
import {FEATURED_FACE_IDS} from '../web/worlds/hero-face-sculpt.js';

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

test('다섯 세계 사람형 캐릭터는 하나의 매끄러운 얼굴에 눈/코/입/볼/눈썹 통합', () => {
  const humans = [
    'harry','hermione','ron','snape','dumbledore','mcgonagall',
    'chihiro','haku','lin','yubaba',
    'joy','sadness','anger','fear','disgust',
    'mario','luigi','peach','toad',
    'elsa','anna','kristoff',
  ];
  for (const id of humans) {
    const actor = actorFor(id);
    const face = actor.model.getObjectByName('Unified smooth face');
    assert.ok(face, `${id}: missing unified face`);
    assert.equal(face.material.isMeshPhysicalMaterial, true, `${id}: expected lit skin`);
    assert.ok(face.material.map?.isDataTexture, `${id}: facial features not integrated into skin texture`);
    assert.ok(face.geometry.attributes.position.count > 1000, `${id}: low-poly face`);
    assert.equal(face.parent.userData.smoothFace, true, `${id}: not on head joint`);
    assert.equal(face.parent.getObjectByName('Detailed face (head)'), undefined,
      `${id}: duplicate facial overlay still attached`);
    const expressions = new Set();
    for (const [time, action, mood] of [
      [0, 'look','calm'], [.35, 'talk','happy'], [.8,'greet','sad'],
      [1.2,'walk','angry'], [1.7,'ice','surprised'], [2.1,'look','nervous'],
    ]) {
      actor.mood = mood;
      poseCastActor(actor, 1/60, time, action, 0);
      expressions.add(face.material.map?.uuid);
      assert.ok(Number.isFinite(actor.model.rotation.y), `${id}: broken movement`);
    }
    assert.ok(expressions.size >= 3, `${id}: facial texture did not react to mood`);
    assert.ok(face.geometry.attributes.position.array.every(Number.isFinite),
      `${id}: invalid geometry`);
  }
});

test('얼굴 확대와 3개 버전 비교 UI가 캐릭터 스튜디오에 연결',()=>{
  const html=readFileSync(new URL('../character-studio.html',import.meta.url),'utf8');
  const js=readFileSync(new URL('../web/character-studio.js',import.meta.url),'utf8');
  const css=readFileSync(new URL('../web/character-studio.css',import.meta.url),'utf8');
  for(const value of ['before','after','face'])assert.ok(html.includes(`value="${value}"`));
  assert.match(html,/id="face-zoom"/);
  assert.match(js,/face \(head\)/);
  assert.match(js,/faceZoom\.checked/);
  assert.match(css,/face-toggle/);
  assert.match(js,/signatureVisible\(hero,variant\(\)\)/);
});
