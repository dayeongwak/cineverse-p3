import * as THREE from 'three';
import { beam, candle, crystalFacet, softGlow } from './film-props.js';

const jade='#5d897f';
const gilt='#caa76e';
const wine='#98465c';
const leaf=new THREE.SphereGeometry(1,10,6);
const icePalette=['#74bfe9','#9eaff0','#d4d9fb','#8fe5ef'];

function carvedFlower(s,x,y,z,r,parent=s.group){
  s.glow('#d8a76d',x,y,z+.018,r*.115,parent);
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    const petal=s.mesh(leaf,s.paint(i%2?'#8a9d82':'#c7787e'),
      x+Math.cos(angle)*r*.36,y+Math.sin(angle)*r*.36,z,r*.274,r*.117,.029,parent);
    petal.rotation.z=angle;
    petal.castShadow=false;
  }
}

function carvedBand(s,origin,width,yaw){
  const root=new THREE.Group();
  root.position.set(...origin);
  root.rotation.y=yaw;
  s.group.add(root);
  s.box(jade,0,0,0,width,.50,.072,root);
  for(const y of [-.24,.24])s.box(gilt,0,y,.049,width,.035,.029,root);
  for(let x=-width*.5+.34;x<width*.5-.16;x+=.53)carvedFlower(s,x,0,.045,.32,root);
}

function harbour({s}){
  for(const [i,z] of [-10.7,-4.1,2.6,9.4].entries()){
    const x=-8.44,top=5.28-i*.17;
    const ridge=top*1.42+.05;
    beam(s,[x,ridge,z-2.56],[x,ridge,z+2.56],.100,i%2?'#a68163':'#bf8c73');
    for(const side of [-1,1]){
      beam(s,[x,ridge,z+side*2.50],[x,ridge+.49,z+side*2.73],.147,'#795a60');
      beam(s,[x,ridge+.49,z+side*2.73],[x,ridge+.47,z+side*2.96],.124,'#795a60');
    }
  }
  for(const [i,z] of [-10.7,2.6].entries()){
    for(let j=0;j<9;j++){
      const cloth=s.box((i===0?['#b05a69','#e6be98']:['#578a80','#d5bc84'])[j%2],
        4.50+(j-4)*.36,2.186,z+.02,.38,.054,1.60);
      cloth.rotation.x=.14;
      s.ball(j%2?'#d2a87d':(i?'#5b8b81':'#ad6070'),
        4.50+(j-4)*.36,2.04,z+.80,.18,.18,.031);
    }
    for(let k=0;k<9;k++){
      const x=3.65+k%3*.84,zi=z-.37+Math.floor(k/3)*.34;
      s.ball(['#ad6860','#e0a35f','#9d9c64'][k%3],x,1.12,zi,.133,.102,.126);
    }
  }
  for(const z of [-10,-2.5,5.47,11.8]) {
    s.column('#866c5a',7.98,.65,z,.163,1.30);
    s.column('#ba9a77',7.98,1.29,z,.175,.091);
  }
}

function castleFront({s}){
  carvedBand(s,[0,5.28,-13.90],15.9,0);
  for(const side of [-1,1]){
    const x=side*10.3;
    for(let j=0;j<4;j++){
      const height=3.04+j*.97;
      s.box('#b8a68e',x,height,-7.47,.83,.084,.19);
      s.box('#655e69',x,height+.24,-7.40,.48,.51,.071);
    }
    const flag=s.box(side<0?jade:wine,side*4.98,5.97,-12.28,.68,2.10,.043);
    flag.rotation.z=side*.045;
    s.box(gilt,side*4.98,7.03,-12.28,.88,.081,.079);
  }
}

function foyer({s}){
  for(const x of [-7.8,7.8]){
    carvedBand(s,[x,5.76,-8.3],3.2,0);
    for(const z of [-6.71,-1.8,4.1,7.72]){
      s.column('#a1876d',x,1.24,z,.40,.115);
      s.column(gilt,x,6.88,z,.423,.107);
    }
  }
}

function ballroom({s}){
  for(const side of [-1,1])for(const z of [-6.30,-1.1,4.22,9.30]){
    const x=side*10.56;
    for(const sign of [-1,1])for(let j=0;j<5;j++) {
      const folded=s.column(j%2?'#784355':'#9b5467',x-.043*(j%2)*side,4.07,
        z+sign*(1.10+j*.11),.142,5.47);
      folded.scale.x*=.58;
    }
    s.box(gilt,x,3.62,z-1.36,.17,.117,.50);
    s.box(gilt,x,3.62,z+1.36,.17,.117,.50);
    carvedBand(s,[side*10.57,7.15,z],3.8,-side*Math.PI/2);
  }
  for(const z of [-6.30,1.1,7.3]){
    for(const x of [-.78,0,.78])candle(s,x,6.54,z,.206,x+z);
    softGlow(s,'#ffce96',0,6.43,z,4.1,.28);
  }
}

function chapel({s}){
  const glass=['#c66b7d','#e1ac6f','#6d9494','#8d93b6'];
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(.28+i*.50);
    const stone=crystalFacet(s,x,6.57-i*.25,-10.58,.238,.83,.054,glass[i]);
    stone.receiveShadow=false;
  }
  for(const x of [-1.17,-.68,.68,1.17])
    candle(s,x,1.26,-8.27,.22+(1.18-Math.abs(x))*.14,x*3,s.group,true);
  carvedBand(s,[0,1.05,-7.40],3.21,0);
}

function shop({s}){
  softGlow(s,'#ff9e56',-5.92,1.04,-.08,2.42,.44);
  for(let i=0;i<7;i++){
    const ember=s.glow(i%2?'#ffc171':'#ed815b',-6.14+i*.07,1+(i%3)*.092,-.098,.052);
    s.effects.push(t=>ember.scale.y=.052*(1+.28*Math.sin(t*5.6+i)));
  }
  for(let i=0;i<6;i++) {
    const log=s.column(i%2?'#806148':'#896449',-6.16+i%2*.28,.14+i*.10,-2.07,.117,.65);
    log.rotation.x=Math.PI/2;
  }
}

function mountain({s}){
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=side*(8.6+i*2.51),z=-22.74-i*.72,h=5.82+(i%4)*2.31;
    const shard=crystalFacet(s,x,h*.51,z,1.63+i%2*.46,h,1.46,icePalette[i%4]);
    shard.rotation.z=side*.15;
    beam(s,[x,h*.39,z+1.25],[x+side*.62,h*.92,z+.34],.039,'#d3ecf7');
  }
  softGlow(s,'#b3e9ff',0,11,-23,19,.30);
  s.cylinderLight(0,5.09,-12.78,'#8cd7f4',14.0,12.2);
}

function iceRim(s,x,y,z,yaw){
  const root=new THREE.Group();
  root.position.set(x,y,z);
  root.rotation.y=yaw;
  s.group.add(root);
  for(const sign of [-1,1]){
    const piece=crystalFacet(s,sign*.32,0,.067,.31,2.92,.182,sign<0?'#9fe6f4':'#abaff2',root);
    piece.rotation.z=sign*.18;
    beam(s,[sign*.11,-2.40,.22],[sign*.735,1.91,.23],.036,'#ddf5ff',root);
  }
  const top=crystalFacet(s,0,2.3,.16,.23,.61,.14,'#e0eafb',root);
  top.renderOrder=1;
}

function iceHall({s}){
  for(const side of [-1,1])for(const [i,z] of [-10.2,-5.11,0,5.14,10.1].entries()){
    iceRim(s,side*11.30,4.49,z,-side*Math.PI/2);
    const opal=crystalFacet(s,side*9.32,6.91,z,.77,1.11,.78,icePalette[(i+Number(side>0))%4]);
    opal.rotation.y=z;
    const base=crystalFacet(s,side*9.32,.57,z,.92,.64,.92,'#a8d4f0');
    base.rotation.y=z;
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);
    const root=[dx*.44,8.09,.74+dz*.44],point=[dx*2.72,8.18,.74+dz*2.72];
    beam(s,root,point,.095,'#b9e5f9');
    for(const side of [-1,1]){
      const b=a+side*.30;
      beam(s,[dx*1.39,8.13,.74+dz*1.39],[Math.cos(b)*2.29,8.36,.74+Math.sin(b)*2.29],.061,'#cde4fd');
    }
    const prism=crystalFacet(s,point[0],7.58,point[2],.172,.64,.18,icePalette[i%4]);
    prism.rotation.y=a;
    softGlow(s,'#b1eaff',point[0],7.65,point[2],1.88,.38);
  }
  const centre=crystalFacet(s,0,7.40,.74,.43,1.07,.43,'#c9e9ff');
  s.effects.push(t=>centre.rotation.y=t*.23);
  for(const side of [-1,1]) {
    s.cylinderLight(side*7.5,3.6,-5.1,side<0?'#7bd9ff':'#aa9af7',14.8,12.2);
    softGlow(s,side<0?'#92ddff':'#c8c8ff',side*8.86,5.51,-5.11,5.1,.48);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,b=a+Math.PI/3;
    for(const r of [3.37,4.78])beam(s,[Math.sin(a)*r,.054,1.16+Math.cos(a)*r],
      [Math.sin(b)*r,.054,1.16+Math.cos(b)*r],.037,'#b6e0f3');
  }
  s.cylinderLight(0,6.89,1.19,'#bbe5fa',20.8,12.1);
  s.particles({color:'#d8f1ff',count:46,size:.058,opacity:.78,
    origin:[0,2.4,0],span:[21,6.8,21],speed:.046});
}

function balcony({s}){
  for(const x of [-6.2,6.2])for(const z of [-5.88,0,5.88])
    crystalFacet(s,x,5.71,z,.60,.78,.60,'#afd3ee');
  for(const x of [-4.0,-2.0,2.0,4.0])
    crystalFacet(s,x,.53,-7.05,.48,.37,.10,'#d4eef9');
}

export const frozenArt={market:harbour,court:castleFront,foyer,ballroom,chapel,shop,mountain,iceHall,balcony};
