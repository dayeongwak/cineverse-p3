import * as THREE from 'three';
import { CAST } from './worlds/cast.js';
import { createStage } from './worlds/stage.js';
import { makeCastActor, makeModel, poseCastActor } from './worlds/people.js';
import { defaultLook, STYLES } from './worlds/avatar-style.js';
import { SIGNATURE_HERO_IDS } from './worlds/hero-silhouettes.js';

const WORLDS = {
  lobby:{name:'영화관 기본 모습',top:'#373441',floor:'#64545f',key:'#fff0dd',fill:'#d9c9ed'},
  wizard:{name:'해리 포터',top:'#2b3148',floor:'#5c4550',key:'#ffdfb2',fill:'#aab9d9'},
  spirit:{name:'센과 치히로',top:'#4c343e',floor:'#744b49',key:'#ffcd9e',fill:'#b8c4d6'},
  emotion:{name:'인사이드 아웃',top:'#5c4276',floor:'#625383',key:'#ffedcd',fill:'#b5c6ff'},
  mario:{name:'슈퍼 마리오',top:'#3767a0',floor:'#7ba5a9',key:'#fff0bd',fill:'#c9e7ff'},
  frozen:{name:'겨울왕국',top:'#36536b',floor:'#66849c',key:'#d8f1ff',fill:'#a0b4ff'},
};
const $ = id=>document.getElementById(id);
const faceZoom = $('face-zoom');
const canvas = $('viewport');
const error = $('error');
const film=$('film'), character=$('character'), mood=$('mood'), action=$('action');

for (const [key,world] of Object.entries(WORLDS)) {
  film.add(new Option(world.name,key));
}

let renderer,scene,camera,hero,actor,spin=.35,zoom=1,dragging=false,oldX=0,centerY=1.0;
let time=0,last=0,requested=0;
const catalog=new Map();
let referenceURL;

function updateOptions() {
  character.replaceChildren();
  const rows=(CAST[film.value]??[]).filter(row=>SIGNATURE_HERO_IDS.includes(row[0]));
  character.add(new Option('★ 내 플레이어 캐릭터','__player__'));
  for(const row of rows)character.add(new Option(row[1],row[0]));
  character.value='__player__';
  character.disabled=false;
}
function variant() {return document.querySelector('input[name="variant"]:checked')?.value??'after';}
function signatureVisible(root,choice){
  root.traverse(node=>{
    // Today's characters have their hero details on the real animated joints.
    // Do not rely on the removed second costume overlay for comparisons.
    if(node.userData.cineverseHeroDetail)node.visible=choice!=='before';
    if(node.name?.startsWith('Costume overlay ('))node.visible=choice!=='before';
    if(node.name==='Unified smooth face')node.userData.setStudioVariant?.(choice);
    if(node.name==='Detailed face (head)')node.visible=choice==='face';
  });
}
function playerLook(world) {
  let progress={};
  try {progress=JSON.parse(localStorage.getItem('movie-worlds-progress-v1')??'{}')??{};}catch{}
  const home={...defaultLook('lobby'),...progress.looks?.lobby};
  const wardrobe=world==='lobby'?home:{...defaultLook(world),...progress.looks?.[world]};
  for (const key of ['face','eyes','eyebrows','hair','skin','hairColor','eyeColor','shoeColor'])
    wardrobe[key]=home[key];
  wardrobe.appearanceMode='costume';wardrobe.character=null;
  return {wardrobe,house:world==='wizard'?progress.hogwartsHouse:null};
}
function createStudioPlayer(stage,world) {
  const {wardrobe,house}=playerLook(world);
  const model=makeModel(stage,`player-${world}`,'human',
    [wardrobe.outfitColor,wardrobe.skin,wardrobe.hairColor], STYLES.lobby.height,
    {style:wardrobe,playerAvatar:true,cuteAvatar:true,hogwartsHouse:house,
      cloak:world==='wizard',hat:world==='mario'?'cap':null});
  model.root.name='Preview: my player avatar';
  return {id:'__player__',name:'내 플레이어 캐릭터',model:model.root,pose:model.pose,
    stride:0,phase:0,height:STYLES.lobby.height,mood:'calm'};
}
function loadHero() {
  if (!renderer || !character.value) return;
  if(hero) {
    scene.remove(hero);
    // Each actor is retained in memory for inexpensive back-and-forth comparisons.
  }
  const key=film.value+'/'+character.value;
  let cached=catalog.get(key);
  if(!cached) {
    const group=new THREE.Group();
    const stage=createStage(group,[]);
    const created=character.value==='__player__'
      ? createStudioPlayer(stage,film.value)
      : makeCastActor(stage,CAST[film.value].find(row=>row[0]===character.value),undefined,0);
    created.model.position.set(0,0,0);
    group.add(created.model);
    cached={group,actor:created};
    catalog.set(key,cached);
  }
  hero=cached.group;actor=cached.actor;
  scene.add(hero);
  $('model-name').textContent=`${WORLDS[film.value].name} / ${actor.name}`;
  centerY=actor.height*.52;
  spin=0; zoom=1;
  applyColors();
  signatureVisible(hero,variant());
}
function applyColors() {
  const profile=WORLDS[film.value];
  const mode=$('light').value;
  let key=profile.key, fill=profile.fill, ground=profile.floor, background=profile.top;
  if(mode==='neutral'){
    key='#f8ecdd';fill='#b5c8de';ground='#7b7982';background='#455062';
  } else if(mode==='night'){
    key='#9aaec9';fill='#586a96';ground='#2c344a';background='#1a2036';
  }
  scene.background=new THREE.Color(background);
  mainLight.color.set(key);mainLight.intensity=mode==='night'?2.0:3.5;
  rimLight.color.set(fill);rimLight.intensity=mode==='night'?1.1:2.6;
  bounce.color.set(fill);bounce.intensity=mode==='night'?1.05:1.7;
  groundPlane.material.color.set(ground);
  groundPlane.material.needsUpdate=true;
}
let mainLight,rimLight,bounce,groundPlane;
function init() {
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(37,1,.1,90);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.25;
  mainLight=new THREE.DirectionalLight('#ffdcbb',3.5);
  mainLight.position.set(-3,7,7);mainLight.castShadow=true;
  mainLight.shadow.mapSize.set(1024,1024);
  mainLight.shadow.camera.near=.5;mainLight.shadow.camera.far=18;
  for(const val of ['left','bottom'])mainLight.shadow.camera[val]=-5;
  for(const val of ['right','top'])mainLight.shadow.camera[val]=5;
  rimLight=new THREE.DirectionalLight('#b4d3ff',2.6);rimLight.position.set(4,5,-5);
  bounce=new THREE.HemisphereLight('#cdddf1','#574855',1.7);
  groundPlane=new THREE.Mesh(new THREE.CircleGeometry(7,72),new THREE.MeshStandardMaterial({color:'#535467',roughness:.84}));
  groundPlane.rotation.x=-Math.PI/2;groundPlane.position.y=-.042;groundPlane.receiveShadow=true;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.018,8,80),new THREE.MeshBasicMaterial({color:'#c3b5ad'}));
  ring.rotation.x=Math.PI/2;ring.position.y=-.026;
  scene.add(mainLight,rimLight,bounce,groundPlane,ring);
  new ResizeObserver(resize).observe(canvas.parentElement);
  updateOptions();loadHero();requestAnimationFrame(frame);
}
function resize() {
  if(!renderer)return;
  const r=canvas.getBoundingClientRect();
  const w=Math.max(1,Math.round(r.width));const h=Math.max(1,Math.round(r.height));
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function frame(ms){
  requested=requestAnimationFrame(frame);
  const dt=last?Math.min(.05,(ms-last)/1000):1/60;
  last=ms;time+=dt;
  if(actor){
    const state=action.value;
    actor.stride=(actor.stride??0)+(state==='walk'?dt*1.2:0);
    actor.mood=mood.value;
    poseCastActor(actor,dt,time,state,0);
    actor.model.rotation.y=spin;
  }
  let focusY=centerY;
  let distance=Math.max(2.8,centerY*2.9)*zoom;
  if(faceZoom.checked&&hero){
    scene.updateMatrixWorld(true);
    const face=hero.getObjectByName('Unified smooth face') || hero.getObjectByName('Detailed face (head)');
    if(face){
      focusY=face.getWorldPosition(new THREE.Vector3()).y+.025;
      distance=Math.max(1.05,actor.height*.68)*zoom;
    }
  }
  camera.position.set(Math.sin(.33)*distance, focusY + (faceZoom.checked?.09:.30), Math.cos(.33)*distance);
  camera.lookAt(0,focusY,0);
  renderer.render(scene,camera);
}
film.addEventListener('change',()=>{updateOptions();loadHero();});
character.addEventListener('change',loadHero);
$('light').addEventListener('change',applyColors);
document.querySelectorAll('input[name="variant"]').forEach(control=>{
  control.addEventListener('change',()=>{if(hero)signatureVisible(hero,variant());});
});
$('reset-view').addEventListener('click',()=>{spin=0;zoom=1;faceZoom.checked=false;});
$('front-view').addEventListener('click',()=>{spin=0;zoom=.91;faceZoom.checked=false;});
$('side-view').addEventListener('click',()=>{spin=Math.PI/2;zoom=.91;faceZoom.checked=false;});
$('full-view').addEventListener('click',()=>{spin=0;zoom=1.17;faceZoom.checked=false;});
faceZoom.addEventListener('change',()=>{zoom=1;});
canvas.addEventListener('pointerdown',e=>{dragging=true;oldX=e.clientX;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(dragging){spin+=(e.clientX-oldX)*.008;oldX=e.clientX;}});
canvas.addEventListener('pointerup',()=>{dragging=false;});
canvas.addEventListener('pointercancel',()=>{dragging=false;});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.65,1.95);},{passive:false});
$('capture').addEventListener('click',()=>{
  renderer.render(scene,camera);
  const link=document.createElement('a');
  link.download=`movie-worlds-${film.value}-${character.value}-${variant()}.png`;
  link.href=canvas.toDataURL('image/png');link.click();
});
$('reference').addEventListener('change',event=>{
  if(referenceURL)URL.revokeObjectURL(referenceURL);
  const file=event.target.files?.[0];
  if(file && file.type.startsWith('image/')) {
    referenceURL=URL.createObjectURL(file);
    $('reference-img').src=referenceURL;
    $('reference-img').hidden=false;
    $('reference-empty').hidden=true;
  } else {
    $('reference-img').hidden=true;
    $('reference-empty').hidden=false;
  }
});

try {init();} catch(e) {
  console.error(e);
  error.textContent='캐릭터 3D 모델을 불러오지 못했어: '+e.message;
  error.hidden=false;
}
window.addEventListener('beforeunload',()=>{
  cancelAnimationFrame(requested);
  if(referenceURL) URL.revokeObjectURL(referenceURL);
});
