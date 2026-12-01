import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createHeroAdventures, JUMP_PLATFORMS } from '../web/worlds/hero-adventures.js';
import { GUIDED_STORIES } from '../web/worlds/guided-story-data.js';

const code = file => readFileSync(new URL('../web/' + file, import.meta.url), 'utf8');

class StubElement {
  constructor() {this.hidden=false;this.style={};this.children=[];this.listeners={};this.textContent='';}
  append(...elements) {this.children.push(...elements);}
  replaceChildren(...elements) {this.children=[...elements];}
  setAttribute() {}
  addEventListener(type, cb) {this.listeners[type]=cb;}
  focus() {}
  click() {this.listeners.click?.();}
  get firstElementChild() {return this.children[0];}
}
function withDom(run) {
  const previous = globalThis.document;
  globalThis.document = {body:{append(){}},createElement:()=>new StubElement()};
  try{return run();} finally {globalThis.document=previous;}
}
function sandbox() {
  const events=[];
  const state={marioJumpBest:null,marioJumpWins:0};
  let saves=0;
  const player={pos:new THREE.Vector3()};
  const ctx={world:'mario',area:'jungle',room:{group:new THREE.Group()},player};
  const adventure=createHeroAdventures({progress:{state,save:()=>saves++},notify:()=>{},
    context:()=>ctx,guide:()=>false,startKart:()=>false,startBroom:()=>false,
    onChallengeResult:(type,result)=>events.push({type,...result})});
  return {adventure,state,player,events,get saves(){return saves;}};
}

test('콩 경기장은 영화 속 동키콩 3D 보스전으로만 진행',()=>{
  const chapter=GUIDED_STORIES.mario.chapters.find(c=>c.id==='jungle');
  assert.equal(chapter.game.type,'kongDuel');
  const story=code('worlds/guided-story.js');
  assert.doesNotMatch(story,/onJumpResult\(result\)/);
  assert.doesNotMatch(story,/startJump\(\)/);
  assert.match(story,/startKongDuel\(\)/);
  assert.match(story,/scene\.kind='kong-duel'/);
});

test('Space 점프·E 발판·NPC 대화로 삭제된 코스는 실행되지 않음',()=>withDom(()=>{
  const {adventure,state,events}=sandbox();
  assert.equal(adventure.startChallenge('jump'),false);
  assert.equal(adventure.playing,false);
  assert.equal(adventure.key({code:'Space',repeat:false}),false);
  assert.deepEqual(adventure.chooseOffer({id:'mario'}),[]);
  assert.equal(state.marioJumpWins,0);
  assert.equal(events.length,0);
}));

test('정글 바닥은 타일 레이어가 겹치지 않는 높이를 사용한다',()=>{
  const source=code('worlds/layout-mario.js');
  assert.doesNotMatch(source,/blocks\(ctx, 6, 34, 0, 1,/);
  assert.match(source,/s\.repeatBoxes\(deckShades\[index\], \[12\.78, \.055, \.85\], positions\)/);
  assert.match(source,/topY = \.018/);
});
