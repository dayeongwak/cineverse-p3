import * as THREE from 'three';

// Third-pass focal sculptures, restricted to established key rooms.
// Suspended well above the walkable floor: no collisions or new interactions.
export const FOCAL_SCENES = Object.freeze({
  wizard: Object.freeze({id: 'great', color: '#f1d4a1', secondary: '#a7b2e2', label: 'Floating astrolabe'}),
  spirit: Object.freeze({id: 'lobby', color: '#ffd69b', secondary: '#d87e6a', label: 'Spirit lantern crown'}),
  emotion: Object.freeze({id: 'headquarters', color: '#f6bbef', secondary: '#8ecbfb', label: 'Memory constellation'}),
  mario: Object.freeze({id: 'peachCastle', color: '#f8e3a2', secondary: '#ffa9ca', label: 'Royal star mobile'}),
  frozen: Object.freeze({id: 'iceHall', color: '#d4f7ff', secondary: '#9cbee9', label: 'Crystal snowflake chandelier'}),
});

const crystalGeometry = new THREE.OctahedronGeometry(.45, 0);
const ringGeometry = new THREE.TorusGeometry(1.0, .026, 6, 48);
const crystalMatrix = new THREE.Object3D();
const tint = new THREE.Color();
const cache = new Map();

function material(hex, luminous = .15) {
  const key = `${hex}/${luminous}`;
  if (!cache.has(key)) cache.set(key, new THREE.MeshPhysicalMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: luminous,
    metalness: .2,
    roughness: .29,
    clearcoat: .7,
    clearcoatRoughness: .19,
    iridescence: .12,
  }));
  return cache.get(key);
}

export function canPlaceFocal(area, family) {
  return Boolean(family !== 'mario' && area && FOCAL_SCENES[family]?.id === area.id && (area.ceiling ?? 10) >= 6);
}

export function addCinematicFocal(ctx, family, parent = ctx.s.group) {
  if (!canPlaceFocal(ctx.area, family)) return null;
  const palette = FOCAL_SCENES[family];
  const root = new THREE.Group();
  root.name = `Cinematic focus · ${palette.label}`;
  root.userData.decorativeOnly = true;
  root.position.set(0, Math.max(5, Math.min(7.8, (ctx.area.ceiling ?? 9) - 1.6)), -ctx.area.depth * .18);
  parent.add(root);

  const rings = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeometry, material(i % 2 ? palette.secondary : palette.color, .19));
    m.scale.setScalar(1.25 + i * .28);
    m.rotation.set(.25 + i * .28, i * .38, .15 + i * .4);
    m.castShadow = m.receiveShadow = false;
    root.add(m);
    rings.push(m);
  }

  const count = 14;
  const facets = new THREE.InstancedMesh(crystalGeometry, material(palette.color, .23), count);
  facets.name = 'Faceted cinematic star constellation';
  facets.castShadow = facets.receiveShadow = false;
  for (let i = 0; i < count; i++) {
    const theta = i / count * Math.PI * 2;
    const r = 1.68 + (i % 3) * .18;
    crystalMatrix.position.set(Math.cos(theta) * r, Math.sin(theta * 2) * .4, Math.sin(theta) * r);
    const s = .23 + (i % 4) * .048;
    crystalMatrix.scale.set(s, s * 1.38, s);
    crystalMatrix.rotation.set(0, theta, Math.sin(theta) * .3);
    crystalMatrix.updateMatrix();
    facets.setMatrixAt(i, crystalMatrix.matrix);
    facets.setColorAt(i, tint.set(i % 3 ? palette.color : palette.secondary));
  }
  facets.instanceMatrix.needsUpdate = true;
  root.add(facets);

  const center = new THREE.Mesh(crystalGeometry, material(palette.secondary, .3));
  center.scale.set(.54,.68,.54);
  center.castShadow = center.receiveShadow = false;
  root.add(center);

  const baseY = root.position.y;
  ctx.s.effects.push(t => {
    root.position.y = baseY + Math.sin(t * .8) * .09;
    root.rotation.y = t * .055;
    rings[0].rotation.z = t * .07;
    rings[1].rotation.x = .25 + Math.sin(t * .37) * .18;
    center.rotation.y = -t * .15;
  });
  return root;
}
