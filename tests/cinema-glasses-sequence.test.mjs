import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GLASSES_SEQUENCE, glassesBeat } from '../web/cinema-glasses-flow.js';
import { createCinemaSeatedAvatar } from '../web/cinema-seated-avatar.js';
import { readFileSync } from 'node:fs';

const screenSource=readFileSync(new URL('../web/cinema-screening-room.js',import.meta.url),'utf8');
const travelSource=readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
const peopleSource=readFileSync(new URL('../web/worlds/people.js',import.meta.url),'utf8');

test('the film is strictly 2D before wearing glasses; no 3D pop-up or world entry',()=>{
  for(const time of [0, .3, 1, GLASSES_SEQUENCE.twoDSeconds, 999]){
    const beat=glassesBeat(time,null);
    assert.equal(beat.reveal,0);
    assert.equal(beat.glasses,0);
    assert.equal(beat.glassesOn,false);
    assert.equal(beat.ready,false);
    assert.ok(['seating','flat-film'].includes(beat.phase));
  }
});

test('wearing 3D glasses transitions from hand to face then raises 3D scene and allows entry',()=>{
  const start=2.5;
  assert.equal(glassesBeat(start,start).phase,'wearing-glasses');
  const mid=glassesBeat(start+GLASSES_SEQUENCE.puttingOnSeconds*.5,start);
  assert.ok(mid.glasses>.2&&mid.glasses<.8);
  assert.equal(mid.reveal,0,'the real 3D geometry stays hidden while glasses are being put on');
  const worn=glassesBeat(start+GLASSES_SEQUENCE.puttingOnSeconds,start);
  assert.equal(worn.glassesOn,true);
  const popping=glassesBeat(start+GLASSES_SEQUENCE.puttingOnSeconds+GLASSES_SEQUENCE.popOutSeconds*.5,start);
  assert.equal(popping.phase,'pop-out');
  assert.ok(popping.reveal>0&&popping.reveal<1);
  assert.equal(popping.ready,false);
  assert.equal(glassesBeat(start+4,start).ready,false,'3D movie stays on screen before entering');
  assert.equal(glassesBeat(start+GLASSES_SEQUENCE.puttingOnSeconds+GLASSES_SEQUENCE.popOutSeconds+GLASSES_SEQUENCE.admireSeconds+.1,start).ready,true);
});

test('the seated character uses the saved personal look and wears actual red/cyan 3D lenses',()=>{
  const scene=new THREE.Scene();
  const actor=createCinemaSeatedAvatar(scene,{hair:'braid',outfitColor:'#9a547b',skin:'#f1c9a9',hairColor:'#6a4033'});
  assert.equal(actor.root.parent,scene);
  assert.ok(actor.root.getObjectByName('Unified smooth face'));
  const glasses=[];
  actor.root.traverse(object=>{if(object.name==='Cinema anaglyph 3D glasses')glasses.push(object);});
  assert.equal(glasses.length,2,'a real pair is carried in the hand and then moved onto the head');
  assert.ok(actor.root.getObjectByName('Red left 3D lens'));
  assert.ok(actor.root.getObjectByName('Cyan right 3D lens'));
  actor.update(.016,0,0);
  assert.equal(actor.glassesVisible,false);
  assert.equal(actor.holdingGlasses,true);
  actor.update(.016,3,.6);
  assert.equal(actor.glassesVisible,true);
  assert.equal(actor.holdingGlasses,true);
  actor.update(.016,4,1);
  assert.equal(actor.holdingGlasses,false);
  for(const motion of [.2,.7,1])assert.doesNotThrow(()=>actor.update(.016,4,motion));
  actor.dispose();
  assert.equal(actor.root.parent,null);
});

test('every entrance selects correct film; glasses are required and director lens stays optional',()=>{
  assert.match(travelSource,/screeningRoom\.setAppearanceReader\(\(\) => progress\.state\.looks\?\.lobby/);
  assert.match(screenSource,/currentModel\.group\.visible=reveal>\.001/);
  assert.match(screenSource,/const beat=glassesBeat\(time,glassesAt\)/);
  assert.match(screenSource,/seatedAvatar\?\.update\(dt,time,beat\.glasses\)/);
  assert.match(screenSource,/beat\.immersiveSeconds/);
  assert.match(screenSource,/data-action="glasses"/);
  assert.match(screenSource,/function openOptions\(\)/);
  assert.match(screenSource,/fastEntryRequested=true/);
  assert.match(peopleSource,/case 'screening-seat'/);
  assert.match(peopleSource,/case 'screening-glasses'/);
});

function withMockCinemaBrowser(run){
  const old={document:globalThis.document,window:globalThis.window};
  const elements=new Map();
  const ctx=new Proxy({}, {get:(target,key)=>{
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    if(key==='measureText')return()=>({width:20});
    return Reflect.get(target,key)??(()=>{});
  }});
  globalThis.document={getElementById(){return null;},createElement(tag){
    return {tagName:tag.toUpperCase(),hidden:true,dataset:{},style:{},innerHTML:'',textContent:'',
      addEventListener(){},querySelector(selector){
        if(!elements.has(selector))elements.set(selector,{hidden:true,dataset:{},textContent:'',value:'19',addEventListener(){}});
        return elements.get(selector);
      },querySelectorAll(){return [];},getContext(){return ctx;}};
  },head:{append(){}},body:{dataset:{},append(){}}};
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  try{return run();}
  finally{globalThis.document=old.document;globalThis.window=old.window;}
}

test('live screening: seated player watches flat film, wears glasses, then 3D pops and enters film', async()=>{
  const {createCinemaScreeningRoom}=await import('../web/cinema-screening-room.js');
  withMockCinemaBrowser(()=>{
    const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
    room.setAppearanceReader(()=>({hair:'bun',outfitColor:'#8b5670'}));
    room.open('frozen');
    assert.ok(room.seatedPlayer);
    const film=room.scene.getObjectByName('Living Film / frozen (actual 3D geometry)');
    const flat=room.scene.getObjectByName('2D film image on real cinema screen');
    assert.equal(film.visible,false);
    assert.equal(flat.visible,true);
    for(let i=0;i<96;i++)room.update(.02);
    assert.equal(room.screeningPhase,'flat-film');
    assert.equal(film.visible,false);
    assert.equal(flat.visible,true);
    for(let i=0;i<500&&room.screeningPhase==='flat-film';i++)room.update(.02);
    assert.equal(room.screeningPhase,'wearing-glasses');
    assert.equal(film.visible,false);
    for(let i=0;i<Math.ceil(GLASSES_SEQUENCE.puttingOnSeconds/.02)+2;i++)room.update(.02);
    assert.equal(film.visible,true,'3D scene must emerge after glasses are worn');
    let destination=null;
    for(let i=0;i<530;i++)destination=room.update(.02)??destination;
    assert.equal(destination,'frozen');
    assert.equal(room.openNow,false);
    assert.equal(room.seatedPlayer,null,'temporary actor does not remain in the world scene');
  });
});

test('manual Enter cannot bypass 3D glasses or pop-out sequence', async()=>{
  const {createCinemaScreeningRoom}=await import('../web/cinema-screening-room.js');
  withMockCinemaBrowser(()=>{
    const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
    room.open('mario');
    room.handleKey({code:'Enter'});
    assert.equal(room.screeningPhase,'wearing-glasses');
    assert.equal(room.update(.2),null);
    assert.equal(room.scene.getObjectByName('Living Film / mario (actual 3D geometry)').visible,false);
    let dest=null;
    for(let i=0;i<800;i++)dest=room.update(.02)??dest;
    assert.equal(dest,'mario');
  });
});
