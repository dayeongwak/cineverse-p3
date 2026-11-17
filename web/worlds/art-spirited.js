import * as THREE from 'three';
import { beam,bottle,lantern,softGlow } from './film-props.js';
import { finishMaterial } from './film-surfaces.js';

const cinnabar='#974638';
const dark='#633b38';
const jade='#4d756e';
const brass='#c79b67';

function tiledEaves(s,x,y,z,w,d,rise) {
  const vertices=[],uv=[],faces=[];
  const rows=12,columns=18;
  for(let iz=0;iz<=rows;iz++){
    const v=iz/rows,depth=v*2-1;
    for(let ix=0;ix<=columns;ix++){
      const u=ix/columns,side=u*2-1;
      vertices.push(x+side*w*.5,y+rise*(1-Math.abs(depth)**.73)+.33*side**6+.14*depth**6,z+depth*d*.5);
      uv.push(u,1-v);
      const j=iz*(columns+1)+ix;
      if(ix<columns&&iz<rows)faces.push(j,j+columns+1,j+1,j+1,j+columns+1,j+columns+2);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const ceramic=finishMaterial(jade,[w,d],'ceramic');
  ceramic.side=THREE.DoubleSide;
  s.mesh(geometry,ceramic,0,0,0,1,1,1);
  s.box('#547b70',x,y+rise+.11,z,w*.986,.182,.30);
  for(const side of [-1,1]){
    for(let j=0;j<12;j++){
      const from=x+(j/12-.5)*w,to=x+((j+1)/12-.5)*w;
      const left=y+.14+.33*((from-x)/(w*.5))**6;
      const right=y+.14+.33*((to-x)/(w*.5))**6;
      beam(s,[from,left,z+side*d*.5],[to,right,z+side*d*.5],.099,'#36554e');
    }
  }
}

function bathFacade({s,area}){
  const threshold=area.gates.find(gate=>gate.target==='lobby');
  const z=threshold.z-.57;
  const tower='#a65845';
  const entryDepth=threshold.z-4.28;
  const wall=s.box('#875747',0,2.30,entryDepth,threshold.width+.32,4.6,.17);
  wall.material=finishMaterial('#aa6d51',[threshold.width,4.6],'lacquer');
  s.box('#81624c',0,.01,threshold.z-2.17,threshold.width,.04,4.3);
  for(const side of [-1,1]) {
    s.box('#743e37',side*(threshold.width*.5-.09),2.24,threshold.z-2.07,.19,4.48,4.39);
    lantern(s,side*1.32,2.79,entryDepth+.36,.54,{paper:'#ffb974',frame:dark,light:13});
  }
  s.glow('#da9b63',0,3.89,entryDepth+.31,.17);
  s.box('#c99762',0,1.14,entryDepth+.16,2.29,.10,.18);
  s.box(tower,0,11.24,z-1.14,13.42,3.39,3.46);
  s.box('#e2ad78',0,10.49,z+.61,13.41,.13,.18);
  s.box(cinnabar,0,14.42,z-1.47,7.75,2.53,3.75);
  s.box('#ca8d5e',0,13.38,z+.44,7.61,.16,.19);
  for(const [base,width,offset] of [[9.78,21.2,0],[12.66,15.48,-.8],[15.62,9.92,-1.44]])
    tiledEaves(s,0,base,z+offset,width,4.87,1.53);
  for(const [row,y] of [10.92,14.35].entries()){
    const width=row===0?5:3;
    for(let i=-width;i<=width;i++){
      const x=i*1.14;
      s.box(dark,x,y,z+.616,.86,1.17,.09);
      const glass=s.box('#e7b27b',x,y,z+.669,.70,1.03,.055);
      glass.material=s.paint(i%3===0?'#edbd87':'#c9855c',true);
      s.box(dark,x,y,z+.72,.058,1.027,.042);
      s.box(dark,x,y,z+.72,.70,.058,.041);
    }
  }
  for(const side of [-1,1]){
    for(const [i,zz] of [-6.4,-3.82,-1.2,1.48,4.11,6.68].entries()){
      s.column(cinnabar,side*2.52,1.17,zz,.151,1.75);
      lantern(s,side*2.51,2.09,zz,.57,{
        frame:'#863c39',paper:i%3===0?'#f2ab6e':'#e77753',light:i===2?21:0,
      });
    }
    for(let i=0;i<16;i++){
      const zz=-10.7+i*1.07;
      const size=.32+(i%3)*.09;
      s.box('#bf825f',side*(3.61+(i%4)*.18),.035,zz,size,.006,.075).material=s.paint('#a56959',true);
    }
  }
  lantern(s,-2.50,4.38,threshold.z+1.04,1.07,{paper:'#ffc184',frame:dark,light:23});
  lantern(s,2.50,4.38,threshold.z+1.04,1.07,{paper:'#ffc184',frame:dark,light:23});
}

function screen(s,x,y,z,w,h,yaw){
  const root=new THREE.Group();
  root.position.set(x,y,z);
  root.rotation.y=yaw;
  s.group.add(root);
  const sheet=s.box('#edc695',0,0,0,w,h,.062,root);
  sheet.material=s.paint('#d7a67f',true);
  for(let i=0;i<=8;i++)s.box(dark,(i/8-.5)*w,0,.048,.043,h,.043,root);
  for(let i=0;i<=5;i++)s.box(dark,0,(i/5-.5)*h,.048,w,.045,.041,root);
  for(const side of [-1,1]){
    s.box(brass,side*w*.50,0,.059,.099,h+.14,.15,root);
    s.box(brass,0,side*h*.50,.059,w+.21,.089,.16,root);
  }
}

function bathLobby({s}){
  for(const side of [-1,1]){
    for(const [i,z] of [-9.3,-4.42,.46,5.34,10.02].entries()){
      const x=side*6.18;
      s.box('#b36f57',x,6.91,z,.88,.31,.88);
      s.box('#bd8a61',x,6.74,z,.97,.115,1.40);
      s.box('#682f34',x,6.36,z,.31,.19,4.05);
      lantern(s,side*5.44,4.68,z,.73,{paper:'#f1ab70',frame:'#763e3b',light:i===1?18:0});
    }
    for(const z of [-7.7,-2.63,2.67,7.93])screen(s,side*9.91,5.27,z,2.58,2.41,-side*Math.PI/2);
    s.box('#8c4b3f',side*5.82,3.75,0,.17,.14,22.4);
  }
  const ledger=s.box('#dcc392',-4.14,1.16,-4.18,.65,.072,.40);
  ledger.rotation.y=-.15;
  for(const x of [-4.55,-3.88,-3.62])bottle(s,x,1.12,-4.35,.26,'#687d68');
}

function baths({s}){
  for(const side of [-1,1])for(const z of [-4.4,4]){
    const x=side*7.17;
    for(let i=0;i<6;i++){
      const trim=s.box(brass,x+(i-2.5)*.52,.84,z+2.05,.40,.078,.15);
      trim.material=finishMaterial('#bf9767',[.6,.3],'lacquer');
    }
    for(let i=0;i<3;i++){
      s.box(['#e6d3ac','#d2a282','#e9d7b6'][i],side*5.7,.98+i*.082,z+.97,.57,.077,.47);
    }
    softGlow(s,'#ecc8a8',side*6.55,1.38,z+.24,3.10,.38);
    screen(s,side*10.42,3.40,z,3.77,3.32,-side*Math.PI/2);
  }
  lantern(s,0,4.35,-1.4,.78,{paper:'#f9d4a7',frame:'#9a634c',light:23});
}

function foodStreet({s}){
  const colors=['#94473f','#806c59','#a86951'];
  for(const side of [-1,1])for(const [id,z] of [-8,0,8].entries()){
    const x=side*4.63;
    s.box(colors[id],x,2.79,z,2.30,.19,3.95);
    for(let i=0;i<9;i++){
      const dz=(i-4)*.429;
      const fringe=s.box(i%2?'#ba8b64':'#ae6951',side*3.54,2.57,z+dz,.091,.39,.41);
      fringe.rotation.z=side*.09;
    }
    for(let i=0;i<3;i++){
      const dz=(i-1)*.70;
      s.column('#86695e',x-side*.44,1.17,z+dz,.19,.099);
      s.column(i%2?'#ccb296':'#b99c80',x-side*.44,1.22,z+dz,.17,.074);
      s.ball(i%2?'#a95c48':'#d6ab73',x-side*.44,1.292,z+dz,.108,.064,.122);
    }
    lantern(s,side*3.65,2.24,z-1.47,.54,{paper:'#e3a477',frame:dark,light:id===1?12:0});
  }
}

function boilerRoom({s}){
  const copper='#9a684c';
  const furnace=s.mesh(new THREE.TorusGeometry(1.02,.12,8,24),s.paint(copper),0,1.58,-2.465,1.42,.81,1);
  furnace.castShadow=false;
  for(let i=0;i<11;i++){
    const a=i/11*Math.PI*2;
    s.ball('#c8a076',Math.cos(a)*1.37,1.58+Math.sin(a)*.83,-2.35,.069);
  }
  for(const side of [-1,1]){
    for(const y of [1.39,2.41,3.45,4.47])s.column(copper,side*5.38,y,-4.15,.282,.143);
    for(const z of [-1.72,1.12,3.91])for(let row=0;row<9;row++){
      const y=.39+row*.505;
      const x=side*7.11;
      s.box('#614840',x,y,z,.109,.072,.175);
      s.box('#cfab7e',x-side*.064,y,z+.23,.032,.086,.162);
    }
  }
  softGlow(s,'#ff8c55',0,1.51,-2.29,4.85,.57);
  bottle(s,4.61,1.05,-1.03,.39,'#778371');
  bottle(s,5.03,1.05,-1.06,.35,'#8c664b');
}

function office({s}){
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const x=side*(2.19+i*.204);
      s.box(i%2?'#874658':'#79394f',x,4.02,-8.31,.24,6.46,.15+.14*Math.sin(i*.98));
    }
    s.box('#d2a56e',side*3.17,1.77,-8.03,1.96,.084,.18);
    lantern(s,side*4.02,5.71,-7.41,.70,{paper:'#eec089',frame:dark,light:22});
    bottle(s,side*6.12,.04,-6.02,1.66,side<0?'#b8875d':'#73857b');
  }
  for(const x of [-.78,-.49,.81,1.12])
    s.box('#a47b57',x,1.332,-4.70,.23,.092,.38);
}

function cottage({s}){
  for(const side of [-1,1]){
    for(let i=0;i<4;i++)s.box('#876c5f',side*6.44,4.45,-5.21+i*2.78,1.73,.18,.28);
    lantern(s,side*3.94,3.52,-3.48,.59,{paper:'#f1c598',frame:dark,light:side<0?16:0});
  }
  for(const x of [-1.28,0,1.32])s.column('#c6a899',x,1.19,-1.25,.11,.16);
  s.ball('#a98672',.56,1.21,-1.13,.181,.223,.161);
  s.column('#6b574e',.54,1.44,-1.13,.058,.082);
}

export const spiritArt={
  bridge:bathFacade,lobby:bathLobby,baths,food:foodStreet,boiler:boilerRoom,office,cottage,
};
