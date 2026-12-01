import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import {
  DIALOGUE_GESTURES, dialogueCue, situationCue,
  setDialoguePerformance, finishDialoguePerformance, advanceDialoguePerformance, listenerCue,
} from '../web/worlds/dialogue-performance.js';
import { resolveFaceExpression } from '../web/worlds/face-expression-rules.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read=p=>readFileSync(resolve(root,p),'utf8');

test('영화별 캐릭터가 같은 감정도 성격에 맞게 다른 표정으로 반응',()=>{
  assert.equal(dialogueCue('anna','정말 고마워! 같이 하자!').mood,'happy');
  assert.equal(dialogueCue('elsa','정말 고마워.').mood,'relieved');
  assert.equal(dialogueCue('luigi','조금 무섭고 떨려.').mood,'nervous');
  assert.equal(dialogueCue('harry','친구가 다칠까 걱정돼.').mood,'focused');
  assert.equal(dialogueCue('snape','수업을 방해하지 마라.').mood,'angry');
  assert.equal(dialogueCue('hermione','먼저 순서와 방향을 확인하세요.').mood,'focused');
  assert.equal(dialogueCue('hermione','먼저 순서와 방향을 확인하세요.').gesture,'explain');
  assert.equal(dialogueCue('peach','어서 와!', 'greeting').mood,'happy');
  assert.equal(dialogueCue('peach','다음에 다시 만나자', 'goodbye').gesture,'bow');
  assert.deepEqual(dialogueCue('elsa','괜찮아. 걱정하지 마.', 'reply').gesture,'comfort');
  assert.equal(dialogueCue('elsa','괜찮아. 걱정하지 마.', 'reply').mood,'relieved');
});

test('대사 내용에 따라 감정별 표정과 모션의 변형이 구분됨',()=>{
  const examples=[
    ['놀랐어! 갑자기 무슨 일이야?', 'surprised','startle'],
    ['친구가 너무 그리워. 슬퍼.', 'sad','ponder'],
    ['대체 왜 이렇게 된 거지?', 'curious','ponder'],
    ['먼저 지팡이를 정확히 들어야 해.', 'focused','nod'],
    ['정말 고마워! 너무 기뻐!', 'happy','nod'],
  ];
  for(const [text,mood,gesture] of examples){
    const cue=dialogueCue('harry',text);
    assert.equal(cue.mood,mood,`emotion for ${text}`);
    assert.equal(cue.gesture,gesture,`gesture for ${text}`);
    assert.ok(DIALOGUE_GESTURES.includes(cue.gesture));
  }
  assert.equal(resolveFaceExpression('focused','explain'),'focused');
  assert.equal(resolveFaceExpression('curious','ponder'),'curious');
  assert.equal(resolveFaceExpression('relieved','nod'),'relieved');
  assert.equal(resolveFaceExpression('sad','comfort'),'sad');
});

test('상황 반응은 행동·이동경로를 파괴하지 않고 필요한 경우에만 선택',()=>{
  assert.equal(situationCue('luigi','위험한 다리 근처 순찰','look').mood,'nervous');
  assert.equal(situationCue('harry','호그와트 도서관에서 독서','look').gesture,'ponder');
  assert.equal(situationCue('anna','축하 파티 진행','greet').gesture,'celebrate');
  assert.equal(situationCue('elsa','','ice').gesture,'ice');
  assert.equal(situationCue('harry','도서관 독서 중','walk'), null);
  assert.equal(situationCue('ron','순찰','walk'),null);
});

test('대사가 바뀌는 즉시 큐가 교체되고 대화 종료 후 자연스럽게 원상 복귀',()=>{
  const actor={id:'anna'};
  setDialoguePerformance(actor,'안녕! 정말 반가워!', 'greeting');
  assert.equal(actor.dialoguePerformance.active,true);
  assert.equal(actor.dialoguePerformance.mood,'happy');
  setDialoguePerformance(actor,'정말 놀랐어! 갑자기 뭐야?', 'reply');
  assert.equal(actor.dialoguePerformance.mood,'surprised');
  finishDialoguePerformance(actor);
  assert.equal(actor.dialoguePerformance.active,false);
  assert.ok(advanceDialoguePerformance(actor,.3));
  assert.equal(advanceDialoguePerformance(actor,2),null);
  assert.equal(actor.dialoguePerformance,null);
});

test('대화창·겨울왕국 스토리·3D 관절·얼굴 메시가 함께 연결됨',()=>{
  const panel=read('web/worlds/conversation-panel.js');
  const people=read('web/worlds/people.js');
  const mario=read('web/worlds/mario-people.js');
  const frozen=read('web/worlds/frozen-sisters-arc.js');
  const smooth=read('web/worlds/smooth-face.js');
  assert.match(panel,/setDialoguePerformance\(dialogueActor, text, phase\)/);
  assert.match(panel,/finishDialoguePerformance\(dialogueActor\)/);
  assert.match(people,/advanceDialoguePerformance\(actor, dt\)/);
  for(const action of ['nod','explain','ponder','comfort','celebrate','startle','laugh','bow','shake','plead']){
    assert.ok(people.includes(`'${action}'`),`human pose missing ${action}`);
    assert.ok(mario.includes(`'${action}'`),`mario pose missing ${action}`);
  }
  assert.match(frozen,/dramaticLine/);
  assert.match(smooth,/emotion==='focused'/);
  assert.match(people,/applyOriginalCastModel\(id/);
  assert.match(mario,/applyOriginalCastModel\(id/);
});


test('플레이어는 감정에 반응하되 목소리 연기·걷기·마법 조작을 침범하지 않음',()=>{
  assert.deepEqual(listenerCue({mood:'sad'}),{mood:'sad',gesture:'comfort',duration:2.2});
  assert.deepEqual(listenerCue({mood:'surprised'}),{mood:'surprised',gesture:'startle',duration:1.5});
  assert.equal(listenerCue({mood:'focused'}).gesture,'ponder');
  const player=read('web/worlds/player-avatar.js');
  assert.match(player,/movie-worlds-dialogue-reaction/);
  assert.match(player,/moving \? 'walk' : reaction\?\.gesture/);
  assert.match(player,/override \? null : listening/);
  const human=read('web/worlds/people.js');
  assert.match(human,/smoothFace\?\.update\(speaking \? action : 'look'/);
});
