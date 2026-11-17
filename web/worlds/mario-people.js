import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { contactShade, emblem, mushroomCrown } from './mario-props.js';
import { addHeroCharacterArt } from './hero-character-art.js';
import { addHeroSilhouette } from './hero-silhouettes.js';
import { addHeroFaceSculpt } from './hero-face-sculpt.js';
import { refineHeroHead } from './hero-model-refinement.js';

const glove='#fff3db';
const gold='#f5c452';
const dark='#352338';
const unitCoat=new RoundedBoxGeometry(1,1,1,3,.25);
const gemShape=new THREE.OctahedronGeometry(1);
const colors={
  mario:['#ec343f','#f3bb91','#4d2b24','#1749ae','#824331'],
  luigi:['#44a853','#f4c39f','#4e302b','#2445a1','#714636'],
  driver:['#e6454f','#efbf9a','#59382d','#265bb2','#874a36'],
  peach:['#e85caa','#f7c4aa','#f2c952','#ffb4d8','#c7488d'],
  toad:['#3157c0','#edbd98','#ef4a53','#ece5cf','#905034'],
  toadGold:['#4f8d4d','#eac19b','#f7cf59','#f3ebd6','#9d623a'],
  kong:['#885139','#d6a47a','#563026','#bb3036','#8f5038'],
  kongWorker:['#a57653','#deb185','#623a2d','#45897d','#a36847'],
  kongFan:['#67434b','#c69372','#593545','#e1ac56','#815e51'],
  bowser:['#e5a149','#f5d696','#da4936','#467444','#ddab59'],
  koopa:['#ebb951','#ffe3ac','#508540','#789754','#d09e4b'],
};

function joint(parent,x,y,z){
  const node=new THREE.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}

export function makeMarioCharacter(s,id,height,style){
  const mushroom=id==='toad'||id==='toadGold';
  const kong=id.startsWith('kong');
  const turtle=id==='bowser'||id==='koopa';
  const bowser=id==='bowser';
  const peach=id==='peach';
  const plumber=!mushroom&&!kong&&!turtle&&!peach;
  const [top,skin,hair,bottom,shoe]=colors[id];
  const cloth=style?.outfitColor??top;
  const flesh=style?.skin??skin;
  const hairColor=style?.hairColor??hair;
  const feetColor=style?.shoeColor??shoe;
  const faceShape=style?.face==='slim'?.91:style?.face==='round'?1.10:1;
  const wearCap=!style||style.outfit==='classic';
  const root=new THREE.Group();
  root.scale.setScalar(height/1.99);
  const shade=contactShade(root,0,.047,.025,kong||turtle?1.64:1.24,1.30);
  if(style)shade.material=shade.material.clone();
  const body=joint(root,0,0,0);
  const torso=joint(body,0,mushroom?.66:.93,0);
  const wide=kong?1.52:bowser?1.44:1;
  const box=(color,x,y,z,w,h,d,parent)=>s.mesh(unitCoat,s.paint(color),x,y,z,w,h,d,parent);
  const ball=(color,x,y,z,wx,hy,dz,parent)=>s.ball(color,x,y,z,wx,hy,dz,parent);
  const beltColor=plumber||mushroom?bottom:cloth;
  if(peach){
    const gown=s.mesh(new THREE.LatheGeometry([
      [.16,-.21],[.37,-.45],[.51,-.72],[.55,-.86],[.50,-.90],
    ].map(([x,y])=>new THREE.Vector2(x,y)),28),s.paint(bottom),0,-.007,0,1,1,.84,torso);
    gown.material.side=THREE.DoubleSide;
    ball(cloth,-.24,-.31,0,.19,.26,.294,torso);
    ball(cloth,.24,-.31,0,.19,.26,.294,torso);
  }else{
    ball(beltColor,0,-.16,0,.337*wide,mushroom?.21:.29,.248*wide,torso);
  }
  ball(turtle?top:cloth,0,.084,0,.294*wide,mushroom?.21:.283,.224*wide,torso);
  if(plumber){
    box(bottom,0,.019,.21,.42,.35,.094,torso);
    for(const side of [-1,1]){
      box(bottom,side*.158,.189,.161,.10,.27,.124,torso);
      ball(gold,side*.146,.116,.263,.040,.039,.019,torso);
    }
  }
  if(kong){
    ball(flesh,0,.093,.217,.317,.29,.151,torso);
    if(id==='kong'){
      const tie=box('#d03537',0,.035,.373,.105,.31,.058,torso);
      tie.rotation.z=.095;
      emblem(s,torso,'DK','#c04430',0,-.056,.416,.122);
    }else{
      ball(bottom,0,.296,0,.221,.062,.201,torso);
      box(bottom,.126,.21,.319,.11,.19,.053,torso);
    }
  }
  if(turtle){
    ball(flesh,0,.012,.276*wide,.25*wide,.298,.081,torso);
    ball('#f8e0b1',0,.063,-.181,.372*wide,.416,.233,torso);
    ball(bottom,0,.095,-.252,.357*wide,.382,.247,torso);
    if(bowser)for(const [x,y] of [[-.22,-.08],[0,-.17],[.22,-.08],[-.22,.25],[.22,.25],[0,.36],[0,.08]]){
      const spike=s.cone(glove,x,y,-.502+Math.abs(x)*.17,.073,.18,torso);
      spike.rotation.x=-Math.PI/2;
    }
  }
  const head=joint(body,0,mushroom?1.105:1.475,kong?.08:0);
  const hw=(mushroom?.325:kong?.365:turtle?.37:peach?.235:.303)*faceShape;
  const depth=(kong||turtle)?.282:.235;
  if(peach)ball(hairColor,0,-.05,-.109,.318,.445,.26,head);
  ball(flesh,0,0,0,hw,mushroom?.282:.297,depth,head);
  if(mushroom)mushroomCrown(s,head,0,.274,-.013,.56,.36,'#fff0d7',hairColor);
  if(plumber){
    ball(hairColor,0,.055,-.131,.291,.242,.149,head);
    for(const side of [-1,1]){
      ball(flesh,side*hw*.99,-.017,.002,.066,.081,.063,head);
      ball(hairColor,side*hw*.88,-.022,.076,.049,.116,.053,head);
    }
    if(wearCap){
      ball(cloth,0,.203,-.044,.342,.196,.285,head);
      ball(cloth,0,.135,.191,.302,.065,.177,head);
      emblem(s,head,id==='luigi'?'L':'M',cloth,0,.221,.241,.13);
    }else{
      const length={bob:.14,braid:.205,bun:.159,twin:.164,short:.095}[style.hair];
      for(const side of [-1,1])ball(hairColor,side*.118,.194,-.025,.169,length,.218,head);
      if(style.hair==='braid')for(let i=0;i<3;i++)ball(hairColor,.203,.028-i*.057,-.095,.081,.081,.076,head);
      if(style.hair==='bun'||style.hair==='twin')ball(hairColor,.142,.299,-.12,.133,.11,.13,head);
    }
    if(id!=='driver')for(const side of [-1,1]){
      const curl=ball(hairColor,side*.085,-.092,.237,.112,.049,.040,head);
      curl.rotation.z=side*.19;
    }
  }
  if(peach){
    for(const side of [-1,1]){
      const wave=ball(hairColor,side*.17,.176,.087,.134,.126,.148,head);
      wave.rotation.z=-side*.55;
      ball('#52a9e8',side*.246,-.08,.063,.051,.061,.042,head);
      const puff=ball(cloth,side*.28,.16,.027,.112,.102,.099,torso);
      puff.rotation.z=side*.28;
    }
    s.column(gold,0,.29,-.012,.148,.074,head);
    for(const side of [-1,0,1])s.cone(gold,side*.091,.349,.059,.062,.135+(.035*(1-Math.abs(side))),head);
    s.mesh(gemShape,s.paint('#ef686f'),0,.324,.126,.051,.065,.031,head);
  }
  if(turtle||kong){
    ball(flesh,0,-.113,depth*.73,kong?.252:.271,.134,.151,head);
    ball(turtle?top:'#ad7353',0,.103,depth*.65,.277,.137,.117,head);
    if(bowser||kong)for(const side of [-1,1]){
      ball(kong?flesh:top,side*.335,.027,0,.097,.115,.095,head);
      if(bowser){
        s.cone(glove,side*.269,.313,-.045,.075,.208,head).rotation.z=side*-.34;
        s.cone(glove,side*.211,-.099,.322,.033,.091,head);
      }
    }
    if(bowser)for(let i=0;i<4;i++){
      s.cone(hairColor,0,.25+i*.025,-.14+i*.071,.093,.197,head).rotation.x=-.27;
    }
    if(kong)ball(hairColor,0,.275,-.086,.141,.124,.143,head);
  }
  const eyes=[],brows=[];
  const eyeSpan=hw*.38;
  const eyeHeight=(style?.eyes==='wide'?.111:style?.eyes==='almond'?.068:.092)*(mushroom?.85:1);
  const iris=style?.eyeColor??(turtle?'#b76326':mushroom?dark:'#4e88cc');
  const eyesY=mushroom?.028:.064;
  for(const side of [-1,1]){
    const eye=joint(head,side*eyeSpan,eyesY,depth*.93);
    ball(mushroom?dark:glove,0,0,0,.063,eyeHeight,.034,eye);
    ball(iris,0,0,.028,.039,eyeHeight*.61,.024,eye);
    ball(dark,0,0,.043,.021,eyeHeight*.43,.014,eye);
    ball(glove,-.009,.021,.054,.010,.013,.004,eye);
    eyes.push(eye);
    if(!mushroom){
      const brow=ball(bowser?hairColor:peach?'#be8659':dark,side*eyeSpan,eyesY+eyeHeight+.026,depth*.94,
        .071,style?.eyebrows==='defined'?.025:.018,.025,head);
      brow.rotation.z=(bowser?.39:style?.eyebrows==='straight'?0:-.13)*side;
      brows.push(brow);
    }
  }
  if(plumber)ball(flesh,0,-.038,depth+.045,.099,.075,.089,head);
  const mouth=ball('#6e353e',0,-.145,depth+(turtle||kong?.111:.006),.055,.020,.014,head);
  const faceSettings = { head, width: hw, eyeFront: depth*.93, eyeSpacing: eyeSpan,
    eyesY, mouthY: -.145, mouthFront: depth + .035, originalMouth: mouth };
  if(style?.accessory==='glasses'){
    for(const side of [-1,1]){
      const rim=s.mesh(new THREE.TorusGeometry(.083,.011,7,25),s.paint('#43334b'),
        side*eyeSpan,eyesY,depth+.063,1,1,1,head);
      rim.castShadow=false;
    }
    box('#43334b',0,eyesY,depth+.061,.075,.023,.023,head);
  }
  if(style?.accessory==='badge'||peach)ball(peach?'#52a9e8':gold,.022,.177,.274,.056,.058,.019,torso);
  if(style?.accessory==='scarf'){
    ball('#ffc868',0,.302,0,.196,.058,.188,torso);
    box('#ffc868',.139,.206,.193,.09,.153,.047,torso);
  }
  const arms=[],legs=[];
  let handSocket;
  for(const side of [-1,1]){
    const arm=joint(torso,side*.292*wide,.14,0);
    const size=kong?1.38:bowser?1.2:1;
    const upper=mushroom||turtle||kong?flesh:cloth;
    ball(upper,side*.034,-.161,.002,.093*size,.221*size,.087*size,arm);
    ball(turtle||kong?flesh:glove,side*.052,-.343*size,.033,.102*size,.092*size,.109*size,arm);
    if(side===1)handSocket=joint(arm,.052,-.373*size,.105);
    arms.push(arm);
    const leg=joint(body,side*.154*wide,mushroom?.448:.56,-.017);
    ball(beltColor,0,-.155,0,.14*wide,.226,.12,leg);
    ball(feetColor,0,mushroom?-.343:-.466,.084,.151*wide,.088,.194,leg);
    if(!peach)legs.push(leg);
  }
  // Film-specific fine costume details (without disturbing original joints).
  addHeroCharacterArt(id, { figure: body, torso, head });
  addHeroSilhouette(id, { figure: body, torso, head });
  const heroFace = addHeroFaceSculpt(id, faceSettings);
  refineHeroHead(id, head);
  const tool=joint(handSocket,0,0,0);
  box('#edca92',0,.033,.033,.18,.025,.23,tool);
  box('#98633c',.032,.057,.082,.034,.018,.13,tool);
  const wrench=joint(handSocket,0,0,0);
  box('#7c9bad',0,.02,.041,.038,.045,.22,wrench);
  const brace=s.mesh(new THREE.TorusGeometry(.05,.016,6,16,Math.PI*1.71),s.paint('#c8dae4'),
    0,.02,.162,1,1,1,wrench);
  brace.rotation.x=-Math.PI/2;
  const payload=box('#a67149',0,.05,.067,.18,.15,.17,handSocket);

  function pose(dt,action,time,stride,holding=false,mood='calm'){
    const step=action==='walk'?Math.sin(stride*7.4):0;
    const gain=1-Math.exp(-12*dt), wave=Math.sin(time*5.4);
    const driving=action==='drive';
    shade.visible=!driving;
    const greeting=action==='greet'||action==='talk';
    const work=['write','scrub','trade','carry','book'].includes(action);
    const shift=(a,b)=>a+(b-a)*gain;
    torso.rotation.x=shift(torso.rotation.x,driving?.13:work?.115:0);
    torso.rotation.z=shift(torso.rotation.z,step*.07);
    body.position.y=shift(body.position.y,driving?-.38:Math.abs(step)*.054);
    for(const [i,leg] of legs.entries())leg.rotation.x=shift(leg.rotation.x,driving?-1.29:step*(i?-.48:.48));
    for(const [i,arm] of arms.entries()){
      const working=work||holding||['eat','drink','throw','reach'].includes(action);
      const aim=driving?-1.34:i===1&&greeting?-.97+.35*wave:i===1&&working?(action==='eat'?-1.94:-.99):(i?step:-step)*.46;
      arm.rotation.x=shift(arm.rotation.x,aim);
      arm.rotation.z=shift(arm.rotation.z,(i?1:-1)*(driving?.03:greeting&&i?.28:.13));
    }
    head.rotation.y=shift(head.rotation.y,action==='look'?.17*Math.sin(time*1.42):0);
    head.rotation.x=shift(head.rotation.x,driving?.024:work?.11:0);
    const blink=Math.max(.13,1-.92*Math.exp(-((time%4.2-.23)**2)*950));
    for(const eye of eyes)eye.scale.y=blink*(mood==='excited'?1.24:mood==='sad'?.77:1);
    for(const [i,brow] of brows.entries())brow.position.y=shift(brow.position.y,eyesY+eyeHeight+.026+(mood==='angry'?(i?.013:-.014):0));
    mouth.scale.y=shift(mouth.scale.y,mood==='happy'||greeting?.030+Math.abs(wave)*.012:.020);
    heroFace?.update(action, mood, time, dt);
    tool.visible=action==='write'||action==='book';
    wrench.visible=action==='scrub'||action==='trade';
    payload.visible=action==='carry';
  }
  pose(1,'idle',0,0);
  return {root,handSocket,pose};
}
