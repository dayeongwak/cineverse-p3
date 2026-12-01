import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST } from '../web/worlds/cast.js';
import { characterConversation } from '../web/worlds/dialogue-personality.js';
import { resolveFaceExpression } from '../web/worlds/face-expression-rules.js';

test('neutral conversation does not revert to idle face between mouth movements', () => {
  assert.equal(resolveFaceExpression('calm', 'look'), 'calm');
  assert.equal(resolveFaceExpression('happy', 'greet'), 'happy');
  assert.equal(resolveFaceExpression('calm', 'talk'), 'speaking');
  assert.equal(resolveFaceExpression('calm', 'offer'), 'speaking');
  assert.equal(resolveFaceExpression('angry', 'argue'), 'angry');
  assert.equal(resolveFaceExpression('sad', 'talk'), 'sad');
});

test('all five film casts, including Hans, have their own conversations', () => {
  let count = 0;
  for (const [world, cast] of Object.entries(CAST)) {
    for (const [id] of cast) {
      const chat = characterConversation({ id }, { greeting: '기본 대화', topics: [] });
      assert.notEqual(chat.greeting, '기본 대화', `${world}/${id}`);
      assert.ok(chat.topics.length, `${world}/${id} lacks dialogue topics`);
      count++;
    }
  }
  assert.ok(count >= 40);
});
