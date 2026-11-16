import * as THREE from 'three';
import { emotionFloor } from './world-effects.js';
import { softGlow } from './film-props.js';
import { suitcase } from './journey-props.js';

const RUNES=[
  {id:'entry', name:'입구 홀의 수정', area:'entry', x:-3.80, z:3.27, color:'#d2a3f9'},
  {id:'library', name:'도서관의 수정', area:'library', x:3.50, z:-6.10, color:'#86c5f4'},
  {id:'dungeon', name:'마법 약 교실의 수정', area:'dungeon', x:2.85, z:1.82, color:'#edaa86'},
];
const LANTERNS=[
  {id:'food', name:'음식 거리의 등불', area:'food', x:-2.80, z:6.52},
  {id:'bridge', name:'붉은 다리의 등불', area:'bridge', x:-1.91, z:7.11},
  {id:'baths', name:'2층 약탕의 등불', area:'baths', x:3.55, z:7.35},
  {id:'boiler', name:'보일러실의 등불', area:'boiler', x:-3.45, z:3.83},
];
const MEMORIES=[
  {id:'joy',name:'기쁨',x:-7.37,z:2.30,color:'#ffe082',amp:.19,rate:1.80,speed:1.60},
  {id:'sadness',name:'슬픔',x:-4.26,z:5.84,color:'#77bcfa',amp:.11,rate:1.25,speed:.65},
  {id:'anger',name:'분노',x:4.26,z:5.84,color:'#ff7774',amp:.46,rate:3.60,speed:3.20},
  {id:'anxiety',name:'불안 · 2편',x:7.37,z:2.30,color:'#ffbb78',amp:.32,rate:5.20,speed:4.10},
  {id:'curiosity',name:'호기심',x:0,z:-7.22,color:'#84e4d6',amp:.27,rate:2.90,speed:2.10},
];
const PARCELS=[
  {id:'rabbit', name:'작은 편지', form:'토끼', area:'rodentia', destination:'리틀 로덴시아', x:1.86,z:4.91,color:'#abc9a9'},
  {id:'fox', name:'일반 소포', form:'여우', area:'plaza', destination:'사바나 센트럴 광장', x:5.42,z:6.83,color:'#dabb85'},
  {id:'bear', name:'큰 택배', form:'곰', area:'tundra', destination:'툰드라타운', x:4.18,z:-5.83,color:'#9bbdcc'},
];

const knowsAll=(entries, done)=>entries.every(entry=>done.includes(entry.id));
export const learnedLevitation=state=>knowsAll(RUNES,state.runes);
export const allLanternsLit=state=>knowsAll(LANTERNS,state.lanterns);
export const selectedEmotion=state=>MEMORIES.find(memory=>memory.id===state.emotion);
export const validParcel=state=>PARCELS.some(parcel=>parcel.id===state.parcel)?state.parcel:null;

function objective(room,entry,kind,display,run,enabled=()=>true){
  const {x,z}=entry;
  room.interactables.push({x,z,radius:2,kind,label:display,run,enabled});
  room.features.push({x,z,label:entry.name,color:'#9cddd2',enabled});
}

function activate(context,key,id,message){
  const {state}=context.progress;
  if(!state[key].includes(id))state[key].push(id);
  context.commit(typeof message==='function'?message():message);
}

function rune(room,spec,context){
  const {x,z,color}=spec,{s}=room;
  const done=()=>context.progress.state.runes.includes(spec.id);
  s.column('#5a495b',x,.42,z,.26,.84);
  s.column('#b1959a',x,.88,z,.37,.08);
  const gem=s.mesh(new THREE.OctahedronGeometry(.33),s.paint(color,true),x,1.30,z,1,1.42,1);
  const halo=softGlow(s,color,x,1.38,z,1.29,.43);
  gem.name='Magic rune '+spec.id;
  s.effects.push(t=>{
    gem.position.y=1.32+.14*Math.sin(t*2.0);
    gem.scale.set(.82,done()?1.75:1.35,.82);
    gem.rotation.set(.24,t*.76,.29);
    halo.position.y=gem.position.y;
    halo.material.opacity=done()?.59:.33;
  });
  objective(room,spec,'rune','E · '+spec.name+' 활성화',()=>{
    activate(context,'runes',spec.id,()=>learnedLevitation(context.progress.state)
      ?'부유 마법을 배웠어. 겨울왕국 얼음 채집 호수에서 사용할 수 있어.'
      :'수정 활성화 · '+context.progress.state.runes.length+'/3');
  },()=>!done());
}

function bathLantern(room,spec,context){
  const {x,z}=spec,{s}=room;
  const dark='#5c433d',gold='#ecaf76';
  s.column(dark,x,.73,z,.09,1.46);
  s.box(dark,x,1.60,z,.39,.07,.37);
  s.box('#6c3b36',x,2.26,z,.43,.12,.42);
  const paper=s.box(gold,x,1.93,z,.32,.61,.33);
  paper.name='Bathhouse lantern '+spec.id;
  for(const side of [-1,1]){
    s.box(dark,x+side*.16,1.94,z,.033,.61,.36);
    s.box(dark,x,1.93,z+side*.18,.32,.043,.025);
  }
  const lit=new THREE.MeshStandardMaterial({color:gold,emissive:'#dc8a43',emissiveIntensity:1.3,roughness:.69});
  const idle=s.paint('#6a574d');
  const halo=softGlow(s,'#ffb06a',x,1.92,z,1.62,.59);
  const light=s.cylinderLight(x,1.92,z,'#ffaf69',0,6.6);
  const done=()=>context.progress.state.lanterns.includes(spec.id);
  function sync(){
    paper.material=done()?lit:idle;
    halo.visible=done();
    light.intensity=done()?19:0;
  }
  sync();
  objective(room,spec,'lantern','E · '+spec.name+' 켜기',()=>{
    activate(context,'lanterns',spec.id,()=>allLanternsLit(context.progress.state)
      ?'등불 네 개에 불을 밝혔어. 주변 안개가 옅어졌어.'
      :'등불 켜기 · '+context.progress.state.lanterns.length+'/4');
    sync();
  },()=>!done());
}

function addMemory(room,spec,context){
  const {x,z,color}=spec,{s}=room;
  const state=context.progress.state;
  const locked=()=>spec.id==='curiosity'&&!knowsAll(MEMORIES.slice(0,4),state.memories);
  const sphere=s.ball(color,x,1.37,z,.29,.29,.29);
  sphere.name='Memory orb '+spec.id;
  const material=new THREE.MeshPhysicalMaterial({
    color,emissive:color,roughness:.19,clearcoat:.94,emissiveIntensity:.56,
  });
  sphere.material=material;
  s.column('#997fa8',x,.515,z,.235,1.03);
  s.column('#e1b9d8',x,1.039,z,.29,.084);
  const halo=softGlow(s,color,x,1.38,z,1.35,.38);
  s.effects.push(t=>{
    sphere.position.y=1.37+.084*Math.sin(t*2.3+x);
    material.emissiveIntensity=locked()?.08:state.emotion===spec.id?.95:.51;
    material.color.set(locked()?'#82768c':color);
    halo.visible=!locked();
    halo.position.y=sphere.position.y;
  });
  objective(room,{...spec,name:spec.name+' 기억 구슬'},'memory',()=>locked()
    ?'E · 호기심 해금 조건 보기':'E · '+spec.name+' 기억 구슬 활성화',()=>{
    if(locked()){
      context.message('기쁨, 슬픔, 분노, 불안의 기억을 먼저 활성화해.');
      return;
    }
    state.emotion=spec.id;
    activate(context,'memories',spec.id,()=>{
      if(knowsAll(MEMORIES,state.memories))return spec.name+' 파동 · 모든 기억 구슬을 활성화했어.';
      if(knowsAll(MEMORIES.slice(0,4),state.memories))return spec.name+' 파동 · 호기심의 기억을 사용할 수 있어.';
      return spec.name+' 파동이 통제실 바닥에 퍼져.';
    });
  });
}

function deliveryTable(s,x,z,color,caption){
  const h=.78;
  s.box('#5a6464',x,h*.5,z,.91,h,.64);
  s.box(color,x,h+.03,z,1.08,.12,.77);
  s.box('#20292d',x,h*.46,z+.333,.68,.085,.03);
  s.label(caption,x,h+.90,z,1.72,'#fff2d3');
  return h+.09;
}

function pickup(room,parcel,index,context){
  const {s}=room;
  const {state}=context.progress;
  const x=-4.32,z=4.72+index*1.91;
  const y=deliveryTable(s,x,z,parcel.color,parcel.name+' 접수');
  const box=suitcase(s,s.group,x,y,z,'#9c7756',.57+index*.11);
  box.name='Available parcel '+parcel.id;
  const open=()=>!state.deliveries.includes(parcel.id)&&state.parcel!==parcel.id;
  s.effects.push(()=>{box.visible=open();});
  objective(room,{...parcel,x,z},'pickup','E · '+parcel.name+' 받기',()=>{
    if(context.handBusy?.()){
      context.message('손에 든 소품을 G로 내려놓은 뒤 짐을 받아.');
      return;
    }
    if(validParcel(state)){
      context.message('이미 짐을 들었어. 지도에서 '+PARCELS.find(item=>item.id===state.parcel)?.destination+' 배송대로 가.');
      return;
    }
    if(state.animal!==parcel.id){
      context.message('이 짐에는 '+parcel.form+' 모습이 필요해. Q로 모습을 바꿔.');
      return;
    }
    state.parcel=parcel.id;
    context.commit(parcel.name+' · '+parcel.destination+' 배송대로 가.');
  },open);
}

function deliver(room,parcel,context){
  const {s}=room,{state}=context.progress;
  const y=deliveryTable(s,parcel.x,parcel.z,parcel.color,parcel.destination+' 배송');
  const box=suitcase(s,s.group,parcel.x,y,parcel.z,'#9c7756',.65);
  box.name='Delivered parcel '+parcel.id;
  const done=()=>state.deliveries.includes(parcel.id);
  s.effects.push(()=>{box.visible=done();});
  objective(room,parcel,'deliver','E · '+parcel.name+' 배송',()=>{
    if(state.parcel!==parcel.id){
      context.message('사바나 센트럴역에서 '+parcel.name+'를 먼저 받아.');
      return;
    }
    if(state.animal!==parcel.id){
      context.message('Q로 '+parcel.form+' 모습으로 바꾼 뒤 전달해.');
      return;
    }
    state.parcel=null;
    activate(context,'deliveries',parcel.id,()=>knowsAll(PARCELS,state.deliveries)
      ?'세 구역에 모두 배송했어.'
      :parcel.destination+' 배송 완료 · '+state.deliveries.length+'/3');
  },()=>!done());
}

function frozenIce(room,context){
  const {s,levitation}=room;
  const {x,z,parts}=levitation;
  const heights=parts.map(part=>part.position.y);
  const aura=softGlow(s,'#a7ddfd',x,.58,z,3.2,.46);
  aura.visible=false;
  let clock=0,liftedAt=null;
  s.effects.push(t=>{
    clock=t;
    if(liftedAt===null)return;
    const elapsed=t-liftedAt;
    const rising=THREE.MathUtils.smoothstep(elapsed,0,.8);
    const landing=1-THREE.MathUtils.smoothstep(elapsed,1.55,2.7);
    const lift=rising*landing*(1.18+Math.sin(elapsed*.9)*.12);
    for(const [i,piece] of parts.entries())piece.position.y=heights[i]+lift;
    aura.visible=elapsed<2.7;
    aura.position.y=.58+lift;
    if(!aura.visible)liftedAt=null;
  });
  objective(room,{name:'부유 마법 얼음 조각',x,z},'ice','E · 얼음에 부유 마법',()=>{
    if(!learnedLevitation(context.progress.state)){
      context.message('호그와트에서 마법 수정 세 개를 활성화하면 사용할 수 있어.');
      return;
    }
    if(liftedAt!==null)return;
    liftedAt=clock;
    context.progress.state.levitationUses++;
    context.commit('얼음 조각에 부유 마법을 사용했어.');
  });
}

export function installFilmMissions(room,world,context){
  if(world==='wizard'){
    const target=RUNES.find(entry=>entry.area===room.area.id);
    if(target)rune(room,target,context);
  }else if(world==='spirit'){
    const target=LANTERNS.find(entry=>entry.area===room.area.id);
    if(target)bathLantern(room,target,context);
  }else if(world==='emotion'&&room.area.id==='headquarters'){
    for(const spec of MEMORIES)addMemory(room,spec,context);
    emotionFloor(room.s,()=>selectedEmotion(context.progress.state));
  }else if(world==='animal'){
    if(room.area.id==='terminal')PARCELS.forEach((parcel,index)=>pickup(room,parcel,index,context));
    const target=PARCELS.find(entry=>entry.area===room.area.id);
    if(target)deliver(room,target,context);
  }else if(world==='frozen'&&room.levitation)frozenIce(room,context);
}

export function missionStatus(world,state){
  const list=(entries,done)=>entries.map(entry=>({name:entry.name,done:done.includes(entry.id)}));
  switch(world){
    case 'wizard': return {name:'마법 수정', rows:list(RUNES,state.runes),
      note:learnedLevitation(state)?'보상 · 부유 마법':'세 수정을 켜면 부유 마법을 배워.'};
    case 'spirit': return {name:'목욕탕 등불', rows:list(LANTERNS,state.lanterns),
      note:'N · 밤과 황혼 전환'};
    case 'emotion':return {name:'감정 구슬',rows:list(MEMORIES,state.memories),
      note:'통제실의 구슬을 켜면 바닥과 조명이 바뀌어.'};
    case 'animal':return {name:'크기별 배송',rows:PARCELS.map(parcel=>({
      name:parcel.destination+' · '+parcel.form,done:state.deliveries.includes(parcel.id),
    })),note:validParcel(state)?
      '운반 중 · '+PARCELS.find(parcel=>parcel.id===state.parcel).name:
      '사바나 센트럴역에서 짐 받기 · Q 동물 변신'};
    case 'frozen':return {name:'부유 마법',rows:[{name:'얼음 채집 호수의 얼음 조각',done:state.levitationUses>0}],
      note:learnedLevitation(state)?'E · 얼음 조각에 부유 마법':'호그와트에서 배운 뒤 사용할 수 있어.'};
    default:return null;
  }
}
