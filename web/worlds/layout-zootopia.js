import * as THREE from 'three';
import { area, end as gate, link, layout, stop } from './layout-model.js';
import { archFrame, archShape, bridge, cabinet, carpet, chandelier, facade, house, panel,
  paving, pole, propMarker, round, table, tree, water } from './architecture.js';

const brass='#c5ad7f';
const granite='#8a9193';

function station(ctx) {
  const {s}=ctx;
  for(const x of [-10.52,10.52])for(const z of [-9.5,-4.15,1.5,7.15]){
    s.column('#beb6a2',x,3.8,z,.44,7.6);
    s.box('#dbccb0',x,7.54,z,1.58,.29,1.57);
  }
  for(const z of [-8.08,-3.55,.98,5.51,10.04]){
    const beam=s.mesh(new THREE.TorusGeometry(10.76,.11,8,32,Math.PI),s.paint('#c5b49d'),0,.38,z,1,.82,1);
    beam.castShadow=false;
  }
  const wheel=new THREE.Group();
  wheel.position.set(0,3.43,-12.77);
  s.group.add(wheel);
  archFrame(ctx,wheel,16.5,8.74,brass,.25);
  const glass=s.mesh(archShape(16.5,8.74),new THREE.MeshBasicMaterial({
    color:'#94c0c4', side:THREE.DoubleSide, toneMapped:false,
  }),0,0,-.045,1,1,1,wheel);
  glass.castShadow=false;
  for(let i=0;i<=12;i++){
    const angle=Math.PI*i/12;
    const axisX=Math.cos(angle),axisY=Math.sin(angle);
    const spoke=s.box(brass,axisX*4.1,.49+axisY*4.11,.065,8.19,.094,.11,wheel);
    spoke.rotation.z=angle;
    const dot=s.ball(['#ecd3a4','#a7c1ae','#adc4d1','#e2b482'][i%4],axisX*6.35,.49+axisY*6.34,.092,.187,.19,.068,wheel);
    dot.material=s.paint(['#ecd3a4','#a7c1ae','#adc4d1','#e2b482'][i%4],true);
  }
  for(const x of [-7,7]){
    round(ctx,granite,x,1.05,-5.39,4.1,2.09,2.60,.35);
    s.solid(x,-5.39,4.1,2.60,2.1);
    s.label(x<0?'철도 안내':'구역별 대중교통',x,2.68,-5.34,3.36,'#dceae0');
    for(const z of [3.4,8.2]) {
      s.wall('#4ca596',x,.48,z,3.22,.93,.74);
      s.box('#a0aa93',x,.982,z,3.21,.18,.28);
    }
  }
  paving(ctx,0,1.47,6.4,19.41,'#e4c49c');
  const track=ctx.area.gates.find(g=>g.target==='farm');
  propMarker(ctx,'유리 천장과 중앙 홀',0,-9.40);
  propMarker(ctx,'동물 크기별 승차구',track.x,track.z);
}

function plaza(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,7.00,ctx.area.depth,'#d5b68d');
  paving(ctx,0,0,ctx.area.width,6.50,'#d9c6a6');
  s.column('#d5ba92',0,.38,0,3.89,.76);
  s.column('#28a9ca',0,.80,0,3.56,.09);
  s.column('#538a92',0,1.69,0,.68,2.12);
  s.ball('#538a92',0,2.68,0,1.06,.39,1.06);
  s.solid(0,0,7.21,7.25,2.25);
  s.particles({color:'#d6f1e8',count:31,size:.09,opacity:.66,origin:[0,.8,0],span:[4.48,2.45,4.48],speed:.51});
  for(const side of [-1,1])for(const z of [-8.35,7.3])s.solid(side*7.6,z,.59,.59,2.1);
  const zpd=facade(ctx,'zpd',{width:12.4,height:7.7,levels:2,color:'#a7c4bc',roof:'#357f8b'});
  s.box('#abbbb0',0,6.10,.31,2.58,1.76,.15,zpd);
  const angle=ctx.area.gates.find(g=>g.target==='zpd');
  s.label('ZPD',angle.x-angle.dx*.64,5.8,angle.z-angle.dz*.64,1.85,'#e8dab1');
  facade(ctx,'cityhall',{width:12.4,height:7.7,color:'#e1b88b',roof:'#827f73'});
  facade(ctx,'cafe',{width:8.15,height:5.5,levels:1,color:'#d38d71',roof:'#86767d'});
  propMarker(ctx,'사바나 센트럴 분수',0,0);
}

function reception(ctx) {
  const {s}=ctx;
  const counter=s.column('#3e838d',0,.612,-1.75,3.24,1.225);
  counter.name='ZPD 원형 접수대';
  s.column('#d6b781',0,1.225,-1.75,3.38,.14);
  s.column('#285e75',0,.41,-1.75,3.28,.155);
  s.solid(0,-1.75,5.8,5.8,1.3);
  s.label('ZPD · 접수',0,2.1,-1.75,3.8,'#d9e9de');
  for(const x of [-1.4,1.3,2.15])s.box('#d3c1a9',x,1.35,-1.20,.44,.043,.30);
  for(let i=0; i<21; i++) {
    const a=Math.PI*.15+i*.102;
    const x=-1.95+13.1*Math.cos(a),z=-.1-12.96*Math.sin(a);
    const y=.117+i*.092;
    const floor=s.box(i%2?'#a1a6a0':'#a9aea6',x,y,z,1.50,.16,2.1);
    floor.rotation.y=a;
    s.column('#87968e',x-.77*Math.cos(a),.57+y,z+.78*Math.sin(a),.056,.87);
  }
  for(const x of [-8.97,8.97]){
    s.wall('#9da89a',x,.49,6.05,3.33,.98,1.16);
    s.box('#afbab0',x,1.07,5.76,3.31,.25,.52);
  }
  chandelier(ctx,0,6.58,-1.75,2.55,'#eeead5');
  propMarker(ctx,'원형 접수대',0,-1.75);
  propMarker(ctx,'둥근 외벽 경사로',9.59,-5.44);
}

function briefing(ctx) {
  const {s}=ctx;
  s.wall('#a5ac9d',0,.32,-6.9,11.1,.64,3.95);
  s.box('#657d7b',0,2.51,-10.2,6.59,3.05,.1);
  s.box('#b6caab',0,2.54,-10.08,5.96,2.52,.1);
  s.label('순찰 배치실',0,4.42,-10.06,3.45,'#e1e7d6');
  for(const x of [-4.93,4.93])for(const z of [-1.90,1.8,5.5]) {
    s.wall('#869b90',x,.44,z,4.41,.88,1.19);
    s.box('#9cae9d',x,.97,z+.37,4.37,.24,.26);
  }
  propMarker(ctx,'순찰 배치 단상',0,-6.90);
}

function offices(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.2,6.4,10.4,'#849b95','#c6b992');
  table(ctx,0,-4.32,5.5,2.15,1.2,'#9b7b60');
  cabinet(ctx,-5.6,-6.96,3.55,{rows:4,tint:'#8d8874'});
  panel(ctx,{x:0,y:3.90,z:-7.85,w:4.14,h:3.23,view:true});
  chandelier(ctx,0,4.81,-.5,1.16);
}

function cityHall(ctx) {
  const {s}=ctx;
  carpet(ctx,0,2,5.14,12.50,'#846d62','#c8ae7f');
  for(const x of [-7.2,7.2])for(const z of [-5.1,-.4,4.4,9.04]){
    s.column('#c4bca8',x,3.45,z,.33,6.90);
    s.box('#d5c8ab',x,6.83,z,.75,.18,.74);
  }
  table(ctx,0,-6.94,5.9,2.2,1.17,'#857569');
  table(ctx,-5.75,-.82,2.17,1.18,1.05);
  panel(ctx,{x:0,z:-10.23,y:4.16,w:4.15,h:5.24,view:true});
  for(const z of [-5,4])chandelier(ctx,0,5.68,z,1.60);
}

function cafe(ctx) {
  const {s}=ctx;
  for(const x of [-4.95,4.95])for(const z of [-1.87,2.4,5.30]){
    table(ctx,x,z,1.8,1.45,.82,'#a58a7e');
    s.box('#d29d99',x+.91,.57,z,.35,.77,1.06);
  }
  s.wall('#d8b09d',0,.60,-4.35,7.8,1.20,1.32);
  s.box('#ede2ce',0,1.23,-4.36,7.99,.14,1.4);
  s.box('#9c7479',0,2.98,-6.68,7.38,1.39,.14);
  s.label('JUMBEAUX’S CAFÉ',0,3.05,-6.54,5.07,'#fff0d4');
  for(let i=0;i<10;i++){
    const x=-3.29+i*.731;
    s.cone('#b88f75',x,1.45,-4.38,.101,.33).rotation.z=Math.PI;
    s.ball(i%2?'#c48391':'#ddc5aa',x,1.65,-4.39,.164,.165,.155);
  }
  propMarker(ctx,'아이스크림 진열대',0,-4.35);
}

function rodentia(ctx) {
  const {s,area}=ctx;
  paving(ctx,0,0,5.34,area.depth,'#d3a59a');
  for(let i=0;i<7;i++)for(const side of [-1,1]) {
    const x=side*(4.58+(i%2)*.2),z=-9.9+i*3.24;
    house(ctx,x,z,1.88,1.62,1.46+.26*(i%3),{wall:['#de8c7a','#8ca9d4','#f5c382','#78b9a1'][i%4],roof:'#914f64'});
    s.solid(side*7.85,z,5.18,1.80,1.45);
    for(const a of [-.87,0,.87])s.box('#9d918a',side*7.80,.18,z+a,5.14,.36,.082);
    const door=s.box('#80adb1',x,.57,z+.847,.45,.75,.063);
    door.position.set(x+.12,.47,z+.849);
  }
  const tower=s.column('#b0a4aa',9.22,1.64,-7.63,1.14,3.27);
  tower.name='생쥐 크기의 타워';
  s.cone('#827987',9.22,3.58,-7.63,1.31,1.10);
  propMarker(ctx,'작은 집과 골목',-4.7,-6.63);
}

function dmv(ctx) {
  const {s}=ctx;
  s.wall('#839890',0,.61,-3.40,12.58,1.22,1.46);
  s.box('#c5ddce',0,1.25,-3.40,12.75,.13,1.55);
  for(let i=0;i<5;i++){
    const x=-4.91+i*2.45;
    s.box('#c2ccbc',x,1.91,-3.48,.063,1.18,1.38);
    s.label(String(i+1),x+.81,2.6,-3.37,.69,'#e6e9d8');
  }
  for(const z of [1.5,4.7])for(const x of [-5.72,5.72]){
    s.wall('#83958d',x,.44,z,3.55,.87,.92);
    s.box('#9fab9e',x,1.01,z+.33,3.55,.26,.29);
  }
  cabinet(ctx,0,-7.7,6.35,{rows:4,tint:'#a5a896'});
  propMarker(ctx,'차량 등록 창구',0,-3.45);
}

function farm(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,5.00,22,'#d7b87e');
  house(ctx,-8.32,-4.61,6.82,4.12,4.6,{wall:'#a56f5b',roof:'#786d64',texture:'wood'});
  house(ctx,7.89,-5.26,5.62,4.12,4.4,{wall:'#ac9681',roof:'#876e66'});
  for(const side of [-1,1])for(const z of [2.86,5.40,7.94]) {
    const x=side*6.51;
    s.wall('#917653',x,.24,z,3.39,.5,1.37);
    for(let i=0;i<8;i++)s.ball('#8eae6c',x-1.41+i*.40,.58,z,.14,.16,.15);
  }
  s.label('BUNNYBURROW',0,3.19,1.4,4.7,'#fae7c9');
  for(const x of [-4.45,4.45]){
    s.box('#b7a382',x,2.93,-9.58,4.31,.17,3.19);
    for(const z of [-10.59,-8.62])s.column('#856d5e',x,1.43,z,.076,2.89);
  }
  propMarker(ctx,'주디가 타는 시내행 열차',0,-10.0);
}

function snowDistrict(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,5.5,26,'#c6d5de');
  for(const side of [-1,1])for(const [i,z] of [-8.7,1.4,8.25].entries()){
    house(ctx,side*9.7,z,5,4.26,4.94+i*.56,{wall:'#a5cfe7',roof:'#637bb0'});
    tree(ctx,side*5.35,z,1.62,true);
  }
  s.particles({color:'#eef6f8',count:136,size:.083,opacity:.8,origin:[0,.22,0],span:[32,9,25],speed:.12});
  facade(ctx,'mansion',{width:15.2,height:8.6,color:'#9eafb8',roof:'#738896',levels:2});
  propMarker(ctx,'툰드라타운 제설 도로',0,-1.2);
}

function mansion(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.75,6.30,15.18,'#9c676e','#d8b693');
  table(ctx,0,-4.40,8.25,3.32,1.10,'#8b7972');
  s.box('#d8cec1',0,1.15,-4.4,7.99,.088,3.41);
  for(let i=0;i<7;i++){
    const x=-3.22+i*1.071;
    s.column('#e0d5c5',x,1.22,-3.36,.226,.045);
    s.column('#d7b79a',x,1.27,-3.18,.061,.141);
  }
  panel(ctx,{x:0,z:-9.15,y:4.25,w:5.05,h:5.13,view:true});
  chandelier(ctx,0,5.57,-2.91,2.04,'#ffe0a9');
  propMarker(ctx,'연회용 긴 식탁',0,-4.4);
}

function palm(ctx,x,z,h) {
  const {s}=ctx;
  s.column('#947456',x,h*.45,z,.18,h*.9).rotation.z=.055;
  s.solid(x,z,.47,.45,h*.95);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const leaf=s.ball('#829766',x+Math.sin(a)*.78,h*.91,z+Math.cos(a)*.78,.31,.16,1.36);
    leaf.rotation.y=a;
    leaf.rotation.x=-.24;
  }
}

function desert(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,6.20,24,'#d4b788');
  for(const x of [-9.3,9.30])for(const z of [-7.2,-.45,6.2]){
    palm(ctx,x,z,4.26+.18*Math.abs(z));
  }
  water(ctx,-10.8,-1.8,7.62,8.30,'#81aeaa');
  s.column('#c2a577',8.67,.24,0,3.03,.49);
  s.column('#83b7b1',8.67,.505,0,2.77,.07);
  s.solid(8.67,0,5.7,5.7,.55);
  facade(ctx,'hotel',{width:15.7,height:7.61,color:'#c7a47a',roof:'#a28a77'});
  propMarker(ctx,'오아시스와 야자 가로수',-10.8,-1.8);
}

function hotel(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.33,6.64,13.0,'#b77f65','#dcb481');
  for(const x of [-6.82,6.82])for(const z of [-5.94,0,6.14]){
    s.column('#c9ad86',x,3.09,z,.32,6.18);
    round(ctx,'#c89e83',x,.42,z+1.05,2.5,.85,.94,.22);
    s.solid(x,z+1.05,2.5,.94,.85);
  }
  table(ctx,0,-6.4,5.2,2.17,1.06,'#a88669');
  chandelier(ctx,0,5.0,-1.1,1.66,'#ffe6b3');
}

function rainforest(ctx) {
  const {s}=ctx;
  for(const side of [-1,1]){
    water(ctx,side*10.65,0,14.73,15.4,'#5d9190');
    for(const z of [-9.6,-4.9,.9,5.8,9.7]) {
      const x=side*(7.22+.23*Math.abs(z));
      s.column('#685d50',x,3.78,z,.44,7.56);
      s.solid(x,z,1.1,1.10,7.56);
      for(let i=0;i<3;i++)s.ball(['#668a6c','#72966f','#7b9c71'][i],x+(i-1)*1.33,7.24+i*.43,z,2.35,1.23,2.08);
    }
  }
  bridge(ctx,0,0,5.75,17.5,.13,'#907767');
  for(const z of [-7.4,-2.5,2.5,7.4])pole(ctx,2.76,z,2.51);
  facade(ctx,'gondola',{width:9.91,height:5.2,color:'#899e87',roof:'#626e62',levels:1});
  propMarker(ctx,'열대우림 목조 다리',0,0);
}

function gondola(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,5.85,19.9,'#879283');
  for(const x of [-5.82,5.82])for(const z of [-6.3,4.5]){
    s.column('#77827e',x,3.72,z,.32,7.44);
    s.box('#5d6567',x,7.25,z,1.9,.32,.25);
  }
  for(const x of [-5.83,5.83])s.box('#5d6669',x,7.2,-.88,.07,.065,13.5);
  const car=round(ctx,'#a78c78',-5.8,3.79,-1.7,2.67,2.04,2.72,.28);
  s.box('#9cafb1',-5.8,4.19,-.32,2.23,1.0,.071);
  s.box('#696b69',-5.8,5.52,-1.7,.17,1.65,.15);
  s.effects.push(t=>{car.rotation.z=.045*Math.sin(t*1.3);});
  propMarker(ctx,'열대우림 곤돌라',-5.8,-1.7);
}

function ward(ctx) {
  const {s}=ctx;
  for(const side of [-1,1])for(const z of [-6.16,-.52,5.1]){
    const x=side*6.05;
    s.solid(x,z,4.75,4.38,4.5);
    s.box('#92a4a0',x,.14,z,4.75,.28,4.38);
    for(const off of [-2.14,2.14])s.box('#81928b',x,2.15,z+off,4.75,4.3,.135);
    for(let i=0;i<9;i++)s.column('#667f7d',x-side*2.35,2.14,z-1.98+i*.50,.05,4.28);
    s.box('#9baaa6',x,4.30,z,4.76,.18,4.40);
  }
  table(ctx,0,-8.0,3.9,1.4,1.1);
  propMarker(ctx,'절벽 진료소 격리실',6.05,0);
}

function museum(ctx) {
  const {s}=ctx;
  carpet(ctx,0,7.1,6.3,6.7,'#8d7775','#bda88e');
  s.wall('#9d8d7e',0,.41,-3.19,10.03,.81,6.82);
  for(let i=0;i<14;i++){
    const x=-4.18+i*.604,y=3.0+Math.sin(i/13*Math.PI)*.62;
    s.ball('#e6d5be',x,y,-3.13,.25,.25,.274);
    if(i>=3&&i<=10){
      const rib=s.mesh(new THREE.TorusGeometry(.81,.075,8,16,Math.PI),s.paint('#ddcbb0'),x,y-.54,-3.13,1,1,1);
      rib.rotation.y=Math.PI/2;
      rib.rotation.z=Math.PI;
    }
  }
  s.ball('#e0c9a9',4.62,3.64,-3.0,.64,.44,.44);
  s.box('#a98e79',4.8,3.06,-2.8,.87,.20,.56);
  for(const side of [-1,1])for(const z of [-7,2.9,8.1])panel(ctx,{x:side*11.6,z,y:3.2,face:-side*Math.PI/2,w:2.07,h:3.1,view:true});
  propMarker(ctx,'자연사 박물관 뼈 전시',0,-3.19);
}

export const zootopiaLayout=layout('farm',[
  area('terminal','사바나 센트럴역',[29,27],[2,2],'savanna',station,
    {indoor:true,ceiling:13.5,spawn:[0,7.5],camera:[0,4.5,9.7]}),
  area('farm','버니버로 역과 농장',[27,24],[0,2],'farm',farm,{spawn:[0,5.61],camera:[0,3.82,9.08],cast:{
    judy:[stop(1.58,-6.42,'greet'),stop(1.58,-4.08,'carry')],
  }}),
  area('plaza','사바나 센트럴 광장',[36,31],[2,1],'savanna',plaza,{cast:{
    gazelle:[stop(5.45,4.62,'sing'),stop(8.55,4.62,'sing')],
    gary:[stop(4.56,-5.60),stop(8.72,-5.60)],
  }}),
  area('zpd','ZPD 원형 접수 홀',[25,25],[1,1],'civic',reception,{indoor:true,ceiling:8.7,cast:{
    clawhauser:[stop(-.95,2.12,'write'),stop(1.15,2.12,'eat')],
  }}),
  area('briefing','ZPD 순찰 배치실',[21,22],[0,1],'civic',briefing,{indoor:true,cast:{
    bogo:[stop(-2.37,-4.20,'write'),stop(2.38,-4.20,'argue')],
  }}),
  area('office','보고 서장 집무실',[15,17],[0,0],'civic',offices,{indoor:true}),
  area('cityhall','시청 집무실',[21,22],[2,0],'civic',cityHall,{indoor:true,ceiling:7.8,cast:{
    bellwether:[stop(-4.42,1.14,'write'),stop(-4.42,4.36,'carry')],
    lionheart:[stop(2.19,-5.04,'argue'),stop(2.19,-2.51,'write')],
  }}),
  area('cafe','점보의 아이스크림 가게',[17,17],[3,1],'savanna',cafe,{indoor:true,cast:{
    nick:[stop(1.9,-3.24,'trade'),stop(1.90,.5)],
    finnick:[stop(-2.75,2.8,'trade'),stop(-2.75,-2.6,'carry')],
  }}),
  area('rodentia','리틀 로덴시아',[24,27],[4,1],'savanna',rodentia,{cast:{
    frufru:[stop(-2.58,-3.76,'trade'),stop(-2.58,4.75)],
  }}),
  area('dmv','차량등록국',[19,19],[3,0],'civic',dmv,{indoor:true,cast:{
    flash:[stop(2.32,-4.82,'write'),stop(1.34,-5.51,'write')],
  }}),
  area('museum','자연사 박물관',[25,23],[4,0],'civic',museum,{indoor:true,ceiling:8.4}),
  area('tundra','툰드라타운',[33,27],[3,3],'snowCity',snowDistrict,{cast:{
    tundraworker:[stop(-2.6,5.51,'scrub'),stop(-2.6,-5.12)],
  }}),
  area('mansion','미스터 빅의 저택',[22,20],[4,3],'snowCity',mansion,{indoor:true,ceiling:7.1,cast:{
    big:[stop(2.1,-6.63),stop(4.65,-6.63)],
  }}),
  area('desert','사하라 광장',[34,27],[2,3],'oasis',desert),
  area('hotel','사하라 호텔 로비',[21,21],[2,4],'oasis',hotel,{indoor:true,ceiling:7.65}),
  area('rainforest','열대우림 구역',[37,28],[1,3],'rain',rainforest,{cast:{
    rainforestworker:[stop(-1.06,4.34,'write'),stop(-1.06,-4.97)],
  }}),
  area('gondola','케이블카 승강장',[22,22],[1,4],'rain',gondola),
  area('ward','절벽 진료소',[23,22],[0,4],'civic',ward,{indoor:true}),
],[
  link(gate('terminal','N',-10.5),gate('plaza','S'),{style:'gate',width:3.85}),
  link(gate('terminal','W',2.9),gate('farm','N'),{style:'rail',mode:'ride',effect:'train',label:'버니버로행 열차'}),
  link(gate('terminal','E',4.38),gate('tundra','S'),{style:'rail',mode:'ride',effect:'train',label:'툰드라타운 열차'}),
  link(gate('terminal','E',-4.13),gate('desert','S'),{style:'rail',mode:'ride',effect:'train',label:'사하라 광장행 열차'}),
  link(gate('terminal','W',-5.0),gate('rainforest','S'),{style:'rail',mode:'ride',effect:'train',label:'열대우림행 열차'}),
  link(gate('plaza','W',0),gate('zpd','S'),{style:'gate',width:4.27}),
  link(gate('zpd','N'),gate('briefing','S'),{style:'gate',width:3.85}),
  link(gate('briefing','W',-5.25),gate('office','S'),{style:'gate',width:2.9}),
  link(gate('plaza','N'),gate('cityhall','S'),{style:'gate',width:4.21}),
  link(gate('plaza','E',-2.45),gate('cafe','S'),{style:'gate',width:3.81}),
  link(gate('plaza','E',7.0),gate('rodentia','S'),{style:'gate',width:3.01}),
  link(gate('plaza','N',-10.5),gate('dmv','S'),{style:'gate',width:3.15}),
  link(gate('rodentia','N'),gate('museum','S'),{style:'gate',width:3.25}),
  link(gate('tundra','N'),gate('mansion','S'),{style:'gate',width:3.94}),
  link(gate('desert','N'),gate('hotel','S'),{style:'gate',width:4.19}),
  link(gate('rainforest','N'),gate('gondola','S'),{style:'gate',width:3.94}),
  link(gate('gondola','W',-4.08),gate('ward','S'),{style:'lift',mode:'ride',effect:'lift',label:'절벽 진료소 케이블카'}),
]);
