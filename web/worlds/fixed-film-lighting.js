import * as THREE from 'three';
import { filmLookFor } from './graphics-director.js';
import { setWorldGlowStrength } from './material-library.js';

// Cineverse intentionally has NO game clock or day/night simulation.
// This light rig is deterministic for each film location even after returning
// to the cinema or entering another film. Elapsed time still drives animation.
export const FIXED_FILM_HOUR = 12;
export function createFixedFilmLighting({ scene, sun }) {
  const direction = new THREE.Vector3(-.48, .82, .31).normalize();
  const hemi = new THREE.HemisphereLight('#eaf3ff', '#7183a1', .54);
  const last = { key:'', room:null };
  scene.add(hemi);
  let currentGlow = null;
  function update(_dt, world='lobby', area='', _playerPosition, indoor=false) {
    const profile = filmLookFor(world, area);
    // Use each world authored sky and fog directly with no clock tint.
    if(scene.background?.isColor) scene.background.set(profile.background);
    if(scene.fog?.color) scene.fog.color.set(profile.fogColor);
    scene.environmentIntensity = profile.envIntensity ?? .6;
    sun.color.set(profile.sunColor);
    sun.intensity = (profile.sunBoost ?? 1) * (indoor ? .75 : 1.25);
    sun.castShadow = true;
    hemi.intensity = indoor ? .38 : .61;
    const key = `${world}/${area}`;
    if(last.key !== key) {
      last.key = key;
      last.room = scene.getObjectByName(`World-${world}`)?.getObjectByName(`Location-${area}`) ?? null;
    }
    const authored = last.room?.userData?.filmLighting;
    if(authored) {
      authored.sun.intensity = authored.sunLevel * (indoor ? .85 : 1.04);
      authored.hemisphere.intensity = authored.fillLevel * (indoor ? .86 : 1);
      authored.edge.intensity = indoor ? .22 : .31;
      if(authored.sky) authored.sky.material.color.set('#ffffff');
    }
    const glow = .75;
    if(currentGlow !== glow) { currentGlow = glow; setWorldGlowStrength(glow); }
  }
  update(0);
  return {
    update, direction, get hour(){return FIXED_FILM_HOUR;},
    dispose(){scene.remove(hemi);},
  };
}
