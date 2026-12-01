import * as THREE from 'three';
import { inferSurfaceKind, worldMaterial } from './material-library.js';
import { shouldCastStageShadow, shouldCastInstancedShadow } from './visual-performance-policy.js';

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const sphereGeometry = new THREE.SphereGeometry(1, 16, 12);
const tubeGeometry = new THREE.CylinderGeometry(1, 1, 1, 16);
const coneGeometry = new THREE.ConeGeometry(1, 1, 16);
const roofGeometry = new THREE.CylinderGeometry(0, 1, 1, 4, 1, false, Math.PI / 4);
const lighter = new THREE.Color();
const iconMaterial = new THREE.MeshBasicMaterial({ color: '#ffe8a7' });

export function createStage(group, colliders, palette = null) {
  const effects = [];

  function paint(color, glow = false, kind = 'auto') {
    // Explicitly-authored PBR materials remain untouched; this factory is used
    // only for the primitive colours that previously all shared roughness .76.
    const surface = kind === 'auto' ? inferSurfaceKind(color, palette) : kind;
    return worldMaterial(color, surface, glow);
  }

  function mesh(geometry, material, x, y, z, w, h, d, parent = group) {
    const object = new THREE.Mesh(geometry, material);
    // Tiny trim, handles, decorations and studs have negligible silhouettes,
    // but enabling every shadow caster multiplies GPU draw calls.
    object.castShadow = shouldCastStageShadow(w, h, d, geometry === boxGeometry);
    object.receiveShadow = true;
    object.position.set(x, y, z);
    object.scale.set(w, h, d);
    parent.add(object);
    return object;
  }

  function solid(x, z, w, d, height) {
    colliders.push({ type: 'box', lo: [x - w / 2, z - d / 2],
      hi: [x + w / 2, z + d / 2], height });
  }

  function box(color, x, y, z, w, h, d, parent, surface = 'auto') {
    return mesh(boxGeometry, paint(color, false, surface), x, y, z, w, h, d, parent);
  }

  function wall(color, x, y, z, w, h, d) {
    solid(x, z, w, d, y + h / 2);
    return box(color, x, y, z, w, h, d);
  }

  function ball(color, x, y, z, w, h = w, d = w, parent, surface = 'auto') {
    return mesh(sphereGeometry, paint(color, false, surface), x, y, z, w, h, d, parent);
  }

  function column(color, x, y, z, r, h, parent, surface = 'auto') {
    return mesh(tubeGeometry, paint(color, false, surface), x, y, z, r, h, r, parent);
  }

  function cone(color, x, y, z, r, h, parent) {
    return mesh(coneGeometry, paint(color), x, y, z, r, h, r, parent);
  }

  function roof(color, x, y, z, w, h, d, parent) {
    return mesh(roofGeometry, paint(color), x, y, z, w / Math.SQRT2, h, d / Math.SQRT2, parent);
  }

  function glow(color, x, y, z, radius, parent) {
    // Emissive ornaments are decorations, not opaque light-blocking props.
    // Keeping them out of the shadow pass avoids strange dark patches under
    // large glow balls and cuts an unnecessary shadow draw call.
    const glowMesh = mesh(sphereGeometry, paint(color, true), x, y, z,
      radius, radius, radius, parent);
    glowMesh.castShadow = false;
    glowMesh.receiveShadow = false;
    return glowMesh;
  }

  function label(text, x, y, z, width, color = '#fff3ce', parent = group) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#171c26e8';
    ctx.fillRect(4, 6, 504, 100);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 6, 504, 100);
    ctx.font = '600 36px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 58, 472);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
    sprite.position.set(x, y, z);
    // Never allow decorative name sprites to become wall-sized billboards.
    const displayedWidth = Math.min(2.65, Math.max(1.25, width * .44));
    sprite.scale.set(displayedWidth, displayedWidth * .21, 1);
    const worldPosition = new THREE.Vector3();
    sprite.onBeforeRender = (_renderer, _scene, camera) => {
      sprite.getWorldPosition(worldPosition);
      const distance = camera.position.distanceTo(worldPosition);
      sprite.material.opacity = THREE.MathUtils.smoothstep(distance, 2.0, 4.5);
    };
    parent.add(sprite);
    return sprite;
  }

  function cylinderLight(x, y, z, color, intensity, distance) {
    const light = new THREE.PointLight(color, intensity, distance);
    light.position.set(x, y, z);
    group.add(light);
    return light;
  }

  function particles({ color, count, size, opacity, origin, span, speed, up = false }) {
    const positions = new Float32Array(count * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({
      color, size, opacity, transparent: true, depthWrite: false,
    }));
    // W10L1: conservative frustum bounding sphere. Dynamic particle vertex
    // positions are modified after initial creation, so the default sphere
    // (centered on the initial zero buffer) would incorrectly hide effects.
    // The bound covers every possible position including sideways sine drift.
    const cx = origin[0], cy = origin[1] + span[1] * .5, cz = origin[2];
    const boundRadius = Math.hypot(Math.abs(span[0]) * .5 + .52,
      Math.abs(span[1]) * .5, Math.abs(span[2]) * .5) + size * 2;
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), boundRadius);
    points.frustumCulled = true;
    group.add(points);
    const update = (time) => {
      for (let i = 0; i < count; i++) {
        const phase = (i * .754877666) % 1;
        const height = ((phase + time * speed * (0.6 + (i % 7) * .09)) % 1);
        positions[3 * i] = origin[0] + (((i * .61803399) % 1) - .5) * span[0]
          + Math.sin(time * .7 + i) * .52;
        positions[3 * i + 1] = origin[1] + (up ? height : 1 - height) * span[1];
        positions[3 * i + 2] = origin[2] + (((i * .569840291) % 1) - .5) * span[2];
      }
      geometry.attributes.position.needsUpdate = true;
    };
    effects.push(update);
    update(0);
  }

  function repeatBoxes(color, dimensions, positions, vary = false) {
    const batch = new THREE.InstancedMesh(boxGeometry, paint(color), positions.length);
    const transform = new THREE.Object3D();
    transform.scale.set(...dimensions);
    positions.forEach((position, i) => {
      transform.position.set(...position);
      transform.updateMatrix();
      batch.setMatrixAt(i, transform.matrix);
      if (vary) batch.setColorAt(i, lighter.setScalar(.72 + .28 * ((i * .618) % 1)));
    });
    batch.castShadow = shouldCastInstancedShadow(dimensions, vary);
    batch.receiveShadow = true;
    batch.instanceMatrix.needsUpdate = true;
    group.add(batch);
    return batch;
  }

  function mark(parent) {
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.085), iconMaterial);
    marker.name = 'Interact marker';
    marker.position.y = 3.05;
    marker.visible = false;
    parent.add(marker);
    return marker;
  }

  return { group, colliders, effects, paint, mesh, box, wall, solid, ball, column, cone,
    roof, glow, label, cylinderLight, particles, repeatBoxes, mark };
}
