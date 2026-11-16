import * as THREE from 'three';
import { beam,bottle,candle,softGlow } from './film-props.js';
import { finishMaterial } from './film-surfaces.js';

const iron='#4c5159';
const flax='#e0bd83';

function clock(s,x,y,z){
  const frame=s.column('#5e5051',x,y,z,.69,.18);
  frame.rotation.x=Math.PI*.5;
  const dial=s.column('#e6d7b8',x,y,z+.105,.58,.05);
  dial.rotation.x=Math.PI*.5;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const tick=s.box('#544951',x+Math.sin(a)*.48,y+Math.cos(a)*.48,z+.14,.025,.085,.023);
    tick.rotation.z=-a;
  }
  beam(s,[x,y,z+.158],[x-.25,y+.14,z+.158],.043,'#52474c');
  beam(s,[x,y,z+.168],[x+.19,y+.36,z+.168],.03,'#52474c');
}

function steamEngine({s}){
  const z=-5.2;
  const quarterTurn=Math.PI/2;
  const smokebox=s.column('#4f4547',-9.55,1.67,z,1.075,.24);
  smokebox.rotation.z=quarterTurn;
  const plate=s.column('#b28755',-9.68,1.72,z,.47,.055);
  plate.rotation.z=quarterTurn;
  s.box('#9c4143',-9.56,.66,z,.18,.28,2.29);
  for(const side of [-1,1]){
    s.ball('#423a40',-9.69,.66,z+side*.81,.138,.183,.183);
    for(const x of [-8.72,-7.43,-6.13]){
      const wheel=s.column('#473e44',x,.54,z+side*.97,.53,.169);
      wheel.rotation.x=quarterTurn;
      const rim=s.mesh(new THREE.TorusGeometry(.43,.039,6,22),s.paint('#b07d62'),
        x,.54,z+side*1.07,1,1,1);
      rim.castShadow=false;
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        beam(s,[x,.54,z+side*1.09],[x+Math.cos(a)*.43,.54+Math.sin(a)*.43,z+side*1.09],.029,'#8c6554');
      }
    }
    beam(s,[-8.72,.60,z+side*1.14],[-6.13,.47,z+side*1.14],.059,'#af9480');
  }
  for(const x of [-8.97,-7.41,-5.93]){
    const band=s.mesh(new THREE.TorusGeometry(1.123,.034,8,30),s.paint('#bc8959'),
      x,1.66,z,1,1,1);
    band.rotation.y=quarterTurn;
    band.castShadow=false;
  }
  s.glow('#ffd9a7',-9.67,2.68,z,.17);
  softGlow(s,'#ffbe79',-9.75,2.68,z,1.48,.46);
}

function platform({s,area}){
  const rx=area.width*.45;
  const arch=new THREE.TorusGeometry(1,.013,6,32,Math.PI);
  const roofMarks=[];
  for(const [n,z] of [-10.75,-6.27,-1.79,2.69,7.17,11.65].entries()){
    s.mesh(arch,s.paint(iron),0,3.95,z,rx,4.17,2.0).castShadow=false;
    for(const side of [-1,1]){
      const x=side*rx;
      s.box(iron,x,3.46,z,.16,6.92,.18);
      s.box('#9b784f',x,3.45,z,.29,.11,.23);
      beam(s,[x,5.22,z],[x-side*1.72,7.01,z],.079,iron);
      const warm=s.glow('#ffdbab',side*8.50,6.88,z,.131);
      warm.scale.y=.21;
      if(n%2===0)softGlow(s,'#ffcf94',side*8.50,6.85,z,2.23,.29);
    }
    roofMarks.push([0,7.89,z]);
  }
  for(const x of [-10.55,-6.88,-3.58,0,3.58,6.88,10.55]){
    const y=3.95+Math.sqrt(1-(x/rx)**2)*4.17;
    s.box(iron,x,y-.02,0,.105,.14,area.depth-.35).castShadow=false;
    const sky=s.box('#a8bfd0',x+.27,y+.09,0,.43,.032,area.depth-.39);
    sky.material=s.paint('#a9b9c5',true);
    sky.castShadow=false;
  }
  s.repeatBoxes('#8e7968',[.46,.09,.37],roofMarks,true);
  clock(s,0,5.35,-area.depth*.5+.29);
  if(area.id==='platform'){
    steamEngine({s});
    for(const x of [-12.25,2.32,12.3]){
      s.box('#4b484b',x,4.54,2.22,1.57,.09,.27);
      s.column(iron,x,5.11,2.22,.026,1.15);
      s.label('9¾',x,4.19,2.25,1.49,'#efd9a7');
    }
    s.cylinderLight(-3.8,4.56,1.95,'#ffdbb1',17,12);
  }
  s.cylinderLight(7.2,6.97,5.5,'#bacee4',33,18);
}

function banner(s,x,y,z,color,trim){
  const cloth=new THREE.Shape().moveTo(-.69,1.26).lineTo(.69,1.26)
    .lineTo(.69,-1.05).lineTo(0,-1.42).lineTo(-.69,-1.05).closePath();
  s.mesh(new THREE.ShapeGeometry(cloth),new THREE.MeshStandardMaterial({
    color,side:THREE.DoubleSide,roughness:.87,
  }),x,y,z,1,1,1);
  s.box(trim,x,y+1.36,z,1.70,.078,.105);
  for(const side of [-1,1])s.box(trim,x+side*.542,y+.13,z+.019,.027,2.22,.038);
  const emblem=s.mesh(new THREE.OctahedronGeometry(.275,0),s.paint(trim),x,y+.10,z+.036,.86,1.20,.12);
  emblem.castShadow=false;
  return emblem;
}

function greatHall({s}){
  for(const z of [-11.74,-7.38,-3.04,1.31,5.65,10.0]){
    for(const side of [-1,1]){
      beam(s,[side*10.52,6.88,z],[side*7.48,9.32,z],.19,'#665751');
      beam(s,[side*10.45,7.74,z],[0,10.31,z],.23,'#51484b');
      beam(s,[side*8.53,8.98,z],[side*5.43,8.98,z],.15,'#5e5051');
    }
  }
  for(const [i,x] of [-7.1,-3.55,3.55,7.1].entries()){
    const colors=['#85404a','#2f6758','#546994','#9e7938'];
    banner(s,x,4.66,-13.26,colors[i],'#d1ae6e');
    for(const z of [-5.65,-2.61,.44,3.51,6.48]){
      const goblet=s.column('#b3a090',x-.31,1.06,z,.062,.19);
      goblet.material=new THREE.MeshStandardMaterial({color:'#a7a0a2',metalness:.60,roughness:.28});
      s.column('#aa9890',x-.31,.96,z,.080,.040);
      s.column('#796657',x+.06,.941,z,.19,.052);
      s.ball(i%2?'#a87351':'#997157',x+.06,1.035,z,.163,.105,.126);
    }
    candle(s,x,1.12,-10.03,.31,2.8*i);
  }
  for(const [i,z] of [-7.18,-1.11,5.16,9.35].entries()){
    const c=i%2?-1:1;
    softGlow(s,'#ffc685',c*1.94,5.24,z,1.6,.29);
  }
  s.cylinderLight(-4,3.31,-9.21,'#ffac66',21,12);
  s.cylinderLight(3.65,4.24,3.75,'#ffc18a',21,13);
  s.cylinderLight(8.90,5.2,-4.4,'#a9c8ed',19,14);
}

function shops({s}){
  const labels=['OLLIVANDERS','FLOURISH & BLOTTS','APOTHECARY','GRINGOTTS'];
  for(const [i,[x,z]] of [[-6.45,-5.71],[6.52,2.73],[-6.61,5.85],[7.26,-5.95]].entries()){
    const side=Math.sign(x);
    s.box('#47363d',x,3.41,z,.27,1.26,2.86);
    s.box('#b79872',x-side*.14,3.41,z,.049,.94,2.61);
    s.label(labels[i],x-side*.34,3.42,z,2.35,'#f3d39a');
    for(const k of [-.72,0,.72]){
      const ledge=s.box('#80575a',x-side*.28,1.83,z+k,.34,1.58,.49);
      ledge.material=s.paint('#8f6260');
      s.box('#dbad78',x-side*.49,1.91,z+k,.038,1.36,.37).material=s.paint('#b38660',true);
    }
    s.glow('#e8ae70',x-side*.55,2.64,z+.95,.135);
    softGlow(s,'#f6ab69',x-side*.60,2.68,z+.95,1.78,.48);
    if(i%2===0)s.cylinderLight(x-side*.73,3.05,z,'#f4b37b',17,7.8);
  }
  clock(s,0,5.45,-12.7);
}

function wandShelves({s}){
  for(const [i,x] of [-3.51,-2.27,-1.03,.19,1.42,2.67,3.89].entries()){
    for(let stack=0;stack<4;stack++){
      const surface=s.box(['#7b4e49','#725c58','#807052','#8d5c56'][i%4],
        x+.052*stack,1.45+stack*.12,-4.92,.94-stack*.055,.111,.36);
      surface.rotation.y=(stack-1.5)*.085;
      s.box('#c0a981',x+.052*stack,1.45+stack*.12,-4.735,.16,.055,.022);
    }
  }
  candle(s,3.08,1.04,-2.61,.28,1.65,s.group,true);
  s.cylinderLight(1.08,3.12,-3.0,'#f4b879',16,8.4);
}

function stoneLake({s,area}){
  const limit=area.depth*.5;
  const rock=new THREE.DodecahedronGeometry(1,0);
  for(const side of [-1,1])for(let i=0;i<12;i++){
    const x=side*(8.1+(i%6)*4.43),z=-limit-7.5-(i%4)*2.46;
    const r=s.mesh(rock,s.paint(i%2?'#536275':'#677480'),x,1.6+i%4,z,4.6,5.0+i%3,5.3);
    r.rotation.y=i*.76;
  }
  const towerColors=['#7e746f','#6e696f','#8c8076'];
  for(const [i,x] of [-12.9,-8.1,-3.15,3.57,8.46,13.63].entries()){
    const z=-limit-13.12+(i%3)*1.92;
    const h=9.4+(i*5)%8;
    const body=s.column(towerColors[i%3],x,h*.50,z,1.15+(i%3)*.25,h);
    body.material=finishMaterial(towerColors[i%3],[5.5,h],'stone');
    s.cone('#48516b',x,h+1.49,z,1.43+(i%3)*.25,3.71);
    for(const y of [3.18,5.42,7.85])s.box('#e8af6f',x,y,z+1.28,.138,.51,.096).material=s.paint('#e4a965',true);
  }
  const moon=s.ball('#c4d4eb',-17.31,23.7,-55,2.15);
  moon.material=s.paint('#ceddf3',true);
  moon.castShadow=false;
  softGlow(s,'#a3bfe6',-17.31,23.7,-54.8,7.55,.23);
}

function potions({s}){
  for(const [i,[x,z]] of [[-4.75,-5.05],[-5.08,-5.64],[-4.83,.04],[5.12,.29],[5.67,-5.68],[5.08,5.85]].entries()){
    bottle(s,x,1.22,z,.31+(i%3)*.095,['#708c79','#b38d62','#94729d'][i%3]);
  }
  s.cylinderLight(-4.95,2.54,-4.88,'#c7cb8f',15,7.44);
}

export const wizardArt={
  platform,kingsCross:platform,station:steamEngine,great:greatHall,alley:shops,wands:wandShelves,lake:stoneLake,dungeon:potions,
};
