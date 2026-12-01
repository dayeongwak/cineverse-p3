import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 
  RAINBOW_AMBUSH_WAVES, ATTACK_PROPERTIES, attackTargetLane,
  projectileCrossesPlayer, healthAfterAmbush, MAX_RAINBOW_HEALTH,
  RAINBOW_DODGE_DURATION, RAINBOW_DODGE_COOLDOWN, isAmbushFailure,
} from '../web/worlds/rainbow-ambush-rules.js';
import { podiumQualified, rainbowWidthAt } from '../web/worlds/rainbow-race-rules.js';
const code = (name) => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');

test('ambush stages trigger in forward story order and end before finish',()=>{
  assert.equal(RAINBOW_AMBUSH_WAVES.length,6);
  assert.deepEqual(RAINBOW_AMBUSH_WAVES.map(w=>w.kind),['shell','bullet','shell','bullet','shell','blue']);
  for(let i=0;i<RAINBOW_AMBUSH_WAVES.length;i++){
    assert.ok(RAINBOW_AMBUSH_WAVES[i].at>0 && RAINBOW_AMBUSH_WAVES[i].at<.95);
    if(i)assert.ok(RAINBOW_AMBUSH_WAVES[i].at>RAINBOW_AMBUSH_WAVES[i-1].at);
  }
});

test('enemy shots hit only at matching time and on the same lane',()=>{
  assert.equal(projectileCrossesPlayer(98,102,100,0,0,'shell'),true);
  assert.equal(projectileCrossesPlayer(98,102,100,0,1.25,'shell'),false);
  assert.equal(projectileCrossesPlayer(110,114,100,0,0,'shell'),false);
  assert.equal(projectileCrossesPlayer(80,90,100,0,0,'shell'),false);
  assert.equal(projectileCrossesPlayer(98,102,100,1.2,0,'bullet'),false);
  assert.equal(projectileCrossesPlayer(98,102,100,1.01,0,'blue'),true);
});

test('double waves stay within the narrow road and are steerably avoidable',()=>{
  for(const section of [.17,.435,.68,.83]){
    const width=rainbowWidthAt(section);
    const a=attackTargetLane(0,width,0,2),b=attackTargetLane(0,width,1,2);
    assert.ok(Math.abs(a)<width/2-.8 && Math.abs(b)<width/2-.8);
    assert.ok(a<0 && b>0);
    assert.equal(projectileCrossesPlayer(20,23,22,a,0,'shell'),false);
    assert.equal(projectileCrossesPlayer(20,23,22,b,0,'shell'),false);
  }
});

test('3 hearts, grace window, dodge, boss attack damage and fall failure',()=>{
  assert.equal(MAX_RAINBOW_HEALTH,3);
  assert.ok(RAINBOW_DODGE_DURATION>.4 && RAINBOW_DODGE_COOLDOWN>2);
  assert.equal(healthAfterAmbush(3,'shell'),2);
  assert.equal(healthAfterAmbush(2,'bullet'),1);
  assert.equal(healthAfterAmbush(3,'blue'),1);
  assert.equal(healthAfterAmbush(1,'blue'),0);
  assert.equal(healthAfterAmbush(2,'blue',true),2);
  assert.equal(podiumQualified({type:'ambush'}),false);
  assert.equal(isAmbushFailure({type:'ambush'}),true);
});

test('game loop integrates real enemy models, Shift key input, retry and UI',()=>{
  const kart=code('worlds/mario-kart.js');
  const battle=code('worlds/rainbow-ambush.js');
  const travel=code('portal-travel-core.js');
  assert.match(kart,/const ambush = createRainbowAmbush/);
  assert.match(kart,/ambush\.update\(/);
  assert.match(kart,/ShiftLeft/);
  assert.match(kart,/get health\(\)/);
  assert.match(battle,/createRaider/);
  assert.match(battle,/projectileCrossesPlayer/);
  assert.match(travel,/result\?\.type === 'ambush'/);
  assert.match(code('worlds/guided-story.js'),/result\?\.type==='ambush'/);
  for(const kind of ['shell','bullet','blue'])assert.ok(ATTACK_PROPERTIES[kind]);
});
