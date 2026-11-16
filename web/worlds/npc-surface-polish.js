import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Optional non-destructive material/geometry pass. Does not replace face rigs,
// pose animation or per-film clothing; improves highlights and sharp box edges.
// Important: authored MeshPhysicalMaterial (silk/ice/gems) must NOT be overwritten.
const rounded = new RoundedBoxGeometry(1, 1, 1, 2, .085);
const cache = new Map();

function materialFor(old) {
  if (!old?.isMeshStandardMaterial || old.isMeshPhysicalMaterial || old.transparent || old.map) return old;
  const key = old.uuid;
  if (cache.has(key)) return cache.get(key);
  const col = old.color;
  const vivid = col.getHSL({ h: 0, s: 0, l: 0 }).s;
  const updated = new THREE.MeshPhysicalMaterial({
    color: col, emissive: old.emissive, emissiveIntensity: old.emissiveIntensity,
    metalness: old.metalness || .015,
    roughness: vivid > .33 ? .65 : .79,
    clearcoat: vivid > .35 ? .15 : .065,
    clearcoatRoughness: .38,
    sheen: vivid > .30 ? .25 : .08,
    sheenRoughness: .82,
    sheenColor: new THREE.Color('#f1d7c0'),
    side: old.side,
  });
  updated.name = 'soft film costume · ' + key;
  cache.set(key, updated);
  return updated;
}

export function polishNpcModel(root) {
  let softened = 0;
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (mesh.geometry?.type === 'BoxGeometry' &&
        Math.min(mesh.scale.x, mesh.scale.y, mesh.scale.z) > .10) {
      mesh.geometry = rounded;
      softened++;
    }
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(materialFor)
      : materialFor(mesh.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  return softened;
}
