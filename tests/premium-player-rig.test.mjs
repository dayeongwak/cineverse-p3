import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeModel } from '../web/worlds/people.js';
import { createStage } from '../web/worlds/stage.js';
import { defaultLook } from '../web/worlds/avatar-style.js';
import { tailoredBodyDistance } from '../web/worlds/premium-avatar-body.js';

function avatar(outfit='#bf8fa0', scope='lobby') {
  const style={...defaultLook('lobby'),outfitColor:outfit,appearanceMode:'costume'};
  return makeModel(createStage(new THREE.Group(),[]),`player-${scope}`,'human',
    [outfit,style.skin,style.hairColor],1.77,
    {style,playerAvatar:true,cuteAvatar:true,hogwartsHouse:scope==='wizard'?'gryffindor':null});
}

test('single rigged skinned surface joins shoulders, waist, hips, arms and legs',()=>{
  const result=avatar();
  const mesh=result.root.getObjectByName('CINEVERSE seamless rigged player silhouette');
  assert.ok(mesh?.isSkinnedMesh);
  assert.equal(mesh.skeleton.bones.length,6);
  assert.ok(mesh.geometry.index.count>2000);
  assert.ok(mesh.geometry.getAttribute('skinWeight'));
  assert.ok(mesh.geometry.getAttribute('color'));
  assert.ok(tailoredBodyDistance(0,1.2,0)<0);
  for(const old of ['Tailored costume contour','Seamless tapered sleeve','Continuous tapered trouser']){
    const objects=[];result.root.traverse(node=>{if(node.name===old)objects.push(node);});
    assert.ok(objects.length>0,`${old} was found`);
    assert.ok(objects.every(node=>!node.visible),`${old} is hidden`);
  }
  assert.ok(result.root.getObjectByName('Rounded player shoe')?.visible);
  assert.ok(result.handSocket);
  assert.ok(result.root.getObjectByName('Continuous layered hairstyle curtain'));
});

test('rig poses follow animated limb joints, keeping the existing hand socket',()=>{
  const result=avatar();
  const mesh=result.root.getObjectByName('CINEVERSE seamless rigged player silhouette');
  result.pose(.016,'walk',2.0,1.0,false,'calm');
  const bones=mesh.skeleton.bones;
  assert.ok(Math.abs(bones[2].rotation.x)>0.001 || Math.abs(bones[3].rotation.x)>0.001);
  assert.ok(Math.abs(bones[4].rotation.x)>0.001 || Math.abs(bones[5].rotation.x)>0.001);
  assert.ok(result.handSocket.parent);
  for(let i=0;i<mesh.geometry.getAttribute('skinWeight').count;i++){
    const attr=mesh.geometry.getAttribute('skinWeight');
    const sum=attr.getX(i)+attr.getY(i)+attr.getZ(i)+attr.getW(i);
    assert.ok(Math.abs(sum-1)<0.00002);
  }
});

test('the redesigned body respects the player outfit colour without altering the NPC body',()=>{
  const a=avatar('#a56078');
  const b=avatar('#3e8293');
  const bodyA=a.root.getObjectByName('CINEVERSE seamless rigged player silhouette');
  const bodyB=b.root.getObjectByName('CINEVERSE seamless rigged player silhouette');
  assert.equal(bodyA.geometry.getAttribute('position').count,bodyB.geometry.getAttribute('position').count);
  assert.notDeepEqual(Array.from(bodyA.geometry.getAttribute('color').array.slice(0,6)),
    Array.from(bodyB.geometry.getAttribute('color').array.slice(0,6)));
  const npc=makeModel(createStage(new THREE.Group(),[]),'ordinary-cast','human',
    ['#788ba2','#efc3a1','#705143'],1.76,{});
  assert.equal(npc.root.getObjectByName('CINEVERSE seamless rigged player silhouette'),undefined);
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
