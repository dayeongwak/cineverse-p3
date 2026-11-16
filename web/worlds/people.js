import * as THREE from 'three';
import { CAST } from './cast.js';
import { createZootopiaCharacterAssets } from '../zootopia-assets.js';
import { FACES, addCharacterDetails, addFoxEar } from './looks.js';
import { luggage, suitcase } from './journey-props.js';

const INK = '#282230';
const WALK_DIST = 2.25;
const ANIMALS = new Set(['rabbit','fox','buffalo','cheetah','sloth','gazelle','mouse','sheep','lion','bear']);
const angleDelta = (a, b) => Math.atan2(Math.sin(b-a), Math.cos(b-a));
const TURN_BLEND = (dt) => 1 - Math.exp(-10 * dt);

function joint(parent, x, y, z) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  parent.add(pivot);
  return pivot;
}

export function makeModel(s, id, species, colors, height, traits = {}) {
  const style = traits.style;
  const face = style ? {
    width:{round:.312,soft:.275,slim:.241}[style.face],
    length:style.face==='slim'?.359:.322,
    iris:style.eyeColor,
    eyes:style.eyes==='wide'?1.16:1,
  } : FACES[id] || {};
  const [outfit, skin, hair] = colors;
  const root = new THREE.Group();
  root.name = 'NPC position';
  const figure = joint(root, 0, 0, 0);
  const size = height / 2.25;
  figure.scale.setScalar(size);
  const torso = joint(figure, 0, .95, 0);
  const head = joint(torso, 0, .84, 0);
  const eyes = [], brows = [];
  let mouth = null;
  const shoulders = [];
  const legs = [];
  const workProps = new Map();
  const { ball, box, cone, column, glow } = s;
  const animal = ANIMALS.has(species);
  let width = species === 'anger' ? .55 : species === 'sadness' ? .47 : species === 'fear' ? .30 : .35;
  if (species === 'buffalo' || species === 'lion' || species === 'bear') width = .49;
  if (species === 'joy') width = .28;
  if (['harry','hermione','ron'].includes(id)) width = .302;
  if (species === 'kamaji' || species === 'olaf') width = .43;
  if(traits.wide)width*=1.49;
  if(traits.headScale)head.scale.setScalar(traits.headScale);

  if(species==='shadow'){
    const material=new THREE.MeshStandardMaterial({color:outfit,transparent:true,opacity:.73,roughness:1,depthWrite:false});
    ball(outfit,0,.03,0,.34,.63,.25,torso).material=material;
    ball(skin,0,.12,.025,.25,.32,.23,head).material=material;
    ball(outfit,0,.34,.012,.30,.078,.27,head).material=material;
  } else if(species==='spiritMask'||species==='troll'){
    const troll=species==='troll';
    ball(outfit,0,-.22,0,.43,.57,.30,torso);
    ball(skin,0,-.08,.049,.31,.37,.26,head);
    ball(hair,0,-.16,.212,.114,.103,.095,head);
    for(const side of [-1,1]){
      ball(hair,side*.25,.144,.079,.103,.18,.088,head);
      ball(INK,side*.083,.029,.291,.024,.045,.018,head);
      ball(outfit,side*.29,-.17,0,.11,.30,.14,torso);
    }
    if(troll)for(let i=0;i<7;i++)ball('#64816c',(i-3)*.085,.225+.026*(i%3),.04,.092,.093,.091,head);
  } else if (species === 'noface') {
    ball(outfit,0,.15,0,.43,1.03,.36,torso);
    ball(skin,0,.15,.278,.23,.33,.084,head);
    for(const x of [-.084,.084]) {
      ball(INK,x,.19,.357,.026,.044,.017,head);
      box(hair,x,.03,.358,.047,.092,.026,head);
    }
    ball(INK,0,-.049,.361,.042,.029,.022,head);
    for (const x of [-.108,.108]) {
      const mark=ball(hair,x,.277,.355,.041,.016,.011,head);
      mark.rotation.z=x*2;
    }
  } else if (species === 'olaf') {
    ball(skin,0,.47,0,.40,.46,.39,figure);
    ball(skin,0,.15,0,.31,.34,.31,torso);
    ball(skin,0,.02,0,.33,.43,.30,head);
    for (const x of [-.10,.10]) {
      ball('#fff9ed',x,.115,.255,.085,.095,.08,head);
      ball(INK,x+.025,.118,.323,.037,.041,.024,head);
    }
    const carrot = cone('#f89938',0,.035,.39,.084,.36,head);
    carrot.rotation.x = Math.PI/2;
    ball(INK,0,-.149,.266,.161,.064,.049,head);
    box('#fffbec',0,-.098,.306,.091,.068,.039,head);
    for (let i=0;i<3;i++) {
      const branch=box(hair,(i-1)*.12,.45,0,.035,.25,.038,head);
      branch.rotation.z=(1-i)*.31;
      ball(INK,0,-.28+i*.28,i===0?.355:.306,.054,.053,.036,torso);
    }
  } else if (species === 'snake') {
    const coil = new THREE.CatmullRomCurve3([
      [-.85,.18,-.66],[.41,.23,-.70],[.57,.27,-.14],[.07,.42,.1],[-.2,1.15,.03],[.05,1.83,.06],
    ].map(v => new THREE.Vector3(...v)));
    s.mesh(new THREE.TubeGeometry(coil, 30, .19, 8, false), s.paint(skin),
      0,0,0,1,1,1,figure);
    ball(skin,0,.12,.05,.30,.27,.34,head);
    ball(hair,0,.028,.21,.24,.15,.23,head);
    for(const x of [-.122,.122]) {
      ball('#fff5de',x,.19,.305,.073,.094,.048,head);
      ball(INK,x,.194,.346,.025,.059,.018,head);
    }
  } else if (species === 'sven') {
    torso.position.set(0,1.11,-.20);
    head.position.set(0,.54,.60);
    ball(outfit,0,0,0,.47,.49,.78,torso);
    ball(skin,0,.01,.42,.34,.46,.48,torso);
    ball(skin,0,.04,.11,.34,.35,.39,head);
    ball(hair,0,-.10,.35,.23,.19,.24,head);
    ball(INK,0,-.076,.532,.103,.067,.056,head);
    for(const side of [-1,1]) {
      ball('#faf2df',side*.17,.14,.40,.083,.112,.052,head);
      ball(INK,side*.172,.13,.446,.031,.068,.026,head);
      for(let i=0;i<3;i++) {
        const antler=box('#89786b',side*(.25+i*.12),.31+i*.11,0,.059,.31,.066,head);
        antler.rotation.z=side*(-.24+i*.19);
      }
      for(const z of [-.57,.31]) {
        const leg=joint(figure,side*.27,.92,z);
        ball(outfit,0,-.34,0,.107,.45,.12,leg);
        box(INK,0,-.83,.04,.18,.18,.24,leg);
        legs.push(leg);
      }
    }
    box('#764b46',0,0,.22,.72,.80,.18,torso);
  } else {
    const baseWidth=traits.largeHead?.43:animal?width*.9:.275;
    const headWidth=style&&animal?baseWidth*face.width/.275:face.width||baseWidth;
    if (species === 'anger') {
      box(outfit,0,.06,0,.86,.82,.47,torso);
      box(skin,0,.11,0,.88,.62,.59,head);
    } else {
      ball(outfit,0,.13,0,width,.59,species === 'joy' ? .17 : .25,torso);
      ball(skin,0,.08,0,headWidth,face.length || .33,headWidth*.96,head);
      if (!animal) {
        ball(skin,0,-.076,.063,headWidth*.77,(face.length || .33)*.51,headWidth*.76,head);
        ball(hair,0,.218,-.062,headWidth*1.035,.231,headWidth*.94,head);
        const fringe=ball(hair,-headWidth*.52,.222,.145,.154,.135,.12,head);
        fringe.rotation.z=.61;
        if(style?.hair==='bob'){
          for(const x of [-1,1])ball(hair,x*headWidth*.89,.056,-.029,.082,.262,.193,head);
        }
        if(style?.hair==='twin'){
          for(const x of [-1,1])ball(hair,x*headWidth*.75,.353,-.119,.127,.133,.121,head);
        }
        if(style?.hair==='braid'){
          for(let i=0;i<5;i++)ball(hair,.22-i*.013,.072-i*.088,-.207,.076-i*.008,.081,.087,head);
        }
      }
    }

    const eyeFront = species === 'anger' ? .300 : headWidth * .90;
    const eyeSpace = species === 'anger' ? .151 : headWidth * .385;
    const iris = face.iris || INK;
    const eye = face.eyes || 1;
    const irisSize = face.irisSize || 1;
    for(const x of [-eyeSpace, eyeSpace]) {
      const gaze=joint(head,x,.126,eyeFront);
      const aperture=style?.eyes==='almond'?.73:1;
      ball('#fff8ef',0,0,0,.065*eye,.082*eye*aperture,.040,gaze);
      ball(iris,.006,.001,.034,.032*eye*irisSize,.046*eye*irisSize*aperture,.020,gaze);
      ball(INK,.010,0,.050,.017*eye,.029*eye*aperture,.015,gaze);
      ball('#fffaf2',-.001,.021,.062,.010*eye,.012*eye,.006,gaze);
      eyes.push(gaze);
      const brow=box(animal&&!style?skin:hair,x,.199+.045*eye,eyeFront+.008,.095*eye,style?.eyebrows==='defined'?.027:.018,.032,head);
      const incline=style?.eyebrows==='straight'?0:style?.eyebrows==='defined'?.22:.12;
      brow.rotation.z=Math.sign(x)*incline;
      brows.push({node:brow,angle:brow.rotation.z,y:brow.position.y});
      if (traits.glasses) {
        const rim = new THREE.TorusGeometry(.086*eye,.010,7,20);
        s.mesh(rim,s.paint('#393541'),x,.126,eyeFront+.052,1,1,1,head);
      }
    }
    if (traits.glasses) box('#383640',0,.133,eyeFront+.062,.081,.019,.026,head);
    if (traits.scar) {
      const scar = box('#a96252',.079,.277,.243,.018,.080,.029,head);
      scar.rotation.z=.55;
    }
    if (animal) {
      const noseZ = species === 'fox' ? .46 : eyeFront + .16;
      ball(hair,0,-.028,eyeFront+.042,species === 'fox' ? .21 : .16,.115,noseZ-eyeFront,head);
      ball('#4d3540',0,.016,noseZ,.066,.039,.055,head);
      if(style)mouth=ball('#6b4351',0,-.071,noseZ-.035,.057,.015,.026,head);
      for(const side of [-1,1]) {
        const longEars = species==='rabbit';
        const ex=side*width*.66;
        if (species==='fox') {
          addFoxEar(s, head, ex, side*-.26, skin);
        } else if (longEars) {
          const ear = ball(skin,ex,.57,-.018,.076,.35,.073,head);
          ear.rotation.z=side*-.17;
          const inner=ball('#ca99ab',ex,.57,.046,.043,.277,.027,head);
          inner.rotation.z=ear.rotation.z;
        } else {
          ball(skin,ex,.305,-.008,.116,.13,.068,head);
          if (['buffalo','gazelle'].includes(species)) {
            const horn=cone('#d6c8a7',ex*1.38,.394,-.017,.081,species==='gazelle'?.43:.28,head);
            horn.rotation.z=side*-.58;
          }
        }
      }
      if (species==='lion') ball(hair,0,.03,-.12,.44,.47,.24,head);
      if (species==='sheep') {
        for (let i=0;i<7;i++) ball(hair,Math.sin(i*1.73)*.21,.24+(i%3)*.045,-.12,.145,.13,.16,head);
      }
      if (species==='cheetah') {
        for(let i=0;i<12;i++) {
          const a=i*2.399;
          ball('#795943',Math.cos(a)*width*.62,.25+Math.sin(a)*.17,.215,.027,.027,.019,head);
        }
      }
      if (species==='fox') {
        const tail = ball(skin,.13,.02,-.38,.145,.47,.15,torso);
        tail.rotation.x=.71;
        const tip=ball(hair,.13,-.30,-.70,.116,.142,.13,torso);
        tip.rotation.x=.71;
      }
    } else {
      const nose = face.nose || 1;
      ball(skin,0,.040,eyeFront+.025,.044*nose,.063*nose,.042*nose,head);
      mouth=ball('#965b65',0,-.082,eyeFront+.029,.065,.016,.023,head);
      if(face.freckles) for(const side of [-1,1]) {
        for(let i=0;i<5;i++) ball('#ab7060',side*(.092+i*.018),.043+Math.sin(i*2)*.011,
          eyeFront-.007-i*.010,.007,.006,.006,head);
      }
    }

    if(traits.longHair || traits.pony || traits.bun || traits.braid) {
      const hairLength = traits.longHair ? .36 : .21;
      ball(hair,0,.062,-.170,.253,hairLength,.146,head);
      if (traits.pony || traits.bun) ball(hair,0,traits.bun?.36:.14,-.254,.146,traits.bun?.13:.26,.135,head);

    }
    if(traits.beard) ball(hair,0,-.207,eyeFront-.058,.139,.21,.105,head);
    if(traits.hat) {
      column(outfit,0,.34,0,.345,.045,head);
      if (traits.hat==='witch') cone(outfit,-.025,.57,0,.214,.47,head);
      else ball(outfit,0,.36,-.018,.28,.105,.27,head);
    }
    if (traits.cloak) {
      const cape=box(outfit,0,-.103,-.218,width*1.94,1.00,.061,torso);
      cape.rotation.x=-.14;
    }
    if(traits.dress){
      const skirt=new THREE.CylinderGeometry(width*.66,width*1.55,.85,15);
      s.mesh(skirt,s.paint(outfit),0,.43,0,1,1,1,figure);
    }
    if(traits.scarf) {
      box(traits.scarf,0,.615,.155,.194,.088,.224,torso);
      box(traits.scarf,.008,.433,.258,.075,.369,.04,torso);
      if(species==='fox') for(let i=0;i<3;i++){
        const stripe=box('#bd6672',.01,.336+i*.08,.282,.069,.025,.025,torso);
        stripe.rotation.z=.32;
      }
    }
    if(traits.badge) ball('#d5b267',.155,.43,.218,.055,.064,.026,torso);
    if(traits.apron) box(traits.apron,0,.095,.217,.29,.49,.086,torso);
    if(style&&traits.vest){
      for(const side of [-1,1]){
        const panel=box(traits.vest,side*.112,.178,.211,.205,.544,.107,torso);
        panel.rotation.z=side*.06;
      }
    }
    if(style&&traits.trim&&!traits.vest){
      box(traits.trim,0,.152,.244,.037,.782,.034,torso);
      for(const x of [-.13,.13])box(traits.trim,x,-.013,.222,.104,.042,.057,torso);
    }
  }

  if (!['snake','sven'].includes(species)) {
    for(const side of [-1,1]) {
      const shoulder=joint(torso,side*width,.40,0);
      shoulders.push(shoulder);
      const sleeve = species === 'olaf' ? hair : ['joy','disgust'].includes(species) ? skin : outfit;
      const arm=ball(sleeve,0,-.235,0,species==='olaf'?.027:species==='joy'?.070:.098,.29,.093,shoulder);
      arm.rotation.z=side*.12;
      ball(species==='olaf'?hair:skin,side*.018,-.51,.018,.079,.095,.075,shoulder);
      if (species==='kamaji') for(let i=0;i<2;i++) {
        const extra=ball(outfit,side*(.13+i*.10),-.20-i*.145,-.041,.085,.29,.072,shoulder);
        extra.rotation.z=side*(.61+i*.22);
        ball(skin,side*(.29+i*.22),-.39-i*.035,-.007,.068,.084,.062,shoulder);
      }
      if (species!=='noface') {
        const leg=joint(figure,side*(width*.48),.76,0);
        legs.push(leg);
        const trousers = id === 'nick' ? '#7f6e5c' : id === 'judy' ? '#435a76' : '#34353e';
        ball(species==='olaf'?skin:trousers,0,-.29,0,.095,.351,.104,leg);
        box(style?.shoeColor??(species==='olaf'?skin:'#353039'),0,-.66,.05,.19,.15,.29,leg);
      }
    }
  }

  addCharacterDetails(s, id, { figure, torso, head, shoulders, width, skin });

  const hand = shoulders[1] || torso;
  const handSocket = joint(hand,.017,shoulders.length ? -.51:.19,.118);
  function prop(action, build) {
    if(style)return;
    const g=joint(hand,.017,shoulders.length ? -.51:.19,.118);
    build(g);
    g.visible=false;
    workProps.set(action,g);
  }
  prop('wand', g=>{const wand=box('#b09576',0,-.034,.063,.032,.34,.032,g);wand.rotation.x=.68;glow('#e9a1ff',0,-.166,-.045,.049,g);});
  prop('book', g=>{box('#75504d',-.086,.015,.099,.235,.162,.054,g);box('#f0dac0',-.086,.024,.127,.204,.139,.034,g);});
  prop('write', g=>{box('#bdab88',-.065,.027,.095,.20,.17,.05,g);box('#eee0be',-.069,.034,.134,.162,.13,.021,g);});
  if(!traits.equipment){
    prop('carry',g=>{
      if(species==='human')suitcase(s,g,-.062,-.221,.11,'#82604b',.39);
      else {
        box('#ad9874',-.10,.008,.05,.28,.23,.27,g);
        box('#7a614e',-.10,.125,.05,.063,.018,.28,g);
      }
    });
  }
  prop('scrub', g=>box('#d1a66e',0,.012,.04,.19,.077,.117,g));
  prop('stoke', g=>box('#8e7260',0,-.175,.017,.046,.48,.045,g));
  prop('lever', g=>box('#aeb7ba',0,-.07,.036,.048,.22,.052,g));
  prop('eat', g=>ball('#b8754e',0,.023,.05,.101,.077,.107,g));
  prop('trade', g=>box('#a88e63',0,.026,.06,.187,.152,.186,g));
  prop('memory', g=>glow(species==='sadness'?'#9ad8ff':'#ffe18d',0,.047,.09,.114,g));
  prop('offer', g=>glow('#eac379',0,.054,.06,.088,g));
  prop('sing', g=>{column('#464750',0,.008,.02,.027,.16,g);ball('#969aa5',0,.092,.02,.046,.046,.043,g);});
  prop('ice', g=>{s.mesh(new THREE.OctahedronGeometry(.155),s.paint('#b4edff',true),0,.048,.072,1,1.32,1,g);});

  let visibleProp = null;

  function pose(dt, action, time, stride, holding=false, mood='calm') {
    const beat = Math.sin(time * 4.9);
    const turn = TURN_BLEND(dt);
    let arm = 0;
    let lean = 0;
    let lift = 0;
    switch(action) {
      case 'wand': arm=-.94-beat*.27; break;
      case 'ice': arm=-1.08-beat*.23; lift=Math.max(0,beat)*.019; break;
      case 'book': arm=-1.26; lean=.16; break;
      case 'reach': arm=-.97; lean=.58; lift=-.10; break;
      case 'pour': arm=-1.37; lean=.18; break;
      case 'drink': arm=-2.02; lean=-.06; break;
      case 'throw': arm=-1.83+beat*.34; lean=.09; break;
      case 'write': arm=-.94+beat*.13; lean=.26; break;
      case 'eat': arm=(style?-1.96:-1.29)+beat*.15; lean=.11; break;
      case 'scrub': arm=-.75+beat*.43; lean=.54; break;
      case 'stoke': arm=-.45+beat*.53; lean=.36; break;
      case 'lever': arm=-1.20+beat*.22; lean=.09; break;
      case 'carry': arm=-1.10; lean=.04; break;
      case 'memory': arm=-1.23+beat*.091; break;
      case 'trade':
      case 'offer': arm=-.85+beat*.15; break;
      case 'greet': arm=-1.42+beat*.32; break;
      case 'sing': arm=-1.45+beat*.07; break;
      case 'argue': arm=-.89+beat*.29; lean=.13; break;
      case 'talk': arm=-.31+beat*.14; break;
      case 'graze': lean=.45; break;
      case 'haul': lean=.10; break;
      case 'ride': arm=-.74; lean=.07; lift=-.36*size; break;
      default: break;
    }

    if(traits.equipment&&(action==='carry'||action==='walk'))arm=-.72;
    const walk = action==='walk' ? Math.sin(stride * 7.3 / size) : 0;
    const lerpTo = (a, b) => a + (b-a)*turn;
    legs.forEach((leg,i) => {
      const target=action==='ride'?-1.16:walk*(i%2?-.49:.49);
      leg.rotation.x=lerpTo(leg.rotation.x,target);
    });
    shoulders.forEach((shoulder,i) => {
      const pushing=traits.equipment&&(action==='carry'||action==='walk');
      const swing=pushing?arm:(i ? arm : arm*.46)+(i ? walk*.41:-walk*.41);
      shoulder.rotation.x=lerpTo(shoulder.rotation.x,
        holding&&i===1&&(action==='idle'||action==='walk')?-.86:swing);
      shoulder.rotation.z=lerpTo(shoulder.rotation.z,(i ? 1:-1)*(.10+(action==='greet' ? .23:0)));
    });
    torso.rotation.x=lerpTo(torso.rotation.x,lean);
    torso.rotation.z=lerpTo(torso.rotation.z,action==='walk' ? walk*.035 : Math.sin(time*1.63)*.022);
    head.rotation.x=lerpTo(head.rotation.x,(action==='look' ? beat*.081:lean*.16));
    head.rotation.y=lerpTo(head.rotation.y, action==='look' ? Math.sin(time*1.4)*.36 : 0);
    figure.position.y=lift+Math.abs(walk)*.040*size;

    const blink=Math.max(.13,1-.91*Math.exp(-((time%4.17-.23)**2)*980));
    const emotion=style?mood:'calm';
    const alarm=emotion==='nervous'||emotion==='excited';
    const joy=emotion==='happy'||emotion==='excited';
    for(const gaze of eyes)gaze.scale.y=blink*(alarm?1.20:emotion==='sad'?.79:1);
    for(const [index,{node,angle,y}] of brows.entries()){
      const expressive=emotion==='angry'?-.33:emotion==='sad'?-.13:alarm?.14:0;
      node.rotation.z=lerpTo(node.rotation.z,angle+(index?1:-1)*expressive);
      node.position.y=lerpTo(node.position.y,y+(alarm?.024:joy?.009:0));
    }
    if(style&&mouth){
      mouth.scale.x=lerpTo(mouth.scale.x,joy?.094:alarm?.041:.063);
      mouth.scale.y=lerpTo(mouth.scale.y,action==='eat'?.026+Math.abs(beat)*.02:joy?.026:alarm?.039:.012);
    }

    const propNow=workProps.get(action);
    if(propNow!==visibleProp) {
      if(visibleProp) visibleProp.visible=false;
      if(propNow) propNow.visible=true;
      visibleProp=propNow;
    }
    if(propNow && action==='ice') propNow.scale.setScalar(.76+.24*beat);
  }

  if(traits.lantern){
    const lamp=joint(root,.62,height*.43,.18);
    box('#876d55',0,.15,0,.24,.067,.25,lamp);
    glow('#efb66d',0,0,0,.133,lamp);
    for(const x of [-.104,.104])box('#876d55',x,.012,0,.035,.31,.15,lamp);
    box('#705b50',0,-.161,0,.25,.063,.24,lamp);
  }
  return { root, pose, handSocket };
}

export function createCast(s, worldId, routes, extras = []) {
  const selection = [...(routes ? CAST[worldId].filter(([id]) => routes[id]) : CAST[worldId]), ...extras];
  const actors = selection.map((row, index) => {
    const [id,name,role,species,colors,height,speed,originalStops,line,traits={}] = row;
    const stops = routes?.[id] ?? originalStops;
    const { root:model, pose } = makeModel(s,traits.appearance??id,species,colors,height,traits);
    if(traits.equipment){
      const {animal}=luggage(s,model,traits.equipment,traits.variant??0);
      if(animal)s.effects.push(time=>{animal.rotation.y=.19*Math.sin(time*1.36+index);});
    }
    model.name = 'NPC-' + id;
    model.position.set(stops[0][0],.025,stops[0][1]);
    model.rotation.y=stops[0][4] || 0;
    const mark = s.mark(model);
    mark.position.y=height+.26;
    s.group.add(model);
    return {id,name,role,model,pose,stops,line,speed,mark,height,
      stop:0,next:1,wait:stops[0][2],stride:0,phase:index*.42,action:stops[0][3] || 'look'};
  });
  const glb = worldId === 'animal' ? createZootopiaCharacterAssets(actors) : null;
  let conversation = null;
  let marked = null;

  function findClosest(pos) {
    let closest=null;
    let best=WALK_DIST;
    for (const actor of actors) {
      const distance=Math.hypot(actor.model.position.x-pos.x,actor.model.position.z-pos.z);
      if (distance<best) {best=distance;closest=actor;}
    }
    return closest;
  }

  function speak(actor) {conversation=actor;}
  function close() {
    conversation=null;
    if(marked) marked.mark.visible=false;
    marked=null;
  }

  function update(dt,time,playerPosition) {
    const blend=TURN_BLEND(dt);
    for(const actor of actors) {
      const { model, stops }=actor;
      let yaw=model.rotation.y;
      let action;
      if(actor===conversation && playerPosition) {
        yaw=Math.atan2(playerPosition.x-model.position.x,playerPosition.z-model.position.z);
        action='talk';
      } else if(actor.wait>0) {
        actor.wait=Math.max(0,actor.wait-dt);
        yaw=stops[actor.stop][4] ?? yaw;
        action=stops[actor.stop][3] || 'look';
      } else {
        const [x,z,wait]=stops[actor.next];
        const dx=x-model.position.x, dz=z-model.position.z;
        const distance=Math.hypot(dx,dz);
        if(distance>.0001) yaw=Math.atan2(dx,dz);
        const move=Math.min(distance,dt*actor.speed);
        actor.stride+=move;
        action='walk';
        if(move>=distance) {
          model.position.x=x;
          model.position.z=z;
          actor.stop=actor.next;
          actor.next=(actor.next+1)%stops.length;
          actor.wait=wait;
        } else {
          model.position.x+=dx*(move/distance);
          model.position.z+=dz*(move/distance);
        }
      }
      model.rotation.y+=angleDelta(model.rotation.y,yaw)*blend;
      actor.action=action;
      actor.pose(dt,action,time+actor.phase,actor.stride);
    }
    if(playerPosition) {
      glb?.update(dt);
      const closest=conversation ?? findClosest(playerPosition);
      if(closest!==marked) {
        if(marked) marked.mark.visible=false;
        if(closest) closest.mark.visible=true;
        marked=closest;
      }
    }
  }

  return { actors, findClosest, speak, close, update, load: () => glb?.load() };
}
