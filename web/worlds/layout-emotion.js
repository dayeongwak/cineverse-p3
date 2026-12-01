import * as THREE from 'three';
import { trainBody } from './train-boarding.js';
import { area, end as gate, link, layout, stop } from './layout-model.js';
import { bridge, cabinet, chandelier, facade, panel, paving, pole,
  propMarker, round, table } from './architecture.js';
import { createRileyView } from './riley-view.js';
import { buildInsideOutHeadquartersMemorySystem, buildInsideOutLongTermArchive, getMemoryOrbStore, openMemoryPanel } from './inside-out-memory-system.js';

const memories=['#e7bb5d','#73accf','#cf716e','#aec983','#b58cce'];
const mauve='#aa89ac';

function headquarters(ctx) {
  const {s}=ctx;
  round(ctx,'#e3cae9',0,.031,0,16,.062,18.3,.032);
  round(ctx,'#f5dfec',0,4.93,-11.09,15.70,9.03,.71,.33);
  const window=ctx.screen=createRileyView(s,0,4.93,-10.69);
  const c=round(ctx,'#bda2cb',0,.56,-2.7,8.15,1.12,2.63,.43);
  c.name='감정 통제 콘솔';
  s.solid(0,-2.7,7.70,2.55,1.10);
  round(ctx,'#e5c6e4',0,1.16,-2.7,7.96,.16,2.47,.077);
  for(let i=0;i<13;i++){
    for(let j=0;j<3;j++) {
      const x=-3.37+i*.56;
      const z=-1.87-j*.69-(x/3.6)**2*.33;
      s.glow(memories[(i+j*2)%5],x,1.30,z,.089+(i%4)*.014);
    }
  }
  for(const side of [-1,1]) {
    for(const z of [-7.8,-3.2,1.40]) {
      panel(ctx,{x:side*12.67,y:4.30,z,w:3.4,h:4.8,face:-side*Math.PI/2,view:true,color:'#e7cce8'});
    }
    const rack=cabinet(ctx,side*8.4,-8.99,3.74,{rows:5,books:false,orbs:true,tint:'#ad85ae'});
    rack.name='감정별 기억 구슬 보관대';
    for(const y of [2.12,4.04,5.96])s.box('#d9bae0',side*12.64,y,0,.09,.095,19.7);
  }
  const dome=new THREE.SphereGeometry(1,40,18,0,Math.PI*2,0,Math.PI/2);
  const domeMaterial=new THREE.MeshBasicMaterial({color:'#8d80b0',side:THREE.BackSide});
  const roof=s.mesh(dome,domeMaterial,0,7.86,0,12.45,3.32,11.87);
  roof.castShadow=false;
  chandelier(ctx,0,7.26,2.54,2.5,'#fff0e4');
  s.label('라일리의 눈으로 보는 화면',0,9.04,-10.65,5.4,'#f6daeb');
  ctx.interactables.push({x:0,z:-.85,radius:2.83,
    label:()=>window.title+' · E 라일리의 시야 전환',run:window.next});
  propMarker(ctx,'라일리의 시야',0,-10.69);
  propMarker(ctx,'통제 콘솔',0,-2.7);
  buildInsideOutHeadquartersMemorySystem(ctx);
}

function walkway(ctx) {
  const {s,area}=ctx;
  const depth=15.8;
  for(const side of [-1,1]){
    s.box('#8273a4',side*8.0,.007,0,11.40,.020,depth);
    s.solid(side*8.0,0,11.40,depth,0);
  }
  bridge(ctx,0,0,4.60,depth+.18,.072,'#a380b9');
  for(const z of [-7,-3,1,5]) {
    s.glow('#e5b9dc',-2.25,1.13,z,.145);
    s.glow('#efd8ee',2.25,1.13,z,.145);
  }
  paving(ctx,0,-area.depth/2+2.63,8.7,4.10,'#c8a7ca');
}

function islands(ctx) {
  const {s,area}=ctx;
  const memoryStore=getMemoryOrbStore();
  const islandKeys=['family','friendship','honesty','play','hockey'];
  const pods=[
    ['가족 섬',-11,-8,'#93adbf'],['우정 섬',11,-8,'#b58fbb'],
    ['정직 섬',-12,1,'#a6b98f'],['엉뚱 섬',11,1,'#c19aaf'],['하키 섬',0,-8.3,'#95b7d2'],
  ];
  for(const [index,[name,x,z,color]] of pods.entries()){
    s.cone(color,x,-1.20,z,3.88,2.4).rotation.x=Math.PI;
    s.column(color,x,.01,z,4.12,.16);
    const top=s.column(color,x,.10,z,3.78,.15);
    top.castShadow=false;
    for(let i=0;i<3;i++){
      s.ball(color,x-1.55+i*1.55,1.25+.35*i,z-.85,.99,1.28+.30*i,.97);
    }
    if(index===0){
      s.roof('#ad818e',x,2.94,z,4.81,1.27,3.5);
      s.wall('#d8b5a5',x,1.08,z,3.6,2.05,2.48);
    } else if (index===4) {
      for(const side of [-1,1])s.column('#f9dfe3',x+side*1.2,1,z-1.25,.069,2);
      s.box('#c87a8c',x,2,z-1.24,2.6,.16,.16);
    }
    s.label(name,x,4.21,z,2.74,'#fff2e6');
    propMarker(ctx,name,x,z,color);
    // Core memories give the personality islands a persistent visible effect.
    const light = s.mesh(new THREE.IcosahedronGeometry(.38,1),
      new THREE.MeshPhysicalMaterial({color,emissive:color,emissiveIntensity:1.12,
        metalness:.04,roughness:.24,clearcoat:.95}),x,3.53,z,.6,.6,.6);
    light.name=`${name} · 핵심 기억 빛`; light.castShadow=false;
    const halo=s.mesh(new THREE.TorusGeometry(1.18,.09,8,40),
      new THREE.MeshBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false}),
      x,.59,z,1,1,1);
    halo.rotation.x=-Math.PI/2;
    halo.name=`${name} · 기억 공명 고리`; halo.castShadow=false;
    s.effects.push(time=>{
      const level=memoryStore.islands()[islandKeys[index]];
      light.visible=level>0;
      halo.visible=level>0;
      light.rotation.y=time*.56;
      light.position.y=3.49+.13*Math.sin(time*1.35+index);
      light.scale.setScalar(.48+.4*level+.07*Math.sin(time*2.2));
      halo.scale.setScalar(.82+.22*level+.045*Math.sin(time*1.55));
    });
    ctx.interactables.push({x,z: z+2.7,radius:2.6,
      label:()=>`E · ${name} · ${Math.round(memoryStore.islands()[islandKeys[index]]*100)}% 기억 공명 확인`,
      run:()=>{
        const note=memoryStore.islands()[islandKeys[index]]>0
          ? `${name}에 핵심 기억이 연결되어 빛나고 있어.`
          : `${name}은 아직 잠들어 있어. 장기 기억 저장소에서 기억을 정리해 봐.`;
        // No new dependency on the main quest system; the label and scene light
        // remain meaningful even when a global notification is unavailable.
        ctx.s.group.userData.lastIslandMessage=note;
        openMemoryPanel({archive:true,notice:note});
      },
    });
  }
  const paths=[
    [0,6.64,33,3.22], [0,9.67,3.60,7.66],
    [-11.35,-.1,3.92,16.8], [11.35,-.1,3.92,16.8],
    [0,-.60,3.65,17.15], [7.05,-3.32,3.55,20.4],
  ];
  for(const [x,z,w,d] of paths) {
    const surface=s.box('#c9a8d2',x,-.073,z,w,.195,d);
    surface.castShadow=false;
  }
  const interval=.50;
  const rows=Math.round(area.depth/interval);
  const columns=Math.round(area.width/interval);
  for(let row=0;row<rows;row++){
    const z=-area.depth/2+(row+.5)*interval;
    let gap=0;
    for(let column=0;column<=columns;column++){
      const x=-area.width/2+(column+.5)*interval;
      const onPath=paths.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+.08 && Math.abs(z-cz)<d/2+.08);
      const onIsland=pods.some(([,cx,cz])=>Math.hypot(x-cx,z-cz)<3.85);
      if(column<columns && !onPath && !onIsland){gap++;continue;}
      if(gap){
        const width=gap*interval;
        s.solid(x-(width+interval)/2,z,width,interval,0);
        gap=0;
      }
    }
  }
}

function library(ctx) {
  const {s,area}=ctx;
  for(const side of [-1,1])for(const x of [4.57,10.26,15.65]) {
    for(const [row,z] of [-10.25,-4.91,1.02,6.91].entries()) {
      const frame=cabinet(ctx,side*x,z,3.42,{rows:5,books:false,orbs:true,tint:row%2?'#9886b5':'#8b86ad'});
      frame.rotation.y=Math.PI/2;
      const collider=s.colliders.at(-1);
      const width=collider.hi[0]-collider.lo[0],depth=collider.hi[1]-collider.lo[1];
      collider.lo=[side*x-depth/2,z-width/2];collider.hi=[side*x+depth/2,z+width/2];
    }
  }
  paving(ctx,0,0,4.13,area.depth,'#baa8c9');
  s.label('장기 기억 보관실',0,3.75,-10.55,4.48,'#ecd9ed');
  propMarker(ctx,'기억 정리 통로',0,-4.3);
  buildInsideOutLongTermArchive(ctx);
}

function abstractRoom(ctx) {
  const {s}=ctx;
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const z=-6.6+i*3.2,x=side*(3.75+(i%2)*.76);
    const shape=s.mesh(new THREE.IcosahedronGeometry(1,i%2),s.paint(memories[i]),x,1.55,z,1.82,2.19,1.14);
    s.solid(x,z,3.16,2.2,3.8);
    s.effects.push(t=>{shape.rotation.y=.32*t+i;shape.rotation.z=.18*Math.sin(t+i);});
  }
  paving(ctx,0,0,5.01,18,'#a781b2');
  propMarker(ctx,'추상화의 형태 변화',3.82,-.2);
}

function imagination(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,5.35,22,'#d6abd0');
  for(const [i,x]of [-11.7,-8,8.1,11.86].entries()) {
    const color=['#e6ae8f','#d899b5','#b4c8df','#e4ca9f'][i];
    s.column(color,x,2.12,-7,1.14,4.25);
    s.cone('#cd8caa',x,4.99,-7,1.28,1.76);
    round(ctx,color,x,.82,4,3,1.65,2.65,.27);
    s.solid(x,4,3,2.65,1.65);
    s.ball('#ead8e7',x,1.9,4,1.54,.46,1.37);
  }
  const rocket=new THREE.Group();
  rocket.position.set(-5.9,.56,2.1);
  s.group.add(rocket);
  const cone=s.cone('#e7a6bb',0,1.21,0,.61,1.63,rocket);
  cone.rotation.z=.3;
  s.ball('#e6bba1',0,.73,.13,.71,.48,.64,rocket);
  for(const x of [-.62,.62])s.ball('#d193b1',x,.39,.05,.23,.40,.37,rocket);
  s.solid(-5.9,2.1,1.9,1.64,2.18);
  propMarker(ctx,'빙봉의 로켓 수레',-5.9,2.1);
  facade(ctx,'dream',{width:9.05,height:5.34,levels:1,color:'#b28aaf',roof:'#7b739b'});
}

function dream(ctx) {
  const {s}=ctx;
  paving(ctx,0,-5.35,15.4,7.26,'#cfabc8');
  s.wall('#997ea8',0,2.8,-9.55,15.2,5.60,.18);
  s.box('#c7a4c6',0,3.4,-9.43,9,3.46,.10);
  s.label('DREAM PRODUCTIONS',0,4.62,-9.35,5.53,'#fbe5c7');
  for(const side of [-1,1]){
    s.box('#624f79',side*5.23,5.18,-1.22,.17,.31,11.7);
    pole(ctx,side*6.2,-.8,3.5);
    table(ctx,side*6.32,4.66,2.25,1.32,1.2);
  }
  s.column('#64627f',0,.61,2.68,.13,1.21);
  round(ctx,'#645b76',0,1.43,2.67,.65,.67,.92,.17);
  s.column('#858bb1',0,1.58,2.00,.25,.43).rotation.x=Math.PI/2;
  s.solid(0,2.68,1.15,1.32,1.8);
  propMarker(ctx,'꿈 촬영 무대',0,-5.35);
}

function thoughtTrain(ctx) {
  const {s}=ctx;
  const z=-2.88;
  paving(ctx,0,z,ctx.area.width-.53,3.12,'#9980a8');
  for(const off of [-.92,.92])s.box('#e1cfeb',0,.14,z+off,ctx.area.width-.62,.077,.10);
  {
    const x=-5.41;
    round(ctx,'#b68cbd',x,1.50,z,5.43,2.65,2.34,.29);
    s.solid(x,z,5.43,2.34,2.82);
    trainBody(ctx,x,z,5.43,2.34);
    for(let i=0;i<4;i++)s.box('#eedbe8',x-1.76+i*1.14,1.85,z+1.19,.72,.71,.053).material=s.paint('#e8bdd9',true);
    s.box('#d0a5c8',x,2.91,z,4.86,.23,2.29);
  }
  for(const x of [-8.97,0,8.87])pole(ctx,x,2.78,2.91);
  propMarker(ctx,'생각의 기차 승강장',0,1.2);
}

function subconscious(ctx) {
  const {s}=ctx;
  for(const side of [-1,1]) {
    s.solid(side*6.3,-5.0,3.88,5.18,4.5);
    for(let i=0;i<9;i++)s.column('#746887',side*6.3-1.9+i*.48,2.21,-2.40,.045,4.42);
    s.box('#706683',side*6.3,4.549,-5,3.91,.17,5.22);
  }
  s.ball('#b8748f',-6.36,.74,-4.52,.94,.86,.77);
  s.ball('#cac1d1',-6.38,1.71,-4.52,.71,.76,.59);
  s.ball('#b45c78',-6.38,1.59,-3.94,.22,.23,.18);
  for(const side of [-1,1])s.ball('#97607f',-6.38+side*.49,2.19,-4.54,.46,.40,.41);
  propMarker(ctx,'잠든 광대',-6.3,-4.52);
  chandelier(ctx,0,4.91,3.1,.90,'#d99ec9');
}

function dump(ctx) {
  const {s}=ctx;
  for(let i=0;i<68;i++){
    const x=-13.35+(i*1.73)%26.7;
    const z=-8.45+(i*3.31)%13;
    if(Math.abs(x)<2.55)continue;
    s.ball(['#746d87','#8d8098','#786b8e','#9e8ba6'][i%4],x,.24+(i%6)*.09,z,.82,.53,.80);
  }
  s.particles({color:'#e1bad6',count:86,size:.13,opacity:.45,origin:[0,.1,0],span:[25,5.6,18],speed:.06,up:true});
  propMarker(ctx,'희미해진 기억 구슬',3.69,-4.1);
}

export const emotionLayout=layout('headquarters',[
  area('headquarters','감정 통제실',[27,24],[0,3],'inside',headquarters,{indoor:true,ceiling:11.4,spawn:[0,7.2],camera:[1.5,4.2,9.5],cast:{
    joy:[stop(-2.28,-.79,'lever',Math.PI),stop(-5.2,-.79,'memory')],
    sadness:[stop(-7.81,-7.8,'book'),stop(-7.81,-3.28,'memory')],
    anger:[stop(.95,-4.55,'lever'),stop(1.9,-5.2,'argue')],
    fear:[stop(7.71,-7.45,'write'),stop(7.71,-3.05)],
    disgust:[stop(3.12,-.82,'lever'),stop(6.38,-.82,'argue')],
  }}),
  area('walkway','본부와 섬을 잇는 다리',[27,26],[1,3],'mind',walkway),
  area('islands','다섯 성격섬',[40,27],[2,3],'mind',islands,{groundY:-5.2}),
  area('longterm','장기 기억 저장소',[37,27],[2,2],'mind',library,{cast:{
    memoryworker:[stop(1.93,-7.09,'memory'),stop(1.93,3.35,'carry')],
  }}),
  area('abstract','추상적 사고의 방',[18,20],[1,2],'darkMind',abstractRoom,{indoor:true}),
  area('imagination','상상의 나라',[31,25],[1,1],'mind',imagination),
  area('dream','꿈 제작소',[20,23],[2,1],'inside',dream,{indoor:true,ceiling:7.5,cast:{
    dreamcrew:[stop(5.34,2.5,'lever'),stop(5.34,-2.3,'write')],
  }}),
  area('train','생각의 기차 승강장',[28,23],[2,0],'mind',thoughtTrain,{trainDoors:[{x:1.55,z:-2.88,length:5.43,depth:2.34}]}),
  area('subconscious','무의식의 감옥',[21,20],[3,1],'darkMind',subconscious,{indoor:true}),
  area('dump','기억의 쓰레기장',[31,24],[3,2],'darkMind',dump),
],[
  link(gate('headquarters','E',6.82),gate('walkway','S'),{style:'gate',width:3.54}),
  link(gate('walkway','N'),gate('islands','S'),{width:4.5}),
  link(gate('islands','N',7),gate('longterm','S'),{width:3.55}),
  link(gate('longterm','W',-1.65),gate('abstract','S'),{style:'gate',width:3.4}),
  link(gate('abstract','N'),gate('imagination','S'),{style:'gate',width:3.2}),
  link(gate('imagination','E',-.2),gate('dream','S'),{style:'gate',width:3.65}),
  link(gate('longterm','N'),gate('dream','W',4.55),{style:'gate',width:3.6}),
  link(gate('dream','E',2.28),gate('subconscious','S'),{style:'gate',width:2.96}),
  link(gate('dream','N',-8.1),gate('train','S'),{style:'gate',width:2.5}),
  link(gate('train','E',-2.89),gate('headquarters','W',4.28),{style:'rail',width:3,mode:'ride',effect:'train',label:'생각의 기차'}),
  link(gate('longterm','E',3.8),gate('dump','W',4),{width:3.7}),
]);
