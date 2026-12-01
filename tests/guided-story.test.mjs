import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDED_STORIES, guidedCurrent, guidedStep, frozenMilestoneDone } from '../web/worlds/guided-story-data.js';

const source = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
const layouts = {wizard:'layout-hogwarts',spirit:'layout-spirited',emotion:'layout-emotion',mario:'layout-mario',frozen:'layout-frozen'};
const chapters = Object.values(GUIDED_STORIES).flatMap(story => story.chapters);

test('All five films have multiple connected story encounters with an NPC', () => {
  assert.deepEqual(Object.keys(GUIDED_STORIES).sort(), ['emotion','frozen','mario','spirit','wizard']);
  for(const [world, story] of Object.entries(GUIDED_STORIES)) {
    assert.ok(story.chapters.length>=5,`${world}: at least five key scenes`);
    assert.ok(new Set(story.chapters.map(c=>c.area)).size>=3, `${world}: visits different places`);
    const layout=source(`worlds/${layouts[world]}.js`);
    for(const [i,chapter] of story.chapters.entries()) {
      assert.ok(chapter.id&&chapter.title&&chapter.hint&&chapter.actor,`${world}/${i} complete metadata`);
      assert.ok(layout.includes(`'${chapter.area}'`), `${world}/${chapter.id}: room exists`);
      if(chapter.nextArea) assert.ok(layout.includes(`'${chapter.nextArea}'`),`${world}/${chapter.id}: next room exists`);
      if(!chapter.frozen) assert.ok(chapter.lines?.length>0,`${world}/${chapter.id}: narrative`);
    }
    const actorNames=story.chapters.map(c=>c.actor);
    assert.ok(actorNames.length>=5);
  }
});

test('세 영화에서는 줄거리와 연결된 실제 3D 체험만 메인 미니게임으로 노출', () => {
  const allowed = { wizard: new Set(['quidditch','wand']),
    mario: new Set(['kongDuel','race']), frozen: new Set() };
  for (const [world, types] of Object.entries(allowed)) {
    const story=GUIDED_STORIES[world];
    const games=story.chapters.flatMap(ch=>ch.game?[ch.game.type]:[]);
    assert.deepEqual(new Set(games), types, world);
    assert.ok(games.every(type => !['choice','timing','jumpCourse'].includes(type)));
  }
  assert.ok(GUIDED_STORIES.frozen.chapters.some(ch => ch.frozen==='magic'));
  assert.match(source('worlds/guided-story.js'), /function onQuidditchResult\(result\)/);
  assert.match(source('worlds/guided-story.js'), /function onKongResult\(result\)/);
  assert.equal(GUIDED_STORIES.mario.chapters.find(x=>x.id==='rainbow').game.podium,6);
});

test('Progress is per world, bounded, and never automatically completed by room arrival', () => {
  const state={guidedStory:{wizard:3,mario:999,emotion:-8}};
  assert.equal(guidedStep(state,'wizard'),3);
  assert.equal(guidedCurrent(state,'wizard').chapter.id,'hat');
  assert.equal(guidedCurrent(state,'mario').complete,true);
  assert.equal(guidedStep(state,'emotion'),0);
  const sourceCode=source('worlds/guided-story.js');
  assert.match(sourceCode,/function dialogueOptions\(actor\)/);
  assert.match(sourceCode,/state\.guidedStory\[ctx\.world\]=status\.index\+1/);
  assert.match(sourceCode,/function nearActor\(/);
  assert.match(source('portal-travel-core.js'),/story\.nearbyNpc\(room, player\.pos, floor\)/);
  assert.match(source('worlds/world-save.js'),/guidedStory: Object\.fromEntries/);
});

test('Original Frozen scene steps integrate without bypassing the actual castle build', () => {
  assert.equal(frozenMilestoneDone('ballroom','mountain'),true);
  assert.equal(frozenMilestoneDone('mountain','glove'),true);
  assert.equal(frozenMilestoneDone('glove','magic'),true);
  assert.equal(frozenMilestoneDone('magic','complete'),true);
  assert.equal(frozenMilestoneDone('magic','glove'),false);
  const code=source('worlds/guided-story.js');
  assert.match(code,/getFrozenArc\(\)\?\.step/);
  assert.match(code,/arc\.options\(/);
});

test('Required guide characters are injected only on room creation', () => {
  const code=source('worlds/world-crowds.js');
  for(const actor of ['story-wizard-staff','story-wizard-coach','story-spirit-chihiro','story-spirit-zeniba','story-emotion-guide']) {
    assert.ok(code.includes(actor),actor);
  }
  assert.match(code,/buildCrowd\(world, room\)/);
});
