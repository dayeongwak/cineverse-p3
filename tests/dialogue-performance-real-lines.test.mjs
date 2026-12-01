import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST } from '../web/worlds/cast.js';
import { getConversation } from '../web/worlds/conversations.js';
import { characterConversation } from '../web/worlds/dialogue-personality.js';
import { dialogueCue, DIALOGUE_GESTURES } from '../web/worlds/dialogue-performance.js';

test('3개 영화 세계의 실제 대사와 NPC 개성에서 유효한 표정·동작 생성',()=>{
  let actors = 0;
  const distinct = new Set();
  for (const world of ['wizard','mario','frozen']) {
    for (const [id,name] of CAST[world]) {
      const conversation=characterConversation({id,name},getConversation({id,name}));
      assert.ok(conversation.greeting,`${world}/${id} greeting`);
      const lines=[conversation.greeting];
      for(const row of conversation.topics) for(const pos of [1,3]) if(row[pos]) lines.push(row[pos]);
      for(const [index,line] of lines.entries()){
        const cue=dialogueCue(id,line,index===0?'greeting':'reply');
        assert.ok(['calm','happy','relieved','sad','angry','surprised','nervous','focused','curious'].includes(cue.mood), `${id}/${line}`);
        assert.ok(DIALOGUE_GESTURES.includes(cue.gesture),`${id}/${line}`);
        assert.ok(cue.intensity>0 && cue.intensity<=1);
        distinct.add(cue.gesture);
      }
      actors++;
    }
  }
  assert.ok(actors>15, 'included all active movie worlds');
  assert.ok(distinct.size>=6,`too few gestures: ${[...distinct].join(',')}`);
});

test('모든 캐릭터의 대화 연출은 결정적이며 잘못된 입력도 안전하게 처리',()=>{
  for(const value of ['',null,undefined,'😄 고마워!', '...', '갑자기 조심해!', '정확히 방법을 설명해 줘']) {
    assert.deepEqual(dialogueCue('elsa',value),dialogueCue('elsa',value));
    assert.deepEqual(dialogueCue('unknown-id',value),dialogueCue('unknown-id',value));
  }
});
