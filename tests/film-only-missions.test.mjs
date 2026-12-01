import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { FILM_SCENE_QUESTS, installSceneQuests } from '../web/worlds/film-quests.js';
import { FINALE_QUESTS, installFinaleMissions } from '../web/worlds/film-finale-quests.js';
import { installFilmMissions, missionStatus } from '../web/worlds/film-missions.js';
import { COOPERATIVE_TASKS, createHeroAdventures, heroOffer, installHeroAdventureProps } from '../web/worlds/hero-adventures.js';
import { GUIDED_STORIES } from '../web/worlds/guided-story-data.js';
import { createWorldSave } from '../web/worlds/world-save.js';

const current = ['wizard','mario','frozen'];
const games = (world) => GUIDED_STORIES[world].chapters.flatMap(c => c.game ? [c.game.type] : []);

function makeRoom(area) {
  const group=new THREE.Group();
  return {s:createStage(group,[]),group,area:{id:area},features:[],interactables:[]};
}

test('콩 경기장에는 3D 보스전만 남고 Space 발판 미션은 없다',()=>{
  assert.equal(GUIDED_STORIES.mario.chapters.find(c=>c.id==='jungle').game.type,'kongDuel');
  assert.equal(heroOffer('mario','mario'),null);
  const room=makeRoom('jungle');
  installHeroAdventureProps(room,'mario',{type:null,stage:0,startChallenge(){throw Error('retired challenge started')}});
  assert.equal(room.interactables.filter(x=>/발판|점프/.test(String(x.label))).length,0);
  assert.ok(room.group.children.every(mesh=>!String(mesh.name).includes('jump')));
});

test('3개 세계에 대화창 퀴즈와 타이밍 막대 미니게임이 없다',()=>{
  assert.deepEqual(games('wizard'),['quidditch','wand']);
  assert.deepEqual(games('mario'),['kongDuel','race']);
  assert.deepEqual(games('frozen'),[]);
  assert.ok(GUIDED_STORIES.frozen.chapters.some(c=>c.frozen==='magic'));
  assert.equal(COOPERATIVE_TASKS.icePuzzle,undefined);
  assert.equal(GUIDED_STORIES.mario.chapters.find(c=>c.id==='rainbow').game.podium,6);
});

test('영화에 없는 자동 보상 심부름과 세 단계 오브젝트 퀘스트는 설치되지 않는다',()=>{
  assert.equal(FILM_SCENE_QUESTS.length,0);
  assert.equal(FINALE_QUESTS.length,0);
  for(const world of current) {
    const room=makeRoom('jungle');
    installFilmMissions(room,world,{});
    installSceneQuests(room,world,{});
    installFinaleMissions(room,world,{});
    assert.equal(room.interactables.length,0);
    assert.equal(room.features.length,0);
  }
});

test('미션 패널에는 영화 핵심 장면만 표시되며 구버전의 진행 기록은 보존',()=>{
  const storage={ getItem:()=>JSON.stringify({marioCoins:['fortress'],runes:['entry'],sceneQuests:['mario-bowser'],marioJumpWins:2}),setItem(){} };
  const {state}=createWorldSave(storage);
  assert.deepEqual(state.runes,['entry']);
  assert.equal(state.marioJumpWins,2);
  for(const world of current) {
    const status=missionStatus(world,state);
    assert.ok(status.rows.length>=3);
    assert.ok(status.rows.every(item=>!/(발판|점프 코스|별 코인|수정 활성화|심부름|마법 구슬 3개|얼음 조각)/.test(item.name)),world);
  }
  assert.ok(missionStatus('mario',{marioKongAlly:true}).rows.some(row=>row.done));
  assert.equal(missionStatus('emotion',state),null);
});

test('동키콩의 동료 여부는 승리 상태에 따라서만 체크',()=>{
  const before=missionStatus('mario',{guidedStory:{mario:2},marioKongAlly:false});
  const after=missionStatus('mario',{guidedStory:{mario:3},marioKongAlly:true});
  assert.equal(before.rows.find(row=>row.name.includes('동키콩')).done,false);
  assert.equal(after.rows.find(row=>row.name.includes('동키콩')).done,true);
});
