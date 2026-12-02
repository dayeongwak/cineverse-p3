import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILM_RAINBOW_RACERS } from '../web/worlds/mario-film-race-data.js';
import { rainbowWidthAt } from '../web/worlds/rainbow-race-rules.js';
import { RIVAL_LONG_GAP, RIVAL_SIDE_GAP, recoveryOnRainbow, spacedRainbowRival } from '../web/worlds/rainbow-kart-spacing.js';

const kart = readFileSync(new URL('../web/worlds/mario-kart.js', import.meta.url),'utf8');
const ui = readFileSync(new URL('../web/kart-race-ui.js', import.meta.url),'utf8');

test('all five NPC karts start clear of player and each other', () => {
  const distances=[0,...FILM_RAINBOW_RACERS.map(r=>r.startOffset)].sort((a,b)=>a-b);
  for (let i=1;i<distances.length;i++)
    assert.ok(distances[i]-distances[i-1]>=4.8,`starting car gap ${i}`);
});

test('NPC lateral passing never overlaps player while room exists', () => {
  const point=spacedRainbowRival(101.2,.1,7.65,[{distance:100,lateral:0}]);
  assert.ok(Math.abs(point.lateral)>=RIVAL_SIDE_GAP-1e-5);
  assert.ok(Math.abs(point.lateral)<=7.65/2-.9+1e-5);
  // Already separated vehicles keep their intended positions.
  const clear=spacedRainbowRival(112,1.2,7.65,[{distance:100,lateral:0}]);
  assert.deepEqual(clear,{distance:112,lateral:1.2});
});

test('narrow bridges separate karts by forward distance rather than overlap', () => {
  const width=rainbowWidthAt(.17);
  const bot=spacedRainbowRival(103,0,width,[{distance:102,lateral:0}]);
  assert.ok(Math.abs(bot.distance-102)>=RIVAL_LONG_GAP-1e-5 ||
    Math.abs(bot.lateral)>=RIVAL_SIDE_GAP-1e-5);
  assert.ok(Math.abs(bot.lateral)<=width/2-.9+1e-5);
});

test('densely packed competitors remain separated after repeated adjustments', () => {
  const width=rainbowWidthAt(.17);
  const occupied=[{distance:40,lateral:0},{distance:42.5,lateral:1.0},{distance:45,lateral:-1.0}];
  for (let i=0;i<8;i++) {
    const npc=spacedRainbowRival(41+i*.6,(i%2?1:-1)*.4,width,occupied);
    for (const other of occupied)
      assert.ok(Math.abs(npc.distance-other.distance)>=RIVAL_LONG_GAP-1e-5 ||
        Math.abs(npc.lateral-other.lateral)>=RIVAL_SIDE_GAP-1e-5,
        `overlap for NPC ${i}`);
    occupied.push(npc);
  }
});

test('a fall recovers at nearby safe road progress, not the starting grid',()=>{
  assert.deepEqual(recoveryOnRainbow(360,.3,3.825),{distance:360,lateral:.3});
  const edge=recoveryOnRainbow(360,9,2.075);
  assert.equal(edge.distance,360);
  assert.ok(Math.abs(edge.lateral)<1.075);
  assert.equal(recoveryOnRainbow(Infinity,NaN,3.825).distance,0);
  assert.match(kart,/function rememberSafeRoad\(\)/);
  assert.match(kart,/function recoverFromFall\(\)/);
  assert.match(kart,/recoverFromFall\(\);/);
  assert.match(kart,/state = 'racing';/);
  assert.doesNotMatch(kart,/\{type:'fall',reason:/);
});

test('GO uses compact overlay and quickly disappears',()=>{
  assert.match(kart,/goTime = \.32/);
  assert.match(ui,/cv-race-go/);
  assert.match(ui,/clamp\(27px,5vw,42px\)/);
  assert.match(ui,/status==='racing' && kart\.goSeconds>0/);
});
