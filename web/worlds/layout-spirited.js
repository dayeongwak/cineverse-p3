import * as THREE from 'three';
import { area, end as gate, link, layout, stop } from './layout-model.js';
import { bridge, cabinet, carpet, chandelier, facade, house, panel, paving, planks,
  pole, propMarker, round, surfaceMaterial, table, tree, water } from './architecture.js';

const red='#a64d42';
const darkRed='#713e37';
const jade='#55716e';
const gold='#d5a375';

function tunnel(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,4.8,ctx.area.depth,'#998a70');
  for(const side of [-1,1])for(const z of [-5,0,5]) {
    s.box('#827669',side*3.9,.56,z,.72,1.08,3.7);
    panel(ctx,{x:side*5.4,z,y:3.75,w:2.16,h:2.8,face:-side*Math.PI/2,view:true});
  }
  for(const z of [-4.4,4.4])chandelier(ctx,0,4.85,z,.82,'#ffe3b3');
}

function foodStreet(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,5.5,ctx.area.depth,'#a38a6e');
  for(const side of [-1,1])for(const [i,z] of [-8,0,8].entries()) {
    const x=side*7.45;
    house(ctx,x,z,4.3,4.12,4.0,{wall:['#a66049','#ba8c5f','#86584f'][i],roof:'#514b50'});
    s.wall('#7b5444',side*4.47,.55,z,1.25,1.14,3.88);
    for(let j=0;j<6;j++) {
      s.ball(['#dcb370','#ae6c50','#a48d72'][j%3],side*4.45,1.18+(j%2)*.07,z-1.45+j*.52,.25,.14,.22);
    }
    pole(ctx,side*3.52,z,2.68,'#ffbf7f');
  }
  propMarker(ctx,'음식 가판대',-4.47,0);
  facade(ctx,'sty',{color:darkRed,width:8.2,height:4.7,levels:1});
}

function pigsty(ctx) {
  const {s}=ctx;
  for(const side of [-1,1]) {
    s.wall('#7b5547',side*3.05,.54,-1.9,.13,1.07,8.2);
    for(const x of [side*4.2,side*5.95])for(const z of [-3.9,-1.0,.7]) {
      const pig=s.ball('#d5a69f',x,.61,z,.65,.47,.83);
      pig.rotation.y=x+z;
      s.ball('#e3b1a9',x,.59,z+.66,.34,.31,.28);
      s.ball('#bd8a85',x,.52,z+.89,.24,.16,.13);
    }
    s.box('#b4a271',side*5.1,.10,-1,4.66,.13,8.6);
  }
  chandelier(ctx,0,4.8,1.6,1.2);
}

function redBridge(ctx) {
  const {s,area}=ctx;
  for(const side of [-1,1]) {
    water(ctx,side*9,0,12.9,13.4,'#597487');
    for(const z of [-9.9,9.9]) {
      s.box('#928578',side*8,.072,z,7.7,.15,4.7);
      s.box('#8c534a',side*5.68,.38,z,.17,.48,4.4);
    }
  }
  bridge(ctx,0,0,5.25,14.2,.11,red);
  for(const side of [-1,1])for(const z of [-6.8,-3.5,0,3.5,6.8]){
    s.column(darkRed,side*2.5,.77,z,.185,1.53);
    const cap=s.box(gold,side*2.5,1.58,z,.34,.13,.32);
    cap.rotation.y=Math.PI/4;
    if(z!==0)pole(ctx,side*3.1,z,2.63,'#f4a971');
  }
  propMarker(ctx,'붉은 다리',0,0);
  const bath=facade(ctx,'lobby',{width:20,height:9.6,levels:3,color:red,roof:jade});
  const b=area.gates.find(g=>g.target==='lobby');
  for(let level=0;level<3;level++){
    const y=3.75+level*2.19,w=19.84-level*.21;
    s.box(darkRed,0,y,.45,w,.25,1.07,bath);
    for(const side of [-1,1]){
      for(let index=0;index<3;index++){
        const x=side*(3.7+index*1.56);
        const lit=s.box('#e8b87f',x,y+.84,.346,.93,1.05,.07,bath);
        lit.material=s.paint(level===2?'#cfa273':'#e6ad78',true);
        for(const shift of [-.34,0,.34]){
          s.box(darkRed,x+shift,y+.84,.394,.059,1.12,.07,bath);
        }
        s.box(darkRed,x,y+.84,.396,1.03,.065,.065,bath);
      }
      for(const x of [3.07,6.36,9.42]) {
        s.box('#733e38',side*x,y+.52,.84,.125,1.02,.137,bath);
      }
      s.box(red,side*6.27,y+.97,.82,6.75,.13,.19,bath);
    }
  }
  for(const side of [-1,1]){
    const wing=side*12.2;
    s.box('#914b40',wing,3.21,-1.64,5.08,6.42,4.11,bath);
    s.roof('#4e6964',wing,6.75,-1.64,6.18,1.65,5.38,bath);
    for(const z of [-2.69,-.23])s.box('#d09464',wing+side*.065,5.1,z,4.84,.16,.10,bath);
    const lamp=s.box('#eea672',side*2.55,2.97,.99,.47,.72,.44,bath);
    lamp.material=s.paint('#ec9565',true);
    s.box(darkRed,side*2.55,3.38,.99,.53,.10,.47,bath);
  }
  s.cylinderLight(0,3.0,b.z+2.34,'#efa36d',18,9);
  s.label('油 屋',b.x,5.65,b.z+.57,2.2,'#ffcf86');
  paving(ctx,0,8.74,5.6,4.45,'#c29b76');
}

function bathLobby(ctx) {
  const {s}=ctx;
  planks(ctx,'#9a6952');
  carpet(ctx,0,4.1,4.2,12.5,'#a76e5b',gold);
  for(const side of [-1,1]) {
    s.box(darkRed,side*8,3.69,0,4.45,.35,23.6);
    s.box(red,side*5.84,4.21,0,.17,.83,23.0);
    for(const z of [-9.08,-5.05,-1.02,3.01,7.04,10.4]) {
      s.column(red,side*6.1,3.2,z,.23,6.4);
      s.box(gold,side*6.1,3.65,z,.67,.17,.66);
      s.box('#d58c60',side*6.1,2.94,z,.50,.50,.50).material=s.paint('#f1b47c',true);
      panel(ctx,{x:side*10.34,z,y:5.02,face:-side*Math.PI/2,w:2,h:1.8,view:true,color:gold});
    }
  }
  table(ctx,-4.25,-4.18,3.35,1.18,1.1,'#805340');
  for(const z of [-7,-1,5])chandelier(ctx,0,6.63,z,1.58);
  propMarker(ctx,'접수대',-4.25,-4.18);
}

function bathRoom(ctx) {
  const {s}=ctx;
  planks(ctx,'#aa8b71');
  for(const side of [-1,1])for(const z of [-4.4,4]) {
    const x=side*6.8;
    s.solid(x,z,5.2,4.65,1.07);
    round(ctx,jade,x,.36,z,5.2,.71,4.58,.22);
    round(ctx,'#84b7a5',x,.74,z,4.77,.12,4.12,.17);
    for(const dz of [-2.22,2.22])s.box(gold,x,.79,z+dz,5.30,.25,.26);
    for(const dx of [-2.51,2.51])s.box(gold,x+dx,.79,z,.26,.25,4.56);
    s.particles({color:'#fff1d8',count:22,size:.20,opacity:.31,origin:[x,.87,z],span:[3.4,2.0,2.09],speed:.27,up:true});
    panel(ctx,{x:side*10.5,z,y:3.4,w:3.55,h:3.54,face:-side*Math.PI/2,view:true,color:gold});
  }
  propMarker(ctx,'약탕과 큰 욕조',6.8,-4.4);
}

function quarters(ctx) {
  const {s}=ctx;
  planks(ctx,'#ad8f70');
  for(const side of [-1,1])for(const z of [-4.3,0,4.3]) {
    s.wall('#baa37c',side*5.85,.21,z,2.45,.43,3.1);
    s.box(z>0?'#89697a':'#987865',side*5.85,.52,z+.33,2.26,.26,2.18);
    round(ctx,'#ede0bc',side*5.85,.57,z-1,1.5,.22,.57,.11);
    panel(ctx,{x:side*7.84,z,y:2.9,w:2.99,h:3.65,face:-side*Math.PI/2,view:true,color:gold});
  }
  chandelier(ctx,0,4.61,-.7,1.14);
  cabinet(ctx,3.98,-7.50,2.8,{rows:3,books:false});
}

function yubabaOffice(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.93,6.9,13.6,'#884c62','#e5bf79');
  cabinet(ctx,-6.35,-7.50,4.12,{rows:5});
  cabinet(ctx,6.35,-7.50,4.12,{rows:5});
  panel(ctx,{x:0,z:-8.77,y:4.37,w:4.48,h:5.13,view:true,color:gold});
  table(ctx,0,-4.98,4.65,1.75,1.29,'#9e664e');
  s.box('#e3c8a3',1.05,1.35,-4.75,.9,.032,.44);
  round(ctx,'#a26669',0,1.55,-6.94,1.45,2.15,.71,.18);
  chandelier(ctx,0,6.2,-1,1.74);
  propMarker(ctx,'유바바의 책상',0,-4.98);
}

function bohRoom(ctx) {
  const {s}=ctx;
  carpet(ctx,0,.4,9.8,9.8,'#9a7857','#eac194');
  round(ctx,'#be9d8f',0,.71,-4.42,7.21,1.42,4.4,.3);
  round(ctx,'#d7b3a5',0,1.56,-4.65,6.5,.39,2.9,.18);
  s.solid(0,-4.42,7.21,4.4,1.79);
  for(const [i,x] of [-5,-3,3,5].entries())s.ball(i%2?'#aa7665':'#b99b82',x,.88,2.3,.57+.11*i,.64,.58);
}

function boiler(ctx) {
  const {s}=ctx;
  const boiler=s.column('#593f3c',0,2.27,-5.38,2.79,4.54);
  boiler.material=surfaceMaterial(ctx,'#7c4d3c',[6,4.54],'brick');
  s.solid(0,-5.38,5.56,5.45,4.5);
  const hatch=s.box('#eb824a',0,1.37,-2.59,2.48,1.31,.093);
  hatch.material=s.paint('#f58845',true);
  s.box('#583f46',0,2.19,-2.55,2.94,.23,.25);
  for(const x of [-5.38,-4.42,4.42,5.38]){
    s.column('#a0765f',x,2.5,-4.15,.21,5);
    s.box('#724f41',x,4.46,-1.1,.41,.37,6.1);
  }
  for(const side of [-1,1])for(const [i,z] of [-1.72,1.12,3.91].entries()){
    const x=side*7.72;
    s.wall('#7e573f',x,2.56,z,1.0,5.11,2.56);
    for(let j=0;j<9;j++) {
      s.box('#bb926b',x-side*.522,.34+j*.505,z,.09,.31,2.25);
    }
    if(i===1)pole(ctx,x-side*.90,z,2.33,'#ff9e65');
  }
  table(ctx,4.9,-.85,1.92,1.31,1.04);
  s.cylinderLight(0,1.9,-2.15,'#f28f54',28,9.1);
  s.particles({color:'#e99c65',count:42,size:.074,opacity:.57,origin:[0,1.11,-2.21],span:[2.14,2.2,.74],speed:.34,up:true});
  for(let i=0;i<13;i++){
    const sprite=new THREE.Group();
    const x=-5.7+(i%5)*.33,z=-3.87+Math.floor(i/5)*.63;
    s.group.add(sprite);
    s.ball('#242128',0,.14,0,.117,.107,.118,sprite);
    for(const side of [-1,1])s.ball('#e5d5c2',side*.041,.165,.09,.027,.027,.026,sprite);
    s.effects.push(t=>sprite.position.set(x+.23*Math.sin(t*1.2+i),.055*Math.sin(t*4+i),z+.13*Math.cos(t*1.47+i)));
  }
  propMarker(ctx,'화로와 약재 서랍',0,-5.38);
}

function service(ctx) {
  const {s,area}=ctx;
  paving(ctx,0,0,4.9,area.depth,'#bf9e7f');
  for(const side of [-1,1]) {
    water(ctx,side*7.48,0,8.93,14.1,'#6a8191');
    for(let i=0;i<6;i++)s.box('#836451',side*2.3,.18+i*.11,-5.5+i*.83,.4,.36+i*.22,.67);
  }
  facade(ctx,'boiler',{color:'#805743',roof:'#485357',width:8.1,height:5.7,levels:1});
  pole(ctx,1.7,5.2,2.4);
}

function spiritStation(ctx, swamp=false) {
  const {s}=ctx;
  const z=-3.9;
  water(ctx,0,-8.95,ctx.area.width-1.2,4.92,swamp?'#828696':'#5f7f92');
  paving(ctx,0,z,ctx.area.width-1.2,2.85,'#625c62');
  for(const off of [-.83,.83])s.box('#afa7a0',0,.11,z+off,ctx.area.width-.6,.048,.074);
  const ties=Array.from({length:31},(_,i)=>[-12.4+i*.81,.052,z]);
  s.repeatBoxes('#806951',[.17,.065,2.85],ties,true);
  for(const x of [-9.5,0,8.8])pole(ctx,x,2.45,2.83,'#ffc78b');
  paving(ctx,0,6.73,13.1,3.28,'#b29a76');
  propMarker(ctx,swamp?'늪의 정류장':'선로와 승강장',0,1.4);
}

function zenibaYard(ctx) {
  const {s}=ctx;
  paving(ctx,0,1,3.67,19.6,'#a99b7e');
  for(const side of [-1,1])for(const z of [-5.6,0,5.6])tree(ctx,side*6.6,z,2.1+.21*Math.abs(z));
  facade(ctx,'cottage',{color:'#9a7d5b',roof:'#665860',width:10.5,height:5.8,levels:1});
  pole(ctx,2.14,1.09,2.83);
  s.glow('#f3d198',-1.65,1.42,-5.36,.17);
}

function cottage(ctx) {
  const {s}=ctx;
  planks(ctx,'#9d805e');
  carpet(ctx,0,1.18,5.9,6.5,'#98675c','#d5ab84');
  table(ctx,0,-1.42,4.2,2.23,1.0);
  for(const x of [-1.3,0,1.3]) {
    round(ctx,'#e0bfaa',x,1.063,-1.26,.46,.19,.46,.09);
  }
  const wheel=s.mesh(new THREE.TorusGeometry(.64,.04,8,28),s.paint(gold),4.2,1.32,-3.65,1,1,1);
  for(let i=0;i<6;i++) {
    const spoke=s.box(darkRed,0,0,0,1.21,.051,.051,wheel);
    spoke.rotation.z=i*Math.PI/6;
  }
  s.effects.push(t=>{wheel.rotation.z=.30*t;});
  cabinet(ctx,-3.65,-5.99,2.75,{rows:4});
  chandelier(ctx,0,4.54,-1.4,1.12);
  propMarker(ctx,'물레와 찻상',4.2,-3.65);
}

const waterTrainDoors=[{x:-5.10,z:-3.90,length:8.8,depth:2.18}];

export const spiritedLayout=layout('tunnel',[
  area('tunnel','붉은 터널',[13,20],[1,4],'spiritRoad',tunnel,{indoor:true,spawn:[0,6.1],camera:[0,3.4,7.3]}),
  area('food','신들의 음식 거리',[26,27],[1,3],'spiritRoad',foodStreet),
  area('sty','돼지우리',[17,16],[0,3],'spiritRoad',pigsty,{indoor:true}),
  area('bridge','목욕탕 앞 붉은 다리',[32,26],[1,2],'spiritNight',redBridge,{cast:{
    haku:[stop(.92,4.5),stop(.92,-4.0,'greet')],
    noface:[stop(-1.67,5.7),stop(-1.67,-.2,'offer')],
  }}),
  area('lobby','아부라야 1층 접수 홀',[21,25],[1,1],'spiritInside',bathLobby,{indoor:true,ceiling:8.4,floorLabel:'1층',cast:{
    frog:[stop(-4.23,-5.16,'write'),stop(-4.23,-7.01,'greet')],
  }}),
  area('baths','2층 약탕',[22,22],[2,1],'spiritInside',bathRoom,{indoor:true,floorLabel:'2층',cast:{
    chihiro:[stop(2.76,4.25,'scrub'),stop(2.76,-3.83,'carry')],
  }}),
  area('quarters','3층 직원 숙소',[16,17],[2,0],'spiritInside',quarters,{indoor:true,floorLabel:'3층',cast:{
    lin:[stop(-2.73,-4.21,'carry'),stop(-2.73,4.55)],
  }}),
  area('office','4층 유바바 집무실',[18,18],[1,0],'spiritInside',yubabaOffice,{indoor:true,ceiling:7.9,floorLabel:'4층',cast:{
    yubaba:[stop(1.3,-6.38,'write'),stop(3.65,-6.38),stop(3.65,-3.50),stop(3.65,-6.38)],
  }}),
  area('boh','보우의 방',[15,16],[0,0],'spiritInside',bohRoom,{indoor:true,floorLabel:'4층'}),
  area('service','목욕탕 뒷길',[25,22],[0,2],'spiritNight',service),
  area('boiler','지하 보일러실',[18,20],[0,1],'spiritBoiler',boiler,{indoor:true,floorLabel:'지하',cast:{
    kamaji:[stop(-1.56,-1.4,'stoke'),stop(.6,-1.4,'lever')],
  }}),
  area('station','물이 차오른 기차역',[27,24],[2,2],'spiritNight',spiritStation,{trainDoors:waterTrainDoors,cast:{
    conductor:[stop(-4.6,.65),stop(4.15,.65,'greet')],
  }}),
  area('swamp','늪 바닥 정류장',[27,24],[3,2],'spiritMarsh',ctx=>spiritStation(ctx,true),{trainDoors:waterTrainDoors}),
  area('yard','제니바의 숲길',[20,22],[4,2],'spiritMarsh',zenibaYard),
  area('cottage','제니바의 오두막',[15,14],[4,1],'spiritInside',cottage,{indoor:true}),
],[
  link(gate('tunnel','N'),gate('food','S'),{style:'gate',width:3.7}),
  link(gate('food','W',4.3),gate('sty','S'),{style:'gate'}),
  link(gate('food','N'),gate('bridge','S'),{width:4.6}),
  link(gate('bridge','N'),gate('lobby','S'),{style:'gate',width:4.5}),
  link(gate('bridge','W',9.87),gate('service','S'),{width:3.2}),
  link(gate('service','N'),gate('boiler','S'),{style:'gate',width:3}),
  link(gate('boiler','N',4.05),gate('lobby','W',-6.45),{mode:'ride',style:'lift',effect:'lift',label:'직원 승강기'}),
  link(gate('lobby','E',3.5),gate('baths','S'),{mode:'ride',style:'lift',effect:'lift',label:'2층과 1층을 잇는 승강기'}),
  link(gate('baths','N'),gate('quarters','S'),{mode:'ride',style:'lift',effect:'lift',label:'직원 숙소 승강기'}),
  link(gate('quarters','N'),gate('office','S'),{mode:'ride',style:'lift',effect:'lift',label:'유바바의 층으로 가는 승강기'}),
  link(gate('office','W',3.35),gate('boh','S'),{style:'gate'}),
  link(gate('bridge','E',9.88),gate('station','S'),{width:3.2}),
  link(gate('station','E',-3.9),gate('swamp','W',-3.9),{style:'rail',mode:'ride',effect:'train',label:'물 위를 달리는 열차'}),
  link(gate('swamp','E',5.1),gate('yard','W',3.28),{width:3.3}),
  link(gate('yard','N'),gate('cottage','S'),{style:'gate',width:3.1}),
]);
