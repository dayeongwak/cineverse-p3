import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {CINEMA_FILM_IDS,pickRandomCinemaFilm,reelFrame} from '../web/cinema-film-picker.js';
import {CINEMA_PORTALS,CINEMA_SCREENING_ENTRANCE,createCinemaLobby} from '../web/cinema-lobby.js';
import {createCinemaScreeningRoom} from '../web/cinema-screening-room.js';

function withFakeBrowser(fn){
  const prev={document:globalThis.document,window:globalThis.window};
  const elements=new Map(),nodes=[];
  const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}};},
    createRadialGradient(){return {addColorStop(){}};},measureText(){return {width:22};}},
    {get:(obj,key)=>key in obj?obj[key]:(()=>{})});
  const createElement=tag=>{
    const element={tagName:tag.toUpperCase(),hidden:true,innerHTML:'',textContent:'',value:'19',dataset:{},style:{},listeners:{},
      addEventListener(name,cb){this.listeners[name]=cb;},
      querySelector(selector){if(!elements.has(selector))elements.set(selector,{hidden:true,textContent:'',value:'19',dataset:{},addEventListener(){}});return elements.get(selector);},
      querySelectorAll(){return [];},getContext(){return ctx;}};
    nodes.push(element);return element;
  };
  globalThis.document={getElementById(){return null;},createElement,head:{append(){}},body:{dataset:{},append(){}}};
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  try{return fn({elements,nodes});}
  finally{globalThis.document=prev.document;globalThis.window=prev.window;}
}

test('single physical entrance keeps three film worlds and all saved progress intact',()=>withFakeBrowser(()=>{
  assert.deepEqual(CINEMA_FILM_IDS,CINEMA_PORTALS.map(p=>p.id));
  assert.equal(CINEMA_SCREENING_ENTRANCE.x,0);
  const scene=new THREE.Scene(),ground=new THREE.Mesh(new THREE.PlaneGeometry(48,42),new THREE.MeshBasicMaterial());
  createCinemaLobby(scene,ground,new THREE.DirectionalLight(),[]);
  const lobby=scene.getObjectByName('CinemaLobby');
  assert.ok(lobby.getObjectByName('Single Cinema Hall Alcove'));
  assert.equal(lobby.userData.cinemaStaff.filter(n=>n.id.startsWith('usher-')).length,1);
  const travel=readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
  assert.match(travel,/screeningRoom\.open\(\)/);
  assert.match(travel,/const worlds = CINEMA_PORTALS\.map\(/);
  assert.match(travel,/CINEMA_SCREENING_ENTRANCE/);
}));

test('random chooser is valid, deterministic with injected randomness and cycles across three cards',()=>{
  assert.equal(pickRandomCinemaFilm(()=>0),'wizard');
  assert.equal(pickRandomCinemaFilm(()=>.49),'mario');
  assert.equal(pickRandomCinemaFilm(()=>.999),'frozen');
  assert.equal(pickRandomCinemaFilm(()=>1),'frozen');
  assert.deepEqual([0,.115,.23].map(reelFrame),[0,1,2]);
});

test('entry starts seated-selection mode, never plays a movie before selection, and Esc resets',()=>withFakeBrowser(({elements})=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open();
  assert.equal(room.screeningPhase,'choosing-film');
  assert.equal(room.selectedFilm,null);
  assert.ok(room.seatedPlayer);
  assert.equal(room.scene.getObjectByName('2D film image on real cinema screen').visible,true);
  assert.equal(room.scene.getObjectByName('Living Film / wizard (actual 3D geometry)').visible,false);
  assert.equal(elements.get('[data-film-choice]').hidden,true,'chooser appears once seated');
  for(let i=0;i<200;i++)assert.equal(room.update(.05),null,'never auto-enters before choosing');
  assert.equal(elements.get('[data-film-choice]').hidden,false);
  room.handleKey({code:'KeyV'});
  assert.equal(room.screeningPhase,'choosing-film','glasses cannot start before film selection');
  room.handleKey({code:'Enter'});
  assert.equal(room.selectedFilm,'wizard','Enter confirms the highlighted film, not an unchosen world transfer');
  assert.equal(room.screeningPhase,'seating');
  room.handleKey({code:'Escape'});
  assert.equal(room.openNow,false);
  room.open();
  assert.equal(room.selectedFilm,null,'next visit must start at the film chooser');
  room.close();
}));

test('direct selection starts animated 2D then glasses, 3D scene, and exact matching world',()=>withFakeBrowser(()=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open();for(let i=0;i<25;i++)room.update(.05);
  room.handleKey({code:'Digit2'});
  assert.equal(room.selectedFilm,'mario');
  assert.equal(room.screeningPhase,'seating');
  const screen=room.scene.getObjectByName('2D film image on real cinema screen');
  const mini=room.scene.getObjectByName('Living Film / mario (actual 3D geometry)');
  assert.equal(screen.visible,true);assert.equal(mini.visible,false);
  for(let i=0;i<45;i++)room.update(.05);
  assert.equal(room.screeningPhase,'flat-film');
  assert.equal(mini.visible,false);
  let world=null;for(let i=0;i<350;i++)world=room.update(.05)??world;
  assert.equal(world,'mario');assert.equal(room.openNow,false);
}));

test('random reel visibly spins, picks its predetermined winner and remains repeatable after return',()=>withFakeBrowser(({elements})=>{
  const old=Math.random;
  Math.random=()=>.99;
  try{
    const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
    room.open();for(let i=0;i<25;i++)room.update(.05);
    assert.equal(room.randomFilm(),true);
    assert.equal(room.randomReelActive,true);
    for(let i=0;i<50;i++)room.update(.05);
    assert.equal(room.selectedFilm,'frozen');
    assert.equal(room.randomReelActive,false);
    assert.equal(elements.get('[data-film-choice]').hidden,true);
    room.close();
    room.open();for(let i=0;i<25;i++)room.update(.05);
    assert.equal(room.randomFilm(),true);
    room.close();
    assert.equal(room.randomReelActive,false);
    assert.equal(room.openNow,false);
  }finally{Math.random=old;}
}));

test('keyboard film chooser supports arrows and Enter after the avatar sits',()=>withFakeBrowser(()=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open();room.handleKey({code:'ArrowRight'});
  for(let i=0;i<25;i++)room.update(.05);
  room.handleKey({code:'ArrowRight'}); // wizard -> mario
  room.handleKey({code:'Enter'});
  assert.equal(room.selectedFilm,'mario');
  assert.equal(room.screeningPhase,'seating');
  room.close();
}));

test('clicking the cinema projection itself chooses a film by raycasting the actual 3D screen',()=>withFakeBrowser(()=>{
  const listeners={};
  const canvas={addEventListener(name,cb){listeners[name]=cb;},getBoundingClientRect(){return {left:0,top:0,width:1200,height:800};}};
  const room=createCinemaScreeningRoom({canvas});
  room.open();for(let i=0;i<25;i++)room.update(.05);
  listeners.click({clientX:600,clientY:400}); // midpoint of the 3D projection surface
  assert.equal(room.selectedFilm,'mario');
  room.close();
}));

test('choosing a film with an accessible on-screen button behaves like keyboard choice',()=>withFakeBrowser(({nodes})=>{
  const room=createCinemaScreeningRoom({canvas:{addEventListener(){}}});
  room.open();for(let i=0;i<25;i++)room.update(.05);
  const root=nodes.find(n=>n.tagName==='SECTION');
  assert.ok(root?.listeners.click);
  root.listeners.click({target:{closest(){return {dataset:{pick:'frozen'}};}}});
  assert.equal(room.selectedFilm,'frozen');
  assert.equal(room.screeningPhase,'seating');
  room.close();
}));
