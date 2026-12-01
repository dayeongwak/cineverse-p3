import * as THREE from 'three';

// The films use original procedural 3D exhibition models. Their palette and
// silhouette reference the three playable worlds without using film stills.
export const SCREENING_FILMS = Object.freeze([
  { id:'wizard', title:'해리 포터', english:'HOGWARTS', accent:'#b49bea', note:'호그와트 · 마법 촛불 · 움직이는 계단' },
  { id:'mario', title:'슈퍼 마리오', english:'MUSHROOM KINGDOM', accent:'#ffb08b', note:'피치 성 · 물음표 블록 · 반응하는 세계' },
  { id:'frozen', title:'겨울왕국', english:'ARENDELLE', accent:'#a6e4ff', note:'얼음궁전 · 결정 성장 · 굴절과 반사' },
]);
const G = {
  box: new THREE.BoxGeometry(1,1,1), ball: new THREE.SphereGeometry(1,16,12),
  cone: new THREE.ConeGeometry(1,1,12), cyl: new THREE.CylinderGeometry(1,1,1,14),
  oct: new THREE.OctahedronGeometry(1,0), plane: new THREE.PlaneGeometry(1,1),
};
function mat(color, options={}) { return new THREE.MeshPhysicalMaterial({color,roughness:.54,metalness:.05,...options}); }
function mesh(g, geo, material, p, s=[1,1,1], name='Film sculpted geometry') {
  const m=new THREE.Mesh(geo,material); m.position.set(...p);m.scale.set(...s);
  m.castShadow=true;m.receiveShadow=true;m.name=name;g.add(m);return m;
}
function box(g,m,x,y,z,w,h,d,name) {return mesh(g,G.box,m,[x,y,z],[w,h,d],name);}
function ball(g,m,x,y,z,rx,ry=rx,rz=rx,name) {return mesh(g,G.ball,m,[x,y,z],[rx,ry,rz],name);}
function cylinder(g,m,x,y,z,r,h,name) {return mesh(g,G.cyl,m,[x,y,z],[r,h,r],name);}
function prism(g,m,x,y,z,r,h,name) {return mesh(g,G.cone,m,[x,y,z],[r,h,r],name);}
function reusableBase(group,color,trim) {
  const base=new THREE.Group();base.name='Film pop-up platform';group.add(base);
  box(base,mat('#241e28',{metalness:.25,roughness:.3}),0,-.10,0,11.4,.28,6.4,'Movie-stage foundation');
  box(base,mat(color,{roughness:.78}),0,.08,0,11.1,.1,6.1,'Movie-stage terrain');
  for (const x of [-5.35,5.35]) box(base,mat(trim,{metalness:.45}),x,.22,0,.10,.10,6.1,'Stage gilded edge');
  for (const z of [-2.95,2.95]) box(base,mat(trim,{metalness:.45}),0,.22,z,10.8,.10,.10,'Stage gilded edge');
  return base;
}

function hogwarts(group) {
  const stone=mat('#807582',{roughness:.87});
  const lighter=mat('#bbb0a5',{roughness:.81});
  const roof=mat('#4b4a62',{metalness:.10});
  const brass=mat('#e3b775',{metalness:.65,roughness:.24});
  const goldGlow=mat('#ffe3a0',{emissive:'#f3ad43',emissiveIntensity:.75});
  const ground=reusableBase(group,'#56605d','#baa48b');
  const building=new THREE.Group();building.name='Hogwarts moving architecture';building.position.set(0,0,-.3);ground.add(building);
  box(building,stone,0,1.25,-.65,4.4,2.45,1.85);
  box(building,lighter,0,2.53,-.65,4.5,.22,2.0);
  for (const x of [-2.0,-1.1,1.1,2.0]) {
    box(building,stone,x,1.22, .41,.46,2.38,.14);
    const window=box(building,mat('#dbc07b',{emissive:'#b96e36',emissiveIntensity:.55}),x,1.48,.51,.20,.65,.05,'Hogwarts amber window');
    window.castShadow=false;
  }
  box(building,mat('#322f3e'),0,1.07,.42,.76,1.75,.12,'Great Hall entrance');
  for(const [x,z,height,r] of [[-2.8,-.6,4.5,.54],[2.75,-.65,4.95,.52],[-1.12,-1.25,5.8,.65],[1.35,-1.24,5.05,.62]]) {
    cylinder(building,stone,x,height/2,z,r,height,'Hogwarts tower');
    prism(building,roof,x,height+.64,z,r*1.38,1.38,'Hogwarts conical roof');
    cylinder(building,brass,x,height+1.33,z,.05,.36,'Tower finial');
  }
  box(building,roof,0,3.2,-.63,3.2,.50,1.9).rotation.z=.0;
  for(let i=0;i<6;i++) {
    const x=-3.9+i*1.5;
    box(ground,stone,x,.32,1.9,.76,.58,.46,'Cobble arch way');
  }
  const staircase=new THREE.Group();staircase.name='Animated moving stairs';staircase.position.set(3.12,.45,.70);ground.add(staircase);
  for(let j=0;j<8;j++) box(staircase,lighter,.06*j,.09*j,.25*j,.86,.18,.38,'Floating staircase step');
  const candles=[];
  for (let i=0;i<18;i++) {
    const x=(i%6-2.5)*.83, z=1.0+Math.floor(i/6)*.65;
    const body=cylinder(ground,mat('#fff4d8',{roughness:.48}),x,2.50,z,.045,.27,'Floating candle');
    const flame=ball(ground,goldGlow,x,2.73,z,.048,.10,.048,'Candle light flame');
    candles.push({body,flame,base:2.50,phase:i*1.2});
  }
  const dust=new THREE.Group(); dust.name='Golden magic particles';group.add(dust);
  for(let i=0;i<24;i++) {
    const x=Math.sin(i*2.5)*3.8, z=Math.cos(i*4.8)*2.6;
    ball(dust,goldGlow,x,1.3+(i%6)*.35,z,.015+(i%3)*.006);
  }
  return t=>{
    staircase.rotation.y=Math.sin(t*.55)*.23;
    candles.forEach(({body,flame,base,phase})=>{ const dy=Math.sin(t*1.75+phase)*.12;body.position.y=base+dy;flame.position.y=base+.23+dy; });
    dust.rotation.y=t*.09;
  };
}

function mario(group) {
  const pink=mat('#f0b7c6',{roughness:.55,clearcoat:.18});
  const cream=mat('#fff1df',{roughness:.7});
  const red=mat('#c95769',{roughness:.42});
  const stone=mat('#dbbcae');
  const green=mat('#5cac65',{roughness:.87});
  const glow=mat('#f8c751',{metalness:.28,emissive:'#ad6821',emissiveIntensity:.2});
  const ground=reusableBase(group,'#74bd67','#f5dfae');
  const palace=new THREE.Group();palace.name='Peach Castle sculpted miniature';ground.add(palace);
  box(palace,pink,0,1.32,-.9,4.4,2.6,2.5);
  box(palace,cream,0,2.68,-.9,4.7,.2,2.8);
  box(palace,pink,0,3.6,-1.0,2.3,1.8,2.0);
  prism(palace,red,0,5.01,-1,1.72,1.15,'Peach castle main roof');
  for (const x of [-2.6,2.6]) {
    cylinder(palace,pink,x,2.0,-.3,.66,3.9,'Peach castle tower');
    prism(palace,red,x,4.68,-.3,.87,1.65,'Peach castle roof');
    ball(palace,glow,x,5.51,-.3,.14);
  }
  box(palace,mat('#643c4c'),0,.93,.43,1.08,1.86,.14,'Peach castle oak doors');
  for (const x of [-1.5,1.5]) {
    box(palace,mat('#80c5dc',{metalness:.18,clearcoat:.6}),x,1.55,.43,.52,.82,.07,'Peach arched window');
    box(palace,cream,x,1.15,.50,.62,.06,.04,'Peach castle window trim');
  }
  const question=new THREE.Group();question.name='Reactive question block';question.position.set(3.86,1.58,1.25);ground.add(question);
  box(question,glow,0,0,0,.77,.77,.77,'Question block');
  const questionFace=mat('#fff5d8',{emissive:'#e3a545',emissiveIntensity:.3});
  for(const side of [-1,1]) {
    box(question,questionFace,side*.22,-.07,.40,.13,.12,.06,'Question block detail');
    ball(question,questionFace,0,.15,.42,.17,.17,.02,'Question block emblem');
  }
  const item=ball(ground,mat('#ec5a53',{metalness:.1}),3.86,2.15,1.25,.30,.27,.30,'Super mushroom item');
  ball(ground,cream,3.86,1.94,1.25,.20,.23,.20,'Mushroom stem');
  for(const [x,z] of [[-4,1.1],[-4.5,-1.1],[4.3,-1.5]]){
    cylinder(ground,mat('#6f8f43'),x,.40,z,.13,.9,'Mushroom stalk');
    ball(ground,red,x,.98,z,.50,.27,.50,'Mushroom cap');
    ball(ground,cream,x,1.2,z,.14,.065,.14,'Mushroom spot');
  }
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.70,.045,6,30),new THREE.MeshBasicMaterial({color:'#fff2ad',transparent:true,opacity:.42}));
  ring.rotation.x=-Math.PI/2; ring.position.set(3.86,.30,1.25);ground.add(ring);
  return t=>{
    question.position.y=1.58+Math.sin(t*2.2)*.12; question.rotation.y=Math.sin(t*.7)*.15;
    item.position.y=2.15+Math.abs(Math.sin(t*1.7))*.32; item.rotation.y=t*1.05;
    ring.scale.setScalar(.82+Math.sin(t*3.4)*.18);
    ring.material.opacity=.25+Math.sin(t*3.4)*.12;
  };
}

function frozen(group) {
  const ice=mat('#a9eafb',{roughness:.12,metalness:.06,clearcoat:1,clearcoatRoughness:.05,
    transmission:.12,thickness:.65,ior:1.31});
  const cobalt=mat('#62a9d3',{metalness:.15,roughness:.24,clearcoat:.85});
  const white=mat('#e5f8ff',{roughness:.32,metalness:.04,clearcoat:.5});
  const glow=mat('#c9f8ff',{emissive:'#61c9fa',emissiveIntensity:.25,metalness:.12,roughness:.25});
  const ground=reusableBase(group,'#abddec','#a0d9f2');
  const palace=new THREE.Group();palace.name='Elsa ice palace grown geometry'; ground.add(palace);
  box(palace,ice,0,1.65,-1.03,4.6,3.25,1.85);
  box(palace,cobalt,0,3.45,-1.03,5.05,.27,2.12);
  box(palace,mat('#3c85a7',{roughness:.13}),0,1.22,-.01,1.15,2.32,.11,'Ice hall door');
  for (const x of [-2.23,-1.48,1.48,2.23]) {
    cylinder(palace,ice,x,2.82,-1.08,.42,5.5,'Faceted ice pillar');
    prism(palace,glow,x,6.05,-1.08,.61,1.55,'Ice spire');
  }
  cylinder(palace,ice,0,4.61,-1.03,.7,2.5,'Ice central spire');
  prism(palace,glow,0,6.35,-1.03,1.03,2.0,'Ice central crystal');
  const crystals=[];
  for(let i=0;i<15;i++) {
    const x=-4.6+(i%5)*2.3, z=1.4+Math.floor(i/5)*.63;
    const crystal=mesh(ground,G.oct,i%3?ice:glow,[x,.6,z],[.18,.76+(i%4)*.2,.20],'Growing ice crystal');
    crystal.rotation.y=i*.53;
    crystals.push({crystal,base:.76+(i%4)*.2,phase:i*.48});
  }
  const snow=new THREE.Group();snow.name='Floating snow crystals';group.add(snow);
  for(let i=0;i<26;i++) {
    const snowflake=mesh(snow,G.oct,white,[Math.sin(i*2.1)*4.5,2.0+(i%6)*.45,Math.cos(i*3.7)*2.5],[.028,.055,.028],'Snow particle');
    snowflake.castShadow=false;
  }
  return (t,growth=1)=>{
    const f=Math.min(1,Math.max(.02,growth));
    palace.scale.y=.05+.95*f;
    crystals.forEach(({crystal,base,phase})=>{
      const v=(.12+.88*f)*(.92+.08*Math.sin(t*.8+phase));
      crystal.scale.y=base*v;
      crystal.position.y=base*v;
      crystal.rotation.y+=.003;
    });
    snow.rotation.y=t*.08;
  };
}

export function makeFilmMiniature(id){
  const group=new THREE.Group();
  group.name=`Living Film / ${id} (actual 3D geometry)`;
  group.position.set(0,1.35,-15.1);
  const animate={wizard:hogwarts,mario,frozen}[id](group);
  return {group,animate};
}
