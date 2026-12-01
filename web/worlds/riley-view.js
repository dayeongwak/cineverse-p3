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

function park(s) {
  floor(s,'#9bbaa1',0,0,22,22);
  s.box('#dce9d7',0,2.6,-9.3,22,5.2,.2);
  for(const [x,z] of [[-7,-5],[-3,-7],[7,-5],[8,3],[-8,4]]) {
    s.column('#795d45',x,1.16,z,.23,2.32);
    for(let i=0;i<4;i++) s.ball(i%2?'#80ad79':'#a0c78e',x+(i-1.5)*.55,3.0+(i%2)*.28,z,.9,.82,.83);
  }
  for(const [x,z] of [[-5,3],[4,1],[0,-4]]) {
    s.box('#bb9479',x,.75,z,1.95,.16,.84);
    for(const side of [-1,1]) s.box('#a58268',x+side*.72,.36,z,.11,.7,.18);
  }
  const friendA=character(s,-2.4,-1.5,.88,'#9ba8d8','#e8b69d','#614c40',.12);
  const friendB=character(s,.7,-1.3,.88,'#c98fa2','#dfbb9d','#745442',-.25);
  const ball=s.ball('#f4df91',0,.56,1.9,.25,.25,.25);
  return time => {
    friendA.rotation.y=.18*Math.sin(time*.9);
    friendB.rotation.y=.2*Math.sin(time*1.1+.7);
    ball.position.x=1.25*Math.sin(time*1.22);
    ball.position.y=.40+Math.abs(Math.sin(time*2.0))*.6;
  };
}

function movingDay(s) {
  floor(s,'#b8aaa2',0,0,22,20);
  s.box('#ded2c4',0,2.55,-8.3,21,5.1,.3);
  s.box('#ddcebe',-9.7,2.5,0,.2,5.0,18);
  s.box('#d8cbbd',9.7,2.5,0,.2,5.0,18);
  s.box('#81a8bb',2.6,3.0,-8.05,4.9,2.7,.09);
  for(const [x,z,w,h] of [[-5,-4,2.1,1.55],[3,1,1.8,1.7],[-1,3,1.6,1.2],[5,-4,1.6,1.4]]) {
    s.box('#b9946c',x,h/2,z,w,h,1.6);
    s.box('#9a785f',x,h+.02,z,w,.09,1.6);
    s.box('#cba97b',x,h*.56,z+.82,w*.83,.17,.04);
  }
  const photo=s.box('#ad8b68',-1.0,1.62,-8.0,1.56,1.20,.12);
  photo.material=s.paint('#a77e6a',false,'wood');
  s.box('#d6b89e',-1,1.62,-7.93,1.36,.95,.03);
  const riley=character(s,1.9,-2.7,.86,'#87add4','#e7bea6','#684d40',.2);
  return time => { riley.rotation.y=.16*Math.sin(time*.9); };
}

const SHOTS=[
  { title:'가족과 저녁 식사', eye:[0,1.33,1.25], look:[0,1.41,-1.73], build:kitchen, color:'#b9a490' },
  { title:'샌프란시스코 학교', eye:[.5,1.28,4.88], look:[.16,1.96,-6.85], build:classroom, color:'#b3aa9a' },
  { title:'하키 링크 위', eye:[.42,1.59,2.46], look:[.0,1.66,-7.38], build:hockey, color:'#b1c7d8' },
  { title:'새 친구들과 공원', eye:[.4,1.45,6.0], look:[-1,1.35,-1.2], build:park, color:'#a6c2a7' },
  { title:'새집에 이사 온 날', eye:[1.0,1.45,6.6], look:[-1,1.48,-5.2], build:movingDay, color:'#c4b8ac' },
];
export const RILEY_SHOT_TITLES = Object.freeze(SHOTS.map(shot=>shot.title));

// 라일리의 시선 방향과 감정 반응을 실시간으로 결합한다.
// 월드의 시간은 세컨드 단위이며, 실제 프레임레이트에 독립적으로 보간한다.
export const RILEY_EMOTIONS = Object.freeze({
  joy:      { color:'#ffe18a', yaw:-.15, pitch:.09, speed:2.0, fov:56 },
  sadness:  { color:'#88bbef', yaw:-.08, pitch:-.45, speed:.58, fov:51 },
  anger:    { color:'#fa8174', yaw:.24, pitch:.04, speed:5.2, fov:51 },
  anxiety:  { color:'#ffbd85', yaw:.35, pitch:.17, speed:9.0, fov:61 },
  curiosity:{ color:'#a4ead9', yaw:.27, pitch:.13, speed:1.8, fov:57 },
  fear:     { color:'#bb9ee0', yaw:.28, pitch:.12, speed:6.2, fov:58 },
  disgust:  { color:'#a9df94', yaw:-.28, pitch:-.10, speed:2.3, fov:52 },
});

// 테스트 가능한 순수 함수: 선택한 감정에 따른 바라볼 방향을 계산한다.
export function rileyLookDirection(emotion, time, elapsed = 99) {
  const preset=RILEY_EMOTIONS[emotion] ?? RILEY_EMOTIONS.joy;
  const impulse=Math.max(0,1-Math.max(0,elapsed)/3.4);
  const jitter=emotion==='anxiety' ? .11*Math.sin(time*12.1)+.05*Math.sin(time*17.3)
    : emotion==='anger' ? .075*Math.sign(Math.sin(time*4.0))
    : emotion==='curiosity' ? .08*Math.sin(time*.75)
    : .014*Math.sin(time*.8);
  return {
    yaw: preset.yaw*(.38+.62*impulse) + jitter,
    pitch: preset.pitch*(.4+.6*impulse)+.014*Math.sin(time*.6),
    fov: preset.fov,
    color: preset.color,
    impulse,
  };
}

// A mixed memory has one dominant voice for character acting but its color,
// gaze and camera are a weighted blend of all captured feelings.
export function blendedRileyLookDirection(mix, time, elapsed = 99) {
  const weights = Object.entries(mix ?? {}).filter(([id, weight]) =>
    !!RILEY_EMOTIONS[id] && Number.isFinite(weight) && weight > 0);
  if (!weights.length) return rileyLookDirection('joy',time,elapsed);
  const total = weights.reduce((sum,[,weight])=>sum+weight,0);
  const direction = { yaw:0,pitch:0,fov:0,color:'#ffffff',impulse:0 };
  const color = new THREE.Color(0);
  for (const [id,weight] of weights) {
    const amount = weight / total;
    const sample = rileyLookDirection(id,time,elapsed);
    direction.yaw+=sample.yaw*amount;
    direction.pitch+=sample.pitch*amount;
    direction.fov+=sample.fov*amount;
    direction.impulse+=sample.impulse*amount;
    color.add(new THREE.Color(sample.color).multiplyScalar(amount));
  }
  direction.color='#'+color.getHexString();
  return direction;
}

function consoleEffects(s) {
  const ids=['joy','sadness','anger','fear','disgust','anxiety','curiosity'];
  const colors=ids.map(id=>RILEY_EMOTIONS[id].color);
  const buttons=ids.map((id,i)=>{
    const x=(i-3)*.90;
    const rim=s.column('#eee0f4',x,1.303,-1.77,.20,.06);
    rim.castShadow=false;
    const button=s.ball(colors[i],x,1.352,-1.77,.145,.068,.145);
    button.material=new THREE.MeshStandardMaterial({
      color:colors[i],emissive:colors[i],emissiveIntensity:.36,
      roughness:.22,metalness:.16,
    });
    return {id,button,base:button.position.y};
  });
  const pivot=new THREE.Group();
  pivot.position.set(0,1.33,-2.19);
  s.group.add(pivot);
  s.column('#e4d3ed',0,.06,0,.095,.12,pivot);
  s.column('#b9c5dd',0,.29,0,.043,.51,pivot);
  s.ball('#e7bed8',0,.57,0,.13,.13,.13,pivot);
  const ring=s.mesh(new THREE.TorusGeometry(.48,.044,8,48),
    new THREE.MeshBasicMaterial({color:'#dfbcf5',transparent:true,opacity:.34,depthWrite:false}),
    0,1.6,-2.17,1,1,1);
  ring.rotation.x=Math.PI/2;
  ring.castShadow=false;
  s.effects.push(time=>{
    const cue=s.group.userData.emotionCue;
    const elapsed=cue && Number.isFinite(cue.startedAt) ? time-cue.startedAt : Infinity;
    const active=elapsed>=0 && elapsed<4.25;
    const intensity=active ? Math.sin(Math.PI*Math.min(1,elapsed/4.25))**2 : 0;
    for(const {id,button,base} of buttons){
      const selected=cue?.emotion===id;
      const lift=selected?intensity:0;
      button.position.y=base-.075*lift;
      button.material.emissiveIntensity=.3+(selected?1.15*intensity:0);
    }
    pivot.rotation.z=active ? -.48*intensity*Math.sin(elapsed*6.1) : .08*Math.sin(time*1.1);
    ring.material.opacity=.22+.52*intensity;
    ring.scale.setScalar(1+intensity*.48);
  });
}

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
  const smoothLook=new THREE.Vector3();
  let index=0;
  let lastFrame=-Infinity;
  let lastClock=0;
  let lastEmotion='reset';
  let reactionStarted=-Infinity;
  let emotion='joy';
  let memoryMix=null;
  let playbackStarted=-Infinity;

  consoleEffects(s);

  const focusPoints=[
    {joy:[-1.1,1.38,-1.18],sadness:[0,.72,-.09],anger:[1.24,1.45,-1.38],
      anxiety:[-4.15,1.20,-5.9],curiosity:[2.44,2.83,-7.04]},
    {joy:[-.95,1.9,-5.91],sadness:[.5,.8,-2.70],anger:[-2.85,1.2,-3.5],
      anxiety:[5.8,1.1,1.1],curiosity:[.6,2.79,-7.59]},
    {joy:[0,1.22,-10.2],sadness:[0,.22,-2.65],anger:[-1.2,1.5,-10.2],
      anxiety:[10,1.55,-7],curiosity:[-2.2,1.30,-5.38]},
    {joy:[-2.4,1.5,-1.5],sadness:[-5,1.0,3],anger:[-1.2,1.4,0],
      anxiety:[7,1.2,-5],curiosity:[.7,1.3,-1.3]},
    {joy:[-1,1.6,-8],sadness:[3,1.4,1],anger:[-5,1.0,-4],
      anxiety:[2.6,3,-8],curiosity:[-1,1.6,-7.93]},
  ];

  function setEmotion(id) {
    if(RILEY_EMOTIONS[id])emotion=id;
  }

  function react(id) {
    setEmotion(id);
    memoryMix=null;
    reactionStarted=lastClock;
    lastFrame=-Infinity;
  }

  function controlEmotion(id) {
    if(!RILEY_EMOTIONS[id])return false;
    react(id);
    const previous=s.group.userData.emotionCue;
    s.group.userData.emotionCue={
      emotion:id, serial:(previous?.serial??0)+1, startedAt:null,
    };
    return true;
  }

  function render(renderer,time) {
    if(time>=lastFrame && time-lastFrame<1/24) return;
    const dt=Number.isFinite(lastFrame) ? THREE.MathUtils.clamp(time-lastFrame,.001,.10) : .10;
    lastFrame=time;
    lastClock=time;
    const spec=SHOTS[index];
    if(!shots.has(index)){
      const scene=new THREE.Scene();
      scene.background=new THREE.Color(spec.color);
      const fill=new THREE.HemisphereLight('#fff1de','#aea0ae',2.10);
      scene.add(fill);
      const light=new THREE.DirectionalLight('#ffeddf',1.7);
      light.position.set(-6,8,3);
      scene.add(light);
      const animate=spec.build(createStage(scene,[]));
      shots.set(index,{scene,animate,fill,light});
    }
    const shot=shots.get(index);
    const move=memoryMix
      ? blendedRileyLookDirection(memoryMix,time,time-reactionStarted)
      : rileyLookDirection(emotion,time,time-reactionStarted);
    const impulse=move.impulse;
    const focus=focusPoints[index][emotion] ?? focusPoints[index].curiosity;
    const amount=.24+.45*impulse;
    const goal=new THREE.Vector3(...spec.look).lerp(new THREE.Vector3(...focus),amount);
    const distance=Math.hypot(goal.x-spec.eye[0],goal.z-spec.eye[2]);
    goal.x+=Math.sin(move.yaw)*distance*.46;
    goal.y+=Math.sin(move.pitch)*distance*.38;
    if(!Number.isFinite(smoothLook.x) || lastEmotion==='reset') smoothLook.copy(goal);
    const response=1-Math.exp(-(emotion==='anger'?8:emotion==='anxiety'?10:3.3)*dt);
    smoothLook.lerp(goal,response);
    lastEmotion=emotion;

    camera.position.set(...spec.eye);
    const breathing=.016*Math.sin(time*1.28);
    camera.position.x+=.025*Math.sin(time*.62)+(emotion==='anxiety'?.020*Math.sin(time*10):0);
    camera.position.y+=breathing+(emotion==='sadness'?-.065*impulse:0);
    camera.fov=THREE.MathUtils.lerp(camera.fov,move.fov,1-Math.exp(-3*dt));
    // A shot starts close to the remembered event and eases out over 8s.
    if (Number.isFinite(playbackStarted)) {
      const age=Math.max(0,time-playbackStarted);
      const fade=Math.max(0,1-age/8);
      camera.position.z += .16*fade;
      camera.position.x += .07*Math.sin(age*.9)*fade;
    }
    camera.updateProjectionMatrix();
    camera.lookAt(smoothLook);

    const cueColor=new THREE.Color(move.color);
    const ambience=new THREE.Color(spec.color).lerp(cueColor,.09+.13*impulse);
    shot.scene.background.copy(ambience);
    shot.fill.color.copy(new THREE.Color('#fff1de').lerp(cueColor,.08+.16*impulse));
    shot.light.intensity=1.7+impulse*.42;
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
    render,react,controlEmotion,setEmotion,
    next() { index=(index+1)%SHOTS.length;memoryMix=null;lastFrame=-Infinity;lastEmotion='reset'; },
    selectMemory(memory) {
      const shot = Number(memory?.shotIndex);
      if (Number.isInteger(shot) && shot >= 0 && shot < SHOTS.length) {
        index = shot;
        lastFrame = -Infinity;
        lastEmotion = 'reset';
      }
      if (memory?.emotion) react(memory.emotion);
      if (memory?.emotionMix) memoryMix={...memory.emotionMix};
      playbackStarted=lastClock;
    },
    get shotIndex() { return index; },
    get title() { return SHOTS[index].title; },
    get emotion() { return emotion; },
    get emotionMix() { return memoryMix ? {...memoryMix} : null; },
  };
}
