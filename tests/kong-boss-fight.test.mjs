import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KONG_DUEL, chooseKongAttack, kongDuelOutcome, canStrikeKong,
  distanceXZ, inKongArena, kongStrikeDamage, applyKongItem } from '../web/worlds/kong-duel-rules.js';
const source=(p)=>readFileSync(fileURLToPath(new URL('../web/'+p,import.meta.url)),'utf8');

test('3D arena has hostile DK boss, player HP, timer and separate victory/defeat',()=>{
  assert.equal(KONG_DUEL.maxPlayerHp,5);
  assert.equal(KONG_DUEL.maxBossHp,8);
  assert.equal(kongDuelOutcome(5,3,90),'active');
  assert.equal(kongDuelOutcome(5,0,60),'win');
  assert.equal(kongDuelOutcome(0,3,60),'lose');
  assert.equal(kongDuelOutcome(5,3,0),'lose');
  assert.equal(inKongArena({x:0,z:-3}),true);
  assert.equal(inKongArena({x:8,z:-3}),false);
});

test('boss uses range-dependent punch, slam, and barrel projectiles',()=>{
  assert.equal(chooseKongAttack(6,1,0),'barrel');
  assert.equal(chooseKongAttack(1.3,1,0),'punch');
  assert.equal(chooseKongAttack(3.5,1,0),'slam');
  assert.equal(chooseKongAttack(2,2,2),'slam');
  assert.equal(distanceXZ({x:1,z:1},{x:4,z:5}),5);
});

test('F spamming at range cannot defeat DK; vulnerable recovery window required',()=>{
  assert.equal(canStrikeKong({distance:.7,vulnerable:false,mode:'cat'}),false);
  assert.equal(canStrikeKong({distance:5,vulnerable:true,mode:'normal'}),false);
  assert.equal(canStrikeKong({distance:1.3,vulnerable:true,mode:'normal'}),true);
  assert.equal(canStrikeKong({distance:2.6,vulnerable:true,mode:'cat'}),true);
  assert.equal(canStrikeKong({distance:7,vulnerable:true,mode:'fire',charges:1}),true);
  assert.equal(canStrikeKong({distance:7,vulnerable:true,mode:'fire',charges:0}),false);
});

test('super bell, fire flower, and mushroom are collectible usable powerups',()=>{
  assert.deepEqual(KONG_DUEL.items.map(v=>v.id),['bell','mushroom','flower']);
  const baseline={playerHp:2,mode:'normal',modeTime:0,fireCharges:0};
  const bell=applyKongItem(baseline,'bell');
  assert.equal(bell.mode,'cat');assert.ok(bell.modeTime>0);
  assert.equal(kongStrikeDamage('cat'),2);
  const flower=applyKongItem(baseline,'flower');
  assert.equal(flower.mode,'fire');assert.equal(flower.fireCharges,5);
  const mushroom=applyKongItem(baseline,'mushroom');
  assert.equal(mushroom.playerHp,4);
  assert.equal(applyKongItem({...baseline,playerHp:5},'mushroom').playerHp,5);
});

test('main Mario quest remains the duel and side platform course is retired',()=>{
  const story=source('worlds/guided-story-data.js');
  assert.match(story,/game:\{type:'kongDuel'/);
  assert.match(story,/동키콩과의 결투/);
  const adventure=source('worlds/hero-adventures.js');
  assert.doesNotMatch(adventure,/actions\.startChallenge\('jump'\)/);
  assert.match(source('worlds/kong-arena-battle.js'),/kongDuelActive/);
});

test('victory alone unlocks alliance and story, persisted on reload',()=>{
  const story=source('worlds/guided-story.js');
  const save=source('worlds/world-save.js');
  const core=source('portal-travel-core.js');
  assert.match(story,/if\(result\?\.type==='win'\)/);
  assert.match(story,/state\.marioKongAlly=true;\s*progress\.save\(\)/);
  assert.match(save,/marioKongAlly:\s*saved\?\.marioKongAlly === true/);
  assert.match(core,/onResult: result => \{[\s\S]*story\.onKongResult\(result\)/);
  assert.match(core,/get bossPlaying\(\)/);
});

test('battle blocks map/item menus, restores normal controls and room state',()=>{
  const boss=source('worlds/kong-arena-battle.js');
  const travel=source('portal-travel-core.js');
  assert.match(boss,/\['KeyE','KeyF','KeyQ','Space','Tab','KeyI','KeyV','KeyJ','KeyL','KeyR'\]/);
  assert.match(boss,/s\.player\.obj\.visible=true/);
  assert.match(boss,/s\.root\.parent\.userData\.kongDuelActive=false/);
  assert.match(travel,/if \(gate && !kongDuel\.playing\)/);
  assert.match(travel,/kongDuel\.update\(dt\)/);
});

// A lightweight headless Three.js simulation checks actual mesh creation,
// pickup/use events, 3D movement, and cleanup without a browser WebGL context.
import * as THREE from 'three';
import {createKongArenaBattle} from '../web/worlds/kong-arena-battle.js';
function withMockKongRoom(run){
  const previous=globalThis.document;
  globalThis.document={
    body:{append(){}},
    createElement(tag){
      if(tag==='canvas')return {width:128,height:128,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})};
      return {style:{},hidden:false,setAttribute(){},textContent:''};
    },
  };
  try{
    const group=new THREE.Group();
    const actor={id:'dk',model:new THREE.Group()};group.add(actor.model);
    const room={group,cast:{actors:[actor]}};
    const player={obj:new THREE.Group()};player.pos=player.obj.position;
    const results=[];
    const boss=createKongArenaBattle({
      context:()=>({world:'mario',area:'jungle',room,player}),
      onResult:result=>results.push(result),
    });
    return run({boss,group,actor,player,results});
  }finally{globalThis.document=previous;}
}

test('headless 3D boss battle creates question blocks, picks up powerup, transforms and cleans up',()=>withMockKongRoom(({boss,group,player,results})=>{
  assert.equal(boss.start(),true);
  assert.equal(group.userData.kongDuelActive,true);
  const arena=group.getObjectByName('Kong duel / interactable 3D powerup arena');
  assert.ok(arena&&arena.children.length>=6);
  player.pos.set(-4,0,-2);
  assert.equal(boss.key({code:'KeyE',repeat:false}),true);
  boss.update(.016);
  assert.deepEqual(boss.snapshot.inventory,['bell']);
  boss.key({code:'KeyQ',repeat:false});
  assert.equal(boss.snapshot.mode,'cat');
  assert.ok(player.obj.children.length>0,'cat ears and tail attach to player in 3D');
  boss.key({code:'Escape',repeat:false});
  assert.equal(boss.playing,false);
  assert.equal(group.userData.kongDuelActive,false);
  assert.equal(player.obj.children.length,0);
  assert.equal(results[0].type,'cancel');
  assert.equal(player.obj.visible,true);
}));

test('real boss health reaches zero only after recover-window strikes and emits win',()=>withMockKongRoom(({boss,player,results})=>{
  assert.ok(boss.start());
  player.pos.set(-4,0,-2);
  boss.key({code:'KeyE',repeat:false});boss.update(.016);boss.key({code:'KeyQ',repeat:false});
  for(let i=0;i<8;i++)boss.key({code:'KeyF',repeat:false});
  assert.equal(boss.snapshot.bossHp,8,'rapid F presses during chase cannot win');
  for(let i=0;i<1600&&boss.playing;i++){
    const s=boss.snapshot;
    player.pos.set(s.boss.x+1.4,0,s.boss.z+1);
    if(s.phase==='windup'&&i%30===0)boss.key({code:'Space',repeat:false});
    if(s.phase==='recover'&&i%19===0)boss.key({code:'KeyF',repeat:false});
    boss.update(.016);
  }
  assert.equal(results[0]?.type,'win','properly timed repeated attacks defeat DK');
}));
