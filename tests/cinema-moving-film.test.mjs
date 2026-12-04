import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SCREENING_FILMS } from '../web/cinema-miniatures.js';
import { FILM_FPS, createAnimatedCinemaFilm, drawCinemaFilmFrame } from '../web/cinema-animated-film.js';
import { GLASSES_SEQUENCE, glassesBeat } from '../web/cinema-glasses-flow.js';
import { createCinemaFilmVortex } from '../web/cinema-film-vortex.js';
import { createCinemaScreeningRoom } from '../web/cinema-screening-room.js';

function captureContext(){
  const ops=[];
  const ctx=new Proxy({}, {get(target,key){
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    if(key==='measureText')return()=>({width:30});
    return Reflect.get(target,key)??((...args)=>{ops.push([key,...args]);});
  }});
  return {ctx,ops};
}

test('three self-drawn 2D films have smooth motion with changed drawing coordinates',()=>{
  assert.equal(FILM_FPS,24);
  for(const film of SCREENING_FILMS){
    const first=captureContext(),next=captureContext();
    drawCinemaFilmFrame(first.ctx,film.id,.1);
    drawCinemaFilmFrame(next.ctx,film.id,1.1);
    assert.ok(first.ops.length>60,`${film.id}: substantial animated 2D scene`);
    assert.notDeepEqual(first.ops,next.ops,`${film.id}: character, clouds or effects must MOVE`);
  }
});

test('real CanvasTexture is recycled, redrawn at 24 FPS and freezes between frames',()=>{
  const prev=globalThis.document;
  const ctx=captureContext().ctx;
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
  try{
    for(const film of SCREENING_FILMS){
      const movie=createAnimatedCinemaFilm(film);
      assert.ok(movie.texture.isCanvasTexture);
      assert.equal(movie.framesDrawn,1);
      const version=movie.texture.version;
      assert.equal(movie.update(.012),false,'no wasteful re-render between film frames');
      assert.equal(movie.texture.version,version);
      assert.equal(movie.update(.1),true);
      assert.ok(movie.texture.version>version,'same texture uploads new frame');
      assert.equal(movie.framesDrawn,2);
      movie.dispose();
    }
  }finally{globalThis.document=prev;}
});

test('a full animated 3D screening lasts several seconds after glasses, even on an early skip',()=>{
  const start=GLASSES_SEQUENCE.twoDSeconds;
  const popDone=start+GLASSES_SEQUENCE.puttingOnSeconds+GLASSES_SEQUENCE.popOutSeconds;
  const shortlyAfter=glassesBeat(popDone+1,start);
  assert.equal(shortlyAfter.phase,'three-dimensional');
  assert.ok(shortlyAfter.immersiveSeconds>=.99);
  assert.equal(shortlyAfter.ready,false,'do not immediately teleport after the pop-up');
  assert.ok(GLASSES_SEQUENCE.admireSeconds>=3);
  assert.ok(GLASSES_SEQUENCE.minimum3DSeconds>=1);
  const end=glassesBeat(popDone+GLASSES_SEQUENCE.admireSeconds+.02,start);
  assert.equal(end.ready,true);
});

test('the film vortex uses physical 3D spiral lines and layered depth rings',()=>{
  const scene=new THREE.Scene(),vortex=createCinemaFilmVortex(scene);
  const rings=[],spirals=[];
  vortex.root.traverse(obj=>{
    if(obj.name==='Cinema film vortex circular depth ring')rings.push(obj);
    if(obj.name==='Spiraling cinematic light trail')spirals.push(obj);
  });
  assert.equal(rings.length,7);
  assert.equal(spirals.length,2);
  assert.equal(vortex.root.visible,false);
  vortex.start('#a6e4ff');vortex.update(2,.35);
  assert.equal(vortex.root.visible,true);
  assert.ok(rings[0].material.opacity>0);
  vortex.reset();assert.equal(vortex.root.visible,false);
  vortex.dispose();assert.equal(vortex.root.parent,null);
});

function withFakeBrowser(fn){
  const prev={document:globalThis.document,window:globalThis.window};
  const elements=new Map();
  const ctx=captureContext().ctx;
  globalThis.document={getElementById:()=>null,createElement(tag){return {tagName:tag.toUpperCase(),
    hidden:true,dataset:{},style:{},innerHTML:'',textContent:'',addEventListener(){},getContext(){return ctx;},
    querySelector(key){if(!elements.has(key))elements.set(key,{hidden:true,dataset:{},textContent:'',value:'19',addEventListener(){}});return elements.get(key);},
    querySelectorAll(){return [];}};},head:{append(){}},body:{dataset:{},append(){}}};
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  try{return fn();}finally{globalThis.document=prev.document;globalThis.window=prev.window;}
}

test('autoplay keeps 2D film moving, watches 3D, then travels through a real vortex',()=>withFakeBrowser(()=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open('wizard');
  const flat=room.scene.getObjectByName('2D film image on real cinema screen');
  const model=room.scene.getObjectByName('Living Film / wizard (actual 3D geometry)');
  const vortex=room.scene.getObjectByName('3D cinema film immersion vortex');
  assert.equal(model.visible,false);
  const original=flat.material.map.version;
  for(let i=0;i<100;i++)room.update(.02);
  assert.equal(room.screeningPhase,'flat-film');
  assert.equal(model.visible,false);
  assert.ok(flat.material.map.version>original,'2D film actually advances on canvas');
  for(let i=0;i<800&&room.screeningPhase!=='three-dimensional';i++)room.update(.02);
  assert.equal(room.screeningPhase,'three-dimensional');
  assert.equal(model.visible,true);
  assert.equal(vortex.visible,false,'not sucked in before the 3D film has played');
  for(let i=0;i<Math.ceil(GLASSES_SEQUENCE.minimum3DSeconds/.02)+2;i++)room.update(.02);
  assert.equal(room.openNow,true,'stays in auditorium during the full 3D viewing interval');
  assert.equal(vortex.visible,true,'real film vortex appears when the 3D feature ends');
  let dest=null;
  for(let i=0;i<160;i++)dest=room.update(.02)??dest;
  assert.equal(dest,'wizard');
  assert.equal(room.openNow,false);
}));
