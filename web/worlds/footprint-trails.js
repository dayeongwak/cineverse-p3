import * as THREE from 'three';

const SNOW_AREAS = new Set(['forest', 'icefield', 'mountain', 'trolls', 'post']);
export function supportsSnowFootprints(world, area, indoor = false) {
  return world === 'frozen' && SNOW_AREAS.has(area) && !indoor;
}

/** Subtle loudness variation using existing licensed footstep samples. */
export function footstepVolume(world, area) {
  if (supportsSnowFootprints(world, area)) return .48;
  if (world === 'wizard' && ['great','library','charms'].includes(area)) return .67;
  if (world === 'mario' && area === 'rainbow') return .8;
  return .86;
}

/** A bounded pool of short-lived snow marks. No raycasts or per-footprint draw calls. */
export function createFootprintTrails(scene, count = 26) {
  const capacity = Math.min(40, Math.max(2, count));
  const shape = new THREE.PlaneGeometry(.13, .24);
  const material = new THREE.MeshBasicMaterial({
    color: 0x91aec2, transparent: true, opacity: .33,
    depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1,
  });
  const mesh = new THREE.InstancedMesh(shape, material, capacity);
  mesh.name = 'Frozen footsteps · pooled decals';
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  const steps = Array.from({length: capacity}, () => ({ x:0, y:0, z:0, yaw:0, born:-100, side:1 }));
  let head = 0;
  let last = null;
  let side = 1;
  let activeKey = '';
  let elapsed = 0;
  const zero = () => {
    for (const step of steps) step.born = -100;
    last = null;
    head = 0;
  };
  function update(dt, position, context, { indoor = false, locked = false, quality = 'auto' } = {}) {
    elapsed += Math.max(0, Math.min(.06, dt));
    const key = `${context?.world}/${context?.area}`;
    if (key !== activeKey) { activeKey = key; zero(); }
    const enabled = supportsSnowFootprints(context?.world, context?.area, indoor) &&
      !locked && !context?.hidden && quality !== 'performance';
    mesh.visible = enabled;
    if (!enabled) { last = null; return; }
    const px = position.x, pz = position.z;
    if (!last) last = {x:px,z:pz};
    const dx = px - last.x, dz = pz - last.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 3) { zero(); last = {x:px,z:pz}; }
    else if (dist >= .43) {
      side *= -1;
      const yaw = Math.atan2(dx, dz);
      const offset = side * .11;
      const baseHeight = (Number.isFinite(context?.floorY) ? context.floorY : position.y);
      const step = steps[head];
      step.x = px + Math.cos(yaw) * offset;
      step.z = pz - Math.sin(yaw) * offset;
      step.y = baseHeight + .012;
      step.yaw = yaw;
      step.born = elapsed;
      head = (head + 1) % capacity;
      last = {x:px,z:pz};
    }
    let hasVisible = false;
    for (let i=0; i<capacity; i++) {
      const step = steps[i];
      const age = elapsed - step.born;
      const visible = age < 8 && age >= 0;
      hasVisible ||= visible;
      const fade = visible ? Math.max(.001, 1 - age / 8) : .00001;
      dummy.position.set(step.x, step.y, step.z);
      dummy.rotation.set(-Math.PI/2, 0, step.yaw);
      dummy.scale.setScalar(fade);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.visible = hasVisible;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { update, reset: zero, mesh, dispose() {scene.remove(mesh);shape.dispose();material.dispose();} };
}
