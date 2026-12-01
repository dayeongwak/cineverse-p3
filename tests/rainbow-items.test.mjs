import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  RAINBOW_ITEMS, RAINBOW_ITEM_BOXES, ITEM_RESPAWN_SECONDS,
  ITEM_ROULETTE_SECONDS, rollRainbowItem, crossesItemBox, selectShellTarget,
} from '../web/worlds/rainbow-item-rules.js';
import {rainbowWidthAt} from '../web/worlds/rainbow-race-rules.js';
const code = path => readFileSync(new URL(`../web/${path}`,import.meta.url),'utf8');

test('question blocks span long track without occupying dangerous hairpin edges',()=>{
  assert.equal(RAINBOW_ITEM_BOXES.length,22);
  for(const box of RAINBOW_ITEM_BOXES){
    assert.ok(box.u > .02 && box.u < .98);
    assert.ok(Math.abs(box.lane) < rainbowWidthAt(box.u)/2-.43);
  }
  assert.ok(ITEM_RESPAWN_SECONDS >= 8);
  assert.ok(ITEM_ROULETTE_SECONDS > .4);
});

test('swept collision checks distance and lane, avoiding frame-skip misses',()=>{
  assert.equal(crossesItemBox(27,34,1,30,1),true);
  assert.equal(crossesItemBox(27,34,-1.4,30,1),false);
  assert.equal(crossesItemBox(45,46,1,30,1),false);
  assert.equal(crossesItemBox(34,27,1,30,1),false);
  assert.equal(crossesItemBox(27,34,NaN,30,1),false);
});

test('roulette returns real items and grants trailing racers better star odds',()=>{
  for(const rank of [1,2,3,4,6])for(const r of [0,.01,.2,.4,.61,.88,.99999]) {
    assert.ok(RAINBOW_ITEMS[rollRainbowItem(rank,()=>r)]);
  }
  assert.equal(rollRainbowItem(6,()=>.90),'star');
  assert.equal(rollRainbowItem(1,()=>.99),'star');
  assert.equal(rollRainbowItem(6,()=>0),'mushroom');
});

test('red shells target nearest opponent ahead, green shells must match lane',()=>{
  const rivals=[
    {id:'mario',distance:120,lateral:-1,elapsed:null},
    {id:'peach',distance:130,lateral:1,elapsed:null},
    {id:'toad',distance:70,lateral:0,elapsed:null},
    {id:'dk',distance:101,lateral:0,elapsed:21},
  ];
  assert.equal(selectShellTarget(rivals,100,1,'red').id,'mario');
  assert.equal(selectShellTarget(rivals,100,1,'green').id,'peach');
  assert.equal(selectShellTarget(rivals,140,0,'red'),null);
});

test('kart supports collect/roulette/use/effects, NPC slowdown and clean race restart',()=>{
  const kart=code('worlds/mario-kart.js');
  for(const fragment of [
    'createRainbowItemBoxes','createRainbowItemProjectiles','itemBoxes.update',
    'rollRainbowItem','itemShots.launch', 'itemShots.update', 'KeyQ', 'KeyF',
    'starTime', 'heldItem', 'queuedItem', 'rouletteTime', 'itemBoxes.reset()',
    'get item()', 'get collectedBoxes()', 'get itemMessage()',
    'bot.stun > 0', 'starTime>0',
  ]) assert.ok(kart.includes(fragment),fragment);
  assert.match(kart,/const goal = brake \? 0 : throttle/);
  assert.match(kart,/function useItem\(/);
  assert.match(kart,/\? 상자를 먹어 아이템을 획득해/);
  assert.match(code('worlds/rainbow-item-boxes.js'),/InstancedMesh/);
  assert.match(code('worlds/rainbow-item-boxes.js'),/setMatrixAt/);
  assert.match(code('worlds/rainbow-item-boxes.js'),/hit\.stun/);
});
