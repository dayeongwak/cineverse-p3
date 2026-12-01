import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as rules from '../web/worlds/rainbow-item-rules.js';
class Vec {
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;return this;}
  copy(o){return this.set(o.x,o.y,o.z);}
  clone(){return new Vec(this.x,this.y,this.z);}
  addScaledVector(o,s){this.x+=o.x*s;this.y+=o.y*s;this.z+=o.z*s;return this;}
  setScalar(n){return this.set(n,n,n);}
}
class Group {
  constructor(){this.position=new Vec();this.rotation={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}};this.scale=new Vec(1,1,1);this.children=[];this.visible=true;}
  add(...values){this.children.push(...values);}
}
class Mat {constructor(o){Object.assign(this,o);}}
class Mesh extends Group{constructor(geometry,material){super();this.geometry=geometry;this.material=material;}}
class Instanced extends Mesh {
  constructor(g,m,n){super(g,m);this.count=n;this.instanceMatrix={setUsage(){},needsUpdate:false};this.matrices=new Array(n);}
  setMatrixAt(i,m){this.matrices[i]={...m};}
}
class Obj extends Group {updateMatrix(){this.matrix={p:{...this.position},r:{...this.rotation},s:{...this.scale}};}}
class Geometry{constructor(...args){this.args=args;}}
class Texture{constructor(canvas){this.image=canvas;}}
const fakeTHREE={
  Vector3:Vec, Mesh, Group, InstancedMesh:Instanced,Object3D:Obj,
  BoxGeometry:Geometry,OctahedronGeometry:Geometry,SphereGeometry:Geometry,ConeGeometry:Geometry,
  MeshBasicMaterial:Mat,MeshStandardMaterial:Mat,CanvasTexture:Texture,SRGBColorSpace:'srgb',DynamicDrawUsage:'dyn',
  MathUtils:{clamp:(v,min,max)=>Math.max(min,Math.min(max,v))},
};

function fakeCanvas(){
  const brush={addColorStop(){},fillRect(){},strokeRect(){},strokeText(){},fillText(){},
    createLinearGradient(){return {addColorStop(){}};}};
  return {width:128,height:128,getContext(){return brush;}};
}

async function loadBoxes(){
  globalThis.__RAINBOW_THREE_TEST=fakeTHREE;
  globalThis.__RAINBOW_ITEM_RULES_TEST=rules;
  let src=readFileSync(new URL('../web/worlds/rainbow-item-boxes.js',import.meta.url),'utf8');
  src=src.replace("import * as THREE from 'three';",'const THREE = globalThis.__RAINBOW_THREE_TEST;');
  src=src.replace(/import \{[\s\S]*?\} from '\.\/rainbow-item-rules\.js';/,
    'const {RAINBOW_ITEM_BOXES, ITEM_RESPAWN_SECONDS, ITEM_STUN_SECONDS, crossesItemBox}=globalThis.__RAINBOW_ITEM_RULES_TEST;');
  return import('data:text/javascript;charset=utf-8,'+encodeURIComponent(src));
}
const roadFrame=(u,pos,heading,side)=>{pos.set(u*100,0,0);heading.set(1,0,0);side.set(0,0,1);};

test('real 3D item box controller shows boxes, collects one, respawns and resets',async()=>{
  const original=globalThis.document;
  globalThis.document={createElement:()=>fakeCanvas()};
  try{
    const {createRainbowItemBoxes}=await loadBoxes();
    const scene={group:new Group()};
    const ctrl=createRainbowItemBoxes(scene,roadFrame,100,()=>7.65);
    assert.equal(scene.group.children.length,2);
    assert.equal(ctrl.activeCount,22);
    assert.equal(scene.group.children[1].count,22);
    const spot=rules.RAINBOW_ITEM_BOXES[0];
    const pickup=ctrl.update(.1,spot.u*100-.2,spot.u*100+.5,spot.lane,true);
    assert.equal(pickup,true);
    assert.equal(ctrl.activeCount,21);
    assert.equal(ctrl.update(.01,spot.u*100-.2,spot.u*100+.5,spot.lane,true),false);
    for(let i=0;i<130;i++)ctrl.update(.1,25,26,0,false);
    assert.equal(ctrl.activeCount,22);
    ctrl.reset();assert.equal(ctrl.activeCount,22);
  }finally{globalThis.document=original;}
});

test('item projectile actually slows an opponent and resets on retry',async()=>{
  const {createRainbowItemProjectiles}=await loadBoxes();
  const scene={group:new Group()};
  const ctrl=createRainbowItemProjectiles(scene,roadFrame,100,()=>7.65);
  const rivals=[{id:'mario',name:'마리오',elapsed:null,distance:20,lateral:0,stun:0}];
  assert.equal(ctrl.launch('red',5,0,'mario'),true);
  const hits=[];
  for(let i=0;i<100;i++)hits.push(...ctrl.update(.05,rivals));
  assert.ok(hits.some(e=>e.kind==='red'&&e.name==='마리오'));
  assert.ok(rivals[0].stun>=2);
  ctrl.reset();assert.ok(scene.group.children.every(obj=>obj.visible===false || obj.children.every(p=>!p.visible)));
});
