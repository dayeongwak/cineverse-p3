import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// High-detail 3D meshes authored for this student project. The parts attach to
// existing character joints, preserving dialogue, movement, hand sockets and
// facial-expression animation. No studio source models are redistributed.
export const ORIGINAL_CAST_IDS = Object.freeze([
  'harry', 'hermione', 'ron', 'elsa', 'anna', 'mario', 'luigi', 'peach',
]);
export const MODEL_DIR = './assets/models/original-cast/';
const sceneCache = new Map();
const loader = new GLTFLoader();
const PARTS = Object.freeze(['Head','Torso','Figure','ArmL','ArmR','LegL','LegR']);
const ALIASES = Object.freeze({ 'elsa-icehall': 'elsa', 'harry-charms':'harry' });

const ACTOR_PART_TUNING = Object.freeze({
  // Keep the three students distinguishable even under warm Great Hall lighting.
  harry: { Head: { scale: [.97, 1.015, .97] }, material: { saturation: 1.08, lightness: .99 } },
  hermione: { Head: { scale: [1.02, 1.02, 1.02] }, material: { saturation: 1.07, lightness: .99 } },
  ron: { Head: { scale: [1.01, 1.05, .98] }, material: { saturation: 1.12, lightness: .99 } },
  mario: {
    Head: { scale: [.98, 1.06, .98] },
    Torso: { scale: [1.0, 1.04, 1.0] },
    Figure: { scale: [1.0, 1.03, 1.0] },
    ArmL: { scale: [1.0, 1.03, 1.0] },
    ArmR: { scale: [1.0, 1.03, 1.0] },
    LegL: { scale: [.98, 1.05, .98] },
    LegR: { scale: [.98, 1.05, .98] },
    material: { saturation: 1.2, lightness: .92, contrast: 1.06 },
  },
  luigi: {
    Head: { scale: [.98, 1.05, .98] },
    Figure: { scale: [.99, 1.04, .99] },
    material: { saturation: 1.16, lightness: .94, contrast: 1.04 },
  },
  peach: {
    Head: { scale: [.99, 1.04, .99] },
    material: { saturation: 1.1, lightness: .97, contrast: 1.02 },
  },
});

function tuneMaterialColor(material, tuning) {
  if (!material?.color || !tuning) return;
  const hsl = { h: 0, s: 0, l: 0 };
  material.color.getHSL(hsl);
  material.color.setHSL(
    hsl.h,
    Math.min(1, hsl.s * (tuning.saturation ?? 1)),
    Math.min(1, Math.max(0, hsl.l * (tuning.lightness ?? 1)))
  );
  if ('roughness' in material && tuning.contrast) {
    material.roughness = Math.max(0.08, material.roughness / tuning.contrast);
  }
  material.needsUpdate = true;
}

function applyActorTuning(actorId, partName, object3D) {
  const tuning = ACTOR_PART_TUNING[actorId];
  if (!tuning || !object3D) return;
  const part = tuning[partName];
  if (part?.scale) object3D.scale.multiply(new THREE.Vector3(...part.scale));
  object3D.traverse(obj => {
    if (!obj.isMesh) return;
    if (Array.isArray(obj.material)) obj.material.forEach(mat => tuneMaterialColor(mat, tuning.material));
    else tuneMaterialColor(obj.material, tuning.material);
  });
}

export function castModelId(id, customizable = false) {
  if (customizable) return null; // The player's existing customizable outfits remain intact.
  const normalized = ALIASES[id] ?? id;
  return ORIGINAL_CAST_IDS.includes(normalized) ? normalized : null;
}

export function cachedOriginalCastCount() { return sceneCache.size; }

function fetchScene(id) {
  if (!sceneCache.has(id)) {
    sceneCache.set(id, loader.loadAsync(`${MODEL_DIR}${id}.glb`).then(gltf => {
      const scene = gltf.scene;
      if (!PARTS.every(part => scene.getObjectByName(part)?.isObject3D))
        throw new Error(`Incomplete 3D actor ${id}`);
      return scene;
    }).catch(error => {
      sceneCache.delete(id); // transient asset failures may be retried after reentry
      throw error;
    }));
  }
  return sceneCache.get(id);
}

// Called by both the stylized-film NPC rig and Mario's purpose-built rig.
// Each attachment occurs only after a completely valid asset has been loaded;
// if loading fails, the original animated character remains fully functional.
export function applyOriginalCastModel(id, {
  head, torso, figure, arms = [], legs = [], face = null, gloves = null,
  customizable = false,
} = {}) {
  const actorId = castModelId(id, customizable);
  if (!actorId || !head || !torso || !figure || arms.length < 2 || legs.length < 2) return false;
  // Avoid network activity in Node's scene-logic unit tests.
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('originalCast') === 'off') return false;
  fetchScene(actorId).then(source => {
    const instancedScene = source.clone(true);
    const anchors = [head, torso, figure, arms[0], arms[1], legs[0], legs[1]];
    const groups = PARTS.map(part => instancedScene.getObjectByName(part));
    if (groups.some(x => !x)) return;
    // We keep the existing unified facial mesh: its eye/eyebrow/mouth textures
    // update when the NPC talks or changes expression. Only exterior meshes
    // are replaced, never the head/arm transforms that drive animations.
    anchors.forEach((anchor, i) => {
      for (const child of anchor.children) {
        if (child.isMesh && child !== face) {
          // Preserve recognizable accessories that were authored on the joint:
          // the glasses and scar, Hermione's curls and Ron's ginger fringe.
          const isIdentityDetail = ['harry','hermione','ron'].includes(actorId) &&
            /round glasses|Harry lightning scar|Harry spectacles|Harry glasses|curl|ginger fringe/i.test(child.name);
          if (!isIdentityDetail) child.visible = false;
        }
      }
      const part = groups[i];
      part.removeFromParent();
      part.position.set(0, 0, 0);
      part.rotation.set(0, 0, 0);
      part.scale.set(1, 1, 1);
      part.name = `Authored 3D ${actorId} ${PARTS[i]}`;
      part.traverse(obj => {
        if (!obj.isMesh) return;
        obj.castShadow = false; // avoid expensive 8-character shadow draw calls
        obj.receiveShadow = true;
        if (obj.material?.transparent) obj.renderOrder = 1;
      });
      applyActorTuning(actorId, PARTS[i], part);
      // The GLB was generated with lighter auburn hair. Recolor at load time
      // so the shipped binary also matches Anna's darker chestnut design.
      if (actorId === 'anna' && PARTS[i] === 'Head') {
        part.traverse(obj => {
          if (!obj.isMesh || !/hair|fringe|plait/i.test(obj.name) || /band/i.test(obj.name)) return;
          const dye = mat => {
            const copy = mat.clone();
            copy.color?.set('#60351f');
            copy.needsUpdate = true;
            return copy;
          };
          obj.material = Array.isArray(obj.material) ? obj.material.map(dye) : dye(obj.material);
        });
      }
      anchor.add(part);
      if (actorId === 'elsa' && i === 4 && gloves?.[1]) {
        // Keep the story's actual "remove the glove" state machine working.
        const newGlove = part.children.find(obj => obj.name?.includes('ElsaGlove'));
        if (newGlove?.isMesh) {
          newGlove.visible = gloves[1].visible;
          gloves[1] = newGlove;
        }
      }
    });
    figure.userData.originalCastAsset = `${actorId}.glb`;
    figure.userData.authored3DModel = true;
  }).catch(error => {
    console.warn(`[movie-worlds] 3D character model fallback: ${actorId}`, error);
  });
  return true;
}
