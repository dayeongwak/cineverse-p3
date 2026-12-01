import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { CAST } from '../web/worlds/cast.js';
import { addHeroCharacterArt, HERO_ART_IDS } from '../web/worlds/hero-character-art.js';
import { makeCastActor, poseCastActor, npcMoodFor } from '../web/worlds/people.js';

// Canvas is only required by the existing Mario cap badge texture, not the new geometry.
// A minimal canvas fixture keeps this test focused on character mesh integration.
if(!globalThis.document) globalThis.document = { createElement(kind) {
  assert.equal(kind, 'canvas');
  return { width: 128, height: 128, getContext: () => ({ beginPath(){}, arc(){}, fill(){}, fillText(){},
    set fillStyle(v){}, set font(v){}, set textAlign(v){}, set textBaseline(v){} }) };
} };

const worlds = {
  wizard:['harry','hermione','ron','dumbledore','snape'],
  spirit:['chihiro','haku','lin','yubaba'],
  emotion:['joy','sadness','anger','fear','disgust'],
  mario:['mario','luigi','peach','toad','bowser'],
  frozen:['elsa','anna','kristoff','olaf'],
};

test('다섯 세계 대표 NPC가 각각 고유 의상/얼굴 3D 디테일을 포함', () => {
  for(const [world,ids] of Object.entries(worlds)) {
    for(const id of ids) {
      assert.ok(HERO_ART_IDS.includes(id), `${world}/${id}`);
      const row = CAST[world].find(row => row[0] === id);
      assert.ok(row, `${world}/${id} missing cast`);
      const group = new THREE.Group();
      const stage = createStage(group, []);
      const actor = makeCastActor(stage,row,undefined,0);
      assert.ok(actor.model.children.length > 0);
      let count = 0, named = 0;
      actor.model.traverse(node => {
        if(node.isMesh) {
          count++;
          if(['round glasses','curl','gold earring','red tie','twig'].includes(node.name)) named++;
          assert.ok(node.material, `${world}/${id} missing material`);
        }
      });
      assert.ok(count >= 12, `${world}/${id} needs nontrivial geometry, got ${count}`);
      // animation shouldn't throw and should maintain finite transforms
      for(const [i,act] of ['walk','talk','greet','book','ice','offer','eat'].entries()) {
        poseCastActor(actor,1/60, i*.42, act, i*.33);
        assert.ok(Number.isFinite(actor.model.rotation.y), `${world}/${id}/${act}`);
      }
    }
  }
});

test('추가 의상은 원래 캐릭터 뼈대에 붙으며 움직임을 유지', () => {
  const figure = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group();
  figure.add(torso); torso.add(head);
  const initial = addHeroCharacterArt('elsa',{figure,torso,head});
  // Restrained film-style costume should still add real details, but not ten
  // overlapping jewelry and cape layers that distorted the silhouette.
  assert.ok(initial >= 2);
  assert.ok(torso.children.some(n=>n.isMesh || n.children.some(c=>c.isMesh)));
  const pos = new THREE.Vector3();
  torso.rotation.z = .18;
  head.getWorldPosition(pos);
  assert.ok(Number.isFinite(pos.x));
  assert.equal(addHeroCharacterArt('generic-crowd',{figure,torso,head}),0);
});

test('NPC 표정은 성격과 플레이어의 대화·작업 행동을 반영', () => {
  assert.equal(npcMoodFor('joy','look'),'happy');
  assert.equal(npcMoodFor('sadness','look'),'sad');
  assert.equal(npcMoodFor('elsa','ice'),'excited');
  assert.equal(npcMoodFor('hermione','greet'),'happy');
  assert.equal(npcMoodFor('anger','argue'),'angry');
});


test('사람형 NPC의 입도 얼굴 곡면 속 텍스처로 표현하며 표정 갱신', () => {
  const row = CAST.wizard.find(v => v[0] === 'harry');
  const actor = makeCastActor(createStage(new THREE.Group(), []), row);
  const face = actor.model.getObjectByName('Unified smooth face');
  assert.ok(face && face.material.map?.isDataTexture);
  const closed = face.material.map;
  for (let i = 0; i < 12; i++) poseCastActor(actor,1/60,i*.13,'greet',0);
  const happy = face.material.map;
  for (let i = 0; i < 12; i++) poseCastActor(actor,1/60,2+i*.13,'talk',0);
  const talking = face.material.map;
  assert.notEqual(closed, happy);
  assert.notEqual(talking, closed);
  assert.equal(face.parent.userData.smoothFace, true);
});
