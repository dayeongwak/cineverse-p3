import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCinemaScreeningRoom } from '../web/cinema-screening-room.js';
import { SCREENING_SHOTS, SCREENING_TOUR, shotPose, mixShotPoses } from '../web/cinema-shot-director.js';

function mockBrowser(){
  const original={document:globalThis.document,window:globalThis.window};
  const elements=new Map();
  const context=new Proxy({}, {get:(target,key)=>{
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    if(key==='measureText')return()=>({width:20});
    return Reflect.get(target,key)??(()=>{});
  }});
  function create(tag){
    return {tagName:tag.toUpperCase(),dataset:{},style:{},hidden:true,addEventListener(){},
      querySelector(selector){
        if(!elements.has(selector))elements.set(selector,{dataset:{},textContent:'',hidden:true,value:'19',addEventListener(){}});
        return elements.get(selector);
      },
      querySelectorAll(){return [];},getContext(){return context;}};
  }
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  globalThis.document={getElementById(){return null;},createElement:create,
    head:{append(){}},body:{dataset:{},append(){}}};
  return {restore(){globalThis.document=original.document;globalThis.window=original.window;},elements};
}

function mockRenderer(){
  let viewport=new THREE.Vector4(0,0,1200,800),scissor=new THREE.Vector4(0,0,1200,800),scissorTest=false;
  const renders=[];
  return {
    domElement:{clientWidth:1200,clientHeight:800},renders,
    setRenderTarget(){},
    getViewport(out){return out.copy(viewport);},
    getScissor(out){return out.copy(scissor);},
    getScissorTest(){return scissorTest;},
    setViewport(...args){viewport.set(...args);},
    setScissor(...args){scissor.set(...args);},
    setScissorTest(flag){scissorTest=flag;},
    render(scene,camera){
      const model=scene.getObjectByName('Living Film / mario (actual 3D geometry)');
      const block=model.getObjectByName('Question block');
      renders.push({x:viewport.x,w:viewport.z,scissorTest,aspect:camera.aspect,
        material:block.material.type,wireframe:!!block.material.wireframe});
    },
    get restored(){return {viewport:viewport.toArray(),scissor:scissor.toArray(),scissorTest};},
  };
}

test('shot library is deterministic, clamps interpolation and returns to wide shot',()=>{
  assert.deepEqual(Object.keys(SCREENING_SHOTS),['wide','hero','detail']);
  assert.deepEqual(SCREENING_TOUR,['wide','hero','detail','wide']);
  const a=shotPose('wide'),b=shotPose('detail');
  assert.deepEqual(mixShotPoses(a,b,-2),a);
  assert.deepEqual(mixShotPoses(a,b,2),b);
  const middle=mixShotPoses(a,b,.5);
  assert.ok(middle.distance<a.distance&&middle.distance>b.distance);
  assert.equal(middle.target.length,3);
});

test('A/B comparison renders the same 3D scene twice and restores renderer and materials',()=>{
  const env=mockBrowser();
  try{
    const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
    room.open('mario');
    for(let i=0;i<120;i++)room.update(1/60);
    const artwork=room.scene.getObjectByName('2D film image on real cinema screen');
    assert.equal(artwork.visible,true,'the movie remains 2D until 3D glasses are worn');
    room.handleKey({code:'KeyV'});
    for(let i=0;i<242;i++)room.update(1/60);
    assert.equal(artwork.visible,false,'after putting on glasses the flat film dissolves into true 3D meshes');
    const block=room.scene.getObjectByName('Question block');
    const original=block.material;
    const renderer=mockRenderer();
    room.handleKey({code:'Tab',preventDefault(){}});
    assert.equal(room.lens,'wire');
    room.handleKey({code:'KeyB'});
    assert.equal(room.comparing,true);
    assert.equal(room.render(renderer),true);
    assert.equal(renderer.renders.length,2,'actual two-pass render, not CSS split');
    assert.equal(renderer.renders[0].material,original.type);
    assert.equal(renderer.renders[1].material,'MeshBasicMaterial');
    assert.equal(renderer.renders[1].wireframe,true);
    assert.deepEqual(renderer.renders.map(v=>v.x),[0,600]);
    assert.deepEqual(renderer.renders.map(v=>v.w),[600,600]);
    assert.equal(block.material.type,'MeshBasicMaterial','user-selected lens restored after A/B pass');
    assert.deepEqual(renderer.restored,{viewport:[0,0,1200,800],scissor:[0,0,1200,800],scissorTest:false});
    room.handleKey({code:'KeyB'});
    assert.equal(room.comparing,false);
    room.render(renderer);
    assert.equal(renderer.renders.length,3,'one pass again after comparison is off');
    room.close();
    assert.equal(room.openNow,false);
  }finally{env.restore();}
});

test('cinematic camera tour advances through real 3D camera shots and can be interrupted',()=>{
  const env=mockBrowser();
  try{
    const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
    room.open('wizard');
    room.setShot('detail');
    assert.equal(room.shot,'detail');
    room.handleKey({code:'KeyG'});
    assert.equal(room.touring,true);
    for(let i=0;i<80;i++)room.update(.1);
    assert.equal(room.touring,false);
    assert.equal(room.shot,'wide');
    room.handleKey({code:'KeyG'});
    room.setShot('hero');
    assert.equal(room.touring,false,'manual shot choice interrupts automated camera tour');
    room.enter();
    let dest=null;
    for(let i=0;i<150;i++) dest=room.update(.02)??dest;
    assert.equal(dest,'wizard');
  }finally{env.restore();}
});
