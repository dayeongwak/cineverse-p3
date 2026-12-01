import * as THREE from 'three';
import {
  RAINBOW_ITEM_BOXES, ITEM_RESPAWN_SECONDS, ITEM_STUN_SECONDS,
  crossesItemBox,
} from './rainbow-item-rules.js';

// One material + two instanced meshes for every spinning pickup box.
function questionTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 128, 128);
  bg.addColorStop(0, '#60f6ff');
  bg.addColorStop(.55, '#bd65ff');
  bg.addColorStop(1, '#fa88e3');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#fff2b0'; g.lineWidth = 9;
  g.strokeRect(9, 9, 110, 110);
  g.font = '900 92px system-ui,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = '#60349d'; g.strokeText('?', 64, 62);
  g.fillStyle = '#fff5bf'; g.fillText('?', 64, 62);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRainbowItemBoxes(s, roadFrame, trackLength, widthAt) {
  const count = RAINBOW_ITEM_BOXES.length;
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(.83, .83, .83),
    new THREE.MeshBasicMaterial({ map: questionTexture(), transparent: false, toneMapped: false }), count,
  );
  mesh.name = 'Rainbow Road rotating question item boxes';
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const glows = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(.77, 0),
    new THREE.MeshBasicMaterial({ color: '#e8d8ff', transparent: true, opacity: .22, depthWrite: false }), count,
  );
  glows.name = 'Rainbow Road item box sparkle';
  glows.castShadow = glows.receiveShadow = false;
  glows.frustumCulled = false;
  glows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  s.group.add(glows, mesh);

  const center = new THREE.Vector3(), forward = new THREE.Vector3(), side = new THREE.Vector3();
  const marker = new THREE.Object3D();
  const locations = RAINBOW_ITEM_BOXES.map((box, index) => {
    roadFrame(box.u, center, forward, side);
    const safeLane = THREE.MathUtils.clamp(box.lane, -widthAt(box.u) / 2 + .8, widthAt(box.u) / 2 - .8);
    return {
      ...box, distance: box.u * trackLength, lane: safeLane,
      point: center.clone().addScaledVector(side, safeLane),
      cooldown: 0, index,
    };
  });
  let time = 0, lastSpin = -1;
  function draw() {
    // Limits instance buffer uploads to ~25 fps, without an extra render pass.
    const spin = Math.floor(time * 25) / 25;
    if (spin === lastSpin) return;
    lastSpin = spin;
    for (const box of locations) {
      const visible = box.cooldown <= 0;
      marker.position.copy(box.point);
      marker.position.y += 1.12 + .09 * Math.sin(spin * 3 + box.index);
      marker.rotation.set(.14, spin * 1.3 + box.index * .9, .11);
      marker.scale.setScalar(visible ? 1 : 0);
      marker.updateMatrix();
      mesh.setMatrixAt(box.index, marker.matrix);
      marker.scale.setScalar(visible ? 1.22 + .10 * Math.sin(spin * 4) : 0);
      marker.updateMatrix();
      glows.setMatrixAt(box.index, marker.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
  }
  function reset() {
    time = 0; lastSpin = -1;
    for (const box of locations) box.cooldown = 0;
    draw();
  }
  function update(dt, before, after, lane, canPickup) {
    time += dt;
    let picked = false;
    for (const box of locations) {
      if (box.cooldown > 0) box.cooldown = Math.max(0, box.cooldown - dt);
      if (!picked && canPickup && box.cooldown === 0 &&
          crossesItemBox(before, after, lane, box.distance, box.lane)) {
        box.cooldown = ITEM_RESPAWN_SECONDS;
        picked = true;
      }
    }
    draw();
    return picked;
  }
  reset();
  return {reset, update, get activeCount() {return locations.filter(b => b.cooldown === 0).length;}};
}

// Projectiles/traps are pooled, re-used, and updated in the existing race loop.
const sphereGeo = new THREE.SphereGeometry(1, 12, 8);
const coneGeo = new THREE.ConeGeometry(1, 1, 6);
const gold = new THREE.MeshBasicMaterial({color:'#fff3aa'});
const shellMaterials = {
  green: new THREE.MeshStandardMaterial({color:'#32cb75',roughness:.4,emissive:'#09552f',emissiveIntensity:.27}),
  red: new THREE.MeshStandardMaterial({color:'#f3455c',roughness:.4,emissive:'#681125',emissiveIntensity:.27}),
  banana: new THREE.MeshStandardMaterial({color:'#ffe16b',roughness:.66}),
};
function pickupProjectile(kind) {
  const root = new THREE.Group();
  const base = new THREE.Mesh(sphereGeo, shellMaterials[kind]);
  base.scale.set(kind === 'banana' ? .27 : .49, kind === 'banana' ? .55 : .36, .47);
  root.add(base);
  if (kind !== 'banana') {
    const rim = new THREE.Mesh(sphereGeo, gold); rim.position.y = -.14;
    rim.scale.set(.44,.11,.42); root.add(rim);
    const spike = new THREE.Mesh(coneGeo, gold); spike.scale.set(.13,.27,.13);
    spike.position.y = .35; root.add(spike);
  } else {
    // Three curved segments suggest the distinctive upright banana peel.
    for (const rotation of [-1, 0, 1]) {
      const peel = new THREE.Mesh(coneGeo, shellMaterials.banana);
      peel.position.set(rotation*.15, .11, .04);
      peel.scale.set(.19,.65,.16); peel.rotation.z = rotation*.44;
      root.add(peel);
    }
  }
  root.visible = false;
  return root;
}
export function createRainbowItemProjectiles(s, roadFrame, trackLength, widthAt) {
  const pool = Array.from({length:8}, () => {
    const root = new THREE.Group();
    s.group.add(root);
    return {root, active:false, kind:null, distance:0, lane:0, targetId:null, ttl:0};
  });
  const center = new THREE.Vector3(), forward = new THREE.Vector3(), side = new THREE.Vector3();
  for (const shot of pool) {
    const models = Object.fromEntries(['green','red','banana'].map(k => [k, pickupProjectile(k)]));
    shot.models = models;
    Object.values(models).forEach(model => shot.root.add(model));
  }
  function reset() {
    for (const shot of pool) {
      shot.active=false;shot.root.visible=false;
      Object.values(shot.models).forEach(model => {model.visible=false;});
    }
  }
  function launch(kind, distance, lane, targetId = null) {
    const shot = pool.find(p => !p.active);
    if (!shot || !shellMaterials[kind]) return false;
    shot.active = true;shot.kind=kind;
    shot.distance = kind === 'banana' ? Math.max(0, distance - 4) : distance + 1.5;
    shot.lane=lane;shot.targetId=targetId;shot.ttl=kind === 'banana' ? 10 : 4;
    shot.root.visible = true;
    Object.entries(shot.models).forEach(([id,model])=>{model.visible=id===kind;});
    return true;
  }
  function update(dt, rivals) {
    const impacts=[];
    for (const shot of pool) {
      if (!shot.active) continue;
      shot.ttl -= dt;
      if (shot.kind !== 'banana') shot.distance += (shot.kind === 'red' ? 35 : 38) * dt;
      if (shot.kind === 'red') {
        const target=rivals.find(r => r.id === shot.targetId && r.elapsed === null);
        if(target) shot.lane += THREE.MathUtils.clamp(target.lateral - shot.lane, -4*dt, 4*dt);
      }
      const width = widthAt(shot.distance / trackLength);
      shot.lane=THREE.MathUtils.clamp(shot.lane, -width/2+.65, width/2-.65);
      const hit = rivals.find(r => r.elapsed === null &&
        Math.abs(r.distance - shot.distance) < (shot.kind==='banana' ? 1.55 : 1.70) &&
        Math.abs(r.lateral - shot.lane) < (shot.kind==='red'?1.25:.92) &&
        (shot.kind!=='red' || !shot.targetId || r.id === shot.targetId));
      if (hit) {
        hit.stun=Math.max(hit.stun??0, ITEM_STUN_SECONDS);
        impacts.push({name:hit.name, kind:shot.kind});
      }
      if (hit || shot.ttl <= 0 || shot.distance > trackLength+8) {
        shot.active=false;shot.root.visible=false;continue;
      }
      roadFrame(shot.distance / trackLength, center, forward, side);
      shot.root.position.copy(center).addScaledVector(side,shot.lane);
      shot.root.position.y+=shot.kind==='banana'?.38:.67;
      shot.root.rotation.y += dt*(shot.kind==='banana'?3:9);
    }
    return impacts;
  }
  reset();
  return {reset, launch, update};
}
