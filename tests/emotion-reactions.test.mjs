import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { createRileyView, rileyLookDirection, RILEY_EMOTIONS } from '../web/worlds/riley-view.js';
import { EMOTION_OPERATORS, emotionControlState } from '../web/worlds/npc-routines.js';
import { installFilmMissions } from '../web/worlds/film-missions.js';

test('Riley gaze differs according to each emotion', () => {
  assert.equal(Object.keys(RILEY_EMOTIONS).length,7);
  const joy=rileyLookDirection('joy',1,.7);
  const sadness=rileyLookDirection('sadness',1,.7);
  const anxiety=rileyLookDirection('anxiety',1,.7);
  assert.ok(joy.pitch>sadness.pitch);
  assert.ok(anxiety.fov>sadness.fov);
  assert.ok([joy.yaw,joy.pitch,anxiety.yaw].every(Number.isFinite));
});

test('control animation returns to NPC original position', () => {
  const base={area:'headquarters',x:-7,z:-3,yaw:0,action:'book',stride:5};
  const before=emotionControlState(base,'sadness',0);
  const middle=emotionControlState(base,'sadness',2.1);
  const after=emotionControlState(base,'sadness',6.2);
  assert.equal(before.x,-7);
  assert.equal(middle.action,'lever');
  assert.notEqual(middle.x,-7);
  assert.equal(after.x,-7);
  assert.equal(after.z,-3);
  assert.equal(after.action,'walk');
});

test('emotion memory activation signals view and actor independently of save state', () => {
  const group=new THREE.Group();
  const s=createStage(group,[]);
  const calls=[];
  const state={memories:[],emotion:null};
  const room={s,group,area:{id:'headquarters'},interactables:[],features:[],screen:{
    setEmotion:id=>calls.push(['restore',id]),
    react:id=>calls.push(['react',id]),
  }};
  const messages=[];
  const context={progress:{state},message:text=>messages.push(text),commit:text=>messages.push(text)};
  installFilmMissions(room,'emotion',context);
  assert.deepEqual(calls,[['restore',null]]);
  const joy=room.interactables.find(item=>item.kind==='memory' && item.x< -7);
  assert.ok(joy);
  joy.run();
  assert.equal(state.emotion,'joy');
  assert.deepEqual(state.memories,['joy']);
  assert.deepEqual(calls.at(-1),['react','joy']);
  assert.equal(group.userData.emotionCue.emotion,'joy');
  const firstSerial=group.userData.emotionCue.serial;
  joy.run();
  assert.equal(state.memories.length,1);
  assert.equal(group.userData.emotionCue.serial,firstSerial+1);
  assert.equal(EMOTION_OPERATORS.anxiety,'fear');
});

test('Riley display has independent render target and non-colliding console effects', () => {
  const group=new THREE.Group();
  const s=createStage(group,[]);
  const window=createRileyView(s,0,4.93,-10.69);
  assert.equal(window.title,'가족과 저녁 식사');
  assert.equal(s.colliders.length,0);
  assert.ok(s.effects.length>=1);
  window.setEmotion('sadness');
  assert.equal(window.emotion,'sadness');
  window.next();
  assert.equal(window.title,'샌프란시스코 학교');
  window.react('anger');
  assert.equal(window.emotion,'anger');
});
