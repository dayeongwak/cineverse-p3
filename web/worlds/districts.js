import * as THREE from 'three';

export const WORLD_BOUNDS = { west: -34, east: 34, north: -35, south: 24 };
export const PLACES = {
  wizard: [
    ['대연회장',0,3], ['호그와트 도서관',-24,-6], ['마법 약 교실',24,-6], ['호그와트 안뜰',0,-26],
  ],
  spirit: [
    ['아부라야 목욕탕',0,0], ['약탕',-24,-8], ['음식점 거리',25,13], ['물 위의 기차역',25,-20],
  ],
  emotion: [
    ['감정 본부',0,-3], ['장기 기억 저장소',-24,-8], ['꿈 제작소',24,-9], ['생각의 기차역',0,-26],
  ],
  animal: [
    ['사바나 센트럴',0,0], ['ZPD 경찰서',-16,-10], ['사바나 중앙역',14,-12],
    ['리틀 로덴시아',-16,3], ['열대우림 지구',-25,-8], ['툰드라타운',25,-8], ['사하라 광장',0,-24.8],
  ],
  frozen: [
    ['아렌델 마을',0,5], ['아렌델 성',0,-12], ['얼음 궁전',-12,-11],
    ['오큰의 산장',-24,-9], ['아렌델 항구',24,9], ['얼어붙은 호수',9,-26],
  ],
};

const pathMaterials = {
  wizard: ['#756964','#9d9084'], spirit: ['#79575a','#a67868'],
  emotion: ['#b9a9d7','#e6dff7'], animal: ['#8d9491','#d5ccb3'],
  frozen: ['#b5c9d4','#e3edf1'],
};

function paving(s, id, segments) {
  const [base, border] = pathMaterials[id];
  for (const [x,z,w,d] of segments) {
    s.box(border,x,.019,z,w+.36,.028,d+.28);
    s.box(base,x,.035,z,w,.029,d);
  }
}

function room(s, x, z, w, d, color, trim) {
  s.box(trim,x,.046,z,w,.075,d);
  s.wall(color,x,2.34,z-d/2,w,4.68,.44);
  for (const side of [-1,1]) {
    s.wall(color,x+side*w/2,2.34,z,.44,4.68,d);
    s.box(trim,x+side*w/2,4.73,z,.61,.22,d+.38);
    s.column(trim,x+side*(w/2-.19),2.42,z+d/2,.24,4.84);
  }
  s.box(trim,x,4.75,z-d/2,w+.5,.23,.62);
}

function bookcase(s, x, z, w) {
  s.wall('#5e4032',x,1.52,z,w,3.04,.42);
  const colors=['#aa7c50','#758186','#a06a5b','#716050','#827a56'];
  for(let row=0;row<5;row++) {
    s.box('#947156',x,.34+row*.55,z+.246,w,.066,.18);
    for(let i=0;i<Math.floor(w/.30);i++) {
      const h=.24+(i*3+row)%5*.04;
      s.box(colors[(i+row)%colors.length],x-w/2+.18+i*.29,.38+row*.55+h/2,z+.257,.17,h,.13);
    }
  }
}

function tree(s,x,z,size,style) {
  const snow=style==='snow';
  s.column(snow?'#6d5f59':'#715345',x,size*.71,z,size*.12,size*1.42);
  s.solid(x,z,size*.28,size*.28,size*1.36);
  if(snow) {
    for(let floor=0;floor<3;floor++){
      const radius=size*(.92-floor*.19);
      s.cone('#597778',x,size*(.95+.46*floor),z,radius,size*1.25);
      s.cone('#dcebf0',x,size*(1.09+.46*floor),z,radius*.93,size*1.19);
    }
  } else if (style==='palm') {
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3;
      const leaf=s.ball('#748450',x+Math.sin(angle)*size*.42,size*1.44,z+Math.cos(angle)*size*.42,
        size*.24,size*.09,size*.73);
      leaf.rotation.set(.17,angle,0,'YXZ');
    }
  } else {
    for(let i=0;i<4;i++) s.ball(i%2?'#577f4b':'#416b49',x+Math.sin(i*1.6)*size*.42,size*(1.3+i*.16),
      z+Math.cos(i*1.6)*size*.43,size*.65,size*.48,size*.55);
  }
}

function faceSign(s,x,z,text,color) {
  s.box('#494658',x,1.02,z,.075,2.04,.075);
  return s.label(text,x,1.99,z,4.25,color);
}

function hogwarts(s) {
  paving(s,'wizard',[[0,13,57,4],[-24,1,4,24],[24,1,4,24],[-15,-9,3,26],[15,-9,3,26],[0,-23,42,3]]);
  room(s,-24,-9,14,15,'#625551','#806854');
  for(const z of [-14.3,-10.2,-6]) bookcase(s,-23.8,z,6.95);
  for(const x of [-28.6,-18.5]) {
    s.wall('#5b493f',x,.54,-3.45,2.18,1.08,.98);
    s.box('#af8d62',x,1.11,-3.45,2.27,.11,1.12);
    s.column('#eab974',x-.48,1.28,-3.32,.050,.31);
    s.glow('#ffca75',x-.48,1.47,-3.32,.053);
  }
  s.cylinderLight(-24,4.3,-6,'#ffc48c',20,15);

  room(s,24,-9,14,15,'#515052','#706964');
  for(const x of [19.5,27.8]) {
    for(const z of [-12,-7.6]) {
      s.wall('#5d5250',x,.59,z,2.65,1.18,1.44);
      s.box('#9b806e',x,1.18,z,2.8,.11,1.5);
      s.column('#45404b',x,1.48,z,.44,.52);
      s.column('#817da1',x,1.73,z,.34,.055);
      s.glow('#ace8b7',x,1.79,z,.131);
      s.glow('#e2a070',x-.81,1.40,z-.13,.136);
    }
  }
  s.particles({color:'#b8e4b4',count:27,size:.125,opacity:.32,origin:[19.4,1.70,-7.6],
    span:[.7,2.65,.59],speed:.29,up:true});

  s.box('#625f5a',0,.045,-26.8,17,.078,10.2);
  s.column('#8d837a',0,.28,-27.2,2.22,.55);
  s.column('#7f9eab',0,.585,-27.2,1.95,.06);
  s.solid(0,-27.2,4.4,4.4,.63);
  for(const x of [-7.6,7.6]){
    for(const z of [-30.3,-23.1]){
      tree(s,x,z,1.6,'grove');
      s.box('#746854',x,.54,z+1.9,2.53,.22,.68);
    }
  }
}

function spirits(s) {
  paving(s,'spirit',[[0,11.6,57,3.9],[-24,1,4,22],[25,-1,4,27],[25,8.8,17,3.2]]);
  room(s,-24,-9,14,16,'#7c4d42','#9a5944');
  for(const x of [-28.2,-20.4]) for(const z of [-14.9,-9.4]) {
    s.column('#956758',x,.69,z,1.69,1.21);
    s.column('#b5a8a0',x,1.33,z,1.41,.065);
    s.solid(x,z,3.24,3.17,1.37);
    s.particles({color:'#e9cbbc',count:15,size:.18,opacity:.31,origin:[x,1.3,z],span:[2.1,2.2,2.1],speed:.20,up:true});
  }
  for(const x of [-27,-22]) s.cylinderLight(x,3,-6,'#ffbb70',12,8);

  for(const side of [-1,1]) for(let i=0;i<3;i++) {
    const x=24.5+side*4.1,z=11+i*3.2;
    s.wall('#624040',x,.67,z,2.42,1.35,2.36);
    s.box('#aa7255',x,1.37,z,2.55,.16,2.49);
    s.roof('#903f3e',x,2.57,z,2.95,1.34,2.9);
    s.glow('#ffc689',x-side*.88,2.02,z,.196);
    for(let plate=0;plate<3;plate++) s.glow(['#db8a63','#ead0a1','#ddaa71'][plate],
      x-side*.76,1.53,z-.55+plate*.47,.144);
  }

  s.box('#76665f',25,.47,-23.3,16,.94,5.32);
  s.box('#b18063',25,.97,-23.3,16,.09,3.93);
  s.solid(25,-23.6,16,4.4,1.02);
  for(const x of [19,31]) {
    s.column('#655147',x,1.8,-21.32,.14,3.60);
    s.glow('#ffc081',x,3.64,-21.32,.17);
  }
  const rails=[];
  for(let i=0;i<49;i++) rails.push([-32+i*1.34,.062,-26.3]);
  s.repeatBoxes('#735b54',[.58,.11,2.1],rails);
  for(const z of [-27,-25.6]) s.box('#bd8c73',0,.148,z,64,.047,.072);
  s.solid(0,-26.3,65,2.75,0);
  const train=new THREE.Group();
  s.group.add(train);
  for(const x of [-3.3,1.23,5.76]){
    s.box('#94615c',x,1.05,-26.3,4.34,1.9,1.55,train);
    s.box('#513d4c',x,2.09,-26.3,4.52,.27,1.59,train);
    for(let i=0;i<4;i++) {
      const panel=s.box('#e7ac63',x-1.41+i*.94,1.24,-25.5,.65,.57,.047,train);
      panel.material=s.paint('#e7ac63',true);
    }
  }
  s.effects.push(time=>{train.position.x=-38+(time*1.28)%77;});
}

function emotions(s) {
  paving(s,'emotion',[[0,9.7,57,3.5],[-24,-1,3.5,24],[24,-1,3.5,24],
    [-14.7,-10,3.3,27],[14.7,-10,3.3,27],[0,-23,37,3.2]]);
  room(s,-24,-10,15,18,'#8273a1','#d3bedc');
  const colors=['#fbb86b','#89cbec','#e9849e','#c9a0d7','#99c7aa'];
  for(const x of [-29.8,-24.7,-19.6]) {
    for(const z of [-14,-9.2]) {
      s.wall('#806f94',x,2.14,z,4.03,4.28,.47);
      for(let row=0;row<6;row++){
        s.box('#c9b6d6',x,.34+row*.67,z+.26,4.10,.094,.34);
        for(let i=0;i<8;i++) s.glow(colors[(i+row)%colors.length],x-1.7+i*.48,.55+row*.67,z+.32,.143);
      }
    }
  }

  room(s,24,-10,15,18,'#77658b','#a897ab');
  s.box('#685275',24,.075,-13,9.7,.14,7);
  s.box('#ba889f',24,2.30,-16.3,9.5,4.5,.2);
  for(const x of [19.6,28.4]) {
    s.box('#b67e91',x,2.65,-15.93,.43,5.23,.57);
    s.cylinderLight(x,4.4,-14,'#dfadf6',11,10);
  }
  for(const [x,z] of [[21,-9.9],[27,-9],[22.3,-6.5]]) {
    s.column('#5e5265',x,.56,z,.10,1.12);
    s.box('#59475d',x,1.27,z,.61,.46,.39);
    s.ball('#aaa0b8',x,1.27,z+.24,.14,.14,.12);
    s.solid(x,z,.58,.51,1.5);
  }

  s.box('#a59ec2',0,.14,-26.6,16.2,.23,5.1);
  for(const x of [-6.9,6.9]) {
    s.column('#9588b6',x,1.34,-26.3,.15,2.68);
    s.glow('#f6cf95',x,2.74,-26.3,.216);
  }
  const train=new THREE.Group();s.group.add(train);
  for(const x of [-2.45,0,2.45]){
    s.box('#bd7294',x,.65,-30,2.26,1.21,1.12,train);
    s.box('#88577f',x,1.28,-30,2.36,.16,1.27,train);
    s.box('#edd5af',x,.77,-29.43,1.80,.38,.041,train);
  }
  s.solid(0,-30,66,1.56,0);
  s.effects.push(time=>{train.position.x=-36+(time*1.72)%74;});
}

function zootopia(s) {
  paving(s,'animal',[[0,13,59,4.8],[-24,0,4.8,27],[24,0,4.8,27],[-23,-22,4.4,18],[24,-22,4.4,18],[0,-25,51,4.4]]);
  s.box('#617963',-26,.03,-7.8,14,.06,15);
  s.box('#92a898',-26,.07,-7.8,3.8,.076,15);
  for(const [x,z,size] of [[-31,-12,2.9],[-20.8,-12,2.55],[-31,-7,2.65],[-21.1,-3.2,2.7],[-29,-2,2.05],[-22,-15.8,2.14]]) {
    tree(s,x,z,size,'grove');
  }
  s.box('#74654c',-26,.13,-10.4,3.45,.20,8.9);
  for(const x of [-27.81,-24.19]) for(const z of [-15,-12,-9,-6]){
    s.column('#6d5d4b',x,.44,z,.10,.84);
  }

  s.box('#cfdfdf',25,.03,-8,15,.06,15);
  s.box('#b3c6ca',25,.06,-8,4.1,.077,15.65);
  for(const x of [20.4,29.7]) for(const [i,z] of [-14.3,-9.1,-3.85].entries()){
    const h=2.1+i*.64;
    s.wall('#afc8ce',x,h/2,z,2.75,h,3.4);
    s.roof('#dceaf0',x,h+.78,z,3.24,1.74,3.8);
    s.glow('#e8c58e',x,h*.60,z+1.74,.21);
  }
  s.particles({color:'#f2fbff',count:104,size:.10,opacity:.68,origin:[25,.18,-8],
    span:[14,8.7,15],speed:.097});

  s.box('#c5a67a',0,.027,-28,19,.054,10.1);
  s.column('#83a3a0',0,.30,-28,2.18,.52);
  s.column('#80bcc5',0,.60,-28,2.02,.07);
  s.solid(0,-28,4.37,4.27,.66);
  for(const x of [-7.6,-4.2,4.2,7.6]) tree(s,x,-31,2.16,'palm');
}

function frozen(s) {
  paving(s,'frozen',[[-24,0,3.8,20],[-11.8,12,30,3.2],[23,12,12,3.4],
    [23.1,-8,3.8,34],[0,-24,47,3.5]]);
  const cabinX=-24,cabinZ=-13;
  s.wall('#91634d',cabinX,1.7,cabinZ,7.6,3.4,5.1);
  s.roof('#674b4a',cabinX,4.73,cabinZ,8.45,2.75,5.9);
  s.roof('#e6eef0',cabinX,5.07,cabinZ,8.36,2.39,5.95);
  for(const x of [-26.5,-21.7]) s.glow('#edc186',x,1.74,-10.39,.39);
  s.box('#4c3f3c',cabinX,1.02,-10.41,1.31,2.05,.16);
  s.particles({color:'#d8e1e7',count:21,size:.249,opacity:.30,origin:[-25.6,5.86,-13.75],
    span:[1.12,2.5,1.0],speed:.18,up:true});
  s.cylinderLight(-24,2.1,-9.4,'#ffb874',13,7.5);
  for(const [x,z] of [[-31,-17],[-17.5,-17],[-28.8,-5],[-19,-4],[-30.8,-9]]) tree(s,x,z,1.85,'snow');

  s.box('#90b5c6',25,.019,6.8,17.2,.047,13.3);
  s.solid(25,1.6,16.9,2.6,0);
  s.solid(25,5.0,17,4.2,0);
  s.box('#927b6b',24.2,.11,9,18.1,.17,3.52);
  const planks=Array.from({length:44},(_,i)=>[15.65+i*.395,.218,9]);
  s.repeatBoxes('#b1967e',[.37,.061,3.55],planks,true);
  for(const x of [17,21.7,26.4,31.1]){
    s.column('#72675b',x,.54,7.31,.12,1.23);
    s.column('#72675b',x,.54,10.67,.12,1.23);
  }
  for (const x of [21.7,29.7]) {
    s.box('#79665a',x,.18,4.85,3.7,.23,1.30);
    s.column('#79665a',x,1.48,4.85,.062,2.59);
    const sail=s.roof('#e4e2d5',x,1.5,4.9,1.65,1.81,.055);
    sail.rotation.y=.12;
  }

  const ice=s.column('#91bcd3',8.9,.037,-27.8,5.4,.072);
  ice.material=new THREE.MeshPhysicalMaterial({color:'#9bc6dd',roughness:.23,metalness:.13,clearcoat:.8});
  for(const [x,z] of [[2.4,-27],[14.95,-28],[8.9,-33.1],[14.1,-23.2]]) tree(s,x,z,1.65,'snow');
}

const builders={wizard:hogwarts,spirit:spirits,emotion:emotions,animal:zootopia,frozen};

export function expandDistricts(stage, worldId) {
  builders[worldId](stage);
  for (const [name,x,z] of PLACES[worldId].slice(1)) {
    faceSign(stage,x + 1.85,z + .35,name,'#fff1d1');
  }
}
