import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { pushOut } from '../physics.js';
import { rainbowWalkingHeight } from './rainbow-walk-contact.js';
import { PET_WORLD_HINTS, choosePetHint, passivePetDiscovery } from './pet-abilities.js';
import { hasGear, petSkillLevel } from './world-economy.js';
import { detourWaypoint } from './adventure-spatial.js';

// The original starter-pack dog keeps its existing fetch and greeting AI.
// The visible companion is independent so the pet can accompany world travel.
export const PET_TYPES = Object.freeze({
  dog: { name: '강아지', file: 'animal-dog.glb', defaultName: '몽이', skill: '' },
  cat: { name: '고양이', file: 'animal-cat.glb', defaultName: '나비', skill: '' },
  bunny: { name: '토끼', file: 'animal-bunny.glb', defaultName: '보리', skill: '' },
  fox: { name: '여우', file: 'animal-fox.glb', defaultName: '루루', skill: '' },
  penguin: { name: '펭귄', file: 'animal-penguin.glb', defaultName: '포포', skill: '' },
});
export const PET_COSTUMES = Object.freeze({
  lobby: { name: '영화관 안내 리본', base: '#b53e55', trim: '#f7dba7' },
  wizard: { name: '마법학교 망토·모자', base: '#3c3755', trim: '#bba36a' },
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
  if (scope === 'lobby') return root; // No pet accessories in the cinema lobby.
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
  help.textContent = '세 영화 세계에 함께 가고, 소품·NPC·숨은 장소를 찾아줘요.';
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
  // Search result is a real in-world marker tied to an existing NPC/object/place.
  const petLight = new THREE.PointLight('#ffe2b3', 0, 4.8, 2);
  petLight.position.set(0,.70,.05);
  petLight.castShadow = false;
  root.add(petLight);
  const marker = new THREE.Group();
  marker.name = 'Pet discovery target marker';
  const markerMat = new THREE.MeshBasicMaterial({color:'#ffe3a3',transparent:true,opacity:.86,
    depthWrite:false,depthTest:false,side:THREE.DoubleSide});
  const markerRing = new THREE.Mesh(new THREE.TorusGeometry(.38,.045,7,24),markerMat);
  markerRing.rotation.x = -Math.PI/2;
  markerRing.renderOrder=991;
  marker.add(markerRing);
  const markerDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(.17,0),markerMat);
  markerDiamond.position.y=.62;
  markerDiamond.renderOrder=991;
  marker.add(markerDiamond);
  marker.visible=false;
  scene.add(marker);
  const saved = readPetChoice(globalThis.localStorage);
  const ui = makeHud();
  const info = { ...saved };
  let economy = {};
  const refreshEconomy = () => {
    try { economy = JSON.parse(globalThis.localStorage?.getItem('movie-worlds-progress-v1') || '{}') || {}; }
    catch { economy = {}; }
  };
  refreshEconomy();
  globalThis.addEventListener?.('movie-worlds-progress-changed', refreshEconomy);
  const petLevel = () => Math.max(0,Math.min(4,Number(economy.petUpgradeLevel) || 0));
  const scanRange = () => (15+petLevel()*11)
    * (hasGear(economy,'explorerCompass') ? 1.35 : 1)
    * ((economy.petBoostUses || 0) > 0 ? 1.6 : 1);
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
  let scanHighlightUntil = 0;
  let guideReached = false;
  let lastGuideMessage = '';
  let currentContext = null;
  let celebrate = 0;
  // A real companion retrieval action: run to the target, pick up a visible
  // artifact, run back, THEN credit discovery and place the item in the bag.
  let fetchPhase = null; // seek | return
  let fetchTarget = null;
  let fetchStart = 0;
  let sniffUntil = 0;
  let detour = null;
  let detourAt = -10;
  const carried = new THREE.Group();
  const carriedMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(.15,1),
    new THREE.MeshPhysicalMaterial({color:'#ffe6a1',metalness:.28,roughness:.16,
      emissive:'#ffcb66',emissiveIntensity:.42,clearcoat:1}));
  carriedMesh.castShadow = true;
  carried.add(carriedMesh);
  carried.position.set(0,.45,.35);
  carried.visible = false;
  root.add(carried);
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
      button.textContent = `${type === info.type ? '✓ ' : ''}${entry.name}${entry.skill ? ' · ' + entry.skill : ''}`;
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
    return choosePetHint(info.type, scope, currentTargets(), player.pos, scanRange());
  }

  function findUncollectedHint(){
    const completed=new Set(economy.adventureClaims||[]);
    const remaining=currentTargets().filter(t=>
      !completed.has(`loot:${scope}:${area}:${t.kind||'place'}:${t.name||''}`));
    return choosePetHint(info.type,scope,remaining,player.pos,scanRange());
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
    if (fetchPhase){lastGuideMessage='펫이 수집을 완료한 뒤 길안내할 수 있어';return;}
    if (guide) {
      guide = false; target = null; guideReached = false;
      scanHighlightUntil = 0;
      marker.visible = false;
      return;
    }
    target = findHint();
    guide = Boolean(target);
    guideReached = false;
    scanHighlightUntil = frame + 10;
    lastGuideMessage = guide ? `${target.name} 찾는 중` : '근처에 탐색할 대상이 없어';
  }

  function scanNearby() {
    if(fetchPhase){lastGuideMessage='펫이 물건을 가져오는 중이야';scanHighlightUntil=frame+4;return;}
    const result = findUncollectedHint();
    if (!result) {
      lastGuideMessage='여기서 찾을 새 수집품이 없어. 다른 장소를 탐험해 봐.';
      scanHighlightUntil=frame+3.5;
      return;
    }
    fetchPhase = 'seek';
    detour = null; detourAt = -10;
    fetchTarget = {...result};
    fetchStart = frame;
    target=fetchTarget;
    guide=false;
    guideReached=false;
    carried.visible=false;
    scanHighlightUntil=frame+22;
    lastGuideMessage=`🐾 ${result.name}에서 물건 찾는 중...`;
  }
  function finishFetch() {
    const result=fetchTarget;
    if(!result)return;
    // Only a physically completed return counts as discovering a pickup.
    if ((economy.petBoostUses || 0) > 0)
      globalThis.dispatchEvent?.(new Event('movie-worlds-pet-scan-charge'));
    globalThis.dispatchEvent?.(new CustomEvent('movie-worlds-pet-discovery', {
      detail:{world:scope,area,name:result.name,kind:result.kind || 'place',
        x:result.x,z:result.z,floorY:currentContext?.floorY??0},
    }));
    lastGuideMessage=`🎒 ${result.name} 탐색 완료! 발견품을 가방에 넣었어`;
    scanHighlightUntil=frame+6;
    celebrate=1.6;
    fetchPhase=null;fetchTarget=null;carried.visible=false;
    target=null;marker.visible=false;
  }

  function compassTo(target) {
    if (!target) return '';
    const dx=target.x-player.pos.x, dz=target.z-player.pos.z;
    const distance=Math.hypot(dx,dz);
    const angle=Math.atan2(dx,dz)-player.obj.rotation.y;
    const normalized=((angle/(Math.PI/4))%8+8)%8;
    const arrow=['↑','↗','→','↘','↓','↙','←','↖'][Math.round(normalized)%8];
    return `${arrow} 약 ${Math.round(distance)}m`;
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
    if (ui.panel.hidden && event.code === 'KeyN' && !event.repeat) {
      scanNearby(); return true;
    }
    // Leave text editing alone while preventing movement in the game.
    return !ui.panel.hidden && event.target !== ui.nameInput;
  }

  const petRoadRay = new THREE.Raycaster();
  const petRoadDown = new THREE.Vector3(0, -1, 0);
  const petRoadOrigin = new THREE.Vector3();
  function update(dt, context) {
    frame += dt;
    celebrate = Math.max(0, celebrate - dt);
    const world = context?.world ?? 'lobby';
    const nextArea = context?.area ?? 'cinema';
    const movedArea = world !== scope || nextArea !== area;
    const previous = scope;
    currentContext = context;
    if (movedArea) {
      detour=null;detourAt=-10;sniffUntil=0;
      scope = world;
      area = nextArea;
      if (previous !== scope) updateCostume();
      // Room coordinates are local; never run across unrelated rooms.
      root.position.copy(player.pos).add(new THREE.Vector3(.8, 0, 1));
      guide = false;
      fetchPhase = null;fetchTarget = null;carried.visible = false;
      target = null;
      marker.visible = false;
      scanHighlightUntil = 0;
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
    } else if (fetchPhase === 'seek' && fetchTarget) {
      destination.set(fetchTarget.x, playerGround, fetchTarget.z);
    } else if (fetchPhase === 'sniff' && fetchTarget) {
      destination.set(fetchTarget.x, playerGround, fetchTarget.z);
    } else if (fetchPhase === 'return') {
      destination.copy(player.pos);
      destination.y=playerGround;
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
      if (world === 'mario' && nextArea === 'rainbow') {
        // Narrow sky road: follow close to the player's actual track lane.
        destination.x = player.pos.x - Math.sin(yaw) * .72 + Math.cos(yaw) * .20;
        destination.z = player.pos.z - Math.cos(yaw) * .72 - Math.sin(yaw) * .20;
      }
    }

    // When the direct XZ segment is blocked, take a navigable corner rather
    // than walking into the wall until the 25-second retrieval timeout.
    // Sky road uses its sampled road height and close player lane instead.
    if (walking && !(world==='mario'&&nextArea==='rainbow') &&
        (fetchPhase || guide) && player.colliders?.length) {
      if (frame-detourAt>.48 || (detour && Math.hypot(root.position.x-detour.x,root.position.z-detour.z)<.65)) {
        detour=detourWaypoint(root.position,destination,player.colliders,context?.bounds,.25);
        detourAt=frame;
      }
      if (detour) destination.set(detour.x,playerGround,detour.z);
    } else detour=null;
    worldPos.copy(root.position);
    heading.subVectors(destination, worldPos).setY(0);
    const dist = heading.length();
    if (!inLobby && (dist > 15 || movedArea)) {
      root.position.copy(destination);
      heading.set(0, 0, 0);
    } else {
      const stop = inLobby ? .06 : (guide||fetchPhase==='seek') ? 1.08 : fetchPhase==='return' ? .7 : .36;
      const step = 1 + petLevel()*.12 + petSkillLevel(economy,'speed')*.18;
      const speed = (dist > 4 ? 7.0 : dist > 1.4 ? 3.8 : 2.0)*step;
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
    if (world === 'mario' && nextArea === 'rainbow' && context?.rainbowSurface) {
      const surface = context.rainbowSurface;
      surface.updateWorldMatrix(true, false);
      petRoadOrigin.set(root.position.x, Math.max(playerGround, root.position.y) + 6, root.position.z);
      petRoadRay.set(petRoadOrigin, petRoadDown);
      petRoadRay.far = 30;
      const hits = petRoadRay.intersectObject(surface, false);
      const y = rainbowWalkingHeight(hits, playerGround,
        Number.isFinite(context.floorY) ? Math.min(0, context.floorY) : 0, 4.5);
      if (y === null) {
        // The companion cannot hover through a bridge or fall under it.
        root.position.x = player.pos.x;
        root.position.z = player.pos.z;
        root.position.y = playerGround + petBounce;
      } else {
        root.position.y = y + petBounce;
      }
    } else {
      root.position.y = playerGround + petBounce;
    }
    if (inLobby) root.rotation.y = dog.obj.rotation.y;
    const dance = inLobby && ['GREET', 'DROP'].includes(dog.state);
    play(fetchPhase==='sniff' ? 'idle' : dance || celebrate > 0 ? 'dance' : dist > 3 ? 'run' : dist > .48 ? 'walk' : 'idle');
    activeMixer?.update(dt);
    if(fetchPhase && frame-fetchStart > 25){
      fetchPhase=null;fetchTarget=null;carried.visible=false;
      lastGuideMessage='이곳은 장애물이 많아. 가까이 이동해 다시 탐색해 봐.';
      scanHighlightUntil=frame+4;target=null;marker.visible=false;
    }
    const realFetchDistance=fetchTarget?Math.hypot(root.position.x-fetchTarget.x,root.position.z-fetchTarget.z):Infinity;
    const realReturnDistance=Math.hypot(root.position.x-player.pos.x,root.position.z-player.pos.z);
    if(fetchPhase==='seek' && realFetchDistance<=1.42){
      fetchPhase='sniff';sniffUntil=frame+.85;
      lastGuideMessage='찾았어! 냄새를 확인하고 물건을 집는 중...';
    } else if(fetchPhase==='sniff' && frame>=sniffUntil){
      fetchPhase='return';detour=null;carried.visible=true;
      carriedMesh.material.color.set(PET_WORLD_HINTS[scope]?.color||'#ffe6a1');
      lastGuideMessage='물건을 찾았어! 펫이 돌아오는 중...';
      scanHighlightUntil=frame+18;
    } else if(fetchPhase==='return' && realReturnDistance<=1.45){
      finishFetch();
    }
    carriedMesh.rotation.y += dt*1.8;
    if (guide && target && !guideReached && Math.hypot(root.position.x-target.x,root.position.z-target.z) <= 1.42) {
      guideReached = true;
      celebrate = 1.25;
      lastGuideMessage = `${target.name} 근처에 도착했어!`;
    }
    if (guide && !target) guide = false;
    marker.visible = world !== 'lobby' && Boolean(target) &&
      (guide || fetchPhase==='seek' || (!fetchPhase && scanHighlightUntil > frame)) && !context?.hidden;
    if (marker.visible) {
      marker.position.set(target.x, (context?.floorY ?? 0)+1.05+Math.sin(frame*2)*.13, target.z);
      markerDiamond.rotation.y = frame*1.2;
      markerRing.scale.setScalar(.96 + .12*Math.sin(frame*4));
      markerMat.color.set(PET_WORLD_HINTS[scope]?.color ?? '#ffe3a3');
    }
    if(!guide && !fetchPhase && scanHighlightUntil <= frame) target = null;
    // Passive detection uses existing map entries only.  It never awards items
    // or changes the world state, and runs at most once every several seconds.
    if (!guide && !fetchPhase && !inLobby) {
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
    petLight.intensity = hasGear(economy,'petLantern') && !inLobby ? 1.65 : 0;
    updateDiscoveryAura(frame);
    ui.row.textContent = `${info.name || PET_TYPES[info.type].defaultName} · ${PET_TYPES[info.type].name} · ${PET_COSTUMES[scope].name}`;
    ui.caption.textContent = fetchPhase
      ? `🐾 ${lastGuideMessage} · ${fetchPhase==='seek'?compassTo(fetchTarget):fetchPhase==='sniff'?'채집 중':'돌아오는 중'}`
      : guide
      ? `🐾 ${lastGuideMessage} · ${compassTo(target)} · H 취소`
      : scanHighlightUntil > frame
        ? `${lastGuideMessage} · ${compassTo(target)}`
        : ambientUntil > frame && ambientText
          ? `✨ ${PET_WORLD_HINTS[scope]?.label ?? '탐색'} · ${ambientText}`
          : `🐾 Lv.${petLevel()} · N 주변 탐색(${Math.round(scanRange())}m) · H 길안내 · P 선택`;
  }

  await select(info.type);
  root.position.copy(dog.pos);
  ui.row.textContent = `${info.name} · ${PET_TYPES[info.type].name}`;
  ui.caption.textContent = 'N 물건 탐색/가져오기 · H 장소 안내 · P 펫 선택';
  return {
    update, key, showEditor, hideEditor, select,
    get openNow() { return !ui.panel.hidden; },
    get scope() { return scope; },
    get selected() { return { ...info }; },
    get visualModel() { return activeModel; },
    get guideTarget() { return target; },
    root,
  };
}
