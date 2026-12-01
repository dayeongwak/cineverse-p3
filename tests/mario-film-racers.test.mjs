import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILM_RAINBOW_RACERS, filmRivalPace, filmRivalLane } from '../web/worlds/mario-film-race-data.js';
import { rainbowWidthAt, podiumQualified } from '../web/worlds/rainbow-race-rules.js';
import { GUIDED_STORIES } from '../web/worlds/guided-story-data.js';

const source = name => readFileSync(new URL(`../web/worlds/${name}`, import.meta.url), 'utf8');

test('film-inspired lineup has iconic protagonists and a Koopa pursuer', () => {
  assert.deepEqual(FILM_RAINBOW_RACERS.map(x=>x.id), ['mario','peach','toad','dk','general']);
  assert.deepEqual(FILM_RAINBOW_RACERS.map(x=>x.vehicle), ['kart','bike','truck','barrel','spiny']);
  assert.equal(new Set(FILM_RAINBOW_RACERS.map(x=>x.name)).size, 5);
});

test('competitors keep moving smoothly at plausible speeds and within road bounds', () => {
  for(const racer of FILM_RAINBOW_RACERS){
    assert.ok(racer.topSpeed > 8 && racer.topSpeed < 20, racer.name);
    for(let step=0; step<=100; step++){
      const u=step/100;
      const pace=filmRivalPace(racer,u,30);
      const lane=filmRivalLane(racer,u,30,rainbowWidthAt(u));
      assert.ok(Number.isFinite(pace) && pace > 0 && pace < 20, racer.name);
      assert.ok(Math.abs(lane) < rainbowWidthAt(u)/2-.43,racer.name);
    }
  }
});

test('story NPC lets player escape the ambush regardless of racing position',()=>{
  const chapter=GUIDED_STORIES.mario.chapters.find(x=>x.id==='rainbow');
  assert.equal(chapter.actor,'pitToad');
  assert.equal(chapter.game.type,'race');
  assert.equal(chapter.game.podium,6);
  assert.match(chapter.game.title,/쿠파 군단/);
  assert.equal(podiumQualified({type:'finish',rank:3},3),true);
  assert.equal(podiumQualified({type:'finish',rank:4},chapter.game.podium),true);
  assert.equal(podiumQualified({type:'ambush',rank:1},chapter.game.podium),false);
});

test('vehicle models and race UI are genuinely integrated',()=>{
  const model=source('mario-film-racers.js');
  const kart=source('mario-kart.js');
  assert.match(model,/mushroomCrown/);
  assert.match(model,/spec\.vehicle==='bike'/);
  assert.match(model,/spec\.vehicle==='truck'/);
  assert.match(model,/spec\.vehicle==='barrel'/);
  assert.match(model,/spec\.vehicle==='spiny'/);
  assert.match(model,/Mario: broad red front nose/);
  assert.match(kart,/createFilmRacer\(s, spec\)/);
  assert.match(kart,/moveRivals\(dt\)/);
  assert.match(kart,/drive\.rivalCount\+1/);
});
