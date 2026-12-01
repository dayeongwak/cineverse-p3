import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ELSA_CASTLE_DURATION, ELSA_CASTLE_SAVE_KEY, castlePhase } from '../web/worlds/elsa-castle-timeline.js';
const source = file => readFileSync(new URL(`../web/${file}`, import.meta.url), 'utf8');

test('Elsa cinematic has five ordered real-time construction phases', () => {
  assert.equal(ELSA_CASTLE_DURATION, 23.5);
  assert.deepEqual([0,3.6,7.7,13.4,19.7,23.5].map(t => castlePhase(t).index), [0,1,2,3,4,4]);
  assert.equal(new Set([0,4,9,15,22].map(t => castlePhase(t).label)).size,5);
  assert.match(ELSA_CASTLE_SAVE_KEY,/elsa/);
});

test('Elsa begins in Arendelle and later appears at the mountain; palace door remains connected', () => {
  const frozen = source('worlds/layout-frozen.js');
  assert.match(frozen,/createElsaIcePalace\(\{ s, facade: palace \}\)/);
  assert.match(frozen,/area\('mountain'[^\n]*\{cast:\{/);
  assert.match(frozen,/elsa:\[stop\(-2\.6,-1\.9/);
  assert.match(frozen,/hans:\[stop\(3\.6,-2\.1/);
  assert.match(frozen,/link\(gate\('mountain','N'\),gate\('iceHall','S'\)/);
  const crowd = source('worlds/world-crowds.js');
  assert.match(crowd,/area\.id === 'mountain'/);
  assert.match(crowd,/result\.unshift\(elsa\)/);
});

test('NPC dialogue initiates story in the ballroom and supports castle creation after Elsa leaves', () => {
  const core = source('portal-travel-core.js');
  assert.match(core,/createFrozenSistersArc/);
  assert.match(core,/frozenSisters\.options\(actor\)/);
  assert.match(core,/frozenSisters\.onEnter\(id\)/);
  assert.match(core,/if \(room && current\.elsaCastle\) current\.elsaCastle\.update\(dt\)/);
  assert.match(core,/oldRoom\.elsaCastle\?\.setVisible\(false\)/);
  assert.match(core,/next\.elsaCastle\?\.setVisible\(true\)/);
});

test('3D castle stages use geometry reuse and persistent completion', () => {
  const castle = source('worlds/elsa-ice-palace.js');
  assert.match(castle,/new THREE\.Group\(\)/);
  assert.match(castle,/new THREE\.BufferGeometry\(\)/);
  assert.match(castle,/new THREE\.Points\(/);
  assert.match(castle,/writeSaved\(true\)/);
  assert.match(castle,/facade\.scale\.y/);
});

test('castle runtime supports start, animation, persistence, resume and replay (mock Three)', () => {
  const sourceText = source('worlds/elsa-ice-palace.js')
    .replace("import * as THREE from 'three';", '')
    .replace("import { ELSA_CASTLE_DURATION, ELSA_CASTLE_SAVE_KEY, castlePhase } from './elsa-castle-timeline.js';", '')
    .replace("export { ELSA_CASTLE_DURATION, ELSA_CASTLE_SAVE_KEY, castlePhase } from './elsa-castle-timeline.js';", '')
    .replace('export function createElsaIcePalace', 'function createElsaIcePalace');
  class Vector3 {
    constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
    set(x,y,z){Object.assign(this,{x,y,z});return this;}
    add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}
    copy(v){Object.assign(this,{x:v.x,y:v.y,z:v.z});return this;}
  }
  class ShapeObj {
    constructor(geometry, material){
      this.geometry=geometry; this.material=material; this.children=[];
      this.position=new Vector3();
      this.rotation={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z});return this;}};
      this.scale={set(x,y,z){Object.assign(this,{x,y,z});},setScalar(x){this.set(x,x,x);},y:1};
      this.visible=true;
    }
    add(item){this.children.push(item);}
  }
  const Generic = class { constructor(...args){this.args=args;} };
  class BufferGeometry extends Generic {
    constructor(){super();this.attributes={};}
    setAttribute(key,val){this.attributes[key]=val;return this;}
    setFromPoints(points){
      this.points=points;
      const data=new Float32Array(points.flatMap(p=>[p.x,p.y,p.z]));
      this.attributes.position=new BufferAttribute(data,3);
      return this;
    }
    setDrawRange(start,count){this.drawRange={start,count};}
  }
  class BufferAttribute {
    constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.count=array.length/itemSize;}
    getX(i){return this.array[i*this.itemSize];}
    getY(i){return this.array[i*this.itemSize+1];}
    getZ(i){return this.array[i*this.itemSize+2];}
    setXYZ(i,x,y,z){const j=i*this.itemSize;this.array[j]=x;this.array[j+1]=y;this.array[j+2]=z;}
  }
  class Curve {constructor(points){this.points=points;}getPoints(n){return Array.from({length:n+1},(_,i)=>this.points[Math.min(this.points.length-1,Math.floor(i*(this.points.length-1)/n))]);}}
  const THREE={
    MeshPhysicalMaterial:Generic, BoxGeometry:Generic, SphereGeometry:Generic, CylinderGeometry:Generic,
    ConeGeometry:Generic, OctahedronGeometry:Generic, TorusGeometry:Generic,
    PointsMaterial:Generic, LineBasicMaterial:Generic,
    BufferGeometry, BufferAttribute, Vector3, CatmullRomCurve3:Curve,
    Group:class extends ShapeObj{constructor(){super();}},
    Mesh:class extends ShapeObj{},Points:class extends ShapeObj{},Line:class extends ShapeObj{},
  };
  const nodes = new Map();
  const createElement = tag => ({tag, children:[],style:{},hidden:false,
    setAttribute(){},append(...nodes){this.children.push(...nodes);},
  });
  const document = {
    getElementById:id => nodes.get(id)??null,
    createElement,
    head:{append(node){nodes.set(node.id,node);}},
    body:{append(node){nodes.set(node.id,node);}},
  };
  const storage = new Map();
  const localStorage = {getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const factory = new Function('THREE','document','globalThis','ELSA_CASTLE_DURATION','ELSA_CASTLE_SAVE_KEY','castlePhase',
    `${sourceText}\nreturn createElsaIcePalace;`)(THREE,document,{localStorage},
    ELSA_CASTLE_DURATION,ELSA_CASTLE_SAVE_KEY,castlePhase);
  const s={group:new THREE.Group()};
  const facade={scale:{y:1},visible:true};
  const castle=factory({s,facade});
  assert.equal(castle.completed,false);
  assert.equal(facade.visible,false);
  castle.setVisible(true);
  assert.equal(castle.start(),true);
  assert.equal(castle.start(),false);
  for(let i=0;i<420;i++)castle.update(.06);
  assert.equal(castle.running,false);
  assert.equal(castle.completed,true);
  assert.equal(facade.scale.y,1);
  assert.equal(storage.get(ELSA_CASTLE_SAVE_KEY),'built');
  assert.ok(s.group.children[0].children.filter(x=>x.visible).length>40);
  castle.setVisible(false);
  assert.equal(nodes.get('elsa-palace-status').hidden,true);
  assert.equal(castle.start(),true);
  assert.equal(castle.completed,false);
  assert.equal(storage.has(ELSA_CASTLE_SAVE_KEY),false);
  castle.reset();
  assert.equal(castle.start({ pauseAt: [7.7, 13.4, 19.7] }),true);
  for (const phase of [7.7, 13.4, 19.7]) {
    for (let frame=0;frame<450 && !castle.paused;frame++)castle.update(.06);
    assert.equal(castle.paused,true, `must pause at ${phase}`);
    assert.equal(castle.seconds,phase);
    assert.equal(castle.resume(),true);
  }
  for (let frame=0;frame<200 && !castle.completed;frame++)castle.update(.06);
  assert.equal(castle.completed,true);
});
