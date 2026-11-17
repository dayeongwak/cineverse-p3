
import * as THREE from 'three';
import { installFilmStorySetpieces } from './film-story-setpieces.js';

// Landmark architecture rather than hundreds of unbatched decorations.
// All setpieces are high above the player or embedded in a wall; no colliders,
// AI path changes, mission triggers or world-save keys are altered.
const UP = new THREE.Vector3(0, 1, 0);
const gold = new THREE.MeshPhysicalMaterial({ color: '#cbad75', metalness: .78, roughness: .24, clearcoat: .7 });
const darkBrass = new THREE.MeshStandardMaterial({ color: '#664f43', metalness: .7, roughness: .39 });
const ivory = new THREE.MeshPhysicalMaterial({ color: '#d7c7b4', metalness: .18, roughness: .53 });
const copper = new THREE.MeshStandardMaterial({ color: '#b17a5b', metalness: .74, roughness: .31 });
const glass = new THREE.MeshPhysicalMaterial({ color: '#b7aee8', roughness: .16, metalness: .04, transmission: .18, thickness: .2, clearcoat: 1, side: THREE.DoubleSide, transparent: true, opacity: .86, depthWrite: false });
const ice = new THREE.MeshPhysicalMaterial({ color: '#b4edff', roughness: .11, metalness: .09, transmission: .28, thickness: .25, clearcoat: 1, transparent: true, opacity: .91, depthWrite: false, side: THREE.DoubleSide });
const blueGlow = new THREE.MeshBasicMaterial({ color: '#a6ecff', transparent: true, opacity: .55, depthWrite: false });
const amberGlow = new THREE.MeshBasicMaterial({ color: '#ffcd91', transparent: true, opacity: .85, depthWrite: false });

function mesh(ctx, geometry, material, pos, parent = ctx.s.group) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...pos);
  item.castShadow = false;
  item.receiveShadow = false;
  parent.add(item);
  return item;
}

function between(ctx, a, b, radius, material, parent = ctx.s.group) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const piece = mesh(ctx, new THREE.CylinderGeometry(radius, radius, delta.length(), 8), material,
    [0, 0, 0], parent);
  piece.position.copy(start).addScaledVector(delta, .5);
  piece.quaternion.setFromUnitVectors(UP, delta.normalize());
  return piece;
}

function gothicHall(ctx) {
  if (ctx.area.id !== 'great') return 0;
  const root = new THREE.Group();
  root.name = 'Gothic rib vault';
  ctx.s.group.add(root);
  let count = 0;
  for (const z of [-10.5, -4.5, 1.5, 7.5]) {
    // Pointed stone arches rising into the vaulted roof, with a brass ridge.
    const arc = [[-10.2, 6.7, z], [-8.2, 7.8, z], [-4.7, 9.06, z], [0, 10.13, z],
    [4.7, 9.06, z], [8.2, 7.8, z], [10.2, 6.7, z]];
    const curve = new THREE.CatmullRomCurve3(arc.map(p => new THREE.Vector3(...p)));
    mesh(ctx, new THREE.TubeGeometry(curve, 36, .105, 7, false), ivory, [0, 0, 0], root);
    for (const sign of [-1, 1]) {
      const side = sign * 9.93;
      between(ctx, [side, 6.65, z], [side, 9.76, z], .055, gold, root);
    }
    mesh(ctx, new THREE.OctahedronGeometry(.12, 1), gold, [0, 9.99, z], root);
    count += 4;
  }
  return count;
}

function bathhouseMachine(ctx) {
  if (ctx.area.id !== 'boiler') return 0;
  const root = new THREE.Group();
  root.name = 'Copper gear machinery';
  ctx.s.group.add(root);
  const gear = new THREE.Group();
  gear.position.set(5.6, 4.65, -9.53); // on rear wall, not in corridor
  root.add(gear);
  const disk = mesh(ctx, new THREE.TorusGeometry(.64, .16, 9, 28), copper, [0, 0, 0], gear);
  disk.rotation.x = 0;
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(.21, .23, .15), darkBrass, 12);
  const transform = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    transform.position.set(Math.cos(a) * .77, Math.sin(a) * .77, 0);
    transform.rotation.set(0, 0, a);
    transform.updateMatrix();
    teeth.setMatrixAt(i, transform.matrix);
  }
  teeth.instanceMatrix.needsUpdate = true;
  teeth.castShadow = false;
  gear.add(teeth);
  mesh(ctx, new THREE.CylinderGeometry(.18, .18, .22, 16), gold, [0, 0, .1], gear).rotation.x = Math.PI / 2;
  for (const x of [-6.7, 6.7]) {
    between(ctx, [x, 5.8, -7.9], [x, 5.8, 4.5], .09, copper, root);
    for (const z of [-4.6, 1.8]) {
      mesh(ctx, new THREE.TorusGeometry(.16, .032, 7, 18), gold, [x, 5.8, z], root).rotation.x = Math.PI / 2;
    }
  }
  ctx.s.effects.push(t => { gear.rotation.z = t * .23; });
  return 12 + 4 + 4;
}

function memoryHalo(ctx) {
  if (ctx.area.id !== 'headquarters') return 0;
  const root = new THREE.Group();
  root.name = 'Memory core overhead';
  root.position.set(0, 8.45, 1.2);
  ctx.s.group.add(root);
  for (const [r, rot] of [[3.25, 0], [2.7, .7], [1.9, 1.45]]) {
    const ring = mesh(ctx, new THREE.TorusGeometry(r, .072, 9, 64), glass, [0, 0, 0], root);
    ring.rotation.y = rot;
    ring.rotation.x = .4 + rot;
  }
  const balls = [];
  const colors = ['#ffe489', '#8fdff7', '#ecb2db', '#b2e9bc', '#b4a3ef'];
  for (let i = 0; i < 5; i++) {
    const material = new THREE.MeshPhysicalMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: .65, roughness: .15, clearcoat: 1 });
    balls.push(mesh(ctx, new THREE.IcosahedronGeometry(.31, 1), material, [0, 0, 0], root));
  }
  ctx.s.effects.push(time => {
    root.rotation.y = time * .10;
    balls.forEach((ball, i) => {
      const angle = time * .42 + i * Math.PI * 2 / 5;
      ball.position.set(Math.cos(angle) * 2.25, Math.sin(time * 1.2 + i) * .38, Math.sin(angle) * 2.25);
      ball.rotation.y = time * .52 + i;
    });
  });
  return 8;
}

function peachThrone(ctx) {
  if (ctx.area.id !== 'peachCastle') return 0;
  const root = new THREE.Group();
  root.name = 'Peach royal crown vault';
  ctx.s.group.add(root);
  const z = -11.73;
  const material = new THREE.MeshPhysicalMaterial({ color: '#f4bbce', metalness: .12, roughness: .45, clearcoat: .68 });
  let count = 0;
  // A broad royal arch above the actual throne, fixed high on the back wall.
  const arch = new THREE.CatmullRomCurve3([
    [-5.4, 4.1, z], [-4.8, 6.3, z], [-2.3, 7.83, z], [0, 8.46, z],
    [2.3, 7.83, z], [4.8, 6.3, z], [5.4, 4.1, z],
  ].map(p => new THREE.Vector3(...p)));
  mesh(ctx, new THREE.TubeGeometry(arch, 48, .24, 8, false), material, [0, 0, 0], root);
  count++;
  for (let i = 0; i < 7; i++) {
    const x = -4.7 + i * (9.4 / 6);
    const y = 7.25 + 1.18 * Math.cos((i - 3) * .45);
    const star = mesh(ctx, new THREE.OctahedronGeometry(i === 3 ? .45 : .28, 0), gold, [x, y + .31, z + .29], root);
    star.rotation.z = i * .18;
    count++;
  }
  between(ctx, [-5.65, 4.45, z], [-5.65, 6.9, z], .14, gold, root);
  between(ctx, [5.65, 4.45, z], [5.65, 6.9, z], .14, gold, root);
  return count + 2;
}

function iceCanopy(ctx) {
  if (ctx.area.id !== 'iceHall') return 0;
  const root = new THREE.Group();
  root.name = 'Ice crystal canopy';
  root.position.set(0, 9.4, -2.7);
  ctx.s.group.add(root);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const tip = [Math.cos(a) * 4.85, -1.1, Math.sin(a) * 4.85];
    between(ctx, [0, .26, 0], tip, .075, ice, root);
    const crystal = mesh(ctx, new THREE.OctahedronGeometry(.46, 1), ice, tip, root);
    crystal.scale.set(.47, 1.8, .47);
  }
  mesh(ctx, new THREE.OctahedronGeometry(.69, 1), ice, [0, 0, 0], root).scale.set(.8, 1.9, .8);
  const pulse = mesh(ctx, new THREE.TorusGeometry(3.0, .052, 8, 48), blueGlow, [0, -1.42, 0], root);
  pulse.rotation.x = Math.PI / 2;
  ctx.s.effects.push(time => {
    pulse.material.opacity = .45 + .15 * Math.sin(time * 1.18);
    root.rotation.y = .024 * Math.sin(time * .6);
  });
  return 18;
}

export function decorateFilmSetpieces(ctx, world) {
  const add = { wizard: gothicHall, spirit: bathhouseMachine, emotion: memoryHalo, mario: peachThrone, frozen: iceCanopy }[world];
  const count = add?.(ctx) ?? 0;
  if (count) ctx.s.group.userData.landmarkSetpiece = { world, area: ctx.area.id, count };
  // 기존의 영화별 스토리 장면 모듈을 실제 장소 생성 과정에 연결한다.
  // 바닥의 충돌체, 미션 조건, 저장 정보는 변경하지 않는다.
  installFilmStorySetpieces(ctx, world);
  return count;
}
