import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(fileURLToPath(new URL('../web/worlds/cinematic-floor-light.js', import.meta.url)), 'utf8');
class Space {
  constructor() { this.x=0;this.y=0;this.z=0; }
  set(x,y,z){this.x=x;this.y=y;this.z=z;}
}
class Group { constructor(){this.children=[];} add(child){this.children.push(child);} }
class Geometry {}
class Object3D { constructor(){this.position=new Space();this.rotation=new Space();this.scale=new Space();this.matrix=[];} updateMatrix(){this.matrix=[...Object.values(this.position),...Object.values(this.rotation),...Object.values(this.scale)];} }
class Material { constructor(props){Object.assign(this,props);} }
class Mesh {constructor(geom,mat,count){this.geometry=geom;this.material=mat;this.count=count;this.matrices=[];this.instanceMatrix={};}setMatrixAt(i,matrix){this.matrices[i]=[...matrix];}}
class Texture { constructor(canvas){this.canvas=canvas;} }
const THREE = {PlaneGeometry:Geometry,Object3D,MeshBasicMaterial:Material,InstancedMesh:Mesh,CanvasTexture:Texture,
  SRGBColorSpace:'srgb',LinearFilter:'linear',AdditiveBlending:2,DoubleSide:2};
const fx=new Function('THREE',source
  .replace("import * as THREE from 'three';",'')
  .replaceAll('export const ','const ')
  .replaceAll('export function ','function ')
  +'\nreturn {FLOOR_LIGHT,shouldProjectFloorLight,addCinematicFloorLight};')(THREE);
function fakeCanvas() {
  const noop=()=>{};
  return {getContext(){return {createRadialGradient(){return {addColorStop:noop};},translate:noop,
    fillRect:noop,save:noop,restore:noop,rotate:noop,beginPath:noop,arc:noop,ellipse:noop,
    strokeRect:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop};}};
}
function ctx(id='great', indoor=true) {return {area:{id,width:28,depth:24,indoor,groundY:0,theme:'school'},s:{group:new Group(),effects:[]}};}

test('all five worlds have distinct light-cookie palettes',()=>{
  assert.deepEqual(Object.keys(fx.FLOOR_LIGHT),['wizard','spirit','emotion','mario','frozen']);
  assert.equal(new Set(Object.values(fx.FLOOR_LIGHT).map(v=>v.main)).size,5);
});

test('floor decals never cover Rainbow Road or tiny/crowded outdoor paths',()=>{
  assert.equal(fx.shouldProjectFloorLight({id:'rainbow',width:240,depth:190,indoor:true},'mario'),false);
  assert.equal(fx.shouldProjectFloorLight({id:'great',width:5,depth:5,indoor:true},'wizard'),false);
  assert.equal(fx.shouldProjectFloorLight({id:'forest',width:20,depth:30,indoor:false},'wizard'),false);
  assert.equal(fx.shouldProjectFloorLight({id:'mountain',width:20,depth:30,indoor:false},'frozen'),true);
});

test('one transparent instanced mesh with four finite transforms and zero colliders per room',()=>{
  const orig=globalThis.document;
  let canvasCount=0;
  globalThis.document={createElement() {canvasCount++;return fakeCanvas();}};
  try {
    for(const name of Object.keys(fx.FLOOR_LIGHT)) {
      const s=ctx();
      const mesh=fx.addCinematicFloorLight(s,name);
      assert.equal(s.s.group.children.length,1,name);
      assert.equal(s.s.effects.length,1,name);
      assert.equal(mesh.count,4);
      assert.equal(mesh.matrices.length,4);
      assert.equal(mesh.castShadow,false);
      assert.equal(mesh.material.depthWrite,false);
      assert.ok(mesh.matrices.every(m=>m.every(Number.isFinite)));
      s.s.effects[0](3.1);
      assert.ok(mesh.material.opacity>0 && mesh.material.opacity<.3);
      assert.equal(fx.addCinematicFloorLight(ctx(),name)?.count,4);
    }
    assert.equal(canvasCount,5,'one cached light pattern per world');
  } finally {globalThis.document=orig;}
});

test('the light cookie is not instantiated for the active kart race',()=>{
  const s=ctx('rainbow',true);
  s.area.width=240;s.area.depth=190;
  assert.equal(fx.addCinematicFloorLight(s,'mario'),null);
  assert.equal(s.s.group.children.length,0);
});
