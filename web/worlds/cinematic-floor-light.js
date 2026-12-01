import * as THREE from 'three';

/**
 * Stylized, faint pools of projected light on an existing room floor.
 * Only one instanced draw call per room; no colliders, point lights, or shadows.
 * All graphics are generated offline in canvas and cached by film family.
 */
export const FLOOR_LIGHT = Object.freeze({
  wizard: Object.freeze({ main: '#e6b46c', edge: '#7195d8', alpha: .17, radius: .20 }),
  spirit: Object.freeze({ main: '#ef9b66', edge: '#c64f5f', alpha: .20, radius: .23 }),
  emotion: Object.freeze({ main: '#e4a9f7', edge: '#7ee7e6', alpha: .16, radius: .20 }),
  mario: Object.freeze({ main: '#ffe17f', edge: '#ff96c3', alpha: .14, radius: .19 }),
  frozen: Object.freeze({ main: '#bceeff', edge: '#8fbafd', alpha: .22, radius: .18 }),
});

const plane = new THREE.PlaneGeometry(1, 1);
const transforms = new THREE.Object3D();
const cache = new Map();

export function shouldProjectFloorLight(area, family) {
  if (!FLOOR_LIGHT[family] || !area || !Number.isFinite(area.width) || !Number.isFinite(area.depth)) return false;
  if (area.width < 8 || area.depth < 8) return false;
  // Never mask Rainbow Road's hazard edges, item boxes, or braking marks.
  if (family === 'mario' && (area.id === 'rainbow' || area.theme === 'marioSpace')) return false;
  // Most decorative outdoor locations already have patterned terrain.
  if (!area.indoor && !['frozen', 'spirit'].includes(family)) return false;
  return true;
}

function paintTexture(family) {
  if (cache.has(family)) return cache.get(family);
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const profile = FLOOR_LIGHT[family];
  const cx = 128, cy = 128;
  const h = c.createRadialGradient(cx, cy, 7, cx, cy, 119);
  h.addColorStop(0, `${profile.main}75`);
  h.addColorStop(.35, `${profile.main}36`);
  h.addColorStop(.72, `${profile.edge}19`);
  h.addColorStop(1, `${profile.edge}00`);
  c.fillStyle = h;
  c.fillRect(0, 0, 256, 256);
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = profile.edge;
  c.lineWidth = 4;
  c.globalAlpha = .5;
  if (family === 'wizard') {
    // Stained-glass projection: arched tracery and intersecting panes.
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 4);
      c.strokeRect(-38, -65, 76, 130);
    }
    c.beginPath(); c.arc(0, 0, 59, 0, Math.PI * 2); c.stroke();
  } else if (family === 'spirit') {
    // Lantern-shaped circular pools and parallel wooden-slat shadows.
    c.beginPath(); c.ellipse(0, 0, 76, 48, 0, 0, Math.PI * 2); c.stroke();
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 17, -44); c.lineTo(i * 17, 44); c.stroke(); }
  } else if (family === 'emotion') {
    for (let r = 28; r <= 82; r += 22) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * 62, Math.sin(a) * 62, 9, 0, Math.PI * 2); c.stroke(); }
  } else if (family === 'mario') {
    // Five-point star with a fine radiating coin-like ring.
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? 30 : 68;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.stroke();
    c.beginPath(); c.arc(0, 0, 83, 0, Math.PI * 2); c.stroke();
  } else if (family === 'frozen') {
    // Sixfold crystalline pattern; inexpensive, still clear at a distance.
    for (let i = 0; i < 6; i++) {
      c.save(); c.rotate(i * Math.PI / 3);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -80);
      c.moveTo(0, -45); c.lineTo(-16, -61); c.moveTo(0, -45); c.lineTo(16, -61);
      c.moveTo(0, -67); c.lineTo(-10, -75); c.moveTo(0, -67); c.lineTo(10, -75);
      c.stroke(); c.restore();
    }
  }
  c.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  cache.set(family, texture);
  return texture;
}

export function addCinematicFloorLight(ctx, family, parent = ctx.s.group) {
  const area = ctx.area;
  if (!shouldProjectFloorLight(area, family)) return null;
  const texture = paintTexture(family);
  if (!texture) return null;
  const profile = FLOOR_LIGHT[family];
  const material = new THREE.MeshBasicMaterial({
    map: texture, color: '#ffffff', transparent: true,
    opacity: profile.alpha, depthWrite: false, depthTest: true,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(plane, material, 4);
  mesh.name = `Cinematic floor light · ${family}`;
  mesh.castShadow = mesh.receiveShadow = false;
  const x = Math.min(area.width * .24, area.width / 2 - 2.2);
  const z = Math.min(area.depth * .22, area.depth / 2 - 2.2);
  const size = Math.max(1.7, Math.min(4.7, area.width * .29, area.depth * .35));
  const height = (area.groundY ?? 0) + .027;
  let i = 0;
  for (const signX of [-1, 1]) {
    for (const signZ of [-1, 1]) {
      transforms.position.set(signX * x, height, signZ * z);
      transforms.rotation.set(-Math.PI / 2, 0, (i % 2 ? .24 : -.19));
      transforms.scale.set(size, size * .95, 1);
      transforms.updateMatrix();
      mesh.setMatrixAt(i++, transforms.matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  parent.add(mesh);
  ctx.s.effects.push((seconds) => {
    material.opacity = profile.alpha * (.82 + .18 * Math.sin(seconds * .45 + (area.id?.length ?? 0)));
  });
  return mesh;
}
