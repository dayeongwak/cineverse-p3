import * as THREE from 'three';
import { createStage } from './stage.js';
import { createSnowfall } from './snowfall.js';
import { rideLighting } from './film-lighting.js';
import { makeLandscape } from './journey-landscapes.js';
import { makeVehicle } from './journey-vehicles.js';

const ROUTES={
  wizardTrain:{
    duration:20,far:234,startSky:'#a4afb8',endSky:'#8b9ab3',fog:.009,
    parts:['9¾ 승강장에서 출발','눈 덮인 들판','하이랜드의 아치 철교','호그스미드역이 보인다'],
  },
  wizardBoat:{
    duration:17,far:103,startSky:'#313c59',endSky:'#3c4665',fog:.012,
    parts:['신입생들과 나룻배에 탑승','해그리드의 등불을 따라','검은 호수 위로 성이 보인다','성 아래 선착장'],
  },
  spiritTrain:{
    duration:18,far:166,startSky:'#d5aeb0',endSky:'#69687f',fog:.008,
    parts:['정류장에서 그림자 승객들과 출발','물에 잠긴 철길','외딴 집을 지나는 해 질 녘','다음 정류장의 등불'],
  },
  thoughtTrain:{
    duration:15,far:135,startSky:'#a47db7',endSky:'#b98eae',fog:.013,
    parts:['기억 구슬을 싣고 출발','철로가 눈앞에 생겨난다','라일리의 기억 사이','기억을 전달할 시간'],
  },
  animalTrain:{
    duration:17,far:204,startSky:'#a9c7ce',endSky:'#9fc2c8',fog:.008,
    parts:['승객들이 자리에 앉는다','구역 경계를 통과한다','창 너머로 도시가 바뀐다','역에 들어선다'],
  },
  gondola:{
    duration:12,far:104,startSky:'#799b9d',endSky:'#829f9b',fog:.012,
    parts:['케이블카 출발','나무 꼭대기 위를 지나','계곡 위에서 본 열대우림','반대편 정류장'],
  },
  sleigh:{
    duration:16,far:134,startSky:'#a3bbc9',endSky:'#8eabbe',fog:.009,
    parts:['스벤이 썰매를 끌기 시작한다','눈 덮인 숲길','얼음 호수와 산길','북쪽 산자락'],
  },
  fjord:{
    duration:12,far:102,startSky:'#a2bdc7',endSky:'#a8c3ce',fog:.010,
    parts:['아렌델 부두 출발','피오르의 물결','성벽을 따라 돌아','다음 부두에 접근한다'],
  },
};

const CAMERA={
  train:[
    [[1.09,1.86,3.60],[-.26,1.49,-2.32],58],
    [[1.27,1.95,.93],[11.0,1.48,-5.05],50],
    [[7.5,5.65,6.4],[-.48,1.85,-8.7],44],
  ],
  boat:[
    [[.65,2.33,3.06],[-.79,.83,-1.53],56],
    [[.59,1.78,-.51],[-2.65,2.71,-20.0],53],
    [[8.55,6.08,6.70],[-4.15,3.57,-11.70],48],
  ],
  sleigh:[
    [[-.56,2.22,2.57],[.02,1.34,-4.18],54],
    [[.68,1.86,-.18],[2.38,1.58,-16.43],54],
    [[3.35,7.95,6.20],[.05,1.30,-4.70],47],
  ],
  gondola:[
    [[.89,1.76,1.71],[-.14,1.32,-1.43],58],
    [[.76,1.68,-.59],[10,-2.16,-4.95],66],
    [[7.35,4.17,5.60],[.03,.94,-2.27],45],
  ],
};

export function chooseJourney(film,source,gate){
  const destination=gate.target;
  if(gate.effect==='train'){
    const kind={ wizard:'wizardTrain',spirit:'spiritTrain',emotion:'thoughtTrain',animal:'animalTrain' }[film];
    if(kind){
      const branch=film==='animal'?(destination==='terminal'?source:destination):'';
      const originOnReturn={wizard:'station',spirit:'swamp',emotion:'headquarters',animal:'terminal'};
      const reverse=source===originOnReturn[film];
      return {kind,key:kind+branch,branch,reverse};
    }
  }
  if(film==='wizard'&&gate.effect==='boat')return {kind:'wizardBoat',key:'wizardBoat',reverse:source==='lake'};
  if(film==='animal'&&((source==='gondola'&&destination==='ward')||(source==='ward'&&destination==='gondola')))
    return {kind:'gondola',key:'gondola',reverse:source==='ward'};
  if(film==='frozen'&&gate.effect==='sled')return {kind:'sleigh',key:'sleigh',reverse:source==='mountain'};
  if(film==='frozen'&&gate.effect==='boat')return {kind:'fjord',key:'fjord',reverse:source==='docks'};
  return null;
}

function makeCurve(kind,distance){
  const pts=[
    [0,0,7],[.36,.14,-.12*distance],[3.95,.43,-.30*distance],[8.76,1.19,-.47*distance],
    [9.25,1.85,-.61*distance],[6.27,1.31,-.75*distance],[3.59,.64,-.88*distance],[2.73,.29,-distance],
  ];
  if(kind==='wizardBoat'||kind==='fjord'||kind==='spiritTrain'){
    for(const p of pts)p[1]=0;
  }else if(kind==='gondola'){
    for(const [i,p] of pts.entries())p[1]=3.2+Math.sin(i*Math.PI/7)*5.50;
  } else if(kind==='thoughtTrain'){
    for(const [i,p] of pts.entries())p[1]+=.61+Math.sin(i*1.61)*.46;
  }
  return new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(...v)));
}

function drive(proportion){
  const accent=.155;
  if(proportion<accent)return proportion*proportion/(2*accent*(1-accent));
  if(proportion>1-accent)return 1-drive(1-proportion);
  return (proportion-accent/2)/(1-accent);
}

export function createJourney(definition,source,destination){
  const {kind,branch}=definition;
  const spec=ROUTES[kind];
  const group=new THREE.Group();
  group.name='Journey-'+kind;
  group.userData.kind=kind;
  const s=createStage(group,[]);
  const {dome,profile}=rideLighting(group,kind);
  const skyA=new THREE.Color(spec.startSky),skyB=new THREE.Color(spec.endSky),sky=skyA.clone();
  const fog=new THREE.FogExp2(sky,spec.fog);
  const curve=makeCurve(kind,spec.far);
  const track=makeLandscape(s,kind,curve,branch||source,destination==='terminal'?'terminal':branch||destination);
  const vehicle=makeVehicle(s,kind);
  const snow=kind==='sleigh'||kind==='fjord'?createSnowfall(group,27,32):null;
  const boat=kind==='wizardBoat'||kind==='fjord';
  const type=boat?'boat':kind==='sleigh'||kind==='gondola'?kind:'train';
  const lamp=new THREE.DirectionalLight(boat?'#bdc9ef':'#ffecd6',boat?.58:1.06);
  const fill=new THREE.HemisphereLight(boat?'#c6ccea':'#fff0dd','#8b8490',boat?1.10:1.46);
  lamp.position.set(9,13,12).add(new THREE.Vector3(0,0,-spec.far*.31));
  group.add(lamp,fill,lamp.target);
  if(type==='train'||type==='gondola'){
    const interior=new THREE.PointLight(type==='train'?'#ffd6a9':'#f4d8a8',8.7,9.6,1.8);
    interior.position.set(.15,2.83,1.12);
    vehicle.root.add(interior);
  }
  const eye=new THREE.Vector3();
  const look=new THREE.Vector3();
  const anchored=new THREE.Vector3();
  const start=new THREE.Vector3(...vehicle.offset);
  const previous=new THREE.Vector3();
  let userShot=null;
  let clock=0;
  let ratio=0;
  let boarding=true;
  let alreadyAboard=false;
  let reverse=definition.reverse;

  function reset(backwards,aboard=false) {
    reverse=backwards;
    clock=ratio=0;
    userShot=null;
    alreadyAboard=aboard;
    boarding=!aboard;
    previous.copy(curve.getPointAt(reverse?1:0));
  }

  function update(elapsed,dt,player) {
    clock=elapsed;
    const travel=THREE.MathUtils.clamp((clock-1.65)/(spec.duration-2.72),0,1);
    ratio=drive(travel);
    const time=reverse?1-ratio:ratio;
    const p=curve.getPointAt(time);
    const tangent=curve.getTangentAt(time);
    if(reverse)tangent.negate();
    const speed=p.distanceTo(previous)/Math.max(dt,.0001);
    previous.copy(p);
    const yaw=Math.atan2(-tangent.x,-tangent.z);
    const amount=Math.min(1,speed*.16);
    vehicle.root.position.copy(p);
    if(snow){
      snow.points.position.copy(p);
      snow.update(clock);
    }
    vehicle.root.position.y+=boat?Math.sin(clock*1.83)*.058:Math.sin(clock*(4.65+amount))*amount*.031;
    vehicle.root.rotation.set(boat?Math.sin(clock*1.7)*.025:0,yaw,Math.sin(clock*(boat?1.83:4.52))*(boat?.028:.012)*amount);
    for(const {node,radius} of vehicle.wheelNodes)node.rotation.x-=speed*dt/radius;
    vehicle.root.updateMatrixWorld(true);
    boarding=!alreadyAboard&&clock<1.52;
    anchored.copy(start);
    const approach=boarding?1-THREE.MathUtils.smoothstep(clock,.12,1.52):0;
    anchored.z+=approach*(type==='train'?2.53:1.27);
    player.pos.copy(vehicle.root.localToWorld(anchored));
    player.obj.rotation.y=yaw+Math.PI;
    const blend=THREE.MathUtils.smoothstep(time,.14,.94);
    sky.copy(skyA).lerp(skyB,blend);
    fog.color.copy(sky);
    dome.position.set(p.x,0,p.z);
    dome.material.color.setScalar(kind==='spiritTrain'?1-blend*.39:1);
    if(track)for(const [tie,beam,t,rails] of track){
      const show=reverse?t>=time-.22:t<=time+.20;
      tie.visible=beam.visible=show;
      for(const rail of rails??[])rail.visible=show;
    }
    for(const effect of s.effects)effect(clock,dt,speed);
    return clock>=spec.duration;
  }

  function autoShot(){
    if(clock<2.85)return 0;
    if(ratio<.15)return 2;
    if(ratio<.59)return 1;
    if(ratio<.93)return 2;
    return type==='boat'?1:0;
  }

  function poseCamera(camera) {
    const shot=userShot??autoShot();
    const [pos,to,fov]=CAMERA[type][shot];
    eye.set(...pos);
    look.set(...to);
    if(shot===2){
      if(kind==='wizardBoat'){
        eye.y+=1.3;
        look.set(-3.2,4.18+ratio*5.9,-16.72-ratio*7.32);
      }else if(kind==='animalTrain'){
        eye.set(4.4,8.3,6.87);
      }else if(kind==='gondola'){
        eye.set(4.5,5.8,5.66);
      }
    }
    if(shot===0 && boarding)eye.z+=.39*(1-THREE.MathUtils.smoothstep(clock,.09,1.56));
    const swivel=Math.sin(clock*.91)*.083;
    eye.x+=swivel;
    eye.y+=.043*Math.cos(clock*1.49);
    camera.position.copy(vehicle.root.localToWorld(eye));
    camera.lookAt(vehicle.root.localToWorld(look));
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }

  function label(){
    const parts=spec.parts;
    const index=Math.min(3,Math.floor(ratio*4));
    if(!reverse)return parts[index];
    if(index===0)return '출발할 준비를 한다';
    if(index===3)return '도착지가 눈앞에 보인다';
    return parts[3-index];
  }

  return {group,sky,fog,reflections:profile.reflection,reset,update,poseCamera,label,
    get duration(){return spec.duration;},get boarding(){return boarding;},
    get type(){return type;},get progress(){return Math.min(clock/spec.duration,1);},
    get shot(){return userShot;},choose(shot){userShot=shot;},
  };
}

function node(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text)el.textContent=text;
  return el;
}

export function createJourneyHud(select){
  const hud=node('section','journey-hud');
  hud.id='world-journey-hud';
  hud.hidden=true;
  hud.setAttribute('aria-label','탑승 중');
  const title=node('strong','journey-title');
  const detail=node('div','journey-detail');
  const meter=node('progress','journey-progress');
  meter.max=1;
  meter.setAttribute('aria-label','이동 진행률');
  const views=node('div','journey-views');
  const names=['자동','차 안','창가','바깥'];
  const buttons=names.map((name,i)=>{
    const btn=node('button','journey-camera',i+' '+name);
    btn.type='button';
    btn.setAttribute('aria-pressed',String(i===0));
    btn.addEventListener('click',()=>select(i?i-1:null));
    views.append(btn);
    return btn;
  });
  hud.append(title,detail,meter,views);
  document.body.append(hud);

  let lastDetail='';
  return {
    show(from,to,type){
      hud.hidden=false;
      title.textContent=from+'  →  '+to;
      buttons[1].textContent='1 '+({boat:'배 안',sleigh:'썰매',gondola:'케이블카'}[type]??'객실');
      buttons[2].textContent='2 '+(type==='boat'?'호수 앞':'창밖');
      meter.value=0;
      lastDetail='';
      this.select(null);
    },
    select(value){
      buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String((value===null?0:value+1)===i)));
    },
    showProgress(amount,phase){
      meter.value=amount;
      if(phase!==lastDetail){detail.textContent=phase;lastDetail=phase;}
    },
    hide(){hud.hidden=true;},
  };
}
