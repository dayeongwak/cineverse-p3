import * as THREE from 'three';
import { finishMaterial } from './film-surfaces.js';

const GREEN='#4f685c';
const GARLAND='#5c705d';
const LIGHTS=['#edb873','#ce755b','#e2d4a2','#a2bfbd'];

function fir(s,x,z,h,snow){
  s.column('#76604e',x,h*.18,z,.104*h,h*.36);
  for(let i=0;i<5;i++){
    const y=h*(.31+i*.15),r=h*(.29-i*.044);
    s.cone(i%2===0?GREEN:'#596e60',x,y,z,r,h*.45);
    if(snow)s.cone('#c2d2d9',x,y+h*.052,z,r*.84,h*.35);
  }
}

function tree(s,x,z,h,snow=false){
  fir(s,x,z,h,snow);
  const bulbs=[];
  for(let i=0;i<24;i++){
    const a=i*2.399;
    const offset=.5+i/24*.45;
    const radius=h*(.287-(offset-.5)*.42);
    const y=h*offset;
    bulbs.push(s.glow(LIGHTS[i%4],x+Math.cos(a)*radius,y,z+Math.sin(a)*radius,.054+h*.013));
  }
  s.mesh(new THREE.OctahedronGeometry(h*.096),s.paint('#ffdc93',true),x,h*1.16,z,.93,1.32,.61);
  s.effects.push(t=>bulbs.forEach((bulb,i)=>bulb.scale.setScalar(.10+.014*Math.sin(t*1.66+i))));
  for(const [dx,dz,color] of [[-.34,.51,'#98545a'],[.53,.31,'#768c81'],[.72,-.31,'#b68759']]){
    const w=.48+Math.abs(dx)*.29;
    s.box(color,x+dx,.16,z+dz,w,.32,w*.92);
    s.box('#ccb080',x+dx,.329,z+dz,w+.016,.027,.059);
    s.box('#ccb080',x+dx,.329,z+dz,.063,.027,w);
  }
}

function garland(s,x,y,z,wide,turn=0){
  const root=new THREE.Group();
  root.position.set(x,y,z);
  root.rotation.y=turn;
  s.group.add(root);
  const cords=[];
  for(let i=0;i<7;i++){
    const dx=wide*(i/6-.5),dy=-Math.sin(Math.PI*i/6)*.31;
    cords.push(new THREE.Vector3(dx,dy,0));
    if(i%2===0)s.glow(LIGHTS[i%4],dx,dy-.078,.048,.074,root);
  }
  const curve=new THREE.CatmullRomCurve3(cords);
  s.mesh(new THREE.TubeGeometry(curve,20,.09,6,false),s.paint(GARLAND),0,0,0,1,1,1,root);
  for(const side of [-1,1]){
    const bow=s.box('#975451',side*wide*.48,.042,.063,.30,.095,.138,root);
    bow.rotation.z=side*.36;
  }
}

export function decorateHogwarts(room){
  const {area,s}=room;
  if(!area.indoor){
    if(area.id!=='lake'&&area.id!=='launch'){
      const floor=room.group.children.find(object=>object.isMesh);
      if(floor)floor.material=finishMaterial('#b3c7cf',[area.width,area.depth],'snow');
    }
    s.particles({color:'#edf6fa',count:Math.round(area.width*area.depth*.166),size:.087,opacity:.75,
      origin:[0,.13,0],span:[area.width+3,10,area.depth+3],speed:.095});
    for(const x of [-1,1])for(let i=0;i<7;i++) {
      const px=x*(area.width*.48+2.0+(i%3)*2.1),pz=-area.depth*.62+i*area.depth*.20;
      fir(s,px,pz,3.2+(i%4)*.72,true);
    }
  }

  if(area.id==='great'){
    for(const side of [-1,1])for(const [i,z] of [-11.8,-7,-2.12,3.12,8.45,11.6].entries())
      tree(s,side*9.62,z,i===0?3.85:2.63+(i%3)*.28);
    for(const side of [-1,1])for(const z of [-8.7,-3.4,2.1,7.4])
      garland(s,side*10.76,3.22,z,3.25,side*Math.PI/2);
    garland(s,0,5.85,-13.53,6.53);
    s.label('크리스마스 대연회장',0,3.4,-12.69,4.55,'#f4d298');
  } else if(area.id==='entry') {
    for(const side of [-1,1])tree(s,side*6.64,-8.66,3.70);
    garland(s,0,3.95,-12.58,5.32);
  } else if(area.id==='platform'||area.id==='kingsCross') {
    const right=area.id==='platform'?14.65:12.25;
    tree(s,right,8.79,2.96);
    for(const x of [-7.65,0,8.65])garland(s,x,4.42,area.depth/2-.24,4.3);
  } else if(area.id==='station'){
    tree(s,10.78,8.63,3.48,true);
    const exit=area.gates.find(g=>g.target==='launch');
    s.label('1학년 · 해그리드와 검은 호수로',exit.x,2.67,exit.z+1.03,5.65,'#f4d29b');
    for(const z of [-9.45,4.1])garland(s,-8.58,3.28,z,3.45);
  } else if(area.id==='launch'){
    for(const [i,z] of [6.66,1.5,-4.67,-8.34].entries()){
      const x=i%2===0?-1.77:1.77;
      s.column('#846d5d',x,.92,z,.061,1.84);
      s.glow('#f4ca92',x,1.72,z,.139);
    }
    s.label('해그리드의 배를 따라가요',0,2.36,-8.68,4.55,'#facf95');
  } else if(area.id==='grounds') {
    for(const side of [-1,1])tree(s,side*7.25,6.66,3.75,true);
  }
}
