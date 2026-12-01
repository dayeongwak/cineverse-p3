import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rainbowWidthAt, isOffRainbowRoad, rainbowRank, podiumQualified} from '../web/worlds/rainbow-race-rules.js';
import {GUIDED_STORIES} from '../web/worlds/guided-story-data.js';
const source = name => readFileSync(new URL(`../web/${name}`,import.meta.url),'utf8');

test('narrow road sectors are narrower than the starting straight and are continuous at loop',()=>{
  assert.ok(rainbowWidthAt(0)>7);
  for(const u of [.17,.435,.68,.83]) assert.ok(rainbowWidthAt(u)<4.5);
  assert.ok(Math.abs(rainbowWidthAt(0)-rainbowWidthAt(1))<1e-9);
  for(let i=0;i<=1000;i++) assert.ok(rainbowWidthAt(i/1000)>=4.15);
});

test('crossing an unguarded road edge fails immediately rather than clamping',()=>{
  assert.equal(isOffRainbowRoad(0,.17),false);
  assert.equal(isOffRainbowRoad(1.8,.17),true);
  assert.equal(isOffRainbowRoad(2,.0),false);
  assert.equal(isOffRainbowRoad(3.6,.0),true);
  assert.equal(isOffRainbowRoad(NaN,.2),true);
});

test('rank compares real NPC progress and only podium finish unlocks story',()=>{
  const rivals=[{distance:110},{distance:80},{distance:60}];
  assert.equal(rainbowRank(90,rivals),2);
  assert.equal(rainbowRank(30,rivals),4);
  assert.equal(rainbowRank(200,rivals),1);
  assert.equal(podiumQualified({type:'finish',rank:3}),true);
  assert.equal(podiumQualified({type:'finish',rank:4}),false);
  assert.equal(podiumQualified({type:'fall'}),false);
});

test('story is a real kart race, and the driving loop reports results and NPC cars',()=>{
  const chapter=GUIDED_STORIES.mario.chapters.find(c=>c.id==='rainbow');
  assert.equal(chapter.game.type,'race');
  assert.equal(chapter.actor,'pitToad');
  const kart=source('worlds/mario-kart.js');
  for(const key of ['NPC racer','takeResult()','isOffRainbowRoad','moveRivals','get positionRank()','roadFrame','TRACK_LENGTH'])
    assert.ok(kart.includes(key),key);
  assert.match(source('portal-travel-core.js'),/story\.onKartResult\(result\)/);
  assert.match(source('worlds/guided-story.js'),/scene\.kind='race'/);
});
