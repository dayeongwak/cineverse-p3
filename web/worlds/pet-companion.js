import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { pushOut } from '../physics.js';
import { PET_WORLD_HINTS, choosePetHint, passivePetDiscovery } from './pet-abilities.js';

// The original starter-pack dog keeps its existing fetch and greeting AI.
// The visible companion is independent so the pet can accompany world travel.
export const PET_TYPES = Object.freeze({
  dog: { name: '강아지', file: 'animal-dog.glb', defaultName: '몽이', skill: '소품 찾기' },
  cat: { name: '고양이', file: 'animal-cat.glb', defaultName: '나비', skill: '숨은 장소 찾기' },
  bunny: { name: '토끼', file: 'animal-bunny.glb', defaultName: '보리', skill: '소품 찾기' },
  fox: { name: '여우', file: 'animal-fox.glb', defaultName: '루루', skill: 'NPC 찾기' },
  penguin: { name: '펭귄', file: 'animal-penguin.glb', defaultName: '포포', skill: '특별 장소 찾기' },
});
export const PET_COSTUMES = Object.freeze({
  lobby: { name: '영화관 안내 리본', base: '#b53e55', trim: '#f7dba7' },
  wizard: { name: '마법학교 망토·모자', base: '#3c3755', trim: '#bba36a' },
  spirit: { name: '목욕탕 직원 앞치마', base: '#b65f52', trim: '#f4d5b6' },
  emotion: { name: '기억 구슬 하네스', base: '#8877ca', trim: '#f5d989' },
  mario: { name: '버섯 왕국 탐험 모자', base: '#d64a49', trim: '#f2d475' },
  frozen: { name: '아렌델 겨울 망토', base: '#70b2d1', trim: '#ebfaff' },
});

const STORAGE_KEY = 'movie-worlds-pet-v1';
const V = () => new THREE.Vector3();
const clamp = THREE.MathUtils.clamp;

export function readPetChoice(storage) {
  let raw = null;
  try { raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'); } catch { /* private mode */ }
  const type = Object.hasOwn(PET_TYPES, raw?.type) ? raw.type : 'dog';
  const name = typeof raw?.name === 'string' && raw.name.trim()
    ? raw.name.trim().slice(0, 14) : PET_TYPES[type].defaultName;
  return { type, name };
}

function physical(color, metalness = .04, roughness = .43, transparent = false) {
  return new THREE.MeshPhysicalMaterial({
    color, metalness, roughness, clearcoat: .48,
    transparent, opacity: transparent ? .87 : 1, side: THREE.DoubleSide,
  });
}
function addMesh(parent, geometry, material, pos, rotation) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...pos);
  if (rotation) m.rotation.set(...rotation);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function ornament(parent, color, x, y, z, radius = .045) {
  return addMesh(parent, new THREE.OctahedronGeometry(radius, 1), physical(color, .18, .18), [x, y, z]);
}

// These are real, removable costume meshes attached to the pet, not UI labels.
export function makePetCostume(scope, width = .66, height = .9) {
  const cfg = PET_COSTUMES[scope] ?? PET_COSTUMES.lobby;
  const root = new THREE.Group();
  root.name = `Pet outfit: ${cfg.name}`;
  const cloth = physical(cfg.base, 0, .74);
  const trim = physical(cfg.trim, .20, .36);
  const neck = height * .59;
  const size = clamp(width, .43, 1.08);
  const ring = addMesh(root, new THREE.TorusGeometry(size * .31, .047, 8, 28), cloth,
    [0, neck, .08], [Math.PI / 2, 0, 0]);
  ring.scale.set(1, .82, 1);
  // The chest jewel is intentionally placed in the front (+Z) of the avatar.
  ornament(root, cfg.trim, 0, neck - .03, size * .33, .075);

  if (scope === 'lobby') {
    const bow = addMesh(root, new THREE.SphereGeometry(1, 16, 12), cloth,
      [0, neck - .075, size * .34]);
    bow.scale.set(.05, .06, .045);
    for (const sign of [-1, 1]) {
      const loop = addMesh(root, new THREE.SphereGeometry(1, 16, 12), cloth,
        [sign * .09, neck - .074, size * .33]);
      loop.scale.set(.10, .065, .035);
      loop.rotation.z = sign * .24;
    }
  } else if (scope === 'wizard') {
    const cape = addMesh(root, new THREE.CylinderGeometry(size * .38, size * .59, height * .40, 24, 1, true),
      cloth, [0, height * .38, -.075]);
    cape.material.side = THREE.DoubleSide;
    addMesh(root, new THREE.ConeGeometry(size * .31, height * .38, 24), cloth,
      [0, height + .12, -.09]);
    addMesh(root, new THREE.CylinderGeometry(size * .305, size * .305, .05, 24), trim,
      [0, height * .93, -.09]);
    ornament(root, '#f4db88', .13, height + .22, .035, .055);
  } else if (scope === 'spirit') {
    const apron = addMesh(root, new THREE.PlaneGeometry(size * .61, height * .39), trim,
      [0, height * .36, size * .30]);
    apron.material.side = THREE.DoubleSide;
    addMesh(root, new THREE.BoxGeometry(size * .74, .055, size * .10), cloth,
      [0, height * .54, size * .29]);
    const headband = addMesh(root, new THREE.TorusGeometry(size * .26, .034, 8, 24), cloth,
      [0, height * .87, 0], [Math.PI / 2, 0, 0]);
    headband.scale.y = .84;
  } else if (scope === 'emotion') {
    const colors = ['#f6ce76', '#7ed0ef', '#e5a1c5', '#9ed6a8', '#bc9ded'];
    for (let i = 0; i < colors.length; i++) {
      const a = (i / colors.length) * Math.PI * 2;
      const gem = ornament(root, colors[i], Math.sin(a) * size * .36,
        neck - .05, Math.cos(a) * size * .34, .052);
      gem.material.emissive = new THREE.Color(colors[i]);
      gem.material.emissiveIntensity = .36;
    }
  } else if (scope === 'mario') {
    const cap = addMesh(root, new THREE.SphereGeometry(1, 24, 16), cloth,
      [0, height * .94, -.05]);
    cap.scale.set(size * .39, .145, size * .34);
    const visor = addMesh(root, new THREE.SphereGeometry(1, 16, 12), cloth,
      [0, height * .87, size * .20]);
    visor.scale.set(size * .33, .043, size * .25);
    addMesh(root, new THREE.CylinderGeometry(size * .09, size * .09, .03, 24), trim,
      [0, height * .985, size * .28], [Math.PI / 2, 0, 0]);
  } else if (scope === 'frozen') {
    const cape = addMesh(root, new THREE.CylinderGeometry(size * .34, size * .53, height * .40, 24, 1, true),
      physical('#b2e3f5', .03, .18, true), [0, height * .36, -.09]);
    cape.rotation.x = -.12;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ornament(root, '#efffff', Math.sin(a) * size * .32,
        neck - .035, Math.cos(a) * size * .32, .048);
    }
    ornament(root, '#c6f8ff', 0, height * .94, size * .18, .09);
  }
  return root;
}

function makeHud() {
  const hud = document.createElement('aside');
  hud.className = 'movie-pet-hud';
  hud.setAttribute('aria-label', '펫 동행');
  hud.style.cssText = 'position:fixed;right:15px;bottom:16px;z-index:24;max-width:270px;border:1px solid #e8d7c080;background:#181922e8;color:#fff5df;padding:10px 13px;border-radius:14px;font:12px/1.6 system-ui;box-shadow:0 6px 23px #13121d55;pointer-events:none';
  const row = document.createElement('div');
  const caption = document.createElement('div');
  caption.style.cssText = 'opacity:.77;font-size:11px';
  hud.append(row, caption);
  document.body.append(hud);
  const panel = document.createElement('section');
  panel.hidden = true;
  panel.style.cssText = 'position:fixed;z-index:110;top:50%;left:50%;transform:translate(-50%,-50%);min-width:min(390px,calc(100vw - 32px));max-width:410px;padding:18px 20px;border-radius:20px;border:1px solid #dac6ab;background:#25222df6;color:#fff5e7;box-shadow:0 24px 80px #0708129c;font:14px/1.6 system-ui';
  const title = document.createElement('h2');
  title.textContent = '함께 떠날 펫 고르기';
  title.style.cssText = 'font-size:19px;margin:0 0 5px';
  const help = document.createElement('p');
  help.style.cssText = 'opacity:.8;font-size:12px;margin:0 0 12px';
  help.textContent = '다섯 영화에 함께 가며, 장소에 맞는 옷을 자동으로 입어요.';
  const choices = document.createElement('div');
  choices.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:12px';
  const nameLabel = document.createElement('label');
  nameLabel.textContent = '펫 이름';
  const nameInput = document.createElement('input');
  nameInput.maxLength = 14;
  nameInput.style.cssText = 'display:block;box-sizing:border-box;width:100%;margin:5px 0 12px;padding:9px;border-radius:8px;background:#fff;color:#222;border:0';
  const end = document.createElement('button');
  end.type = 'button';
  end.textContent = '완료 · P / Esc';
  end.style.cssText = 'background:#e6c3a3;border:0;border-radius:8px;padding:10px 14px;width:100%;cursor:pointer';
  panel.append(title, help, choices, nameLabel, nameInput, end);
  document.body.append(panel);
  return { hud, row, caption, panel, choices, nameInput, end };
}

export async function createPetCompanion({ scene, player, dog, source = './assets/models/cube-pets/' }) {
  const loader = new GLTFLoader();
  const root = new THREE.Group();
  root.name = 'Travel companion';
  scene.add(root);
  // A single lightweight GPU particle group, recolored for each film world.
  const auraCount = 18;
  const auraPositions = new Float32Array(auraCount * 3);
  const auraGeometry = new THREE.BufferGeometry();
  auraGeometry.setAttribute('position', new THREE.BufferAttribute(auraPositions, 3));
  const auraMaterial = new THREE.PointsMaterial({
    color: PET_WORLD_HINTS.lobby.color, size: .075, transparent: true,
    opacity: .82, blending: THREE.AdditiveBlending, depthWrite: false,
    sizeAttenuation: true,
  });
  const aura = new THREE.Points(auraGeometry, auraMaterial);
  aura.name = 'Pet world discovery aura';
  aura.frustumCulled = false;
  aura.visible = false;
  root.add(aura);
  const saved = readPetChoice(globalThis.localStorage);
  const ui = makeHud();
  const info = { ...saved };
  const cache = new Map();
  let activeModel = null;
  let activeMixer = null;
  let animations = {};
  let activeAction = null;
  let outfit = null;
  let scope = 'lobby';
  let area = 'cinema';
  let petWidth = .7;
  let petHeight = .8;
  let target = null;
  let guide = false;
  let guideReached = false;
  let lastGuideMessage = '';
  let currentContext = null;
  let celebrate = 0;
  let loadingId = 0;
  let frame = 0;
  let ambientCooldown = 4;
  let ambientText = '';
  let ambientUntil = 0;
  const worldPos = V();
  const destination = V();
  const heading = V();
  const tmp = V();
  let previousEditorFocus = null;

  const save = () => {
    try { globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(info)); }
    catch { /* game still works without persistent storage */ }
  };

  function updateCostume() {
    outfit?.removeFromParent();
    outfit = makePetCostume(scope, petWidth, petHeight);
    root.add(outfit);
  }

  function play(name) {
    const desired = animations[name] ?? animations.idle ?? null;
    if (activeAction === desired || !desired) return;
    desired.reset().fadeIn(.16).play();
    activeAction?.fadeOut(.16);
    activeAction = desired;
  }

  async function select(type) {
    if (!Object.hasOwn(PET_TYPES, type)) return false;
    const ticket = ++loadingId;
    const previousType = info.type;
    const record = PET_TYPES[type];
    try {
      let gltf = cache.get(type);
      if (!gltf) {
        gltf = await loader.loadAsync(source + record.file);
        cache.set(type, gltf);
      }
      if (ticket !== loadingId) return false;
      if (activeModel) activeModel.removeFromParent();
      activeMixer?.stopAllAction();
      const model = cloneSkeleton(gltf.scene);
      model.traverse(obj => {
        if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
      });
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(V());
      const factor = .88 / Math.max(.15, size.y);
      model.scale.setScalar(factor);
      model.position.set(-(box.min.x + box.max.x) * factor * .5,
        -box.min.y * factor, -(box.min.z + box.max.z) * factor * .5);
      petHeight = size.y * factor;
      petWidth = Math.max(size.x * factor, size.z * factor);
      root.add(model);
      activeModel = model;
      activeMixer = new THREE.AnimationMixer(model);
      animations = Object.fromEntries(gltf.animations.map(clip => [clip.name, activeMixer.clipAction(clip)]));
      activeAction = null;
      info.type = type;
      if (!info.name || info.name === PET_TYPES[previousType].defaultName) info.name = record.defaultName;
      ui.nameInput.value = info.name;
      save();
      updateCostume();
      play('idle');
      refreshSelection();
      return true;
    } catch (error) {
      console.warn('펫 모델을 불러오지 못했어:', type, error);
      return false;
    }
  }

  function refreshSelection() {
    ui.choices.replaceChildren(...Object.entries(PET_TYPES).map(([type, entry]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${type === info.type ? '✓ ' : ''}${entry.name} · ${entry.skill}`;
      button.style.cssText = `padding:9px 4px;font-size:11px;border:1px solid #bda7a3;border-radius:9px;cursor:pointer;color:#fff;background:${type === info.type ? '#936979' : '#44404a'}`;
      button.addEventListener('click', () => { select(type); });
      return button;
    }));
  }

  function showEditor() {
    if (!ui.panel.hidden) return;
    previousEditorFocus = document.activeElement;
    ui.panel.hidden = false;
    refreshSelection();
    ui.nameInput.value = info.name;
    ui.nameInput.focus();
  }
  function hideEditor() {
    if (ui.panel.hidden) return;
    ui.panel.hidden = true;
    info.name = ui.nameInput.value.trim().slice(0, 14) || PET_TYPES[info.type].defaultName;
    save();
    previousEditorFocus?.focus?.({ preventScroll: true });
    previousEditorFocus = null;
  }
  ui.nameInput.addEventListener('input', () => {
    info.name = ui.nameInput.value.trim().slice(0, 14);
    save();
  });
  ui.end.addEventListener('click', hideEditor);

  function currentTargets() { return currentContext?.targets ?? []; }
  function findHint() {
    return choosePetHint(info.type, scope, currentTargets(), player.pos);
  }

  function updateDiscoveryAura(time) {
    const strength = guide ? 1 : celebrate > 0 ? .9 : ambientUntil > time ? .55 : 0;
    aura.visible = strength > 0;
    if (!aura.visible) return;
    auraMaterial.opacity = .64 * strength;
    for (let i = 0; i < auraCount; i++) {
      const a = (i * 2.399963 + time * .8);
      const radius = .33 + (i % 4) * .08;
      auraPositions[i * 3] = Math.cos(a) * radius;
      auraPositions[i * 3 + 1] = .35 + ((i * .137 + time * .26) % 1) * .87;
      auraPositions[i * 3 + 2] = Math.sin(a) * radius;
    }
    auraGeometry.attributes.position.needsUpdate = true;
  }

  function toggleGuide() {
    if (guide) {
      guide = false; target = null; guideReached = false;
      return;
    }
    target = findHint();
    guide = Boolean(target);
    guideReached = false;
    lastGuideMessage = guide ? `${target.name} 찾는 중` : '근처에 탐색할 대상이 없어';
  }

  function key(event) {
    if (event.code === 'Escape' && !ui.panel.hidden) { hideEditor(); return true; }
    if (event.code === 'KeyP' && !event.repeat) {
      if (ui.panel.hidden) showEditor(); else hideEditor();
      return true;
    }
    if (ui.panel.hidden && event.code === 'KeyH' && !event.repeat) {
      toggleGuide(); return true;
    }
    // Leave text editing alone while preventing movement in the game.
    return !ui.panel.hidden && event.target !== ui.nameInput;
  }

  function update(dt, context) {
    frame += dt;
    celebrate = Math.max(0, celebrate - dt);
    const world = context?.world ?? 'lobby';
    const nextArea = context?.area ?? 'cinema';
    const movedArea = world !== scope || nextArea !== area;
    const previous = scope;
    currentContext = context;
    if (movedArea) {
      scope = world;
      area = nextArea;
      if (previous !== scope) updateCostume();
      // Room coordinates are local; never run across unrelated rooms.
      root.position.copy(player.pos).add(new THREE.Vector3(.8, 0, 1));
      guide = false;
      target = null;
      guideReached = false;
      ambientText = '';
      ambientUntil = 0;
      ambientCooldown = 3.5;
      auraMaterial.color.set(PET_WORLD_HINTS[scope]?.color ?? PET_WORLD_HINTS.lobby.color);
    }
    root.visible = !context?.hidden;
    if (!root.visible) { activeMixer?.update(dt); return; }
    const inLobby = world === 'lobby';
    const walking = !inLobby;
    const playerGround = (context?.floorY ?? 0);
    if (inLobby) {
      // Keep the invisible fetch controller close after a cinema return.
      if (dog.pos.distanceTo(player.pos) > 11) {
        dog.obj.position.copy(player.pos).add(new THREE.Vector3(.9, 0, 1.15));
        dog.greeted = true;
        dog.setState('FOLLOW');
      }
      // Retain the original starter dog's fetch and greeting state machine.
      destination.copy(dog.pos);
      destination.y = Math.max(0, dog.hop);
    } else if (guide && target) {
      destination.set(target.x, playerGround, target.z);
    } else {
      destination.copy(player.pos);
      const yaw = player.obj.rotation.y;
      destination.x -= Math.sin(yaw) * 1.25;
      destination.z -= Math.cos(yaw) * 1.25;
      destination.x += Math.cos(yaw) * .85;
      destination.z -= Math.sin(yaw) * .85;
      destination.y = playerGround;
    }

    worldPos.copy(root.position);
    heading.subVectors(destination, worldPos).setY(0);
    const dist = heading.length();
    if (!inLobby && (dist > 15 || movedArea)) {
      root.position.copy(destination);
      heading.set(0, 0, 0);
    } else {
      const stop = inLobby ? .06 : guide ? 1.08 : .36;
      const speed = dist > 4 ? 7.0 : dist > 1.4 ? 3.8 : 2.0;
      if (dist > stop + .03) {
        heading.divideScalar(Math.max(.0001, dist));
        const move = Math.min(dist - stop, speed * Math.max(0, dt));
        root.position.addScaledVector(heading, move);
        root.rotation.y += Math.atan2(Math.sin(Math.atan2(heading.x, heading.z) - root.rotation.y),
          Math.cos(Math.atan2(heading.x, heading.z) - root.rotation.y)) * (1 - Math.exp(-10 * dt));
        if (walking) pushOut(root.position, .20, player.colliders);
      }
    }
    if (walking && context?.bounds) {
      root.position.x = clamp(root.position.x, -context.bounds[0] / 2 + .42, context.bounds[0] / 2 - .42);
      root.position.z = clamp(root.position.z, -context.bounds[1] / 2 + .42, context.bounds[1] / 2 - .42);
    }
    const petBounce = walking ? (dist > 1 ? Math.abs(Math.sin(frame * 8.4)) * .036 : 0) : dog.hop;
    root.position.y = playerGround + petBounce;
    if (inLobby) root.rotation.y = dog.obj.rotation.y;
    const dance = inLobby && ['GREET', 'DROP'].includes(dog.state);
    play(dance || celebrate > 0 ? 'dance' : dist > 3 ? 'run' : dist > .48 ? 'walk' : 'idle');
    activeMixer?.update(dt);
    if (guide && !guideReached && dist <= 1.42) {
      guideReached = true;
      celebrate = 1.25;
      lastGuideMessage = `${target.name} 근처에 도착했어!`;
    }
    if (guide && !target) guide = false;
    // Passive detection uses existing map entries only.  It never awards items
    // or changes the world state, and runs at most once every several seconds.
    if (!guide && !inLobby) {
      ambientCooldown -= dt;
      if (ambientCooldown <= 0) {
        ambientCooldown = 8;
        const clue = passivePetDiscovery(info.type, scope, currentTargets(), player.pos);
        if (clue) {
          ambientText = `${clue.name} 근처에서 단서를 찾았어`;
          ambientUntil = frame + 3.2;
        }
      }
    }
    updateDiscoveryAura(frame);
    ui.row.textContent = `${info.name || PET_TYPES[info.type].defaultName} · ${PET_TYPES[info.type].name} · ${PET_COSTUMES[scope].name}`;
    ui.caption.textContent = guide
      ? `🐾 ${lastGuideMessage} · H 동행으로 돌아가기`
      : ambientUntil > frame && ambientText
        ? `✨ ${PET_WORLD_HINTS[scope]?.label ?? '탐색'} · ${ambientText}`
        : `P 펫 변경 · H 탐색 · ${PET_WORLD_HINTS[scope]?.label ?? '길잡이'}`;
  }

  await select(info.type);
  root.position.copy(dog.pos);
  ui.row.textContent = `${info.name} · ${PET_TYPES[info.type].name}`;
  ui.caption.textContent = 'P 펫 변경 · H 가까운 장소/NPC 찾아가기';
  return {
    update, key, showEditor, hideEditor, select,
    get openNow() { return !ui.panel.hidden; },
    get scope() { return scope; },
    get selected() { return { ...info }; },
    get guideTarget() { return target; },
    root,
  };
}
