import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeModel } from '../web/worlds/people.js';
import { createStage } from '../web/worlds/stage.js';
import { defaultLook } from '../web/worlds/avatar-style.js';

function avatar(outfit='#bf8fa0', scope='lobby') {
  const style={...defaultLook('lobby'),outfitColor:outfit,appearanceMode:'costume'};
  return makeModel(createStage(new THREE.Group(),[]),`player-${scope}`,'human',
    [outfit,style.skin,style.hairColor],1.77,
    {style,playerAvatar:true,cuteAvatar:true,hogwartsHouse:scope==='wizard'?'gryffindor':null});
}

test('player costume has real visible torso, sleeves, trousers, shoes and hand sockets',()=>{
  const result=avatar();
  for(const name of ['Tailored costume contour','Seamless tapered sleeve','Continuous tapered trouser','Rounded player shoe']){
    const objects=[];result.root.traverse(o=>{if(o.name===name)objects.push(o);});
    assert.ok(objects.length>0,name);
    assert.ok(objects.every(o=>o.visible&&o.isMesh&&o.geometry.getAttribute('position').count>20),name);
  }
  assert.ok(result.handSocket.parent);
  assert.equal(result.handSockets.length,2);
  assert.ok(result.root.getObjectByName('Unified smooth face'));
  assert.ok(result.root.getObjectByName('Continuous layered hairstyle curtain'));
});
test('animated joints move the hand socket and keep every transform finite',()=>{
  const result=avatar();
  result.pose(.016,'idle',0,0,false,'calm');result.root.updateMatrixWorld(true);
  const idle=result.handSocket.getWorldPosition(new THREE.Vector3());
  for(let i=0;i<30;i++)result.pose(.016,'walk',i*.1,i*.25,false,'calm');
  result.root.updateMatrixWorld(true);
  assert.ok(result.handSocket.getWorldPosition(new THREE.Vector3()).distanceTo(idle)>.001);
  for(const action of ['screening-seat','screening-glasses','wand','ice','walk']){
    result.pose(.016,action,2,1,false,'happy');result.root.updateMatrixWorld(true);
    result.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),action));
  }
});
test('custom outfit colours affect the player costume while ordinary NPCs retain their model',()=>{
  const a=avatar('#a56078'),b=avatar('#3e8293');
  const bodyA=a.root.getObjectByName('Tailored costume contour');
  const bodyB=b.root.getObjectByName('Tailored costume contour');
  assert.equal(bodyA.geometry.getAttribute('position').count,bodyB.geometry.getAttribute('position').count);
  assert.notEqual(bodyA.material.color.getHex(),bodyB.material.color.getHex());
  const npc=makeModel(createStage(new THREE.Group(),[]),'ordinary-cast','human',
    ['#788ba2','#efc3a1','#705143'],1.76,{});
  assert.equal(npc.root.getObjectByName('Tailored costume contour'),undefined);
});

test('studio exposes real player preview and camera-angle buttons',async()=>{
  const fs=await import('node:fs/promises');
  const root=new URL('../',import.meta.url);
  const script=await fs.readFile(new URL('web/character-studio.js',root),'utf8');
  const page=await fs.readFile(new URL('character-studio.html',root),'utf8');
  assert.match(script,/__player__/);
  assert.match(script,/createStudioPlayer/);
  assert.match(script,/movie-worlds-progress-v1/);
  for(const id of ['front-view','side-view','full-view'])assert.match(page,new RegExp(`id="${id}"`));
});
