import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as rules from '../web/worlds/rainbow-ambush-rules.js';

class Vec3 {
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  copy(o){return this.set(o.x,o.y,o.z);}
  addScaledVector(o,s){this.x+=o.x*s;this.y+=o.y*s;this.z+=o.z*s;return this;}
  setScalar(s){return this.set(s,s,s);}
}
class Group {
  constructor(){this.position=new Vec3();this.rotation={x:0,y:0,z:0};this.scale=new Vec3(1,1,1);this.children=[];this.visible=true;}
  add(o){this.children.push(o);}
}
class Color {set(value){this.value=value;}}
class Material {constructor(options){Object.assign(this,options);this.color=new Color();}}
class Mesh extends Group {constructor(geo,material){super();this.geometry=geo;this.material=material;}}
class Geometry {constructor(...args){this.args=args;}}
const THREE = {Vector3:Vec3,Group,Mesh,MeshStandardMaterial:Material,MeshBasicMaterial:Material,
  SphereGeometry:Geometry,ConeGeometry:Geometry,BoxGeometry:Geometry,TorusGeometry:Geometry};

test('attack 3D controller spawns racers, hits stationary lane, and cleans up for retry',async()=>{
  globalThis.__TEST_RAINBOW_THREE=THREE;
  globalThis.__TEST_RAINBOW_RULES=rules;
  let src=readFileSync(new URL('../web/worlds/rainbow-ambush.js',import.meta.url),'utf8');
  src=src.replace("import * as THREE from 'three';",'const THREE = globalThis.__TEST_RAINBOW_THREE;');
  src=src.replace(/import \{[\s\S]*?\} from '\.\/rainbow-ambush-rules\.js';/,
    'const { RAINBOW_AMBUSH_WAVES, ATTACK_PROPERTIES, attackTargetLane, projectileCrossesPlayer } = globalThis.__TEST_RAINBOW_RULES;');
  const {createRainbowAmbush}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(src));
  const scene={group:new Group()};
  const roadFrame=(u,point,tangent,side)=>{point.set(u*100,0,0);tangent.set(1,0,0);side.set(0,0,1);};
  const controller=createRainbowAmbush(scene,roadFrame,100,()=>7.65);
  assert.ok(scene.group.children.length>=10);
  const hits=[];
  for(let tick=0;tick<180;tick++){
    const distance=10+tick*.58;
    const result=controller.update(.035,distance,0,false);
    if(result.impact)hits.push(result.impact);
  }
  assert.ok(hits.includes('shell'),'green shell must actually strike the driving lane');
  assert.ok(hits.includes('bullet'),'enemy cannonball must actually strike the driving lane');
  assert.ok(hits.includes('blue'),'boss attack must actually happen at the final segment');
  controller.reset();
  assert.ok(scene.group.children.every(m=>!m.visible));
  controller.update(.05,16,1.2,true);
  for(let tick=0;tick<35;tick++)controller.update(.035,16+tick*.4,-1.5,true);
  controller.reset();
  delete globalThis.__TEST_RAINBOW_THREE;
  delete globalThis.__TEST_RAINBOW_RULES;
});
