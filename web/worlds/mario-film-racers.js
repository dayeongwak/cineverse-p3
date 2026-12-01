import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { emblem, mushroomCrown } from './mario-props.js';
import { createSmoothFace } from './smooth-face.js';

// Hand-built, stylized film-inspired counterparts. No copyrighted mesh, sound,
// texture, or model files are imported. Geometries are shared across racers.
const SHELL = new RoundedBoxGeometry(1, 1, 1, 3, .22);
const TIRE = new THREE.CylinderGeometry(1, 1, 1, 18);
const PALETTE = Object.freeze({
  ivory: '#fff4d9', dark: '#262c44', metal: '#a3b3c3', wheel: '#262534',
  peach: '#f4a8b9', toad: '#2b74c0', dk: '#d88934', mario: '#ed3944',
  general: '#3e3b76', gold: '#ffe18a', glow: '#b3e6ff',
});

export { FILM_RAINBOW_RACERS, filmRivalPace, filmRivalLane } from './mario-film-race-data.js';

export function createFilmRacer(s, spec) {
  const root = new THREE.Group();
  root.name = `NPC racer ${spec.name} · film-inspired ${spec.vehicle}`;
  const chassis = new THREE.Group();
  root.add(chassis);
  s.group.add(root);
  const box = (c,x,y,z,w,h,d,parent=chassis) => s.mesh(SHELL,s.paint(c),x,y,z,w,h,d,parent);
  const ball = (c,x,y,z,w,h=w,d=w,parent=chassis) => s.ball(c,x,y,z,w,h,d,parent);
  const tyres = [];

  function wheels(axles, radius, thickness, accent) {
    for (const [x,z] of axles) {
      const axle = new THREE.Group(), spin = new THREE.Group();
      axle.position.set(x,radius + .035,z);
      axle.add(spin); chassis.add(axle);
      const body = s.mesh(TIRE,s.paint(PALETTE.wheel),0,0,0,radius,thickness,radius,spin);
      body.rotation.z = Math.PI / 2;
      const rim = s.mesh(TIRE,s.paint(accent),Math.sign(x||1)*(thickness*.52),0,0,radius*.47,.037,radius*.47,spin);
      rim.rotation.z = Math.PI / 2;
      const inset = s.mesh(TIRE,s.paint(PALETTE.metal),Math.sign(x||1)*(thickness*.55+.013),0,0,radius*.18,.04,radius*.18,spin);
      inset.rotation.z = Math.PI / 2;
      tyres.push({ axle, spin, front:z>0, radius });
    }
  }

  let rideHeight=.48;
  if(spec.vehicle==='bike') {
    // Peach: low, sleek pink motorcycle with two large, aligned wheels.
    wheels([[0,-.64],[0,.66]],.34,.18,'#eedbec');
    const chassisBody=ball('#e962a0',0,.47,.05,.29,.19,.83);
    chassisBody.rotation.x=-.075;
    ball('#fff0ec',0,.52,.44,.26,.12,.35);
    ball('#df64a4',0,.49,-.35,.30,.21,.33);
    box('#fbd2ed',0,.53,.75,.48,.15,.16);
    box('#3b3456',0,.64,-.28,.39,.08,.34);
    for(const x of [-.21,.21]){
      const handle=box(PALETTE.metal,x,.86,.44,.04,.37,.04);
      handle.rotation.x=-.27;
      ball('#3b3456',x,.94,.48,.085,.05,.07);
      ball('#fbe5b9',x*.7,.52,.78,.095,.068,.035).material=s.paint('#fff2d4',true);
    }
    rideHeight=.44;
  } else if(spec.vehicle==='truck') {
    // Toad's recognizable blue, over-sized off-road truck.
    wheels([[-.75,-.62],[.75,-.62],[-.75,.61],[.75,.61]],.38,.32,'#ed6680');
    box('#2964bd',0,.52,0,1.56,.32,1.56);
    box('#3b90d5',0,.77,-.35,1.15,.32,.70);
    box('#2352a3',0,.59,.50,1.37,.37,.58);
    box('#c8e9f7',0,.69,.86,1.16,.26,.09);
    for(const x of [-.45,0,.45]) box('#d8eafa',x,.56, .94,.20,.18,.07);
    for(const x of [-.45,.45]){
      ball('#fff4ce',x,.82,.84,.13,.12,.045).material=s.paint('#fff3bf',true);
      box('#c7d9e3',x,.78,-.81,.13,.25,.08);
    }
    rideHeight=.70;
  } else if(spec.vehicle==='barrel') {
    // Donkey Kong: heavy jungle buggy with barrels and warm brass panels.
    wheels([[-.75,-.64],[.75,-.64],[-.75,.62],[.75,.62]],.35,.27,'#eac778');
    box('#b36f35',0,.52,0,1.52,.28,1.57);
    ball('#e9a347',0,.57,.45,.66,.25,.54);
    box('#735037',0,.62,-.50,.96,.25,.54);
    for(const x of [-.47,.47]) {
      const barrel=s.mesh(new THREE.CylinderGeometry(.24,.24,.60,12),s.paint('#a36335'),x,.78,-.80,1,1,1,chassis);
      barrel.rotation.x=Math.PI/2;
      for(const z of [-1,1]) box('#f8d58c',x,.78,-.80+z*.24,.49,.05,.035);
    }
    box('#f7c267',0,.57,.91,1.32,.12,.18);
    rideHeight=.57;
  } else if(spec.vehicle==='spiny') {
    // Koopa General: sinister navy-blue shell kart and spiked body armour.
    wheels([[-.67,-.59],[.67,-.59],[-.67,.59],[.67,.59]],.32,.24,'#8f86d7');
    box('#312b5c',0,.47,.06,1.36,.31,1.60);
    ball('#56549b',0,.64,-.33,.67,.34,.71);
    box('#343061',0,.52,.68,1.16,.32,.54);
    for(const x of [-.41,.41]) ball('#f85f76',x,.66,.92,.14,.095,.052).material=s.paint('#f84770',true);
    for(const x of [-.42,0,.42]) {
      const spike=s.cone('#e4eaf7',x,.94,-.40,.13,.30,chassis);
      spike.castShadow=false;
    }
    rideHeight=.56;
  } else {
    // Mario: broad red front nose, central M emblem, blue overalls/engine.
    wheels([[-.67,-.50],[.67,-.50],[-.67,.56],[.67,.56]],.27,.20,'#e7e3df');
    box('#2451a1',0,.40,-.08,1.23,.29,1.43);
    ball('#ed404c',0,.52,.43,.60,.26,.49);
    box('#f5e9df',0,.39,.88,1.19,.13,.18);
    box('#3362b2',0,.55,-.47,.74,.27,.40);
    emblem(s,chassis,'M','#e73d45',0,.62,.868,.25);
    rideHeight=.52;
  }

  if (spec.vehicle !== 'bike') {
    const steeringWheel = s.mesh(
      new THREE.TorusGeometry(.155, .025, 6, 18),
      s.paint('#353549'), 0, rideHeight + .23, .35, 1, 1, 1, chassis
    );
    steeringWheel.rotation.x = -.34;
  }

  const actor = new THREE.Group();
  actor.name=`${spec.name} driver silhouette`;
  actor.position.set(0,rideHeight,-.24);
  chassis.add(actor);
  // Character details: a connected torso/face with signature costume/headwear.
  const isDK=spec.id==='dk', isToad=spec.id==='toad', isPeach=spec.id==='peach', isKoopa=spec.id==='general';
  const skin = isDK?'#92552f':isKoopa?'#e6ba73':isToad?'#f0c49f':'#f7caa8';
  const outfit = isDK?'#92552f':isKoopa?'#45447f':isPeach?'#ed7dae':isToad?'#376cc7':'#e84445';
  const torso=ball(outfit,0,.28,0,isDK?.39:.23,isDK?.34:.25,isDK?.29:.20,actor);
  if(isDK) {
    ball('#bc855b',0,.29,.222,.27,.26,.10,actor);
    const tie=box('#e04544',0,.10,.285,.115,.29,.045,actor);
    tie.rotation.z=.10;
    emblem(s,actor,'DK','#d64041',0,.08,.324,.11);
  }
  if(spec.id==='mario') box('#285da9',0,.08,.22,.34,.18,.10,actor);
  const organicFace = !isDK && !isKoopa;
  let smoothFace = null;
  if (organicFace) {
    // Smooth cheeks, nose, brows and mouth all share ONE sculpted mesh/skin texture.
    // Avoid the previous pile of detached spheres for eyes, nose and lips.
    const head = new THREE.Group();
    head.position.set(0, .62, .078);
    actor.add(head);
    smoothFace = createSmoothFace({
      head, width: isToad ? .245 : .235, length: .255, depth: .219,
      skin, hair: isPeach ? '#e9c253' : isToad ? '#8d5738' : '#603c2b',
      eyeColor: isPeach ? '#69a6df' : '#35609a',
      eyes: isToad ? 'wide' : 'soft', hairStyle: isPeach ? 'long' : 'short',
      eyebrows: 'soft', eyeY: .055, mouthY: -.118,
      mustache: spec.id === 'mario', player: false, id: `film-race-${spec.id}`,
      material: s.paint(skin),
    });
  } else {
    ball(skin,0,.76,.078,.34,.29,.28,actor);
    ball(skin,0,.64,.238,.26,.13,.16,actor);
    for (const side of [-1, 1]) {
      const eye=ball('#fff8ef',side*.115,.79,.28,.064,.073,.023,actor);
      eye.castShadow=false;
      ball(isKoopa?'#bd4933':'#2c486e',side*.11,.79,.303,.027,.044,.015,actor).castShadow=false;
    }
  }
  for(const side of [-1,1]) {
    const arm=ball(isDK?skin:outfit,side*(isDK?.31:.23),.35,.10,.105,.20,.095,actor);
    arm.rotation.x=-.48;
    ball(isDK?skin:'#fff3df',side*(isDK?.31:.23),.24,.26,.092,.085,.085,actor);
  }
  if(isPeach) {
    // Racing helmet & blond bangs, not the incompatible ballroom gown.
    ball('#f5c559',0,.78,-.095,.269,.29,.23,actor);
    ball('#f59bc0',0,.86,.035,.254,.16,.235,actor);
    const visor=ball('#fbe6fa',0,.84,.231,.25,.09,.054,actor);
    visor.material=s.paint('#fbeafa',true);
    for(const side of [-1,1]) {
      const ponytail=ball('#ebbf56',side*.25,.62,-.17,.12,.24,.14,actor);
      ponytail.rotation.z=side*.25;
    }
    // Avoid a detached blue gem hovering in front of Peach's helmet/face.
    const crest=ball('#ffe3b5',0,.992,-.095,.043,.032,.020,actor);
    crest.name='Peach helmet gold crest';
  } else if(isToad) {
    mushroomCrown(s,actor,0,.90,.01,.38,.26,'#fff7e8','#e94d5a');
    box('#faecdb',0,.40,.20,.26,.25,.13,actor);
  } else if(isDK) {
    ball('#563221',0,.98,-.08,.35,.19,.27,actor);
    ball('#bc865a',0,.72,.30,.23,.14,.15,actor);
    for(const side of [-1,1]) ball('#bb7e52',side*.36,.77,.02,.10,.12,.09,actor);
  } else if(isKoopa) {
    const shell=ball('#2850a6',0,.83,-.16,.37,.39,.33,actor);
    shell.castShadow=false;
    for(const [x,y,z] of [[0,1.18,-.20],[-.24,.99,-.16],[.24,.99,-.16],[0,.97,-.48]]){
      const spike=s.cone('#f0f7fb',x,y,z,.105,.23,actor);
      spike.castShadow=false;
    }
    const muzzle=ball('#f0ce9e',0,.57,.27,.21,.125,.15,actor);
    muzzle.castShadow=false;
    ball('#e9f5ff',0,.97,.17,.14,.07,.04,actor);
  } else {
    ball('#623d2a',0,.93,-.02,.25,.16,.215,actor);
    ball('#ee3f48',0,.95,.042,.27,.15,.22,actor);
    const brim=ball('#ed3c4c',0,.89,.226,.265,.054,.18,actor);
    brim.castShadow=false;
    emblem(s,actor,'M','#e9424b',0,.99,.252,.12);
    for(const x of [-.075,.075]) ball('#59342e',x,.53,.265,.077,.049,.043,actor);
  }

  const nameLabel=s.label(spec.name,0,1.92,-.05,1.64,'#ffe9a8',root);
  nameLabel.name=`${spec.name} race name`;
  root.traverse(node=>{
    // NPCs already have fine detail; extra real-time shadows cause stutter.
    if(node.isMesh) node.castShadow = node.receiveShadow = false;
  });

  return {
    root, chassis, tyres, actor,
    animate(dt, elapsed, turn = 0) {
      for(const {spin, radius, axle,front} of tyres){
        spin.rotation.x += spec.topSpeed * dt / radius;
        axle.rotation.y=front?turn*.15:0;
      }
      actor.rotation.z = Math.sin(elapsed * 3.2 + spec.startOffset) * .022 + turn * -.032;
      actor.rotation.x = (spec.vehicle==='bike' ? .22 : .07) + .018 * Math.sin(elapsed * 5);
      smoothFace?.update('drive', spec.id==='toad'?'excited':'calm', elapsed);
    },
  };
}
