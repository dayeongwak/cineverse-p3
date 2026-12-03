import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FROZEN_SCRIPT,FROZEN_CASTLE_PAUSES,readFrozenStep,saveFrozenStep,migrateFrozenAutoplayStep } from '../web/worlds/frozen-sisters-story-data.js';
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
  const factory=new Function('THREE','document','FROZEN_SCRIPT','FROZEN_CASTLE_PAUSES','readFrozenStep','saveFrozenStep','dialogueCue','migrateFrozenAutoplayStep',
    contents+'\nreturn createFrozenSistersArc;')(THREE,document,FROZEN_SCRIPT,FROZEN_CASTLE_PAUSES,readFrozenStep,saveFrozenStep,dialogueCue,migrateFrozenAutoplayStep);
  const storage=new Map();
  const oldStorage=globalThis.localStorage;
  globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const actor=id=>({id,model:new Obj(),phase:0,pose(){}});
  const ballroom={area:{id:'ballroom'},group:new Obj(),cast:{actors:['elsa','anna','hans'].map(actor)}};
  const ice={area:{id:'iceHall'},group:new Obj(),cast:{actors:[actor('elsa-icehall')]}};
  const castle={running:false,paused:false,completed:false,seconds:0,
    setVisible(){},reset(){this.running=false;this.paused=false;this.completed=false;this.seconds=0;},
    start(opts={}){this.pauses=opts.pauseAt??[];this.running=true;this.completed=false;return true;},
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
  return {arc,state,castle,layer,buttons,storage,messages,classes,closeFixture};
}

test('Frozen story starts by talking to Anna and continues through castle building without more clicks', () => {
  const f=controllerFixture();
  try {
    // Elsa is visible inside Arendelle Castle at the start.
    f.arc.onEnter('ballroom');
    assert.equal(f.arc.step,'ballroom');
    assert.equal(f.layer.hidden,true, 'entering the ballroom must not auto-play a cutscene');
    assert.equal(f.arc.busy,false);
    assert.equal(f.state.room.cast.actors[0].model.visible,true);
    for (let t=0;t<90;t++) f.arc.update(.05,t*.05);
    assert.equal(f.arc.step,'ballroom', 'waiting near Anna must not advance the story');

    const anna=f.state.room.cast.actors.find(actor => actor.id === 'anna');
    const [label,talkToAnna]=f.arc.options(anna)[0];
    assert.match(label,/안나/);
    talkToAnna();
    assert.equal(f.layer.hidden,false, 'Anna should explain how the story begins');
    assert.equal(f.buttons().length,2, 'Anna offers start or explore later');
    f.buttons()[0].click();
    assert.equal(f.buttons().length,0, 'coronation is automatic after choosing to start');

    // Timed dialogue transitions to the mountain on its own.
    for(let t=0;t<420;t++)f.arc.update(.05,t*.05);
    assert.equal(f.state.area,'mountain');
    assert.equal(f.arc.step,'mountain');
    assert.equal(f.buttons().length,0, 'mountain introduction also needs no click');

    for(let t=0;t<135;t++)f.arc.update(.05,20+t*.05);
    assert.equal(f.state.area,'mountain');
    assert.equal(f.arc.step,'magic', 'the thrown glove starts construction automatically');
    assert.equal(f.castle.running,true);
    assert.equal(f.classes.has('frozen-castle-building'),true, 'location overlays clear during construction');
    assert.deepEqual(f.castle.pauses,[], 'castle does not pause at intermediate milestones');
    assert.equal(f.layer.hidden,true);
    // Existing saved scenes with a paused castle should resume automatically.
    f.castle.paused=true;
    f.arc.update(.05,29);
    assert.equal(f.castle.paused,false);

    f.castle.running=false;
    f.castle.completed=true;
    f.arc.update(.05,30);
    assert.equal(f.arc.step,'complete');
    assert.equal(f.classes.has('frozen-castle-building'),false, 'normal HUD returns after construction');
    assert.equal(f.layer.hidden,false, 'ending subtitle displays automatically');
    assert.equal(f.buttons().length,0, 'ending does not require a click');
    for(let t=0;t<87;t++)f.arc.update(.05,31+t*.05);
    assert.equal(f.layer.hidden,true);

    // Elsa appears in the finished palace; not on the mountain forever.
    f.state.area='iceHall'; f.state.room={area:{id:'iceHall'},group:new Obj(),cast:{actors:[{id:'elsa-icehall',model:new Obj(),phase:0,pose(){}}]}};
    f.arc.onEnter('iceHall');
    f.arc.update(.05,40);
    assert.equal(f.state.room.cast.actors[0].model.visible,true);
    assert.equal(f.arc.options(f.state.room.cast.actors[0]).length,2);
  } finally {f.closeFixture();}
});

test('Anna introduction can be dismissed and restarted without starting a cinematic', () => {
  const f=controllerFixture();
  try {
    f.arc.onEnter('ballroom');
    const anna=f.state.room.cast.actors.find(a=>a.id==='anna');
    const choice=f.arc.options(anna);
    assert.equal(choice.length,1);
    assert.match(choice[0][0],/안나/);
    choice[0][1]();
    f.buttons()[1].click(); // explore the ballroom before starting
    assert.equal(f.layer.hidden,true);
    assert.equal(f.arc.busy,false);
    for(let t=0;t<80;t++) f.arc.update(.05,t*.05);
    assert.equal(f.arc.step,'ballroom');
    assert.equal(f.state.area,'ballroom');
    assert.equal(f.arc.options(anna).length,1, 'Anna remains available on the next E interaction');
  } finally {f.closeFixture();}
});

test('Anna story-start option precedes her optional walk and ordinary topic choices', () => {
  const source=readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
  const scene=source.slice(source.indexOf('const dialogue = createConversationPanel('),
    source.indexOf('getFriendship: actor =>'));
  assert.ok(scene.indexOf('frozenSisters.options(actor)') > scene.indexOf('room?.companionWalk?.options(actor'),
    'Conversation panel unshifts options; Anna story options must come last to appear first');
  assert.match(scene,/actor\?\.id === 'anna'/);
});

test('Elsa story camera can orbit, zoom, and reset while the story remains locked', () => {
  const f=controllerFixture();
  try {
    f.arc.onEnter('ballroom');
    assert.equal(f.arc.cameraControllable,false);
    const anna=f.state.room.cast.actors.find(actor => actor.id === 'anna');
    f.arc.options(anna)[0][1]();
    f.buttons()[0].click();
    assert.equal(f.arc.cameraControllable,true);
    assert.equal(f.arc.busy,true);
    const camera=()=>({position:new Vec(),lookAt(){}});
    const original=camera();
    assert.equal(f.arc.poseCamera(original,()=>{}),true);

    assert.equal(f.arc.orbitCamera(100,-35),true);
    assert.equal(f.arc.zoomCamera(-100),true);
    const moved=camera();
    f.arc.poseCamera(moved,()=>{});
    assert.ok(Math.hypot(moved.position.x-original.position.x,
      moved.position.y-original.position.y,moved.position.z-original.position.z)>.1,
      'User drag and zoom must change the actual cinematic camera');
    assert.equal(f.arc.handleKey({code:'ArrowLeft',repeat:false}),true);
    assert.equal(f.arc.handleKey({code:'KeyC',repeat:false}),true);
    const reset=camera();
    f.arc.poseCamera(reset,()=>{});
    assert.ok(Math.abs(reset.position.x-original.position.x)<.00001,
      'C resets story camera orbit to default angle');
    assert.equal(f.arc.busy,true, 'Looking around must not unlock or skip the story');
    f.arc.leaveWorld();
    assert.equal(f.arc.cameraControllable,false);
    assert.equal(f.arc.orbitCamera(100,0),false);
  } finally {f.closeFixture();}
});

test('Elsa construction hides location title and moves status off the skyline', () => {
  const location=readFileSync(new URL('../web/worlds/location-name-hud.js',import.meta.url),'utf8');
  const castle=readFileSync(new URL('../web/worlds/elsa-ice-palace.js',import.meta.url),'utf8');
  const main=readFileSync(new URL('../web/main.js',import.meta.url),'utf8');
  assert.ok(location.includes('body.frozen-castle-building #cineverse-place-name'));
  assert.ok(castle.includes('body.frozen-castle-building #elsa-palace-status'));
  assert.match(castle,/left:12px;top:auto;bottom:14px/);
  assert.ok(main.includes('portalTravel.orbitFrozenStoryCamera(e.movementX, e.movementY)'));
  assert.ok(main.includes('portalTravel.zoomFrozenStoryCamera(e.deltaY)'));
});
