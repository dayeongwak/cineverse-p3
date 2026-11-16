import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Player } from '../actors.js';
import { pushOut } from '../physics.js';
import { makeModel } from './people.js';
import { createStage } from './stage.js';
import { ANIMAL_FORMS, STYLES, defaultLook } from './avatar-style.js';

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

function buildAvatar(scope,form,look){
  const spec=STYLES[scope];
  const animal=scope==='animal'?ANIMAL_FORMS.find(item=>item.id===form):null;
  const style={...defaultLook(scope,form),...look};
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
    trim:scope==='wizard'?'#b78c57':scope==='animal'?'#efbc8f':scope==='frozen'?'#b4ddde':'#e3bfb1',
  };
  const stage=createStage(new THREE.Group(),[]);
  const colors=[style.outfitColor,style.skin,style.hairColor];
  const model=makeModel(stage,'player-'+(animal?.id??scope),animal?.id??'human',colors,animal?.height??spec.height,options);
  model.root.name=animal?'Player avatar '+form:'Player avatar '+scope;
  const cargo=new THREE.Group();
  cargo.name='Delivery in hand';
  model.handSocket.add(cargo);
  stage.box('#c49262',0,.07,.015,.24,.24,.26,cargo);
  stage.box('#f4d6a0',0,.193,.015,.059,.009,.26,cargo);
  cargo.visible=false;
  return {...model,cargo,focus:animal?.focus??spec.height*.77,radius:animal?.radius??Player.RADIUS};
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
  let visual=null, parcel=null, held=false, override=null, mood='calm';
  let clip='idle', time=0, stride=0;
  const motor={
    play(next){clip=next;},
    has(){return false;},
    update(dt){
      time+=dt;
      const moving=clip==='walk'||clip==='sprint';
      if(moving)stride+=dt*(clip==='sprint'?2.7:1.25);
      visual?.pose(dt,override??(moving?'walk':'idle'),time,stride,held||Boolean(parcel),mood);
    },
  };
  const stockClips={reach:'pick-up',eat:'interact-right',drink:'interact-right',book:'interact-right',wand:'attack-melee-right',throw:'attack-melee-right',pour:'interact-right',memory:'interact-right'};

  function apply(scope,form,look,nextMood){
    mood=nextMood;
    override=null;
    hand.removeFromParent();
    disposeAvatar(visual);
    visual=scope==='lobby'&&!look?null:buildAvatar(scope,form,look);
    original.visible=!visual;
    player.emote=0;
    player.anim=visual?motor:originalAnimator;
    player.anim.play('idle');
    player.cameraHeight=visual?.focus??Player.CAMERA_HEIGHT;
    player.radius=visual?.radius??Player.RADIUS;
    if(visual){
      player.obj.add(visual.root);
      visual.pose(1,'idle',time,stride,held||Boolean(parcel),mood);
    }
    (visual?.handSocket??stockHand).add(hand);
    carry(parcel);
    pushOut(player.pos,player.radius,player.colliders);
  }

  function carry(value){
    parcel=value;
    if(visual)visual.cargo.visible=Boolean(parcel);
  }

  function action(next){
    if(next===override)return;
    override=next;
    if(!visual && stockClips[next])player.oneShot(stockClips[next]);
  }

  function preview(scope,form,look){
    if(scope!=='lobby'||look)return buildAvatar(scope,form,look);
    const root=clone(original);
    root.getObjectByName('Starter hand socket')?.removeFromParent();
    root.visible=true;
    return {root,shared:true,focus:Player.CAMERA_HEIGHT,pose(){}};
  }

  return {
    apply, carry, preview, action, hand,
    hold(value){held=value;},
    mood(next){mood=next;},
  };
}
