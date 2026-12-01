import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCinemaLobby, CINEMA_PORTALS } from '../web/cinema-lobby.js';
import { createCinemaScreeningRoom } from '../web/cinema-screening-room.js';
import { createStage } from '../web/worlds/stage.js';
import { makeModel } from '../web/worlds/people.js';
import { defaultLook } from '../web/worlds/avatar-style.js';

function fakeBrowser(run) {
  const previous={document:globalThis.document,window:globalThis.window};
  const elements=new Map();
  const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}};},
    createRadialGradient(){return {addColorStop(){}};},measureText(){return {width:20};}},
    {get:(obj,key)=>key in obj ? obj[key] : (()=>{})});
  const nodes=[];
  const create=tag=>{
    const node={tagName:tag.toUpperCase(),hidden:true,dataset:{},style:{},textContent:'',innerHTML:'',
      handlers:{},addEventListener(name,fn){this.handlers[name]=fn;},
      querySelector(selector){
        if(!elements.has(selector))elements.set(selector,{hidden:true,textContent:'',value:'19',dataset:{},addEventListener(){}});
        return elements.get(selector);
      },
      querySelectorAll(){return [];},getContext(){return ctx;}};
    nodes.push(node);return node;
  };
  globalThis.document={getElementById(){return null;},createElement:create,head:{append(){}},body:{dataset:{},append(){}}};
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  try {return run({elements,nodes});}
  finally {globalThis.document=previous.document;globalThis.window=previous.window;}
}

test('lobby 3D layout has six staff including three ushers and no obstructing ropes or display cases',()=>fakeBrowser(()=>{
  const scene=new THREE.Scene();
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshBasicMaterial({color:'#222222'}));
  const sun=new THREE.DirectionalLight('white',1);
  createCinemaLobby(scene,ground,sun,[]);
  const lobby=scene.getObjectByName('CinemaLobby');
  const ids=lobby.userData.cinemaStaff.map(s=>s.id);
  assert.deepEqual(ids.slice(-3),CINEMA_PORTALS.map(portal=>`usher-${portal.id}`));
  assert.equal(lobby.getObjectByName('Queue Rope'),undefined);
  assert.equal(lobby.getObjectByName('Lobby Display Base'),undefined);
  const posters=[];lobby.traverse(obj=>{if(obj.name==='Screening Room Side Poster')posters.push(obj);});
  assert.equal(posters.length,6,'each screening entrance has two distinctive side posters');
  for(const [i,actor] of lobby.userData.cinemaStaff.slice(-3).entries()){
    assert.ok(actor.group.rotation.y>2.5,'ticket inspectors face arriving visitors');
    const portal=CINEMA_PORTALS[i];
    assert.ok(Math.hypot(actor.group.position.x-portal.x,actor.group.position.z-portal.z)>3.05,
      'the usher can be spoken to without the nearby cinema door stealing E');
  }
}));

test('ordinary screening lets the 3D film unfold and automatically opens the selected world',()=>fakeBrowser(()=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open('frozen');
  assert.equal(room.openNow,true);
  assert.equal(room.screeningPhase,'seating');
  let selected=null;
  for(let i=0;i<425;i++)selected=room.update(.02)??selected;
  assert.equal(selected,'frozen');
  assert.equal(room.openNow,false);
}));

test('director lens is optional; O pauses automatic entry, O again resumes, and lens resets next viewing',()=>fakeBrowser(({nodes,elements})=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open('mario');
  const ui=nodes.find(n=>n.tagName==='SECTION');
  assert.ok(ui);
  assert.equal(ui.dataset.mode,'viewing');
  assert.equal(elements.get('.screening-panel').hidden,true);
  room.handleKey({code:'KeyO'});
  assert.equal(ui.dataset.mode,'advanced');
  assert.equal(elements.get('.screening-panel').hidden,false);
  room.handleKey({code:'Tab',preventDefault(){}});
  assert.equal(room.lens,'wire');
  for(let i=0;i<260;i++)assert.equal(room.update(.02),null,'options pause world entry');
  room.handleKey({code:'KeyO'});
  assert.equal(ui.dataset.mode,'viewing');
  let result=null;for(let i=0;i<200;i++)result=room.update(.02)??result;
  assert.equal(result,'mario');
  room.open('wizard');
  assert.equal(room.lens,'final');
  assert.equal(room.comparing,false);
  room.close();
}));

test('visible rigged avatar has strong upper/lower garment contrast and animated hand sockets in all three worlds',()=>{
  for(const scope of ['lobby','wizard','mario','frozen']){
    const style={...defaultLook(scope)};
    const actor=makeModel(createStage(new THREE.Group(),[]),`player-${scope}`,'human',
      [style.outfitColor,style.skin,style.hairColor],1.77,
      {style,playerAvatar:true,cuteAvatar:true});
    const model=actor.root.getObjectByName('CINEVERSE seamless rigged player silhouette');
    assert.ok(model?.isSkinnedMesh&&model.visible&&model.userData.visibleTwoPieceOutfit);
    assert.deepEqual(model.geometry.userData.clothingSections,{trousersBelow:.855,jacketAbove:.91});
    const vertices=model.geometry.getAttribute('position');
    const colors=model.geometry.getAttribute('color');
    const sample=y=>{
      let nearest=Infinity,out=null;
      for(let i=0;i<vertices.count;i++){
        const d=Math.abs(vertices.getY(i)-y)+Math.abs(vertices.getX(i))*.35;
        if(d<nearest){nearest=d;out=[colors.getX(i),colors.getY(i),colors.getZ(i)];}
      }
      return out;
    };
    const top=sample(1.16),pants=sample(.44);
    assert.ok(Math.hypot(...top.map((v,i)=>v-pants[i]))>.10,`${scope} visible costume two-tone contrast`);
    assert.ok(actor.root.getObjectByName('Separate jacket waist band'));
    assert.ok(actor.root.getObjectByName('Player ankle cuff'));
    assert.ok(actor.handSocket);
    assert.doesNotThrow(()=>actor.pose(.016,'walk',1.5,1.8,false,'happy'));
  }
});
