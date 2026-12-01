import * as THREE from 'three';
import {
  RAINBOW_AMBUSH_WAVES, ATTACK_PROPERTIES, attackTargetLane, projectileCrossesPlayer,
} from './rainbow-ambush-rules.js';

// Small, reused meshes: enemies, shells and cannonballs add no lights, shadows or textures.
const ballGeo = new THREE.SphereGeometry(1, 10, 8);
const coneGeo = new THREE.ConeGeometry(1, 1, 5);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const ringGeo = new THREE.TorusGeometry(1, .12, 5, 20);
const mat = (color, glow = false) => new THREE.MeshStandardMaterial({
  color, roughness: glow ? .24 : .58, metalness: glow ? .35 : .10,
  emissive: glow ? color : 0x000000, emissiveIntensity: glow ? .18 : 0,
});
const green = mat('#36c87d', true), blue = mat('#337fe9', true),
  white = mat('#f4f9ff'), steel = mat('#41465b'), shellRim = mat('#f7ecd0'),
  bullet = mat('#242b3a'), red = mat('#f17b64', true),
  koopaSkin = mat('#d7b76b'), kartBody = mat('#403a70'),
  windowMat = mat('#b9e5f9', true);

function part(geo, material, parent, x, y, z, sx, sy, sz) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x,y,z);
  mesh.scale.set(sx,sy,sz);
  mesh.castShadow = mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}
function createShell(kind) {
  const root = new THREE.Group();
  if (kind === 'bullet') {
    part(ballGeo, bullet, root, 0,0,0, .55,.39,.83);
    part(ballGeo, steel, root, 0,0,-.52, .49,.36,.25);
    for (const x of [-.24,.24]) part(ballGeo, red, root, x,.09,.65, .075,.105,.05);
    part(boxGeo, windowMat, root, 0,.15,.67, .2,.08,.06);
  } else {
    const color = kind === 'blue' ? blue : green;
    const size = kind === 'blue' ? .8 : .54;
    part(ballGeo, color, root, 0,0,0, size,size*.77,size);
    part(ballGeo, shellRim, root, 0,-size*.26,0, size*.94,size*.27,size*.94);
    const spikes = kind === 'blue' ? [[0,.76,0],[-.57,.37,0],[.57,.37,0],[0,.36,-.52],[0,.36,.52]] : [[0,.52,0]];
    for (const [x,y,z] of spikes) part(coneGeo, white, root,x,y,z,.18,.31,.18);
    if (kind === 'blue') {
      const halo = part(ringGeo, windowMat, root, 0,-.05,0, .94,.94,.94);
      halo.rotation.x = Math.PI / 2;
    }
  }
  root.visible = false;
  return root;
}
function createRaider(index) {
  const root = new THREE.Group();
  root.name = `쿠파 군단 습격 차량 ${index+1}`;
  part(boxGeo, kartBody, root,0,.4,0,1.16,.35,1.56);
  part(ballGeo, green, root,0,.65,-.38,.44,.31,.50);
  part(ballGeo, koopaSkin, root,0,1.09,-.14,.29,.27,.29);
  part(ballGeo, blue, root,0,1.24,-.20,.31,.18,.32);
  part(boxGeo, steel, root,0,.83,.42,.22,.2,.65);
  part(ballGeo, bullet, root,0,.88,.90,.27,.23,.28);
  for (const x of [-.6,.6]) for (const z of [-.50,.58]) {
    const wheel = part(ballGeo, steel, root,x,.27,z,.22,.30,.30);
    wheel.rotation.z = .15;
  }
  for (const x of [-.28,.28]) part(ballGeo, red, root,x,.52,.85,.12,.09,.07);
  root.visible = false;
  return root;
}

/** The only game-facing state is returned by update(); no per-frame mesh creation. */
export function createRainbowAmbush(s, roadFrame, trackLength, widthAt) {
  const projectileKinds = ['shell','shell','shell','shell','bullet','bullet','bullet','blue'];
  const pool = projectileKinds.map(kind => {
    const root = createShell(kind);
    root.name = `쿠파 공격 투사체 ${kind}`;
    s.group.add(root);
    return {root,kind,active:false,distance:0,lane:0,age:0};
  });
  const raiders = [createRaider(0),createRaider(1)];
  raiders.forEach(r => s.group.add(r));
  // A pooled, expanding circular flash makes a blue-shell impact readable.
  const bursts = Array.from({length:3},()=>{
    const material=new THREE.MeshBasicMaterial({color:'#9bdcff',transparent:true,opacity:0,depthWrite:false});
    const ring=new THREE.Mesh(ringGeo,material);
    ring.rotation.x=Math.PI/2;
    ring.visible=false;
    ring.castShadow=false;
    s.group.add(ring);
    return {ring,age:0};
  });
  const center = new THREE.Vector3(), forward = new THREE.Vector3(), side = new THREE.Vector3();
  let waveIndex=0, warning='', warningTimer=0, raiderTimer=0, activeWave=0;

  function reset() {
    waveIndex=0; warning=''; warningTimer=0; raiderTimer=0; activeWave=0;
    pool.forEach(p=>{p.active=false;p.root.visible=false;p.age=0;});
    raiders.forEach(r=>{r.visible=false;});
    bursts.forEach(b=>{b.age=0;b.ring.visible=false;});
  }
  function launch(wave, playerDistance, playerLane) {
    warning=wave.label;
    warningTimer=2.7;
    raiderTimer=3.1;
    activeWave++;
    const progress=Math.min(.999,playerDistance/trackLength);
    for(let i=0;i<wave.count;i++){
      const shot=pool.find(p=>!p.active&&p.kind===wave.kind);
      if(!shot) continue;
      shot.active=true;
      shot.root.visible=true;
      shot.age=0;
      shot.distance=Math.max(0,playerDistance-(wave.kind==='blue'?17:15) - i*5.5);
      shot.lane=attackTargetLane(playerLane,widthAt(progress),i,wave.count);
    }
  }
  function update(dt, playerDistance, playerLane, invulnerable) {
    warningTimer=Math.max(0,warningTimer-dt);
    raiderTimer=Math.max(0,raiderTimer-dt);
    if(waveIndex<RAINBOW_AMBUSH_WAVES.length && playerDistance/trackLength >= RAINBOW_AMBUSH_WAVES[waveIndex].at) {
      launch(RAINBOW_AMBUSH_WAVES[waveIndex++],playerDistance,playerLane);
    }
    for(const burst of bursts){
      if(!burst.ring.visible)continue;
      burst.age+=dt;
      const remaining=Math.max(0,1-burst.age/.58);
      burst.ring.scale.setScalar(1+burst.age*3.8);
      burst.ring.material.opacity=remaining*.75;
      if(remaining===0)burst.ring.visible=false;
    }
    let impact=null;
    for(const shot of pool){
      if(!shot.active) continue;
      const before=shot.distance;
      shot.age+=dt;
      shot.distance+=ATTACK_PROPERTIES[shot.kind].speed*dt;
      // Projectiles are aimed once when fired: steering out of the lane can dodge them.
      if(projectileCrossesPlayer(before,shot.distance,playerDistance,shot.lane,playerLane,shot.kind)){
        const burst=bursts.find(b=>!b.ring.visible)||bursts[0];
        roadFrame(playerDistance/trackLength,center,forward,side);
        burst.ring.position.copy(center).addScaledVector(side,playerLane);
        burst.ring.position.y+=.45;
        burst.age=0;burst.ring.visible=true;
        burst.ring.scale.setScalar(shot.kind==='blue'?2:1);
        burst.ring.material.color.set(shot.kind==='blue'?'#9bdcff':shot.kind==='bullet'?'#ffae85':'#baff9c');
        shot.active=false;
        shot.root.visible=false;
        if(!invulnerable && !impact) impact=shot.kind;
        else if(invulnerable) {warning='✨ 회피 성공!';warningTimer=.9;}
        continue;
      }
      if(shot.age>4.5 || shot.distance>playerDistance+8){
        shot.active=false;shot.root.visible=false;continue;
      }
      roadFrame(shot.distance/trackLength,center,forward,side);
      shot.root.position.copy(center).addScaledVector(side,shot.lane);
      shot.root.position.y+=shot.kind==='blue'?.94:.63;
      shot.root.rotation.y=Math.atan2(forward.x,forward.z);
      shot.root.rotation.z+=dt*(shot.kind==='blue'?6:10);
    }
    raiders.forEach((raider,index)=>{
      raider.visible=raiderTimer>0;
      if(!raider.visible) return;
      const behind=Math.max(0,playerDistance - 11 - index*7);
      roadFrame(behind/trackLength,center,forward,side);
      const width=widthAt(behind/trackLength);
      const lane=Math.max(-width/2+.9,Math.min(width/2-.9, index===0?-1.15:1.15));
      raider.position.copy(center).addScaledVector(side,lane);
      raider.rotation.y=Math.atan2(forward.x,forward.z);
      raider.rotation.z=.02*Math.sin(activeWave*2+raiderTimer*7+index);
    });
    return {impact, warning:warningTimer>0?warning:'', wave:waveIndex, totalWaves:RAINBOW_AMBUSH_WAVES.length};
  }
  reset();
  return {reset,update};
}
