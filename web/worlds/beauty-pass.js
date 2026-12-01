import * as THREE from 'three';
import { addWorldArtDetails } from './world-art-details.js';

const globe = new THREE.SphereGeometry(1, 16, 12);
const crystal = new THREE.OctahedronGeometry(1, 0);
const disc = new THREE.CylinderGeometry(1, 1, .08, 16);
const rod = new THREE.CylinderGeometry(1, 1, 1, 12);
const puff = new THREE.SphereGeometry(1, 10, 8);

function glossy(color, emissiveIntensity = .08, roughness = .24, metalness = .05) {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness,
    metalness,
    clearcoat: .72,
    clearcoatRoughness: .22,
  });
}

function rootFor(ctx, family) {
  const root = new THREE.Group();
  root.name = `Beauty pass · ${family}`;
  ctx.s.group.add(root);
  return root;
}

function addOrb(ctx, root, color, x, y, z, s = .18, glow = .3) {
  const mesh = ctx.s.mesh(globe, glossy(color, glow), x, y, z, s, s, s, root);
  mesh.castShadow = false;
  return mesh;
}

function addCrystal(ctx, root, color, x, y, z, sx, sy, sz) {
  const mesh = ctx.s.mesh(crystal, glossy(color, .14, .18), x, y, z, sx, sy, sz, root);
  mesh.castShadow = false;
  return mesh;
}

function addRibbonLights(ctx, root, color, zBase, xInset = 1.2) {
  const { area, s } = ctx;
  const ribbon = [];
  // Previous version allocated ten point lights in every room.
  // Only two nearby lights now illuminate the scene; the other lamps glow via emissive material.
  for (let i = -2; i <= 2; i++) {
    const z = zBase + i * 1.45;
    for (const side of [-1, 1]) {
      const x = side * (area.width / 2 - xInset);
      const lamp = addOrb(ctx, root, color, x, 2.6, z, .085, .65);
      lamp.name = 'Emissive accent lamp';
      if (i !== 0) continue;
      const light = s.cylinderLight(x, 2.6, z, color, .35, 5.5);
      root.add(light);
      ribbon.push(light);
    }
  }
  s.effects.push(time => {
    ribbon.forEach((light, index) => {
      light.intensity = .29 + .06 * (1 + Math.sin(time * 1.3 + index * .8));
    });
  });
}
function wizardBeauty(ctx, root) {
  const { area, s } = ctx;
  addRibbonLights(ctx, root, '#ffcc84', 0);
  const candles = [];
  const zList = [-area.depth * .28, 0, area.depth * .28];
  for (const side of [-1, 1]) {
    const x = side * (area.width / 2 - 1.6);
    for (const z of zList) {
      s.box('#6c5448', x, 2.2, z, .09, .9, .09, root, 'wood').castShadow = false;
      s.box('#efe5cf', x, 2.72, z, .15, .26, .15, root, 'ceramic').castShadow = false;
      const flame = addOrb(ctx, root, '#ffd27f', x, 2.95, z, .10, .85);
      candles.push({ flame, z, x });
    }
  }
  s.particles({
    color: '#f7ebd0', count: 26, size: .06, opacity: .42,
    origin: [0, 1.0, 0], span: [area.width * .65, 3.7, area.depth * .65], speed: .05, up: true,
  });
  s.effects.push((time) => {
    candles.forEach((c, index) => {
      c.flame.position.x = c.x + Math.sin(time * 2.2 + index * .6) * .02;
      c.flame.scale.setScalar(.09 + .03 * (1 + Math.sin(time * 4.6 + index)) * .5);
    });
  });
}

function spiritBeauty(ctx, root) {
  const { area, s } = ctx;
  addRibbonLights(ctx, root, '#ffb16f', -1.2, 1.45);
  const steams = [];
  for (let i = -2; i <= 2; i++) {
    const puffMesh = ctx.s.mesh(puff, glossy('#f3d9cc', .05, .95, 0), i * 1.75, 1.7, area.depth * .1, .18, .12, .18, root);
    puffMesh.material.transparent = true;
    puffMesh.material.opacity = .24;
    puffMesh.castShadow = false;
    steams.push({ puffMesh, baseX: i * 1.75, phase: i * .7 });
  }
  s.particles({
    color: '#ffe4c4', count: 32, size: .07, opacity: .22,
    origin: [0, 1.1, 0], span: [area.width * .7, 3.2, area.depth * .7], speed: .07, up: true,
  });
  s.effects.push((time) => {
    steams.forEach((entry, i) => {
      entry.puffMesh.position.y = 1.6 + ((time * .55 + entry.phase) % 1.3);
      entry.puffMesh.position.x = entry.baseX + Math.sin(time * .6 + i) * .2;
      const k = .72 + .28 * (1 + Math.sin(time * .8 + i));
      entry.puffMesh.scale.set(.22 * k, .18 * k, .22 * k);
      entry.puffMesh.material.opacity = .16 + .12 * (1 - ((time * .4 + i * .3) % 1));
    });
  });
}

function emotionBeauty(ctx, root) {
  const { area, s } = ctx;
  const colors = ['#ffd56f', '#98d9ff', '#f4a7e5', '#ffaea9', '#bdf0c4'];
  const orbs = [];
  for (let i = 0; i < 18; i++) {
    const x = ((i % 6) - 2.5) * 1.2;
    const y = 1.5 + ((i * 17) % 9) * .22;
    const z = -area.depth * .15 + Math.floor(i / 6) * 1.8;
    const orb = addOrb(ctx, root, colors[i % colors.length], x, y, z, .16 + (i % 3) * .04, .58);
    orbs.push({ orb, x, y, z, phase: i * .35 });
  }
  s.particles({
    color: '#f8f0ff', count: 36, size: .07, opacity: .30,
    origin: [0, 1.2, 0], span: [area.width * .75, 3.5, area.depth * .75], speed: .06, up: true,
  });
  addRibbonLights(ctx, root, '#f7d6ff', 0, 1.0);
  s.effects.push((time) => {
    orbs.forEach((entry, idx) => {
      entry.orb.position.y = entry.y + Math.sin(time * 1.3 + entry.phase) * .18;
      entry.orb.position.x = entry.x + Math.cos(time * .7 + idx) * .10;
      entry.orb.material.emissiveIntensity = .30 + .16 * (1 + Math.sin(time * 2.0 + idx));
    });
  });
}

function marioBeauty(ctx, root) {
  const { area, s } = ctx;
  const bands = ['#ff6f87', '#ffcb59', '#77d6ff', '#7ee39b'];
  for (let i = 0; i < (area.id === 'rainbow' ? 0 : bands.length); i++) {
    const z = -area.depth * .22 + i * 1.7;
    const strip = ctx.s.mesh(disc, glossy(bands[i], .16, .32), 0, .08, z, area.width * .42, 1, .18, root);
    strip.rotation.x = Math.PI / 2;
    strip.castShadow = false;
  }
  const stars = [];
  for (let i = 0; i < 14; i++) {
    const x = ((i % 7) - 3) * 1.7;
    const y = 1.8 + (i % 3) * .5;
    const z = -area.depth * .18 + Math.floor(i / 7) * 3.4;
    const star = addOrb(ctx, root, ['#fff4a0', '#a8e3ff', '#ffd1ef'][i % 3], x, y, z, .14, .65);
    stars.push({ star, x, y, z, phase: i * .5 });
  }
  addRibbonLights(ctx, root, '#ffde8b', 0, 1.4);
  s.effects.push((time) => {
    stars.forEach((entry, idx) => {
      entry.star.position.y = entry.y + Math.sin(time * 1.5 + entry.phase) * .22;
      entry.star.material.emissiveIntensity = .42 + .18 * (1 + Math.sin(time * 3.4 + idx));
    });
  });
}

function frozenBeauty(ctx, root) {
  const { area, s } = ctx;
  addRibbonLights(ctx, root, '#d4f5ff', 0, 1.4);
  const bands = [];
  for (let i = 0; i < 3; i++) {
    const band = ctx.s.mesh(rod, glossy(['#bff2ff', '#c7e2ff', '#d6f7ff'][i], .14, .24), 0, 4.7 + i * .25, -area.depth * .05 + i * .4, area.width * .22, .06, .45, root);
    band.rotation.z = (i - 1) * .16;
    band.castShadow = false;
    band.material.transparent = true;
    band.material.opacity = .22;
    bands.push({ band, phase: i * .8 });
  }
  const crystals = [];
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const x = side * (area.width / 2 - 1.8);
      const z = i * 1.8;
      const crystalMesh = addCrystal(ctx, root, '#d7f7ff', x, .95, z, .18, .8 + ((i + 2) % 3) * .28, .16);
      crystals.push({ crystalMesh, baseY: .95, phase: i * .45 + side });
    }
  }
  s.particles({
    color: '#ffffff', count: 40, size: .06, opacity: .34,
    origin: [0, 1.0, 0], span: [area.width * .75, 4.2, area.depth * .75], speed: .05, up: false,
  });
  s.effects.push((time) => {
    bands.forEach(({ band, phase }, index) => {
      band.position.x = Math.sin(time * .4 + phase) * .9;
      band.material.opacity = .14 + .08 * (1 + Math.sin(time * .9 + index));
    });
    crystals.forEach(({ crystalMesh, baseY, phase }, index) => {
      crystalMesh.position.y = baseY + Math.sin(time * .9 + phase) * .06;
      crystalMesh.rotation.y = time * .35 + index * .2;
    });
  });
}

const BUILDERS = { wizard: wizardBeauty, spirit: spiritBeauty, emotion: emotionBeauty, mario: marioBeauty, frozen: frozenBeauty };

export function decorateBeautyPass(ctx, family) {
  // Mario's moving NPCs, coins and race items are the focal points. Extra floating
  // beauty-pass orbs/stripes looked like bugs and obscured the castle/road.
  if (family === 'mario') return;
  const builder = BUILDERS[family];
  if (!builder || ctx.s.group.userData?.beautyPass) return;
  const root = rootFor(ctx, family);
  builder(ctx, root);
  addWorldArtDetails(ctx, family, root);
  ctx.s.group.userData.beautyPass = family;
}
