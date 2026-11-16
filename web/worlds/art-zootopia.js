import * as THREE from 'three';
import { beam,softGlow } from './film-props.js';
import { finishMaterial } from './film-surfaces.js';

const antGold='#c6a875';
const green='#6e9386';
const palettes={
  city:['#3496a9','#85b7be','#e5ae71','#59b9af','#c06c60'],
  snow:['#95c6eb','#8298c6','#ece6f9','#6da7be','#a6c1ef'],
  oasis:['#d9985e','#c3794f','#efc281','#f2ac74','#56a5a2'],
};

function skyline({s,area},kind='city'){
  const colors=palettes[kind];
  const fences=[];
  for(const side of [-1,1])for(let i=0;i<12;i++){
    const near=area.width*.51+3+i%4*5.1;
    const x=side*near,z=-area.depth*.73-4.5+(i*7.3)%39;
    const w=4.76+i%5*.83,h=6.5+(i*5.9)%18.2;
    const facade=s.box(colors[i%5],x,h*.5-.66,z,w,h,4.14+(i%4)*1.3);
    facade.castShadow=false;
    s.box(colors[(i+2)%5],x,h-.01,z,w*.81,1.12,3.94).castShadow=false;
    if(i%4===0){
      for(const tip of [-1,1]){
        const crenel=s.box(colors[(i+3)%5],x+tip*w*.29,h+1.31,z,.73,3.51,.89);
        crenel.rotation.z=tip*.087;
        crenel.castShadow=false;
      }
    }
    const front=z+2.14+(i%4)*.65;
    for(let row=1;row<Math.floor(h/1.7);row++)
      for(let k=-1;k<=1;k++)fences.push([x+k*w*.25,row*1.56,front]);
  }
  s.repeatBoxes(kind==='oasis'?'#dfccaa':'#c7d7d7',[.63,.17,.036],fences,true);
}

function palm(s,x,z) {
  const trunk=s.mesh(new THREE.CylinderGeometry(.09,.20,3.18,10),s.paint('#aa7857'),x,1.58,z,1,1,1);
  trunk.rotation.z=.10;
  for(let i=0;i<4;i++)s.column('#b68762',x-.023*i,.61+i*.60,z,.16-i*.018,.026);
  for(let index=0;index<9;index++){
    const turn=index*Math.PI*2/9;
    const dx=Math.sin(turn),dz=Math.cos(turn);
    const tip=s.ball(index%2?'#3ea17a':'#6ab280',x-.16+dx*.61,3.16+index%3*.073,z+dz*.61,.205,.116,.83);
    tip.rotation.order='YXZ';
    tip.rotation.y=turn;
    tip.rotation.x=-.27-index%3*.08;
  }
}

function plaza(ctx) {
  skyline(ctx);
  const {s}=ctx;
  const blossoms=['#db717e','#efab62','#ae81bc','#efca6a'];
  for(const side of [-1,1]){
    for(const z of [-8.35,7.3])palm(s,side*7.6,z);
    for(const z of [-4.36,4.45]){
      const x=side*5.99;
      s.box('#cc9874',x,.15,z,2.34,.30,.86);
      s.box('#557d58',x,.29,z,2.14,.052,.69);
      for(let i=0;i<16;i++){
        const px=x+(i%8-3.5)*.275,pz=z+(Math.floor(i/8)-.5)*.347;
        const y=.37+(i%3)*.022;
        s.ball(i%2?'#4b9d70':'#65a670',px,y-.025,pz,.135,.12,.13);
        s.ball(blossoms[(i+(side>0?1:0))%4],px,y+.117,pz,.089,.056,.084);
      }
    }
  }
  const beamPaint=s.paint('#dcab68');
  const metals=s.paint('#5d9093');
  for(const x of [-10.3,10.3]){
    s.mesh(new THREE.CylinderGeometry(.047,.089,2.78,8),metals,x,1.40,1.25,1,1,1);
    s.mesh(new THREE.CylinderGeometry(.12,.20,.20,9),beamPaint,x,2.8,1.25,1,1,1);
    s.glow('#ffe0a3',x,2.94,1.25,.174);
  }
}

function terminal({s,area}){
  const span=area.width*.395;
  for(const side of [-1,1]){
    const x=side*span;
    for(const z of [-9.19,-4.1,1.19,6.5,11.38]){
      beam(s,[x,7.41,z],[x-side*3.61,10.81,z],.114,'#baaa87');
      beam(s,[x,7.42,z],[x-side*2.03,10.42,z],.065,'#d6bf91');
      s.box('#9bada5',x-side*.58,7.23,z,.83,.21,.49);
      s.glow('#f2d9a0',x-side*.55,7.07,z,.127);
    }
    for(const [i,z] of [-9.6,-6.13,-2.65,.82,4.29,7.76,11.2].entries()){
      const width=1.7+i%2*.2;
      const panel=s.box('#a5cbd1',side*(2.1+i*.7),10.83-(i*.19),z,width,.030,2.98);
      panel.material=new THREE.MeshPhysicalMaterial({
        color:['#50bccc','#b2dfc5','#75c7e4'][i%3],roughness:.22,metalness:.04,clearcoat:.50,
        emissive:'#8eb0b8',emissiveIntensity:.24,
      });
      panel.rotation.z=side*-.32;
      panel.castShadow=false;
    }
    for(const z of [-7.9,-1.66,4.63,10.5]){
      const strip=s.box('#b9a274',side*4.36,.055,z,.084,.017,3.96);
      strip.material=new THREE.MeshStandardMaterial({color:'#ae9971',metalness:.41,roughness:.44});
    }
  }
  s.label('SAVANNA CENTRAL',0,3.06,-12.55,6.42,'#f4e5be');
  s.cylinderLight(-5.76,5.94,-4.64,'#f2d7a9',37,16);
  s.cylinderLight(4.69,5.44,6.02,'#8adbf8',25,14);
}

function badge(s,x,y,z){
  const mark=new THREE.Shape();
  mark.moveTo(0,1).lineTo(.77,.75).lineTo(.69,-.21).quadraticCurveTo(.50,-.72,0,-1)
    .quadraticCurveTo(-.50,-.72,-.69,-.21).lineTo(-.77,.75).closePath();
  const gold=new THREE.MeshStandardMaterial({color:'#ccb27d',metalness:.52,roughness:.40,side:THREE.DoubleSide});
  const dark=new THREE.MeshStandardMaterial({color:'#4d6876',roughness:.49,side:THREE.DoubleSide});
  const geo=new THREE.ShapeGeometry(mark);
  s.mesh(geo,gold,x,y,z,1.21,1.35,1);
  s.mesh(geo,dark,x,y,z+.021,1.05,1.16,1);
  const ring=s.mesh(new THREE.TorusGeometry(.33,.033,6,30),gold,x,y+.11,z+.038,1,1,1);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    s.box(antGold,x+Math.sin(a)*.23,y+.11+Math.cos(a)*.23,z+.057,.056,.22,.030).rotation.z=-a;
  }
  ring.castShadow=false;
}

function police({s,area}){
  const z=-area.depth*.5+.30;
  badge(s,0,4.37,z);
  for(const side of [-1,1]){
    s.box('#bcc9c1',side*5.62,3.7,z,.30,6.58,.17);
    for(const shift of [-2.7,2.7]){
      const lining=s.box('#8da5a8',side*7.9,3.78,shift,.13,6.59,1.2);
      lining.material=finishMaterial('#91a8a4',[1.3,6.7],'terrazzo');
    }
    const metal=s.mesh(new THREE.TorusGeometry(4.95,.055,7,48,Math.PI),
      new THREE.MeshStandardMaterial({color:'#b6a176',metalness:.47,roughness:.45}),
      0,.033,-1.75,1,1,1);
    metal.rotation.set(-Math.PI/2,0,side<0?.04:Math.PI+.04);
    metal.castShadow=false;
  }
  for(const x of [-1.55,1.87]){
    s.box('#565a62',x,1.36,-1.65,.31,.08,.24);
    s.box('#476b72',x,1.51,-1.70,.38,.25,.059).material=s.paint('#4d7278',true);
  }
  for(let i=0;i<3;i++){
    const x=1.16+i*.225;
    const pastry=s.mesh(new THREE.TorusGeometry(.087,.039,6,12),s.paint(i%2?'#c38391':'#b98b62'),
      x,1.338,-.79,1,1,1);
    pastry.rotation.x=Math.PI*.5;
  }
  s.cylinderLight(0,5.63,-3.25,'#ffe1ab',32,13);
}

function littleCity(ctx){
  const {s}=ctx;
  skyline(ctx);
  for(const side of [-1,1])for(let i=0;i<10;i++){
    const x=side*(4.48+(i%3)*.64),z=-11.09+i*2.36;
    s.column('#80918a',x,.47,z,.036,.91);
    s.glow('#e6c58e',x,.93,z,.077);
    s.box('#9c9d8d',x,.063,z,.29,.10,.23);
  }
  for(let i=0;i<7;i++)s.box('#ede0bd',-.69+i*.227,.037,5.21,.104,.021,1.36).castShadow=false;
}

function desert(ctx){
  const {s,area}=ctx;
  skyline(ctx,'oasis');
  const z=-area.depth*.50-10;
  s.column('#c4a578',0,5.7,z,2.15,11.7);
  for(let branch=0;branch<10;branch++){
    const a=branch*Math.PI*.2;
    const x=Math.cos(a)*4.69,atZ=z+Math.sin(a)*4.69;
    const column=s.ball(branch%2?'#97a796':'#abae93',x,11.35,atZ,5.35,1.14,1.48);
    column.rotation.y=-a;
    column.rotation.z=.10*Math.sin(a);
  }
  for(let i=0;i<7;i++)s.column('#bca680',0,.62+i*1.6,z,2.23,.11);
}

function rainforest({s,area}){
  const leaves=new THREE.SphereGeometry(1,8,5);
  const tints=['#6d937a','#4d8065','#7b9a73','#5b8b78'];
  for(const side of [-1,1])for(let i=0;i<14;i++){
    const x=side*(area.width*.48+1.6+i%6*2.61),z=-area.depth*.68+(i*3.15)%35;
    const h=8.8+(i*1.73)%10.1;
    s.column('#6f6d58',x,h*.49,z,.38+h*.013,h);
    for(let j=0;j<3;j++){
      const crown=s.mesh(leaves,s.paint(tints[(i+j)%4]),x-1.02+j*1.02,h+j*.41,z,3.7,1.38+(j%2)*.28,2.82);
      crown.castShadow=false;
    }
  }
  const waterfall=new THREE.Group();
  waterfall.position.set(-9.66,0,-area.depth*.48-3.7);
  s.group.add(waterfall);
  const stripes=[];
  for(let i=0;i<36;i++){
    const stripe=s.box(i%3?'#9ec9c7':'#b7ddd5',-2.88+i*.163,5.0,(i%4)*.033,.094,10.16,.060,waterfall);
    stripe.material=new THREE.MeshBasicMaterial({
      color:i%3?'#99c8cb':'#dcf0db',transparent:true,opacity:.37+(i%5)*.065,depthWrite:false,
    });
    stripe.castShadow=false;
    stripes.push(stripe);
  }
  s.effects.push(t=>stripes.forEach((stripe,i)=>{
    stripe.material.opacity=.30+.24*(.5+.5*Math.sin(t*2.2+i*.39));
  }));
  s.particles({
    color:'#d2e5d8',count:91,size:.18,opacity:.53,origin:[-9.66,.06,waterfall.position.z+1.2],
    span:[6.22,2.35,1.82],speed:.14,up:true,
  });
  softGlow(s,'#ccded2',-9.76,1.01,waterfall.position.z+.22,8.0,.34);
}

function tundra(ctx){
  skyline(ctx,'snow');
  const {s}=ctx;
  for(const side of [-1,1])for(const z of [-9.5,-4.1,1.28,6.67,12.1]){
    const x=side*3.16;
    s.column('#8797ab',x,1.71,z,.061,3.42);
    s.box('#b1bcc8',x,3.33,z,.37,.21,.24);
    s.glow('#edae88',x,3.21,z,.115);
    if(z===1.28)softGlow(s,'#eab6a4',x,3.22,z,1.9,.29);
  }
}

export const animalArt={
  terminal,plaza,zpd:police,rodentia:littleCity,desert,rainforest,tundra,
};
