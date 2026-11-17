import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Player } from '../actors.js';
import { pushOut } from '../physics.js';
import { makeModel } from './people.js';
import { makeMarioCharacter } from './mario-people.js';
import { createStage } from './stage.js';
import { STYLES, defaultLook } from './avatar-style.js';

export function mountPlayerModel(model) {
  const anchor=new THREE.Group();
  anchor.name='Player';
  anchor.position.copy(model.position);
  anchor.rotation.copy(model.rotation);
  model.position.set(0,0,0);
  model.rotation.set(0,0,0);
  model.parent.add(anchor);
  anchor.add(model);
  return anchor;
}

function buildAvatar(scope,look){
  const spec=STYLES[scope];
  const style={...defaultLook(scope),...look};
  const classic=style.outfit==='classic';
  const options={
    style, glasses:style.accessory==='glasses',
    scarf:style.accessory==='scarf'?'#edb56f':scope==='frozen'&&classic?'#c6a5d5':null,
    badge:style.accessory==='badge',
    cloak:classic&&['wizard','frozen'].includes(scope),
    apron:scope==='spirit'&&classic?'#f2d7b0':null,
    vest:!classic?(scope==='spirit'?'#b8d5c5':'#e7bf90'):null,
    bun:style.hair==='bun',
    dress:scope==='emotion'&&classic,
    trim:scope==='wizard'?'#b78c57':scope==='frozen'?'#b4ddde':'#e3bfb1',
  };
  const stage=createStage(new THREE.Group(),[]);
  const colors=[style.outfitColor,style.skin,style.hairColor];
  const model=scope==='mario'?makeMarioCharacter(stage,'driver',spec.height,style)
    :makeModel(stage,'player-'+scope,'human',colors,spec.height,options);
  model.root.name='Player avatar '+scope;
  return {...model,focus:spec.height*.77};
}

export function disposeAvatar(model){
  if(!model)return;
  model.root.removeFromParent();
  if(model.shared)return;
  const materials=new Set();
  model.root.traverse(o=>{if(o.isMesh)materials.add(o.material);});
  for(const material of materials)material.dispose();
}

export function createPlayerAvatar(player,original) {
  const originalAnimator=player.anim;
  const stockHand=new THREE.Group();
  stockHand.name='Starter hand socket';
  const arm=original.getObjectByName('arm-right');
  (arm??original).add(stockHand);
  if(arm)stockHand.position.set(0,-.125,.048);
  else stockHand.position.set(.27,.63,.17);
  const hand=new THREE.Group();
  hand.name='Player hand attachment';
  stockHand.add(hand);
  let visual=null, held=false, override=null, mood='calm';
  let clip='idle', time=0, stride=0;
  const motor={
    play(next){clip=next;},
    has(){return false;},
    update(dt){
      time+=dt;
      const moving=clip==='walk'||clip==='sprint';
      if(moving)stride+=dt*(clip==='sprint'?2.7:1.25);
      visual?.pose(dt,override??(moving?'walk':'idle'),time,stride,held,mood);
    },
  };
  const stockClips={reach:'pick-up',eat:'interact-right',drink:'interact-right',book:'interact-right',wand:'attack-melee-right',throw:'attack-melee-right',pour:'interact-right',memory:'interact-right'};

  function apply(scope,look,nextMood){
    mood=nextMood;
    override=null;
    hand.removeFromParent();
    disposeAvatar(visual);
    visual=scope==='lobby'&&!look?null:buildAvatar(scope,look);
    original.visible=!visual;
    player.emote=0;
    player.anim=visual?motor:originalAnimator;
    player.anim.play('idle');
    player.cameraHeight=visual?.focus??Player.CAMERA_HEIGHT;
    player.radius=Player.RADIUS;
    if(visual){
      player.obj.add(visual.root);
      visual.pose(1,'idle',time,stride,held,mood);
    }
    (visual?.handSocket??stockHand).add(hand);
    pushOut(player.pos,player.radius,player.colliders);
  }

  function action(next){
    if(next===override)return;
    override=next;
    if(!visual && stockClips[next])player.oneShot(stockClips[next]);
  }

  function preview(scope,look){
    if(scope!=='lobby'||look)return buildAvatar(scope,look);
    const root=clone(original);
    root.getObjectByName('Starter hand socket')?.removeFromParent();
    root.visible=true;
    return {root,shared:true,focus:Player.CAMERA_HEIGHT,pose(){}};
  }

  return {
    apply, preview, action, hand,
    hold(value){held=value;},
    mood(next){mood=next;},
  };
}
