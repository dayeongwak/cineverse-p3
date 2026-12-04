import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAnimatedCinemaFilm, PIXEL_FILM_WIDTH, PIXEL_FILM_HEIGHT, FILM_FPS } from '../web/cinema-animated-film.js';
import { createCinemaPixelMorph } from '../web/cinema-pixel-morph.js';
import { createCinemaScreeningRoom } from '../web/cinema-screening-room.js';
import { GLASSES_SEQUENCE } from '../web/cinema-glasses-flow.js';

function mockBrowser(run){
  const old={document:globalThis.document,window:globalThis.window};
  const elements=new Map();
  const ctx=new Proxy({}, {get(target,key){
    if(key==='getImageData')return (x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(210)});
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    if(key==='measureText')return()=>({width:20});
    return Reflect.get(target,key)??(()=>{});
  }});
  globalThis.document={getElementById(){return null;},head:{append(){}},body:{dataset:{},append(){}},
    createElement(tag){return {tagName:tag.toUpperCase(),hidden:true,style:{},dataset:{},textContent:'',
      getContext(){return ctx;},addEventListener(){},querySelector(selector){
        if(!elements.has(selector))elements.set(selector,{hidden:true,dataset:{},textContent:'',value:'19',addEventListener(){}});
        return elements.get(selector);},querySelectorAll(){return [];}};}};
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  try{return run();}finally{globalThis.document=old.document;globalThis.window=old.window;}
}

test('playful 2D film is truly low-resolution pixel art with nearest-pixel projection',()=>mockBrowser(()=>{
  assert.equal(FILM_FPS,24);
  assert.equal(PIXEL_FILM_WIDTH,320);
  assert.equal(PIXEL_FILM_HEIGHT,160);
  for(const id of ['wizard','mario','frozen']){
    const movie=createAnimatedCinemaFilm({id});
    assert.equal(movie.canvas.width,320);assert.equal(movie.canvas.height,160);
    assert.equal(movie.texture.magFilter,THREE.NearestFilter);
    assert.equal(movie.texture.minFilter,THREE.NearestFilter);
    assert.equal(movie.texture.generateMipmaps,false);
    assert.equal(movie.update(.019),false);
    assert.equal(movie.update(.09),true);
    assert.equal(movie.framesDrawn,2);movie.dispose();
  }
}));

test('2D screen becomes 338 actual sampled voxel cubes plus three depth-separated film layers',()=>{
  const scene=new THREE.Scene();const morph=createCinemaPixelMorph(scene);
  assert.equal(morph.voxelCount,26*13);
  assert.equal(morph.root.visible,false);
  assert.ok(morph.root.getObjectByName('Sampled 2D film pixels becoming true 3D voxel cubes').isInstancedMesh);
  assert.equal(morph.root.children.filter(c=>c.name.includes('2D film layer')).length,3);
  const canvas={width:320,height:160,getContext(){return {getImageData(){
    return {data:new Uint8ClampedArray(320*160*4).fill(198)};
  }};}};
  morph.setFilm('mario',canvas,new THREE.Texture());
  assert.ok(morph.cubes.instanceColor?.count>300,'3D voxels use sampled colours');
  morph.update(8,.32);
  assert.equal(morph.root.visible,true);
  assert.equal(morph.cubes.visible,true);
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();
  morph.cubes.getMatrixAt(120,matrix);matrix.decompose(v,q,scale);
  assert.ok(v.z>-18.25,'pixels physically leave the screen into camera depth');
  assert.ok(scale.z>.04,'flat pixels have measurable 3D thickness');
  morph.update(9,.7);assert.ok(morph.root.visible);
  morph.update(11,1);assert.equal(morph.root.visible,false,'voxel fragments hand off to detailed 3D PBR models');
  morph.reset();assert.equal(morph.root.visible,false);
  morph.dispose();assert.equal(morph.root.parent,null);
});

test('the screening plays flat pixels, then voxels, then shaded cinematic 3D before the vortex',()=>mockBrowser(()=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open('frozen');
  const stage=room.scene.getObjectByName('Living Film / frozen (actual 3D geometry)');
  const voxels=room.scene.getObjectByName('2D pixel film physically extrudes into 3D cinema');
  const warm=room.scene.getObjectByName('Cinema PBR warm cinematic key spotlight');
  const rim=room.scene.getObjectByName('Cinema PBR cool rim spotlight');
  assert.ok(warm?.isSpotLight&&rim?.isSpotLight);
  assert.equal(stage.visible,false);assert.equal(voxels.visible,false);
  for(let i=0;i<90;i++)room.update(.02);
  assert.equal(stage.visible,false);assert.equal(voxels.visible,false,'no 3D effects without glasses');
  room.wear3DGlasses();
  for(let i=0;i<Math.ceil((GLASSES_SEQUENCE.puttingOnSeconds+.5)/.02);i++)room.update(.02);
  assert.equal(voxels.visible,true,'real 3D cubes appear after glasses motion');
  assert.equal(stage.visible,true,'3D scene begins emerging through detached pixel fragments');
  assert.ok(warm.intensity>0&&rim.intensity>0,'cinematic 3D uses dynamic key and rim lights');
  for(let i=0;i<140;i++)room.update(.02);
  assert.equal(room.screeningPhase,'three-dimensional');
  assert.equal(voxels.visible,false,'the flat pixels give way to detailed 3D');
  assert.ok(warm.intensity>5&&rim.intensity>5);
  assert.ok(GLASSES_SEQUENCE.admireSeconds>=4.5,'3D film is shown long enough to enjoy');
  room.close();assert.equal(voxels.visible,false);
}));
