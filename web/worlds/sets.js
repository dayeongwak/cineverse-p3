import * as THREE from 'three';
import { createZpdStation } from '../zootopia-assets.js';

export const WORLD_LIGHT = {
  wizard: { sky: '#202435', floor: '#454147', fog: .015, intensity: .60, lamps: '#ffcc8d' },
  spirit: { sky: '#34283c', floor: '#4b3947', fog: .016, intensity: .62, lamps: '#ffae70' },
  emotion: { sky: '#988acc', floor: '#cbb7eb', fog: .008, intensity: 1.5, lamps: '#f8e1ff' },
  animal: { sky: '#90c2d5', floor: '#bbb9a6', fog: .010, intensity: 1.7, lamps: '#fff1d5' },
  frozen: { sky: '#a7cde2', floor: '#e4eef4', fog: .012, intensity: 1.61, lamps: '#dcf8ff' },
};

function arch(s, material, x, y, z, width, height) {
  const frame = new THREE.Shape();
  frame.moveTo(-width / 2, 0);
  frame.lineTo(-width / 2, height * .63);
  frame.quadraticCurveTo(-width / 2, height * .85, 0, height);
  frame.quadraticCurveTo(width / 2, height * .85, width / 2, height * .63);
  frame.lineTo(width / 2, 0);
  frame.closePath();
  const shape = new THREE.ExtrudeGeometry(frame, { depth: .12, bevelEnabled: false, curveSegments: 12 });
  return s.mesh(shape, material, x, y, z, 1, 1, 1);
}

function hogwarts(s) {
  const { box, wall, column, glow, paint, repeatBoxes } = s;
  wall('#504647', 0, 5, -18.5, 24, 10, .55);
  for (const x of [-11.9, 11.9]) {
    wall('#544749', x, 4.8, -5, .55, 9.6, 27.4);
    for (let z = -16; z <= 8; z += 4) {
      column('#756661', x * .972, 4.3, z, .25, 8.6);
      const window = arch(s, paint('#7a9fc2', true), x * .955, 3.2, z+1.88, 1.6, 4.0);
      window.rotation.y = x > 0 ? -Math.PI/2 : Math.PI/2;
      const bar = box('#646371', x * .947, 4.94, z+1.88, .05, 3.43, .047);
      bar.castShadow = false;
    }
  }
  const tiles = [];
  for (let i = 0; i < 23; i++) {
    for (let j = 0; j < 27; j++) tiles.push([-11+i, .016, -18+j]);
  }
  repeatBoxes('#655d59', [.98,.03,.98], tiles, true);
  for (const x of [-8.9, -4.3, 4.3, 8.9]) {
    wall('#583522', x, .99, -4.15, 1.42, .21, 14);
    for (const side of [-1, 1]) {
      box('#513a2c', x + side * 1.07, .43, -4.15, .35, .16, 13.4);
    }
    const plates = [];
    for (let z = -10.5; z < 2.5; z += 1.05) plates.push([x,1.13,z]);
    repeatBoxes('#bba584', [.6,.038,.44], plates);
  }
  wall('#715344', 0, 1.04, -16.85, 9, .24, 1.35);
  box('#846f59', 0, .11, -16.3, 14, .22, 3.68);
  arch(s, paint('#596376', true), 0, 2.48, -18.12, 4.8, 6.37);
  for (const [i, x] of [-7.5,-4.8,4.8,7.5].entries()) {
    box(['#932f34','#315c4c','#253c65','#b18a44'][i], x, 6.3, -18.13, 1.36, 3.4, .05);
    box('#c6b179', x, 5.15, -18.094, .52, .72, .03);
  }
  const candleFlames = [];
  for (let i = 0; i < 34; i++) {
    const x = -9 + (i % 7) * 2.95 + Math.sin(i * 3.1) * .4;
    const z = -16 + Math.floor(i / 7) * 5.5 + Math.cos(i) * .55;
    const y = 4.7 + ((i * .618) % 1) * 2.1;
    column('#ede0bd', x, y, z, .045, .42);
    candleFlames.push([glow('#ffb862', x, y+.26, z, .058), y+.26, i]);
  }
  s.effects.push(time => {
    for (const [flame,y,i] of candleFlames) flame.position.y = y + Math.sin(time * 4 + i) * .022;
  });
  s.cylinderLight(0,5,-7,'#ffbd70', 42,20);
  s.cylinderLight(0,4,4,'#ffc890', 26,17);
}

function bathhouse(s) {
  const { box, wall, roof, glow, column, repeatBoxes } = s;
  const water = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv; uniform float uTime;
      void main(){float f=sin(vUv.y*104.+.7*sin(vUv.x*24.)+uTime*1.7);
      float g=sin(vUv.y*47.-vUv.x*11.-uTime*.7);
      vec3 c=mix(vec3(.075,.10,.17),vec3(.31,.24,.28),.33+.23*f+.12*g);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  });
  for (const x of [-10.25,10.25]) {
    const stream = s.mesh(new THREE.PlaneGeometry(16, 9), water, x, .029, -2, 1, 1, 1);
    stream.rotation.x = -Math.PI / 2;
    stream.castShadow = false;
    s.solid(x,-2,15.4,8.7,0);
  }
  s.effects.push(time => { water.uniforms.uTime.value = time; });
  box('#ac513e',0,.055,-2,4.2,.11,10);
  const boards = Array.from({ length: 32 }, (_,i) => [0,.121,-6.75+i*.303]);
  repeatBoxes('#b66a4c',[4.22,.035,.291],boards,true);
  for (const x of [-2.26,2.26]) {
    wall('#983c30',x,.30,-2.05,.11,.59,10.1);
    box('#954438',x,1.06,-2.05,.17,.115,10.1);
    for (const z of [2.9,0,-3,-6.9]) {
      column('#a14b37',x,.65,z,.13,1.3);
      glow('#f9ad6f',x,1.32,z,.13);
    }
  }

  wall('#4e312a',0,3.75,-17.85,19,7.5,.7);
  for (const x of [-9.1,9.1]) wall('#854536',x,3.15,-14.4,.55,6.3,7.3);
  for (let floor = 0; floor < 4; floor++) {
    const width = 18 - floor*2.30;
    const y = 3.18 + floor*2.25;
    box('#a04332',0,y,-14.05,width,.22,7.65);
    box('#d4a273',0,y+.84,-16.25,width-.35,1.65,3.4);
    box('#803c30',0,y+.46,-10.46,width,.18,.21);
    for (let x = -width*.44; x < width*.47; x += 1.36) {
      box('#843f30',x,y+.86,-14.47,.16,1.63,.17);
      const panel = box(floor%2 ? '#ba8457' : '#96663e', x+.64,y+1.04,-14.53,1.01,1.09,.10);
      panel.material = s.paint(floor === 1 ? '#dfab6b' : '#cb9364', true);
      box('#8d4936',x,y+.47,-10.44,.09,.66,.12);
    }
    roof('#3e3737',0,y+1.83,-14.18,width+.95,1.07,8.11);
    box('#393438',0,y+1.35,-10.15,width+.88,.18,.48);
  }

  for (const x of [-7.6,-3.8,3.8,7.6]) column('#903e37',x,1.68,-10.75,.24,3.3);
  box('#a35238',0,3.25,-10.45,9.7,.47,.77);
  s.label('油屋',0,4.05,-10.12,2.4,'#ffe59f');
  box('#836958',0,.07,-12.25,13.3,.14,8.5);
  wall('#623d30',4.95,1.15,-14.6,3.0,2.3,1.25);
  wall('#613a30',-7.7,1.3,-12.7,2.3,2.6,2.15);
  glow('#f5ad68',-7.7,1.46,-11.57,.52);
  for (const x of [-3.8,3.8]) {
    for (const z of [-9.1,-11.25]) {
      box('#583b34',x,2.45,z,.48,.65,.48);
      const lantern = box('#e6ad73',x,2.45,z+.014,.39,.56,.49);
      lantern.material = s.paint('#e6ad73',true);
    }
  }
  s.cylinderLight(0,3.1,-9.5,'#ffb470', 32,13);
  s.cylinderLight(-8.2,2.45,-10.7,'#fd8b47', 10,7);
  s.particles({ color:'#f4c9ae',count:48,size:.22,opacity:.31,origin:[-7.8,1.9,-12.2],
    span:[2.3,3.9,1.6],speed:.23,up:true });
}

function headquarters(s) {
  const { box, wall, column, glow, repeatBoxes } = s;
  const lavender = '#bfb0dd';
  const back = '#7769a1';
  const colors = ['#ffde80','#9edfff','#e78581','#bcabe6','#9ad895'];

  const floor = column('#c8b9e3',0,.023,-3,12.4,.05);
  floor.castShadow = false;
  for (let i = 0; i < 19; i++) {
    const a = -1.33 + i*(2.66/18);
    const x = Math.sin(a)*11.6;
    const z = -4.6 - Math.cos(a)*10.42;
    const part = wall('#9283b2',x,2,z,1.7,4,.50);
    part.rotation.y = -a;
    const glass = box('#bbd3f0',x,3.8,z+.16,1.55,1.55,.06);
    glass.rotation.y = -a;
    glass.material = s.paint('#b9c6e4',true);
  }
  for (const x of [-7.8,7.8]) {
    wall(back,x,2.15,-7.65,3.6,4.3,1.0);
    for (let row=0; row<5; row++) {
      box(lavender,x,.65+row*.76,-6.94,3.6,.11,.52);
      for (let i=0; i<6; i++) glow(colors[(i+row*3)%5],x-1.35+i*.53,.95+row*.76,-6.9,.196);
    }
    box('#e6dcf5',x,4.45,-7.12,3.7,.24,1.34);
  }

  for (let i=0; i<9; i++) {
    const a = -1.08 + i*.27;
    const x = Math.sin(a)*4.0;
    const z = -3.84 - Math.cos(a)*1.67;
    const base = box('#8176a0',x,.52,z,.84,1.04,1.15);
    base.rotation.y=-a*.43;
    const top = box('#e2d6f2',x,1.07,z,.88,.18,1.21);
    top.rotation.y=base.rotation.y;
    s.solid(x,z,.9,1.02,1.14);
    glow(colors[i%5],x,1.22,z,.16);
  }
  const memory = [];
  for (let i=0; i<17; i++) {
    const t = i*.42;
    memory.push([glow(colors[i%5],0,4.8,-9,.15),t]);
  }
  s.effects.push(time=>{
    for (const [orb,t] of memory) {
      const phase = (t+time*.58)%(Math.PI*2);
      orb.position.set(Math.sin(phase)*6.7,4.9+Math.sin(phase*2)*.49,-8.1+Math.cos(phase)*3.3);
    }
  });
  repeatBoxes('#e3dcf5',[.14,.03,.85],Array.from({length:19},(_,i)=>[(i-9)*.61,.063,3.8]));
}

function city(s) {
  const { box, wall, column, roof, repeatBoxes, glow, ball, solid } = s;
  box('#697c81',0,.04,-1,40,.08,13);
  box('#6c7779',0,.045,1,6,.08,36);
  box('#cec2a7',0,.075,2.3,9.4,.09,11.2);
  const stripes=[];
  for (let i=0;i<10;i++) stripes.push([-3+i*.67,.123,1.2]);
  repeatBoxes('#e9e2ce',[.34,.022,1.68],stripes);
  column('#a8a7a2',0,.41,5.8,1.48,.62);
  solid(0,5.8,2.8,2.8,.75);
  column('#7eafc0',0,.74,5.8,1.23,.04);
  column('#b3b4ac',0,1.15,5.8,.135,1);
  const jet=ball('#98ced9',0,1.65,5.8,.24,.51,.24);
  s.effects.push(time=>{jet.scale.y=.49 + Math.sin(time*3.9)*.15;});

  s.colliders.push(createZpdStation(s.group));
  wall('#c6bdac',13.8,3.5,-16.2,8.4,7,4.0);
  roof('#638082',13.8,7.2,-16.2,9.9,1.78,5.26);
  for (const x of [10.75,13.78,16.8]) {
    arch(s,s.paint('#b2d0d6',true),x,.35,-14.06,2.53,5.15);
    box('#859c9c',x,2.18,-13.91,.13,3.74,.12);
  }
  s.label('SAVANNA CENTRAL', 13.8,6.4,-13.92,7.1);
  wall('#adb5ab',0,3.75,-18.25,8.4,7.5,6.0);
  box('#6f8e99',0,5.0,-15.2,7.9,3.1,.06);
  const towers=[
    [-17,-22,4.1,16.1],[-11,-21,3.4,12.7],[-5,-21.5,4,16],[4.9,-21.5,4.1,18],
    [9.4,-22,4.3,11.9],[16,-22,3.9,15.1],[19.25,-12,2.0,9.1],[-18.8,-8,2.2,9.1],
  ];
  const windows=[];
  for (const [i,[x,z,w,h]] of towers.entries()) {
    const d=3.05;
    wall(['#b5b6ad','#9aafb4','#b6a896','#89a8ae'][i%4],x,h/2,z,w,h,d);
    for(let row=1;row<h-.7;row+=.78) {
      for(let offset=-w*.36;offset<=w*.37;offset+=.64) windows.push([x+offset,row,z+d/2+.034]);
    }
  }
  repeatBoxes('#92c5d4',[.41,.49,.056],windows,true);
  for (const [x,z] of [[-17.8,1.2],[-16.2,.7],[-15.1,.55],[-13.6,.6],[-17.35,6.2],[-15.2,6.2],[-13.6,5.8],[-17.7,3.8]]) {
    wall('#d1a99b',x,.56,z,.92,1.12,.94);
    roof('#927d7c',x,1.25,z,1.13,.65,1.1);
    box('#9a7469',x,.36,z+.49,.31,.68,.049);
  }

  for (const [x,z,w,d] of [[-14.5,-9.65,5,1.25],[13.85,-7.7,3.75,1.15],[-8.8,7.86,3,1.1],[-2.6,-14.25,3.6,.75]]) {
    wall('#727e7f',x,.53,z,w,1.06,d);
    box('#d5bb89',x,1.08,z,w+.18,.14,d+.08);
  }
  box('#907778',14.6,.08,5.1,5.3,.16,5.1);
  for(const x of [12.15,16.95]) {
    column('#55646b',x,1.8,7.15,.1,3.6);
    glow('#f1cead',x,3.6,7.15,.18);
  }
  for(const [x,z] of [[-11.8,.2],[6.7,-7.2],[16.3,-2],[-10.8,8.7],[17,3]]) {
    column('#7f6a54',x,1.45,z,.16,2.9);
    ball('#728e5a',x,3.2,z,1.07,1.29,.96);
  }
  box('#647984',0,8.0,-10.7,38,.25,.72);
  for (const x of [-17.9,-9.7,-.22,7.8,17]) column('#687d82',x,4,-10.7,.14,8);
  const train = new THREE.Group();
  s.group.add(train);
  for (const x of [-2.02,0,2.02]) {
    box('#dcd7c4',x,.47,0,1.88,.91,.68,train);
    box('#7d9ca8',x,.55,.35,1.72,.33,.045,train);
  }
  s.effects.push(time=>{train.position.set(-17+(time*2.1)%34,8.11,-10.7);});
}

function arendelle(s) {
  const { box, wall, roof, column, cone, glow, repeatBoxes } = s;
  const floorPositions=[];
  for (let row=0;row<24;row++) {
    for (let c=0;c<7;c++) floorPositions.push([-2.15+c*.71,.035,8.6-row*.89]);
  }
  repeatBoxes('#b9c3cb',[.69,.047,.867],floorPositions,true);
  const fjord=box('#7eacc0',16.84,.003,-1.35,7.9,.061,28.9);
  fjord.material = new THREE.MeshStandardMaterial({ color:'#78a8ba', roughness:.22, metalness:.18 });
  s.solid(16.84,-4.00,7.59,23.55,0);
  s.solid(16.84,12.25,7.59,1.83,0);
  box('#a58772',16.05,.106,9,8.13,.17,3.56);
  for(let i=0;i<8;i++) box('#d1e4ee',15.62+Math.sin(i*1.9)*1.37,.066,-13+i*2.6,1.45,.08,.76);
  for (const [i,[x,z]] of [[-7.6,5.8],[6.9,5.7],[-6.9,-1.9],[6.65,-.45],[-8.6,2],[-12.2,1.25],[8.9,-8.1]].entries()) {
    const h=2.55+(i%3)*.32;
    wall(['#a96650','#ceac81','#956b6d','#7b8492'][i%4],x,h/2,z,2.8,h,2.65);
    roof('#536b7d',x,h+1.08,z,3.29,2.31,3.06);
    roof('#e0eef3',x,h+1.36,z-.09,3.09,2.08,2.9);
    for(const a of [-.65,.65]) glow('#ecc990',x+a,h*.59,z+1.35,.21);
    box('#6d605b',x,.67,z+1.37,.59,1.35,.067);
  }
  wall('#aab9c8',0,3.7,-17,8.4,7.4,4.5);
  const door=arch(s,s.paint('#6c7d8b'),0,.14,-14.65,2.5,3.3);
  door.castShadow=false;
  for(const [x,h] of [[-4.7,8.7],[4.7,8.7],[-2.58,10.3],[2.58,10.3],[0,12.95]]) {
    box('#b8c5d1',x,h/2,-17.3,2.5,h,2.45);
    roof('#4d6e82',x,h+.88,-17.3,3.08,2.11,3.05);
    box('#74a6b7',x,h-1.58,-16.03,.42,1.12,.045);
  }
  for (let i=0;i<10;i++) {
    const x=-19.3+i*4.27, h=5.3+(i%4)*2.1;
    cone('#9fb7c9',x,h/2,-22,3.9,h);
    cone('#dfedf4',x,h*.74,-22,2.01,h*.53);
  }

  const ice = new THREE.MeshPhysicalMaterial({
    color: '#82c6ed', roughness: .18, metalness: .22, clearcoat: .9,
    emissive: '#2e78ad', emissiveIntensity: .23,
  });
  for(const [x,y,z,w,h,d] of [[-12.3,3.2,-16.9,5.2,6.4,4.1],[-15.2,3.85,-16.7,1.6,7.7,1.85],
    [-9.4,4.55,-16.4,1.6,9.1,1.7],[-12.8,4.7,-17.3,2.3,9.4,2.15]]) {
    const crystal=box('#76b0e0',x,y,z,w,h,d);
    crystal.material=ice;
    const spire=roof('#bde8f8',x,y+h/2+1.14,z,w+.19,2.64,d+.13);
    spire.material=ice;
    s.solid(x,z,w,d,y+h/2);
  }
  const gate=arch(s,s.paint('#caefff',true),-12.3,.55,-14.8,2.34,4.72);
  gate.castShadow=false;
  for(let i=0;i<7;i++) {
    const depth=3.2-i*.32,height=.11+i*.11;
    box('#aacfe8',-12.3,height/2,-14.8+depth/2,4.16-i*.19,height,depth);
  }
  for(const [x,z] of [[-16,6],[-16.5,-4.2],[-4.5,-7.7],[-7.05,-10],[11.4,6.5],[6.9,-11.7],[-17.45,-10.3]]) {
    column('#766557',x,.98,z,.15,1.96);
    for(let i=0;i<3;i++) {
      cone('#637e82',x,1.46+i*.88,z,1.55-i*.27,2.15);
      cone('#dfeef3',x,1.65+i*.87,z,1.48-i*.27,1.98);
    }
  }
  for (const [x,z] of [[5.75,-5.6],[11.6,-5.95],[-13.05,3.35]]) {
    wall('#8b6e61',x,.47,z,2.8,.94,.9);
    box('#bf9b7a',x,1,z,3,.13,1.08);
  }
  s.cylinderLight(-12.4,4.6,-12.3,'#9aeaff',21,11);
  s.particles({ color:'#ffffff',count:225,size:.105,opacity:.72,origin:[0,.16,-3],
    span:[40,13,41],speed:.075 });
}

export const BUILD_SET = { wizard: hogwarts, spirit: bathhouse, emotion: headquarters, animal: city, frozen: arendelle };
