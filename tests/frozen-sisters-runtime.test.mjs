import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FROZEN_SCRIPT,FROZEN_CASTLE_PAUSES,readFrozenStep,saveFrozenStep } from '../web/worlds/frozen-sisters-story-data.js';
import { dialogueCue } from '../web/worlds/dialogue-performance.js';

class Vec {
  constructor(x=0,y=0,z=0) { this.set(x,y,z); }
  set(x,y,z) {this.x=x;this.y=y;this.z=z;return this;}
  lerp(other,alpha){this.x+=alpha*(other.x-this.x);this.y+=alpha*(other.y-this.y);this.z+=alpha*(other.z-this.z);return this;}
}
class Obj {
  constructor() {
    this.position=new Vec();
    this.rotation={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z});}};
    this.scale={setScalar(v){this.x=this.y=this.z=v;}};
    this.visible=true;this.children=[];this.parent=null;
  }
  add(node){this.children.push(node);node.parent=this;}
}
class MockElement {
  constructor(tag) { this.tag=tag;this.children=[];this.hidden=false;this.style={};this.disabled=false;this.attributes={}; }
  append(...nodes){this.children.push(...nodes);nodes.forEach(n=>n.parent=this);}
  replaceChildren(...nodes){this.children=nodes;nodes.forEach(n=>n.parent=this);}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(type,fn){this.listeners??={};this.listeners[type]=fn;}
  click(){if (!this.disabled) this.listeners?.click?.();}
  querySelector(selector){return selector==='button'?this.children.find(n=>n.tag==='button'):null;}
  focus(){}
}

function controllerFixture() {
  const contents=readFileSync(new URL('../web/worlds/frozen-sisters-arc.js',import.meta.url),'utf8')
    .replace("import * as THREE from 'three';",'')
    .replace("import { dialogueCue } from './dialogue-performance.js';",'')
    .replace(/import \{ FROZEN_SCRIPT,[\s\S]*?from '\.\/frozen-sisters-story-data\.js';/, '')
    .replace('export function createFrozenSistersArc','function createFrozenSistersArc');
  const THREE={
    Group:class extends Obj{},Mesh:class extends Obj{},BoxGeometry:class {},ConeGeometry:class {},
    ExtrudeGeometry:class {},Shape:class {moveTo(){}lineTo(){}quadraticCurveTo(){}closePath(){}},
    MeshStandardMaterial:class {constructor(opts){this.opacity=opts.opacity;this.color=opts.color;}},
    Vector3:Vec,
  };
  const nodes=new Map();
  const body=new MockElement('body');
  const classes=new Set();
  body.classList={add:s=>classes.add(s),remove:s=>classes.delete(s)};
  body.append=(...parts)=>{MockElement.prototype.append.call(body,...parts);for(const n of parts) if(n.id)nodes.set(n.id,n);};
  const head=new MockElement('head');
  head.append=(...parts)=>{MockElement.prototype.append.call(head,...parts);for(const n of parts)if(n.id)nodes.set(n.id,n);};
  const document={getElementById:id=>nodes.get(id)??null,createElement:tag=>new MockElement(tag),head,body};
  const factory=new Function('THREE','document','FROZEN_SCRIPT','FROZEN_CASTLE_PAUSES','readFrozenStep','saveFrozenStep','dialogueCue',
    contents+'\nreturn createFrozenSistersArc;')(THREE,document,FROZEN_SCRIPT,FROZEN_CASTLE_PAUSES,readFrozenStep,saveFrozenStep,dialogueCue);
  const storage=new Map();
  const oldStorage=globalThis.localStorage;
  globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const actor=id=>({id,model:new Obj(),phase:0,pose(){}});
  const ballroom={area:{id:'ballroom'},group:new Obj(),cast:{actors:['elsa','anna','hans'].map(actor)}};
  const ice={area:{id:'iceHall'},group:new Obj(),cast:{actors:[actor('elsa-icehall')]}};
  const castle={running:false,paused:false,completed:false,seconds:0,
    setVisible(){},reset(){this.running=false;this.paused=false;this.completed=false;this.seconds=0;},
    start(opts){this.pauses=opts.pauseAt;this.running=true;this.completed=false;return true;},
    resume(){this.paused=false;},setAccent(color){this.accent=color;}};
  const mountain={area:{id:'mountain'},group:new Obj(),cast:{actors:[actor('elsa')]},elsaCastle:castle};
  const areas={ballroom,mountain,iceHall:ice};
  const state={world:'frozen',area:'ballroom',room:ballroom,player:{lookAt:null},worlds:[{id:'frozen',rooms:new Map(Object.entries(areas))}]};
  const messages=[];
  let arc;
  arc=factory({context:()=>state,notify:t=>messages.push(t),travel:id=>{
    state.area=id;state.room=areas[id];arc.onEnter(id);return true;
  }});
  const layer=body.children.find(c=>c.className==='frozen-story-shade');
  const buttons=()=>layer.children[0].children.find(n=>n.className==='frozen-story-actions').children;
  const closeFixture=()=>{globalThis.localStorage=oldStorage;};
  return {arc,state,castle,layer,buttons,storage,messages,closeFixture};
}

test('Interactive Frozen scene: conflict -> north mountain -> glove -> stair/castle choices',()=>{
  const f=controllerFixture();
  try {
    const start=f.arc.options({id:'anna'}).find(([label])=>label.includes('대관식'));
    assert.ok(start);
    start[1]();
    assert.equal(f.layer.hidden,false);
    for(let i=0;i<4;i++)f.buttons()[0].click();
    assert.equal(f.arc.step,'ballroom');
    assert.equal(f.buttons().length,2);
    f.buttons()[1].click();  // reassure Elsa
    f.buttons()[0].click();  // Elsa apologizes
    f.arc.update(2,1);
    f.buttons()[0].click();  // follow Elsa
    assert.equal(f.state.area,'mountain');
    assert.equal(f.arc.step,'mountain');
    f.buttons()[0].click(); // talk Elsa
    assert.equal(f.arc.step,'glove');
    f.buttons()[0].click(); // throw
    for(let t=0;t<75;t++)f.arc.update(.05,t*.05);
    assert.equal(f.arc.step,'glove');
    assert.equal(f.layer.hidden,false);
    f.buttons()[0].click(); // begin ice
    assert.equal(f.arc.step,'magic');
    assert.deepEqual(f.castle.pauses,[7.7,13.4,19.7]);
    f.castle.seconds=7.7;f.castle.paused=true;
    f.arc.update(.05,6);
    assert.equal(f.layer.hidden,false);
    f.buttons()[1].click();
    assert.equal(f.castle.accent,'violet');
    assert.equal(f.castle.paused,false);
    f.castle.seconds=13.4;f.castle.paused=true;
    f.arc.update(.05,7);
    f.buttons()[0].click();
    f.castle.seconds=19.7;f.castle.paused=true;
    f.arc.update(.05,8);
    f.buttons()[0].click();
    f.castle.running=false;f.castle.completed=true;
    f.arc.update(.05,9);
    assert.equal(f.arc.step,'complete');
    assert.equal(f.layer.hidden,false);
    f.buttons()[0].click(); // palace interior
    assert.equal(f.state.area,'iceHall');
    assert.equal(f.arc.step,'complete');
    const elsa= f.state.room.cast.actors[0];
    f.arc.update(.05,10);
    assert.equal(elsa.model.visible,true);
    assert.equal(f.arc.options(elsa).length,2);
  } finally {f.closeFixture();}
});
