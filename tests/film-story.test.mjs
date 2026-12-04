import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { FILM_STORIES, storyRequirementMet, storyChapterIndex,
  storyStatus, nextStoryChapter } from '../web/worlds/film-story-data.js';
import { createFilmStoryMode } from '../web/worlds/film-story-mode.js';
import { installFilmStorySetpieces } from '../web/worlds/film-story-setpieces.js';
import { createWorldSave } from '../web/worlds/world-save.js';
import { createStage } from '../web/worlds/stage.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';
import { emotionLayout } from '../web/worlds/layout-emotion.js';
import { marioLayout } from '../web/worlds/layout-mario.js';
import { frozenLayout } from '../web/worlds/layout-frozen.js';

class El {
  constructor(tag) { this.tag=tag;this.hidden=false;this.style={};this.children=[];this.events={};this.textContent=''; }
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=[...children];}
  setAttribute(){}
  addEventListener(type,fn){this.events[type]=fn;}
  click(){this.events.click?.();}
  focus(){}
  get firstElementChild(){return this.children[0]??null;}
}
function withDOM(run){
  const old=globalThis.document,added=[];
  globalThis.document={createElement(tag){return new El(tag);},body:{append(...els){added.push(...els);}},activeElement:null};
  try{return run(added);}finally{globalThis.document=old;}
}
const layouts = {wizard:hogwartsLayout,spirit:spiritedLayout,emotion:emotionLayout,mario:marioLayout,frozen:frozenLayout};

function makeHarness(world,area) {
  const saved=new Map();
  const progress=createWorldSave({getItem(k){return saved.get(k)??null;},setItem(k,v){saved.set(k,v);}});
  const ctx={world,area,ready:true,player:{pos:new THREE.Vector3()},room:{group:new THREE.Group(),cast:{actors:[]}}};
  const messages=[];
  const mode=createFilmStoryMode({progress,context:()=>ctx,notify:msg=>messages.push(msg)});
  return {mode,ctx,progress,messages,saved};
}

test('세 세계의 연속 장면은 모두 실제 레이아웃 구역을 대상으로 한다',()=>{
  assert.deepEqual(Object.keys(FILM_STORIES),['wizard','mario','frozen']);
  for(const [world,story] of Object.entries(FILM_STORIES)){
    assert.ok(story.chapters.length>=5,world);
    for(const chapter of story.chapters){
      assert.ok(layouts[world].byId[chapter.area],`${world}/${chapter.area}`);
      assert.ok(chapter.lines.length>=2,`${world}/${chapter.id}`);
      assert.ok(chapter.goal,world);
    }
    assert.equal(story.chapters[0].area,layouts[world].entry);
  }
});

test('기존 경기·기숙사·협동 활동의 실제 저장 데이터를 스토리 조건으로 사용',()=>{
  const state={hogwartsHouse:null,quidditchWins:0,marioJumpWins:0,heroKartWins:0,
    spiritChores:false,frozenTogether:false,emotionTogether:false,memories:[],marioCoins:[]};
  for(const name of ['house','quidditch','memories3','kongAlly','kart','ice']){
    assert.equal(storyRequirementMet(name,state),false,name);
  }
  Object.assign(state,{hogwartsHouse:'gryffindor',quidditchWins:1,spiritChores:true,emotionTogether:true,
    marioKongAlly:true,heroKartWins:1,frozenTogether:true,memories:['a','b','c'],marioCoins:['a','b','c','d']});
  for(const name of ['house','quidditch','memories3','kongAlly','kart','ice']){
    assert.equal(storyRequirementMet(name,state),true,name);
  }
});

test('장면을 본 뒤 진행 단계와 선택지는 저장되며 이미 본 장면이 반복되지 않는다',()=>withDOM(els=>{
  const h=makeHarness('wizard','kingsCross');
  h.mode.update(.016);
  assert.equal(h.progress.state.storyChapters.wizard,1);
  assert.equal(h.mode.busy,true);
  const mask=els[0],actions=mask.children[1].children[5];
  // Three narration pages; then select the second role-playing decision.
  for(let i=0;i<3;i++)actions.children[0].click();
  assert.ok(actions.children.length>=2);
  actions.children[1].click();
  assert.equal(h.progress.state.storyChoices.wizard,'friend');
  actions.children[0].click();
  assert.equal(h.mode.busy,false);
  h.mode.update(1);
  assert.equal(h.progress.state.storyChapters.wizard,1,'같은 장소에서 재시작하면 안 됨');
  assert.equal(h.mode.busy,false);
  assert.ok(h.saved.size>0);
  const restored=createWorldSave({getItem(k){return h.saved.get(k)??null;},setItem(){}});
  assert.equal(restored.state.storyChapters.wizard,1);
  assert.equal(restored.state.storyChoices.wizard,'friend');
}));

test('다른 활동이나 지도 이동 중에는 스토리 팝업이 시작되지 않는다',()=>withDOM(()=>{
  const h=makeHarness('mario','mushroom');
  h.ctx.ready=false;
  h.mode.update(1);
  assert.equal(h.progress.state.storyChapters.mario,0);
  h.ctx.ready=true;
  h.mode.update(1);
  assert.equal(h.progress.state.storyChapters.mario,1);
  assert.equal(h.mode.key({code:'Escape',repeat:false}),true);
  assert.equal(h.mode.busy,false);
  h.mode.leave();
  assert.equal(h.mode.busy,false);
}));

test('일지 L키와 5개 영화의 배우 대화 선택지가 활성화됨',()=>withDOM(()=>{
  const h=makeHarness('frozen','market');
  assert.ok(h.mode.dialogueOptions({id:'anna'}).length);
  assert.equal(h.mode.dialogueOptions({id:'mario'}).length,0);
  assert.equal(h.mode.key({code:'KeyL',repeat:false}),true);
  assert.equal(h.mode.busy,true);
  h.mode.key({code:'Escape',repeat:false});
  assert.equal(h.mode.busy,false);
}));

test('다섯 세계의 핵심 영화 장면에 충돌 없는 3D 세트 연출이 생성됨',()=>{
  const cases=[['wizard','platform'],['spirit','station'],['emotion','headquarters'],
    ['mario','peachCastle'],['frozen','iceHall']];
  for(const [world,id] of cases){
    const group=new THREE.Group(),colliders=[];
    const s=createStage(group,colliders);
    const room={area:layouts[world].byId[id],group,s};
    installFilmStorySetpieces(room,world);
    assert.ok(group.getObjectByName(`Film story visual scene ${world}/${id}`));
    assert.equal(colliders.length,0,'새 연출이 플레이어 이동을 막으면 안 됨');
    for(const effect of s.effects)effect(1.23);
  }
});

test('저장값이 잘못되어도 다른 세계의 스토리 데이터는 안전하게 유지됨',()=>{
  const raw=JSON.stringify({storyChapters:{wizard:1,mario:-3,emotion:400,frozen:'bad'},
    storyChoices:{wizard:'friend',mario:'<script>',unknown:'hello'}});
  const state=createWorldSave({getItem(){return raw;},setItem(){}}).state;
  assert.equal(storyChapterIndex('wizard',state),1);
  assert.equal(storyChapterIndex('mario',state),0);
  assert.equal(storyChapterIndex('emotion',state),0);
  assert.equal(state.storyChapters.emotion,undefined,'retired-story indices are not treated as active chapters');
  assert.equal(state.storyChoices.wizard,'friend');
  assert.equal(state.storyChoices.mario,undefined);
  assert.equal(storyStatus('mario',state).complete,false);
  assert.equal(nextStoryChapter('mario','mushroom',state).index,0);
});

test('다섯 영화의 모든 장면을 실제 장소 및 완료 조건을 따라 순서대로 진행할 수 있다',()=>withDOM(()=>{
  for(const [world,spec] of Object.entries(FILM_STORIES)){
    const h=makeHarness(world,spec.chapters[0].area);
    const state=h.progress.state;
    Object.assign(state,{
      hogwartsHouse:'gryffindor',quidditchWins:1,spiritChores:true,
      memories:['joy','sadness','anger'],emotionTogether:true,
      marioKongAlly:true,heroKartWins:1,marioCoins:['fountain','palace','arena','fortress'],
      frozenTogether:true,
    });
    for(const [i,chapter] of spec.chapters.entries()){
      h.ctx.area=chapter.area;
      h.mode.update(1);
      assert.equal(state.storyChapters[world],i+1,`${world}/${chapter.id}`);
      assert.equal(h.mode.busy,true);
      h.mode.key({code:'Escape',repeat:false});
      assert.equal(h.mode.busy,false);
    }
    assert.equal(storyStatus(world,state).complete,true,world);
    h.mode.leave();
  }
}));
