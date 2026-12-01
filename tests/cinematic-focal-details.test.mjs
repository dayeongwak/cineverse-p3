import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(fileURLToPath(new URL('../web/worlds/cinematic-focal-details.js', import.meta.url)), 'utf8');
function vec3() { return {x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}, setScalar(n){this.x=this.y=this.z=n;}}; }
class Group {
  constructor(){this.position=vec3();this.rotation=vec3();this.userData={};this.children=[];}
  add(o){this.children.push(o);}
}
class Mesh extends Group {
  constructor(geometry, material){super();this.geometry=geometry;this.material=material;this.scale=vec3();}
}
class InstancedMesh extends Mesh {
  constructor(g,m,count){super(g,m);this.count=count;this.matrices=[];this.colors=[];this.instanceMatrix={needsUpdate:false};}
  setMatrixAt(i,m){this.matrices[i]={...m};}
  setColorAt(i,c){this.colors[i]=c.value;}
}
class Geometry {constructor(...args){this.args=args;}}
class Object3D {constructor(){this.position=vec3();this.scale=vec3();this.rotation=vec3();this.matrix={};} updateMatrix(){this.matrix={x:this.position.x,y:this.position.y,z:this.position.z};}}
class Color {set(value){this.value=value;return this;}}
class MeshPhysicalMaterial {constructor(data){Object.assign(this,data);}}
const THREE={OctahedronGeometry:Geometry,TorusGeometry:Geometry,Group,Mesh,InstancedMesh,Object3D,Color,MeshPhysicalMaterial};
const mock = new Function('THREE',source.replace("import * as THREE from 'three';",'').replaceAll('export const ','const ').replaceAll('export function ','function ')+'\nreturn {FOCAL_SCENES,canPlaceFocal,addCinematicFocal};')(THREE);
function context(id, indoor=true, ceiling=10){return {area:{id,indoor,width:24,depth:28,ceiling},s:{group:new Group(),effects:[]}};}

test('focal sculptures are restricted to one named location in each world',()=>{
  assert.equal(Object.keys(mock.FOCAL_SCENES).length,5);
  for(const [world,profile] of Object.entries(mock.FOCAL_SCENES)){
    assert.equal(mock.canPlaceFocal(context(profile.id).area,world),world!=='mario');
    assert.equal(mock.canPlaceFocal(context('unrelated-room').area,world),false);
    assert.equal(mock.canPlaceFocal(context(profile.id,true,4).area,world),false);
  }
});

test('world focal has one batched crystal constellation and stays over player heads',()=>{
  for(const [world,{id}] of Object.entries(mock.FOCAL_SCENES)){
    const ctx=context(id);
    const root=mock.addCinematicFocal(ctx,world);
    if(world==='mario') {
      assert.equal(root,null,'Mario palace should not have a hovering sculpture');
      assert.equal(ctx.s.group.children.length,0);
      continue;
    }
    assert.equal(ctx.s.group.children.length,1);
    assert.ok(root.position.y>=5);
    assert.equal(root.children.length,5);
    const batch=root.children.find(c=>c instanceof InstancedMesh);
    assert.equal(batch.count,14);
    assert.equal(batch.matrices.length,14);
    assert.equal(batch.colors.length,14);
    assert.equal(ctx.s.effects.length,1);
    ctx.s.effects[0](20);
    assert.ok(Number.isFinite(root.position.y));
  }
});

test('decorations never add world collision shapes or move gates',()=>{
  assert.doesNotMatch(source, /\.solid\(|\.wall\(|\.colliders\.push\(|\.gates\.push\(/);
});
