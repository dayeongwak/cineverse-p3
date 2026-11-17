import * as THREE from 'three';
import { beam,softGlow } from './film-props.js';
import { finishMaterial } from './film-surfaces.js';

const COLORS=['#ffc457','#73b7ed','#db736d','#afd265','#b395e1'];
const ORB=new THREE.SphereGeometry(1,14,10);

function orb(s,x,y,z,r,i,parent=s.group){
  const color=COLORS[i%COLORS.length];
  const material=new THREE.MeshPhysicalMaterial({
    color,roughness:.17,metalness:.08,clearcoat:.93,clearcoatRoughness:.11,
    emissive:color,emissiveIntensity:.54,
  });
  const mesh=s.mesh(ORB,material,x,y,z,r,r,r,parent);
  mesh.castShadow=false;
  return mesh;
}

function headquarters({s}){
  for(const side of [-1,1]){
    const x=side*7.99;
    const jamb=s.column('#eed1e9',x,4.85,-10.61,.155,7.89);
    jamb.material=finishMaterial('#dec8e8',[1,7.9],'lacquer');
    const strip=s.box('#eebcdd',x-side*.19,4.79,-10.66,.033,7.59,.042);
    strip.material=s.paint('#edb4e0',true);
    for(const y of [1.82,4.53,7.27]){
      const round=s.mesh(new THREE.TorusGeometry(.81,.059,6,26),s.paint('#bd9acb'),side*10.52,y,-8.86,1,1,1);
      round.castShadow=false;
      for(let j=0;j<3;j++)orb(s,side*10.52+(j-1)*.27,y,-8.77,.113+j*.038,j+Math.round(y));
    }
  }
  const ornaments=[];
  for(let i=0;i<18;i++){
    const a=Math.PI*.17+1.67*Math.PI*i/17;
    const x=Math.cos(a)*5.7,z=-2.02+Math.sin(a)*3.43;
    const spot=s.box('#e7bae0',x,.076,z,.11,.018,.34);
    spot.rotation.y=-a;
    spot.material=s.paint(i%6===0?'#ffd197':'#d7b2e4',true);
    spot.castShadow=false;
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*.72;
    const hub=orb(s,x,1.39,-2.61,.185,i);
    ornaments.push(hub);
    s.column('#a888c5',x,1.239,-2.60,.25,.08);
  }
  for(const side of [-1,1]){
    const rim=s.mesh(new THREE.TorusGeometry(6.71,.044,8,64,Math.PI*.79),s.paint(side<0?'#dab2d8':'#e8b6d8',true),
      0,.077,0,1,.69,1);
    rim.rotation.set(-Math.PI/2,0,side<0?.42:Math.PI+.42);
    rim.castShadow=false;
  }
  s.effects.push(t=>{
    for(const [i,body] of ornaments.entries()){
      body.position.y=1.39+.048*Math.sin(t*2.1+i*.83);
      body.material.emissiveIntensity=.44+.18*Math.sin(t*1.42+i*1.3);
    }
  });
  s.cylinderLight(-5.7,3.51,-5.41,'#d5abf5',19.8,10.5);
  s.cylinderLight(5.8,3.92,-5.43,'#f7cabb',14.2,11.5);
  softGlow(s,'#edc5e9',0,1.23,-2.39,2.05,.42);
}

function longterm({s,area}){
  const width=area.width*.46;
  const floorColors=['#d1a0cd','#d0b980','#9fbee6'];
  for(const [row,x] of [-width,-width+3.5,width-3.5,width].entries()){
    for(let i=0;i<7;i++){
      const z=-area.depth*.39+i*area.depth*.13;
      const y=5.64+(i%4)*.48;
      s.column('#aa91ba',x,2.38,z,.202,4.72);
      s.box('#bd9cc9',x,y-.24,z,1.24,.13,1.12);
      orb(s,x,y,z,.37+(i%3)*.07,row+i);
      if(i%3===0)softGlow(s,floorColors[(i+row)%3],x,y,z,2.14,.27);
      for(const side of [-1,1]){
        const pipe=s.box('#cfb6d5',x+side*.59,y-.76,z,.086,.96,.11);
        pipe.rotation.z=side*.135;
      }
    }
  }
  for(const x of [-2.48,2.48]){
    const accent=s.box('#e1a9c9',x,.047,0,.08,.025,area.depth*.70);
    accent.material=s.paint('#dfb4db',true);
  }
}

function marquee({s}){
  const x0=5.27;
  for(const x of [-x0,x0]){
    s.box('#846080',x,2.66,-9.34,.22,5.21,.17);
    for(let i=0;i<10;i++)s.glow('#ffce8c',x,.46+i*.49,-9.20,.071);
  }
  s.box('#916a90',0,5.28,-9.33,10.76,.18,.31);
  for(let i=0;i<25;i++){
    const x=(i-12)*.41;
    s.glow('#f8c687',x,5.29,-9.15,.063);
  }
  for(const side of [-1,1]){
    for(let i=0;i<11;i++){
      const hem=s.box(i%2?'#a2699f':'#895480',side*(4.56-i*.141),2.70,-9.17,.162,4.00-(i%5)*.14,.15);
      hem.rotation.y=side*.13;
    }
    beam(s,[side*5.47,5.69,-7.9],[side*5.47,5.69,1.97],.071,'#777085');
    for(const z of [-7.49,-4.12,-.75,1.75]){
      const lamp=s.column('#655d73',side*5.48,5.29,z,.124,.38);
      lamp.rotation.z=side*.46;
      s.glow('#ffeabf',side*5.44,5.08,z,.109);
      softGlow(s,'#f8ca92',side*5.38,4.99,z,.96,.27);
    }
  }
  s.cylinderLight(-4.3,4.52,-5.33,'#fbd194',24.6,10.5);
  s.cylinderLight(4.1,4.09,-6.16,'#d8adea',21,9.3);
  for(const [i,x] of [-5.2,-3.27,3.17,5.09].entries()){
    const tile=s.box('#dbacc9',x,.041,-5.10,.58,.017,.19);
    tile.rotation.y=(i%2?-.26:.26);
  }
}

function islands({s,area}){
  for(const [i,[x,z]] of [[-11,-8],[11,-8],[-12,1],[11,1],[0,-8.3]].entries()){
    const turn=s.mesh(new THREE.TorusGeometry(3.36,.049,6,40),s.paint(COLORS[i],true),x,.194,z,1,1,1);
    turn.rotation.x=Math.PI/2;
    turn.castShadow=false;
    for(let j=0;j<6;j++){
      const a=.52+j*Math.PI/3;
      orb(s,x+Math.cos(a)*3.03,.30,z+Math.sin(a)*3.03,.118,i);
    }
  }
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=side*(area.width*.55+2.7+i*2.35),z=-13.1+(i*5.31)%24;
    s.ball('#afa1cf',x,-3.31+(i%4)*.38,z,4.9,1.03,2.01);
    const color=COLORS[i%5];
    s.cone(color,x,1.46+(i%3)*.91,z,1.43,3.8+(i%3)*.76);
    orb(s,x,3.41+(i%3)*1.2,z,.55,i);
  }
}

function imagination({s,area}){
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=side*(area.width*.5+1.35+(i%3)*2.23),z=-11.04+i*2.82;
    s.column('#b79ac7',x,1.72+(i%4)*.54,z,.069,4.5);
    orb(s,x,3.59+(i%4)*1.08,z,.71+(i%3)*.31,i);
    if(i%2===0)softGlow(s,COLORS[i%5],x,3.59+(i%4)*1.08,z,3,.25);
  }
}

export const emotionArt={headquarters,longterm,dream:marquee,islands,imagination};
