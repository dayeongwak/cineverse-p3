import * as THREE from 'three';
import { createStage } from './stage.js';

function character(s, x, z, scale, clothes, skin, hair, direction = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.rotation.y = direction;
  s.group.add(g);
  s.ball(clothes, 0, .97, 0, .31, .48, .22, g);
  for (const side of [-1, 1]) {
    s.column(clothes, side*.14, .31, 0, .111, .62, g);
    s.ball(clothes, side*.28, 1.03, .07, .117, .24, .111, g);
    s.ball(skin, side*.30, .87, .184, .093, .091, .098, g);
    s.ball(skin, side*.235, 1.54, .007, .052, .096, .064, g);
  }
  const head=new THREE.Group();
  head.position.y=1.51;
  g.add(head);
  s.ball(skin, 0, .045, .047, .244, .28, .213, head);
  s.ball(hair, 0, .159, -.058, .252, .254, .218, head);
  const fringe=s.ball(hair,-.098,.209,.112,.162,.122,.121,head);
  fringe.rotation.z=.52;
  s.ball(skin,.0,.036,.258,.054,.053,.044,head);
  for(const side of [-1,1]){
    s.ball('#fff2e6',side*.083,.101,.236,.052,.041,.029,head);
    s.ball('#453c49',side*.076,.10,.258,.024,.026,.014,head);
  }
  s.box('#896463',0,-.067,.23,.092,.017,.015,head);
  return head;
}

function floor(s,color,x,z,w,d) {
  s.box(color,x,-.06,z,w,.12,d);
}

function kitchen(s) {
  floor(s,'#b39a82',0,0,21,19);
  s.box('#b8afa3',0,2.55,-7.45,19,5.1,.3);
  s.box('#a49683',-8.7,2.55,0,.3,5.1,15);
  s.box('#c1ad9a',-4.15,.76,-5.9,6.8,1.52,1.89);
  s.box('#eee3ce',-4.15,1.55,-5.87,6.99,.15,1.92);
  s.box('#dad6cb',-6.65,1.46,-6.67,1.42,2.92,1.2);
  for(let i=0;i<4;i++)s.box('#977e6d',-6.45+i*1.57,2.83,-6.78,1.38,1.24,.64);
  for(const x of [2.44,5]) {
    s.box('#ddd0bd',x,2.83,-7.21,2.53,2.58,.23);
    s.box('#8cabb2',x,2.83,-7.04,2.29,2.28,.076);
    s.box('#e4d4bd',x,2.83,-6.98,.086,2.3,.08);
    s.box('#e4d4bd',x,2.83,-6.98,2.3,.086,.08);
  }
  s.box('#826951',0,.65,-.09,3.78,.16,2.19);
  for(const x of [-1.61,1.61])for(const z of [-.94,.78])s.box('#765b4d',x,.33,z,.135,.66,.135);
  const tableware=(x,z)=>{
    s.column('#e8d2b1',x,.747,z,.29,.039);
    s.ball('#9b7e58',x,.782,z,.184,.031,.173);
    s.column('#d6b39a',x+.41,.823,z-.02,.078,.177);
  };
  for(const [x,z] of [[-1.05,-.55],[1.1,-.49],[0,.73]])tableware(x,z);
  s.column('#846b59',0,3.56,-.26,.032,1.21);
  s.cone('#e3c492',0,2.92,-.26,.67,.47);
  s.cylinderLight(0,2.72,-.26,'#ffd9a5',9,9);
  const mom=character(s,-1.1,-1.18,.86,'#a87981','#ebc4aa','#664c43',.12);
  const dad=character(s,1.24,-1.38,.89,'#708282','#d7ab89','#524742',-.22);
  return time=>{
    mom.rotation.y=.14*Math.sin(time*1.3);
    mom.rotation.x=.058*Math.sin(time*1.9);
    dad.rotation.y=.22*Math.sin(time*.92+.7);
  };
}

function classroom(s) {
  floor(s,'#a59486',0,0,20,20);
  s.box('#d5c0a8',0,3,-8,20,6,.32);
  s.box('#d9c7b2',-9,3,0,.32,6,16);
  s.box('#846b59',.6,2.79,-7.78,8.7,3.14,.29);
  s.box('#527067',.6,2.8,-7.59,8.34,2.80,.09);
  s.label('Welcome to San Francisco',.6,3.15,-7.47,6.15,'#d7dcd0');
  for(let row=0;row<4;row++){
    for(const x of [-5.8,-2.85,2.85,5.8]){
      const z=-3.5+row*2.30;
      s.box('#a47e5e',x,.87,z,1.5,.14,.84);
      for(const off of [-.62,.62])s.box('#898888',x+off,.42,z,.10,.83,.60);
      s.box('#929eaf',x,.72,z+.63,.88,.63,.13);
      if(row!==3 && (row+Math.round(x+9))%2===0)character(s,x,z+.79,.61,'#a37c89','#d9b092','#6c5148',Math.PI);
    }
  }
  const teacher=character(s,-.95,-5.91,1.25,'#677d91','#e9c3a9','#795c4e',0);
  return time=>{teacher.rotation.y=.24*Math.sin(time*1.09);};
}

function hockey(s) {
  floor(s,'#b5d2e2',0,0,22,28);
  for(const z of [-7,0,7])s.box(z===0?'#b05667':'#688fae',0,.018,z,20,.019,.17);
  for(const side of [-1,1]) {
    s.box('#d8e8ed',side*10.5,.79,0,.25,1.57,26);
    s.box('#637f9d',side*10.5,1.62,0,.26,.135,26);
    s.box('#d9b675',side*10.34,.08,0,.1,.14,26);
  }
  for(const x of [-1.23,1.23])s.column('#ab5d68',x,.70,-10.2,.075,1.40);
  s.box('#ab5d68',0,1.40,-10.2,2.45,.15,.16);
  for(let j=0;j<11;j++) s.box('#c9d4db',-1.25+j*.25,.70,-10.32,.023,1.36,.05);
  for(let j=0;j<6;j++)s.box('#c9d4db',0,.18+j*.21,-10.32,2.43,.024,.05);
  s.box('#536c89',0,3.3,-13.6,22,6.6,.34);
  s.label('SAN FRANCISCO',0,4.39,-13.25,5.1,'#b1def2');
  const skater=character(s,-2.5,-5,.82,'#367eab','#eec6ad','#395574',.4);
  const skaterRoot=skater.parent;
  const puck=s.column('#252b35',-.76,.04,-2.65,.087,.073);
  return time=>{
    skaterRoot.position.x=-2.2+Math.sin(time*1.4)*1.75;
    skaterRoot.position.z=-5.38+Math.cos(time*1.4)*.91;
    skaterRoot.rotation.y=.58*Math.cos(time*1.4);
    puck.position.x=-.76+Math.sin(time*.95)*.89;
  };
}

const SHOTS=[
  { title:'가족과 저녁 식사', eye:[0,1.33,1.25], look:[0,1.41,-1.73], build:kitchen, color:'#b9a490' },
  { title:'샌프란시스코 학교', eye:[.5,1.28,4.88], look:[.16,1.96,-6.85], build:classroom, color:'#b3aa9a' },
  { title:'하키 링크 위', eye:[.42,1.59,2.46], look:[.0,1.66,-7.38], build:hockey, color:'#b1c7d8' },
];

export function createRileyView(s, x, y, z) {
  const target=new THREE.WebGLRenderTarget(640,360,{depthBuffer:true});
  const display=s.mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map:target.texture,toneMapped:false,
  }),x,y,z,13.5,7.594,1);
  display.name='라일리의 시점';
  display.castShadow=false;
  display.receiveShadow=false;
  const camera=new THREE.PerspectiveCamera(55,16/9,.05,80);
  const shots=new Map();
  let index=0;
  let lastFrame=-Infinity;

  function render(renderer,time) {
    if(time>=lastFrame && time-lastFrame<1/24) return;
    lastFrame=time;
    const spec=SHOTS[index];
    if(!shots.has(index)){
      const scene=new THREE.Scene();
      scene.background=new THREE.Color(spec.color);
      scene.add(new THREE.HemisphereLight('#fff1de','#aea0ae',2.10));
      const light=new THREE.DirectionalLight('#ffeddf',1.7);
      light.position.set(-6,8,3);
      scene.add(light);
      const animate=spec.build(createStage(scene,[]));
      shots.set(index,{scene,animate});
    }
    const shot=shots.get(index);
    camera.position.set(...spec.eye);
    camera.position.x+=.033*Math.sin(time*.62);
    camera.position.y+=.017*Math.sin(time*1.28);
    camera.lookAt(...spec.look);
    shot.animate(time);
    const previous=renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try {
      renderer.clear();
      renderer.render(shot.scene,camera);
    } finally {
      renderer.setRenderTarget(previous);
    }
  }

  return {
    render,
    next() { index=(index+1)%SHOTS.length;lastFrame=-Infinity; },
    get title() { return SHOTS[index].title; },
  };
}
