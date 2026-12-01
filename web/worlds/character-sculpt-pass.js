import * as THREE from 'three';

// Tailoring only. Facial detail now lives directly in the one sculpted head
// surface in smooth-face.js; adding a second nose, chin, eye or lip mesh here
// would reintroduce the 'separate pieces glued to the face' problem.
const unitSphere = new THREE.SphereGeometry(1, 20, 14);
const finishes = new Map();

function cloth(color) {
  if (!finishes.has(color)) finishes.set(color, new THREE.MeshPhysicalMaterial({
    color, metalness: 0, roughness: .91, sheen: .38,
    sheenColor: new THREE.Color('#fff0e1'), clearcoat: .025,
  }));
  return finishes.get(color);
}

function shape(parent, color, position, scale, name) {
  const part = new THREE.Mesh(unitSphere, cloth(color));
  part.position.set(...position);
  part.scale.set(...scale);
  part.name = name;
  part.castShadow = false;
  parent.add(part);
  return part;
}

export function enhanceAnimatedCharacter({ id, species, colors, traits, head, torso, shoulders }) {
  if (!['human','joy','sadness','disgust','fear'].includes(species) || !head || !torso) return null;
  const outfit = colors[0];
  const jacket = new THREE.Group();
  jacket.name = 'Tailored costume contour';
  torso.add(jacket);
  for (const side of [-1,1]) {
    shape(jacket, outfit, [side*.19,.34,.07], [.145,.090,.160], 'Rounded sleeve cap');
  }
  if (shoulders?.length === 2) for (const shoulder of shoulders) {
    shape(shoulder, outfit, [0,-.18,-.006], [.105,.175,.113], 'Fabric sleeve fold');
  }
  // Keep the return structure for callers that already use this helper.
  return { headDetail: null, costumeDetail: jacket, id };
}
