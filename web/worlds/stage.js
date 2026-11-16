import * as THREE from 'three';

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const sphereGeometry = new THREE.SphereGeometry(1, 16, 12);
const tubeGeometry = new THREE.CylinderGeometry(1, 1, 1, 16);
const coneGeometry = new THREE.ConeGeometry(1, 1, 16);
const roofGeometry = new THREE.CylinderGeometry(0, 1, 1, 4, 1, false, Math.PI / 4);
const lighter = new THREE.Color();
const iconMaterial = new THREE.MeshBasicMaterial({ color: '#ffe8a7' });

export function createStage(group, colliders) {
  const materials = new Map();
  const effects = [];

  function paint(color, glow = false) {
    const key = String(color) + (glow ? ':light' : '');
    if (!materials.has(key)) {
      materials.set(key, new THREE.MeshStandardMaterial({
        color, roughness: 0.76, emissive: glow ? color : 0, emissiveIntensity: glow ? 0.62 : 0,
      }));
    }
    return materials.get(key);
  }

  function mesh(geometry, material, x, y, z, w, h, d, parent = group) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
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

  function box(color, x, y, z, w, h, d, parent) {
    return mesh(boxGeometry, paint(color), x, y, z, w, h, d, parent);
  }

  function wall(color, x, y, z, w, h, d) {
    solid(x, z, w, d, y + h / 2);
    return box(color, x, y, z, w, h, d);
  }

  function ball(color, x, y, z, w, h = w, d = w, parent) {
    return mesh(sphereGeometry, paint(color), x, y, z, w, h, d, parent);
  }

  function column(color, x, y, z, r, h, parent) {
    return mesh(tubeGeometry, paint(color), x, y, z, r, h, r, parent);
  }

  function cone(color, x, y, z, r, h, parent) {
    return mesh(coneGeometry, paint(color), x, y, z, r, h, r, parent);
  }

  function roof(color, x, y, z, w, h, d, parent) {
    return mesh(roofGeometry, paint(color), x, y, z, w / Math.SQRT2, h, d / Math.SQRT2, parent);
  }

  function glow(color, x, y, z, radius, parent) {
    return mesh(sphereGeometry, paint(color, true), x, y, z, radius, radius, radius, parent);
  }

  function label(text, x, y, z, width, color = '#fff3ce', parent = group) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#171c26e8';
    ctx.fillRect(5, 8, 758, 144);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 8, 758, 144);
    ctx.font = '600 54px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 384, 82, 716);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
    sprite.position.set(x, y, z);
    sprite.scale.set(width, width * .21, 1);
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
    points.frustumCulled = false;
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
    batch.castShadow = !vary;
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
