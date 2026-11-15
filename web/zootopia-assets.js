import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Animator } from './actors.js';

const CAST = [
  { name: '주디 홉스', file: 'judy.glb', height: 2.35, yaw: 0 },
  { name: '닉 와일드', file: 'nick.glb', height: 2.65, yaw: 0 },
];

export function createZpdStation(world) {
  const station = new THREE.Group();
  station.name = 'ZPD Headquarters';
  station.position.set(-16.2, 0, -16.3);
  world.add(station);

  const stone = new THREE.MeshStandardMaterial({ color: '#cbad88', roughness: 0.87 });
  const trim = new THREE.MeshStandardMaterial({ color: '#dfc9a8', roughness: 0.76 });
  const recess = new THREE.MeshStandardMaterial({ color: '#51463d', roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#344d57', roughness: 0.28, metalness: 0.12,
  });
  const hedge = new THREE.MeshStandardMaterial({ color: '#526440', roughness: 1 });

  function block(w, h, d, x, y, z, material, radius = 0) {
    const geometry = radius > 0
      ? new RoundedBoxGeometry(w, h, d, 3, radius)
      : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    station.add(mesh);
  }

  // 낮고 긴 석재 몸체 위로 올라가는 층과 연속된 창 띠.
  block(9.4, 2.72, 4.45, 0, 1.36, -0.3, stone, 0.24);
  block(9.65, 0.26, 4.7, 0, 2.72, -0.3, trim, 0.12);

  const tiers = [
    { w: 8.5, z: -0.46, d: 4.25, y: 2.84, x: 0.02 },
    { w: 7.15, z: -0.84, d: 3.5, y: 3.81, x: 0.32 },
    { w: 5.7, z: -1.24, d: 2.75, y: 4.78, x: 0.61 },
  ];

  for (const { w, z, d, y, x } of tiers) {
    const front = z + d / 2;
    block(w, 0.87, d, x, y + 0.435, z, stone, 0.21);
    block(w + 0.24, 0.18, d + 0.21, x, y + 0.88, z, trim, 0.08);
    block(w - 0.72, 0.36, 0.055, x, y + 0.47, front, glass);
    for (let offset = -w / 2 + 0.76; offset < w / 2 - 0.45; offset += 0.69) {
      block(0.055, 0.36, 0.074, x + offset, y + 0.47, front + 0.014, trim);
    }
  }

  block(4.9, 0.18, 1.72, 0.68, 5.76, -1.27, recess, 0.07);
  for (let i = 0; i < 8; i++) {
    block(0.58, 0.37 + (i % 3) * 0.08, 0.44,
      -1.31 + i * 0.58, 5.99, -0.77, hedge, 0.16);
  }

  // 앞쪽의 깊은 입구, 세 칸 유리문, 낮고 넓은 계단.
  block(4.55, 1.92, 0.19, 0, 1.14, 1.93, recess, 0.09);
  for (const x of [-1.27, 0, 1.27]) {
    block(1.16, 1.68, 0.11, x, 1.14, 2.06, glass);
    block(0.05, 1.68, 0.12, x, 1.14, 2.08, trim);
    block(0.32, 0.045, 0.13, x, 1.09, 2.12, trim);
  }
  block(4.9, 0.23, 1.03, 0, 2.13, 2.02, trim, 0.1);
  for (let i = 0; i < 4; i++) {
    const height = 0.105 * (i + 1);
    const depth = 1.76 - i * 0.32;
    block(6.5 - i * 0.36, height, depth, 0, height / 2, 1.82 + depth / 2, trim);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#39312c';
  ctx.font = '800 112px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLICE', 384, 99);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.44, 0.86),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  sign.position.set(0, 2.49, 1.965);
  station.add(sign);

  return {
    type: 'box',
    lo: [-20.9, -18.83],
    hi: [-11.5, -12.72],
    height: 5.9,
  };
}

function fitCharacter(scene, { height, yaw }, actorScale) {
  const facing = new THREE.Group();
  facing.rotation.y = yaw;
  facing.add(scene);
  facing.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(facing, true);
  const size = bounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 0) {
    throw new Error('GLB 모델의 높이를 계산할 수 없습니다.');
  }

  const center = bounds.getCenter(new THREE.Vector3());
  facing.position.set(-center.x, -bounds.min.y, -center.z);
  const visual = new THREE.Group();
  visual.scale.setScalar(height / (size.y * actorScale));
  visual.add(facing);
  scene.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
  });
  return visual;
}

export function createZootopiaCharacterAssets(npcs) {
  const loader = new GLTFLoader();
  const animated = [];
  let requested = false;

  async function loadOne(config) {
    const npc = npcs.find(({ name }) => name === config.name);
    if (!npc) return;

    const url = new URL('../assets/models/zootopia/' + config.file, document.baseURI);
    const response = await fetch(url);
    if (response.status === 404) return;
    if (!response.ok) throw new Error('HTTP ' + response.status);

    const buffer = await response.arrayBuffer();
    const gltf = await loader.parseAsync(buffer, new URL('.', url).href);
    const visual = fitCharacter(gltf.scene, config, npc.model.scale.y);

    const clips = [];
    for (const name of ['idle', 'walk']) {
      const clip = gltf.animations.find(({ name: label }) => label.toLowerCase() === name);
      if (clip) clips.push(new THREE.AnimationClip(name, clip.duration, clip.tracks));
    }
    const walk = clips.some(({ name }) => name === 'walk');
    if (!clips.some(({ name }) => name === 'idle')) {
      clips.push(new THREE.AnimationClip('idle', 1, []));
    }

    const animator = new Animator(gltf.scene, clips);
    animator.play('idle');
    for (const part of npc.model.children) {
      if (part.name !== 'Interact marker') part.visible = false;
    }
    npc.model.add(visual);
    animated.push({
      npc, animator, walk, x: npc.model.position.x, z: npc.model.position.z,
    });
  }

  function load() {
    if (requested) return;
    requested = true;
    for (const config of CAST) {
      loadOne(config).catch((error) => {
        console.warn(`[주토피아] ${config.file} 로드 실패:`, error);
      });
    }
  }

  function update(dt) {
    for (const actor of animated) {
      const { x, z } = actor.npc.model.position;
      const moving = Math.hypot(x - actor.x, z - actor.z) > 0.0001;
      actor.animator.play(moving && actor.walk ? 'walk' : 'idle');
      actor.animator.update(dt);
      actor.x = x;
      actor.z = z;
    }
  }

  return { load, update };
}
