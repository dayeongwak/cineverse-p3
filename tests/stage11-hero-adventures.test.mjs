import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import {
  HOUSES, SORTING_QUESTIONS, determineHouse, heroOffer,
  JUMP_PLATFORMS, QUIDDITCH_HOOPS,
  createHeroAdventures, installHeroAdventureProps,
} from '../web/worlds/hero-adventures.js';
import { createWorldSave } from '../web/worlds/world-save.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { marioLayout } from '../web/worlds/layout-mario.js';

class FakeElement {
  constructor(tag) {
    this.tag = tag;
    this.hidden = false;
    this.style = {};
    this.children = [];
    this.attrs = {};
    this.events = {};
    this.textContent = '';
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = [...children]; }
  setAttribute(name, value) { this.attrs[name] = value; }
  addEventListener(name, handler) { this.events[name] = handler; }
  focus() {}
  click() { this.events.click?.(); }
  get firstElementChild() { return this.children[0] ?? null; }
}
function withDocument(run) {
  const old = globalThis.document;
  const elements = [];
  globalThis.document = {
    body: { append(element) { elements.push(element); } },
    createElement(tag) { return new FakeElement(tag); },
  };
  try { return run(elements); }
  finally { globalThis.document = old; }
}
function makeProgress() {
  const state = { hogwartsHouse: null, quidditchBest: null, quidditchWins: 0,
    marioJumpBest: null, marioJumpWins: 0, heroKartWins: 0 };
  let saves = 0;
  return { state, save() { saves++; }, get saves() { return saves; } };
}
function setup(world = 'wizard', area = 'great') {
  const progress = makeProgress();
  const player = { pos: new THREE.Vector3() };
  const ctx = { world, area, player, broomActive: false, kartActive: false,
    room: { group: new THREE.Group() },
    layout: world === 'wizard' ? hogwartsLayout : marioLayout };
  const messages = [], guides = [];
  const adventures = createHeroAdventures({ progress, notify: msg => messages.push(msg),
    context: () => ctx, guide: (...args) => { guides.push(args); return true; },
    startBroom: () => { ctx.broomActive = true; return true; },
    startKart: () => { ctx.kartActive = true; return true; },
  });
  return { progress, ctx, messages, adventures, guides };
}

test('기숙사 배정은 4문항이고 점수에 따라 고정된 결과를 반환', () => {
  assert.equal(SORTING_QUESTIONS.length, 4);
  assert.equal(HOUSES.length, 4);
  assert.equal(determineHouse(['ravenclaw','ravenclaw','gryffindor','hufflepuff']), 'ravenclaw');
  assert.equal(determineHouse(['slytherin','gryffindor','hufflepuff','ravenclaw']), 'slytherin');
  assert.equal(determineHouse(['hufflepuff','hufflepuff','hufflepuff','hufflepuff']), 'hufflepuff');
});

test('맥고나걸과 대화하여 배정 모자 4개 질문에 답하면 기숙사와 저장 횟수가 갱신됨', () => withDocument(elements => {
  const { adventures, progress } = setup();
  assert.equal(adventures.sorting(), true);
  const modal = elements[0];
  const buttons = modal.children[0].children[2];
  for (let i = 0; i < 4; i++) buttons.children[1].click();
  assert.equal(progress.state.hogwartsHouse, 'ravenclaw');
  assert.equal(progress.saves, 1);
  assert.equal(adventures.busy, true);
  buttons.children[0].click();
  assert.equal(adventures.busy, false);
}));

test('다섯 영화 모두 주인공이 목적지와 활동을 제안함', () => {
  const cases = [['mcgonagall','wizard'],['harry','wizard'],['chihiro','spirit'],
    ['joy','emotion'],['mario','mario'],['pitToad','mario'],['anna','frozen']];
  for (const [id, world] of cases) assert.ok(heroOffer(id, world), id);
  assert.equal(heroOffer('mario','wizard'), null);
});

test('기숙사·퀴디치·점프·카트 3D 실습 장소를 만들고 E 인터랙션을 등록', () => withDocument(() => {
  const adventures = setup().adventures;
  for (const [world, area] of [['wizard','great'],['wizard','pitch'],['mario','jungle'],['mario','rainbow']]) {
    const group = new THREE.Group();
    const room = { s: createStage(group, []), group, area: {id:area},
      features:[],interactables:[] };
    installHeroAdventureProps(room,world,adventures);
    assert.ok(room.interactables.some(i => i.label.includes('E ·')), world+'/'+area);
    if (area !== 'rainbow') assert.ok(group.children.length > 0);
  }
}));

test('퀴디치에서 빗자루 슛 3개 성공하면 승리 횟수와 최고 기록을 저장', () => withDocument(() => {
  const { adventures, ctx, progress } = setup('wizard','pitch');
  assert.equal(adventures.startChallenge('quidditch'), true);
  for (const hoop of QUIDDITCH_HOOPS) {
    ctx.player.pos.set(hoop.x, hoop.y, hoop.z + 1.8);
    assert.equal(adventures.key({code:'KeyF', repeat:false}), true);
    for (let i=0;i<40;i++) adventures.update(.02);
  }
  assert.equal(adventures.playing, false);
  assert.equal(progress.state.quidditchWins, 1);
  assert.ok(progress.state.quidditchBest > 0);
  assert.ok(progress.saves > 0);
}));

test('마리오 점프 코스는 Space 점프·발판 착지·실패 복귀를 처리', () => withDocument(() => {
  const { adventures, ctx, progress } = setup('mario','jungle');
  assert.equal(adventures.startChallenge('jump'), true);
  for (let stage=1;stage<JUMP_PLATFORMS.length;stage++) {
    assert.equal(adventures.key({code:'Space',repeat:false}), true);
    const target = JUMP_PLATFORMS[stage];
    ctx.player.pos.x=target.x;
    ctx.player.pos.z=target.z;
    let updated=false;
    for(let i=0;i<80;i++) {
      adventures.update(.015);
      if(adventures.stage===stage+1 || (stage===JUMP_PLATFORMS.length-1 && !adventures.playing)) { updated=true; break; }
    }
    assert.equal(updated,true,`failed landing at platform ${stage}`);
  }
  assert.equal(adventures.playing,false);
  assert.equal(progress.state.marioJumpWins,1);
  assert.ok(progress.state.marioJumpBest>0);
  assert.equal(ctx.player.pos.y,0);
}));

test('카트 한 바퀴 완주시 별도의 경기 기록이 남음', () => withDocument(() => {
  const { adventures, progress } = setup('mario','rainbow');
  assert.equal(adventures.startChallenge('kart'),true);
  adventures.update(.5);
  adventures.onKartLap();
  assert.equal(progress.state.heroKartWins,1);
  assert.equal(adventures.playing,false);
}));

test('기존 저장 데이터를 유지하면서 새 배정·경기 기록을 복원', () => {
  const storage = {
    getItem: () => JSON.stringify({runes:['entry'],marioCoins:['one'],hogwartsHouse:'slytherin',
      quidditchWins:3,quidditchBest:31.8,marioJumpWins:2,marioJumpBest:28.5,heroKartWins:1}),
    setItem() {},
  };
  const {state}=createWorldSave(storage);
  assert.deepEqual(state.runes,['entry']);
  assert.equal(state.hogwartsHouse,'slytherin');
  assert.equal(state.quidditchWins,3);
  assert.equal(state.marioJumpWins,2);
  assert.equal(state.heroKartWins,1);
});

test('치히로·기쁨이·엘사와 순서대로 3개 소품을 조작하면 공동 활동 완료', () => withDocument(() => {
  const groups=[['spirit','baths','chores','spiritChores'],
    ['emotion','headquarters','memoryPuzzle','emotionTogether'],
    ['frozen','iceHall','icePuzzle','frozenTogether']];
  for(const [world,area,type,save] of groups){
    const {adventures,progress}=setup(world,area);
    assert.equal(adventures.startChallenge(type),true);
    assert.equal(adventures.activateCoop(type,1),false);
    for(let n=0;n<3;n++) assert.equal(adventures.activateCoop(type,n),true);
    assert.equal(adventures.playing,false);
    assert.equal(progress.state[save],true);
  }
}));
