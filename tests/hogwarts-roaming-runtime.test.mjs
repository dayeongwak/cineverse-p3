import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Data from '../web/worlds/hogwarts-spellbook-data.js';

class Vec3 {
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  setScalar(x){return this.set(x,x,x);}
  copy(p){return this.set(p.x,p.y,p.z);}
  clone(){return new Vec3(this.x,this.y,this.z);}
  add(p){this.x+=p.x;this.y+=p.y;this.z+=p.z;return this;}
  addScaledVector(p,s){this.x+=p.x*s;this.y+=p.y*s;this.z+=p.z*s;return this;}
  subVectors(a,b){return this.set(a.x-b.x,a.y-b.y,a.z-b.z);}
  addVectors(a,b){return this.set(a.x+b.x,a.y+b.y,a.z+b.z);}
  multiplyScalar(s){return this.set(this.x*s,this.y*s,this.z*s);}
  length(){return Math.hypot(this.x,this.y,this.z);}
  normalize(){return this.multiplyScalar(1/(this.length()||1));}
  applyQuaternion(){return this;}
}
class Obj {
  constructor(g,m){this.position=new Vec3();this.rotation={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.scale=new Vec3(1,1,1);
    this.quaternion={setFromUnitVectors(){}};this.material=m;this.geometry=g;
    this.children=[];this.visible=true;this.userData={};this.parent=null;}
  add(o){o.removeFromParent();o.parent=this;this.children.push(o);}
  removeFromParent(){if(this.parent){this.parent.children=this.parent.children.filter(o=>o!==this);this.parent=null;}}
  updateWorldMatrix(){}
  localToWorld(p){for(let node=this;node;node=node.parent)p.add(node.position);return p;}
  worldToLocal(p){for(let node=this;node;node=node.parent)p.subVectors(p,node.position);return p;}
}
class Mat{constructor(opts={}){Object.assign(this,opts);this.color={set() {}};}dispose(){}}
class Geo{constructor(){this.attributes={};}setAttribute(k,v){this.attributes[k]=v;return this;}}
class Attr{constructor(array,size){this.array=array;this.itemSize=size;this.needsUpdate=false;}}
class Sprite extends Obj {constructor(material){super(undefined,material);}}
const Three={Group:Obj,Mesh:Obj,Points:Obj,Sprite,Vector3:Vec3,PointLight:Obj,
  SphereGeometry:Geo,CylinderGeometry:Geo,ConeGeometry:Geo,BoxGeometry:Geo,TorusGeometry:Geo,
  BufferGeometry:Geo,BufferAttribute:Attr,MeshBasicMaterial:Mat,MeshStandardMaterial:Mat,
  MeshPhysicalMaterial:Mat,SpriteMaterial:Mat,CanvasTexture:class {constructor(canvas){this.canvas=canvas;}},
  AdditiveBlending:2,DoubleSide:2,SRGBColorSpace:'srgb'};
class Element {
  constructor(tag='div'){this.tagName=tag;this.children=[];this.hidden=false;
    this.className='';this.classList={add(){},remove(){}};this.style={};
    this.textContent='';this.listeners={};this.parent=null;}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=[...nodes];}
  addEventListener(name,cb){this.listeners[name]=cb;}
  setAttribute(){}
  getContext(){return {beginPath(){},arc(){},fill(){},stroke(){},fillText(){}};}
}
const document={head:new Element(),body:new Element(),createElement:tag=>new Element(tag),
  createTextNode:text=>({textContent:text})};
globalThis.__threeSpellTest=Three;
globalThis.__spellDataTest=Data;
globalThis.document=document;
let source=readFileSync(new URL('../web/worlds/hogwarts-spellbook.js',import.meta.url),'utf8');
source=source.replace("import * as THREE from 'three';",'const THREE = globalThis.__threeSpellTest;')
 .replace("import { HOGWARTS_SPELLS, validWizardSpells, learnWizardSpell, teacherSpells } from './hogwarts-spellbook-data.js';",
   'const { HOGWARTS_SPELLS, validWizardSpells, learnWizardSpell, teacherSpells } = globalThis.__spellDataTest;');
const {createHogwartsSpellbook}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(source));
function setup(){
  const player={pos:new Vec3(0,0,1),obj:new Obj()};
  const hand=new Obj();player.obj.add(hand);
  const actions=[];const avatar={hand,action:v=>actions.push(v)};
  const progress={state:{wizardSpells:[]},saves:0,save(){this.saves++;}};
  const notes=[];
  const book=createHogwartsSpellbook({player,avatar,progress,notify:t=>notes.push(t),context:()=>({blocked:false})});
  const room={area:{id:'charms'},group:new Obj(),cast:{actors:[]}};
  const actor={id:'flitwick',name:'플리트윅 교수',height:1.6,handSocket:new Obj(),model:new Obj(),pose(){}};
  actor.model.add(actor.handSocket);room.group.add(actor.model);room.cast.actors.push(actor);
  return {book,room,actor,player,avatar,progress,notes,actions};
}
test('teacher teaches a persistent spell, and the player can cast in another Hogwarts room',()=>{
  const h=setup();h.book.enter('wizard',h.room);
  const offers=h.book.teacherOptions(h.actor);assert.equal(offers.length,2);
  assert.equal(offers[0][1](),true);
  assert.equal(h.book.busy,true);
  for(let i=0;i<85;i++)h.book.update(.07,i*.07);
  assert.deepEqual(h.book.spells,['lumos']);
  assert.equal(h.progress.saves,1);
  assert.equal(h.book.busy,false);
  const library={area:{id:'library'},group:new Obj(),cast:{actors:[]}};
  h.book.enter('wizard',library);
  assert.equal(h.book.cast(),true);
  for(let i=0;i<120;i++)h.book.update(.075,i*.075);
  assert.equal(h.actions.includes('wand'),true);
  assert.equal(h.book.spells[0],'lumos');
  h.book.leave();
  assert.equal(h.book.key({code:'KeyQ'}),false);
});

test('magical UI selections remain reusable after learning and escape closes the book',()=>{
  const h=setup();h.book.enter('wizard',h.room);
  h.book.unlock('protego');h.book.unlock('reparo');
  assert.equal(h.book.key({code:'KeyU',repeat:false}),true);
  assert.equal(h.book.openNow,true);
  assert.equal(h.book.key({code:'Digit3',repeat:false}),true);
  assert.equal(h.book.selected,'reparo');
  assert.equal(h.book.key({code:'KeyQ',repeat:false}),true);
  assert.equal(h.book.cast(),false);
  for(let i=0;i<70;i++)h.book.update(.07,i*.07);
  assert.equal(h.book.cast(),true);
  for(let i=0;i<80;i++)h.book.update(.07,i*.07);
  assert.equal(h.book.busy,false);
  assert.deepEqual(h.book.spells,['protego','reparo']);
});

test('all five learned spells animate in any currently active Hogwarts room',()=>{
  const h=setup();h.book.enter('wizard',h.room);
  for(const [index,spell] of Data.HOGWARTS_SPELLS.entries()){
    h.book.unlock(spell.id);
    assert.equal(h.book.key({code:'KeyU',repeat:false}),true);
    assert.equal(h.book.key({code:`Digit${index+1}`,repeat:false}),true);
    assert.equal(h.book.selected,spell.id);
    assert.equal(h.book.cast(),true);
    for(let i=0;i<145;i++)h.book.update(.07,i*.07);
    assert.equal(h.book.busy,false);
  }
  assert.equal(h.book.spells.length,5);
  assert.equal(h.progress.saves,5);
});

test('cancelling a teacher lesson does not unlock, but a completed lesson does',()=>{
  const h=setup();h.book.enter('wizard',h.room);
  assert.equal(h.book.learnFrom(h.actor,'leviosa'),true);
  h.book.update(.2,.2);
  assert.equal(h.book.key({code:'Escape',repeat:false}),true);
  assert.deepEqual(h.book.spells,[]);
  assert.equal(h.book.learnFrom(h.actor,'leviosa'),true);
  for(let i=0;i<85;i++)h.book.update(.07,i*.07);
  assert.deepEqual(h.book.spells,['leviosa']);
});

test('players who finished the previous wand chapter inherit three spells',()=>{
  const player={pos:new Vec3(0,0,0),obj:new Obj()};
  const avatar={hand:new Obj(),action(){}};
  const progress={state:{guidedStory:{wizard:6},wizardSpells:[]},saveCount:0,save(){this.saveCount++;}};
  const book=createHogwartsSpellbook({player,avatar,progress,context:()=>({blocked:false})});
  assert.deepEqual(book.spells,['lumos','leviosa','protego']);
  assert.equal(progress.saveCount,1);
});
