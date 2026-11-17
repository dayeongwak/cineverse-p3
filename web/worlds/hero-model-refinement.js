import * as THREE from 'three';

/**
 * Stage 9: selectively smooth the large head and hair volumes of primary film
 * characters.  Unlike globally increasing the tessellation of every sphere,
 * this targets only visible head-scale geometry and shares one mesh buffer.
 * Original joints, face expressions, head rotations and color palettes remain.
 */
export const REFINED_HERO_IDS = Object.freeze([
  'harry', 'hermione', 'ron', 'chihiro', 'haku', 'joy', 'sadness',
  'mario', 'luigi', 'peach', 'elsa', 'anna',
]);

const smoothSphere = new THREE.SphereGeometry(1, 32, 24);
const shaders = new Map();

function finish(material, isHair) {
  if (!material?.color || material.transparent || material.isShaderMaterial) return material;
  const key = `${material.uuid}/${isHair ? 'hair' : 'skin'}`;
  if (shaders.has(key)) return shaders.get(key);
  const roughness = isHair ? .48 : .66;
  const coloredSheen = material.color.clone().lerp(new THREE.Color('#fff0d8'), isHair ? .25 : .48);
  const polished = new THREE.MeshPhysicalMaterial({
    color: material.color,
    roughness,
    metalness: .012,
    clearcoat: isHair ? .12 : .04,
    clearcoatRoughness: .68,
    sheen: isHair ? .52 : .19,
    sheenRoughness: .66,
    sheenColor: coloredSheen,
    emissive: material.emissive ?? new THREE.Color(0x000000),
    emissiveIntensity: material.emissiveIntensity ?? 0,
    side: material.side,
  });
  polished.name = `Stage9 ${isHair ? 'hair' : 'face'} finish`;
  shaders.set(key, polished);
  return polished;
}

export function refineHeroHead(id, head) {
  if (!REFINED_HERO_IDS.includes(id) || !head) return 0;
  let changed = 0;
  // Direct children only: do not modify eyes, thin eyebrows or expression rigs.
  for (const object of head.children) {
    if (!object.isMesh || object.geometry?.type !== 'SphereGeometry') continue;
    const radius = object.geometry.parameters?.radius;
    const large = Math.max(Math.abs(object.scale.x), Math.abs(object.scale.y), Math.abs(object.scale.z)) > .18;
    if (radius !== 1 || !large) continue;
    object.geometry = smoothSphere;
    const hair = object.position.y > .18;
    object.material = finish(object.material, hair);
    changed++;
  }
  head.userData.stage9Refined = changed;
  return changed;
}
