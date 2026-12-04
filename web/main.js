import './storage-migration.js';
import './hud-layout.js';
import './clean-hud.js';
import './location-visuals.js';
import { createLocationNameHud } from './worlds/location-name-hud.js';
createLocationNameHud();
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

import { Animator, Dog, Player } from './actors.js';
import {
  Ball, mouseRay, rayAABB, rayGround
} from './physics.js';
import { Sound } from './sound.js';

import { CINEMA_HOME, createCinemaLobby } from './cinema-lobby.js';
import { createPortalTravel } from './portal-travel.js';
import { createPortalViews } from './portal-views.js';
import { createPlayerAvatar, mountPlayerModel } from './worlds/player-avatar.js';
import { createPetCompanion } from './worlds/pet-companion.js';
import { createCineverseActivities } from './worlds/cineverse-activities.js';
import { createFilmRelicExploration } from './worlds/film-relic-exploration.js';
import { createExplorerQuickbar } from './worlds/explorer-quickbar.js';
import { createRenderBudget } from './worlds/render-budget.js';
import { createCinematicPhotoMode } from './worlds/cinematic-photo.js';
import { createGraphicsDirector } from './worlds/graphics-director.js';
import { createFixedFilmLighting } from './worlds/fixed-film-lighting.js';
import { setCinematicAtmosphereEnabled } from './worlds/cinematic-atmosphere.js';
import { createCinematicArrival } from './worlds/cinematic-arrival.js';
import { createVisualDiagnostics } from './visual-diagnostics.js';
import { createCgLectureInspector } from './cg-lecture-inspector.js';
import { filmExposureFor } from './worlds/film-color-bible.js';
import { featureOn } from './developer-features.js';
import { cameraLookAhead } from './worlds/camera-composition.js';
import { createJourneyAlbum } from './worlds/journey-album.js';
import { createResidentBonds } from './worlds/npc-friendship.js';
import { createNpcConversationMemory } from './worlds/npc-conversation-memory.js';
import { createCompanionActivityPanel } from './worlds/npc-companion-activity-panel.js';
import { createFootprintTrails, footstepVolume } from './worlds/footprint-trails.js';
import { createFilmAmbientSparkles } from './worlds/film-ambient-sparkles.js';
import { createReactiveWeather } from './worlds/reactive-weather.js';

// ============================================================
// 기본 설정
// ============================================================

const MODELS = './assets/models/';
const CLICK_PIXELS = 5;

// ============================================================
// 렌더러와 카메라
// ============================================================

const renderer = new THREE.WebGLRenderer({
  // MSAA is costly on low-memory devices; the adaptive pixel ratio already
  // handles clarity for better-equipped computers.
  antialias: (navigator.deviceMemory ?? 8) > 4,
  preserveDrawingBuffer: false // avoid permanently retaining the previous full-resolution frame
});

const renderBudget = createRenderBudget(renderer, {
  devicePixelRatio: globalThis.devicePixelRatio ?? 1,
  deviceMemory: navigator.deviceMemory ?? 8,
});
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMappingExposure = 1.02;
// Colour bible controls room-specific film exposure, avoiding one global
// exposure washing out Arendelle's snow or Mario's pink castle.
const FILM_EXPOSURE = (world, area) => {
  const base = filmExposureFor(world, area);
  if (world === 'frozen') return Math.max(base, 1.055);
  if (world === 'mario' && ['mushroom', 'peachTraining'].includes(area)) return Math.max(.97, base);
  return base;
};
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);
const visualDiagnostics = createVisualDiagnostics(renderer);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  50,
  innerWidth / innerHeight,
  0.1,
  300
);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ============================================================
// Starter Pack 장면 데이터
// ============================================================

const response = await fetch('./scene.json');

if (!response.ok) {
  throw new Error('scene.json을 불러오지 못했습니다.');
}

const data = await response.json();

const sky = new THREE.Color('#b8d6f7');
scene.background = sky;
scene.fog = new THREE.FogExp2(sky, 0.012);

// 환경 텍스처
const hdr = await new RGBELoader().loadAsync(
  './assets/sky.hdr'
);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(hdr).texture;
scene.environmentIntensity = 0.6;

hdr.dispose();
pmrem.dispose();

// 태양광
const sun = new THREE.DirectionalLight(
  new THREE.Color(...data.sun.color),
  data.sun.intensity * 1.2
);

sun.castShadow = true;
sun.shadow.mapSize.set((navigator.deviceMemory ?? 8) >= 6 ? 2048 : 1024, (navigator.deviceMemory ?? 8) >= 6 ? 2048 : 1024);

Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  top: 24,
  bottom: -24,
  near: 1,
  far: 140
});

sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;

scene.add(sun, sun.target);

// Avoid allocating a 2048² shadow atlas in the default mode. Update only when
// the player chooses a different graphics preset; this avoids repeated GPU
// texture reallocation during navigation or racing.
function applyShadowPreset() {
  const mode=renderBudget.mode;
  const size=mode === 'quality' ? 2048 : mode === 'performance' ? 512 : 1024;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.map?.dispose?.();
    sun.shadow.map=null;
    sun.shadow.mapSize.set(size,size);
    sun.shadow.needsUpdate=true;
  }
  renderer.shadowMap.enabled=mode !== 'performance' && featureOn('shadows');
  document.body.dataset.graphicsMode=mode;
}
applyShadowPreset();
document.getElementById('graphics-quality')?.addEventListener('change', applyShadowPreset);
window.addEventListener('cineverse-developer-settings-changed', applyShadowPreset);


// 바닥
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(
    data.ground.size,
    data.ground.size
  ),
  new THREE.MeshStandardMaterial({
    color: data.ground.color,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;

scene.add(ground);

// ============================================================
// GLB 모델 로딩
// ============================================================

const loader = new GLTFLoader();
async function place(desc) {
  const gltf = await loader.loadAsync(MODELS + desc.model);
  const kit = desc.model.split('/')[0];

  const obj = SkeletonUtils.clone(gltf.scene);

  obj.name = desc.model
    .split('/')
    .pop()
    .replace('.glb', '');

  obj.traverse((o) => {
    if (!o.isMesh) return;

    o.castShadow = true;
    o.receiveShadow = true;

    if (o.material.map) {
      o.material.map.magFilter = THREE.NearestFilter;
    }
  });

  obj.position.set(...(desc.pos ?? [0, 0, 0]));
  obj.rotation.y = THREE.MathUtils.degToRad(
    desc.rotY ?? 0
  );

  obj.scale.setScalar(
    (desc.scale ?? 1) *
    (data.kitScale[kit] ?? 1)
  );

  scene.add(obj);

  return {
    obj,
    clips: gltf.animations
  };
}

// ============================================================
// 영화관
// ============================================================

const colliders = [];
const cinema = createCinemaLobby(scene, ground, sun, colliders);
function applyLobbyGuestVisibility() {
  const visible = featureOn('lobbyGuests');
  // A disabled feature is not a fatal startup error: read the controller's
  // optional collections safely while the game is being initialized.
  for (const guest of cinema?.userData?.loungeGuests ?? []) {
    if (guest?.group) guest.group.visible = visible;
  }
  for (const employee of cinema?.userData?.cinemaStaff ?? []) {
    if (employee?.group) employee.group.visible = visible;
  }
}
applyLobbyGuestVisibility();
window.addEventListener('cineverse-developer-settings-changed', applyLobbyGuestVisibility);

// ============================================================
// 플레이어, 강아지, 공
// ============================================================

const p = await place(data.player);
const playerRoot = mountPlayerModel(p.obj);

const player = new Player(
  playerRoot,
  new Animator(p.obj, p.clips),
  colliders
);

const avatar = createPlayerAvatar(player, p.obj);
const d = await place(data.dog);

const dog = new Dog(
  d.obj,
  new Animator(d.obj, d.clips),
  data.dog.home ?? data.dog.pos,
  data.dog.wanderRadius ?? 4,
  colliders
);

// The existing dog controller remains responsible for playing fetch.
// Begin near the player so the selected visible pet and the fetch AI agree.
dog.obj.position.copy(player.pos).add(new THREE.Vector3(.90, 0, 1.15));
dog.greeted = true;
dog.setState('FOLLOW');

const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(Ball.RADIUS, 24, 16),
  new THREE.MeshStandardMaterial({
    color: '#e0261a',
    roughness: 0.5
  })
);

ballMesh.castShadow = true;
scene.add(ballMesh);

const ball = new Ball(ballMesh);

// ============================================================
// 영화 세계 및 포털
// ============================================================

// Hide the starter-pack dog mesh BEFORE portalTravel records lobby visibility.
// Its existing dog AI still controls greetings and ball fetching in the lobby.
dog.obj.visible = false;
const npcBonds = createResidentBonds();
const npcDialogueMemory = createNpcConversationMemory();
const portalTravel = createPortalTravel({ scene, player, dog, ballMesh, colliders, ground, avatar, npcBonds, npcDialogueMemory, screenCanvas:renderer.domElement });
const cgInspector = createCgLectureInspector({ scene, camera, player,
  getRoomKey: () => portalTravel.inWorld
    ? `${portalTravel.petContext.world}/${portalTravel.petContext.area}` : 'lobby',
  isBusy: () => portalTravel.controlsLocked || portalTravel.editorOpen,
});
const companion = await createPetCompanion({ scene, player, dog });
portalTravel.setKartPetSource(() => ({ ...companion.selected, model: companion.visualModel }));
const adventureGames = createCineverseActivities({ scene, camera, renderer, player, portalTravel });
const filmRelics = createFilmRelicExploration({ scene, player, portalTravel });
const explorerBar = createExplorerQuickbar();
const portalViews = createPortalViews({ scene, player, dog, ballMesh, ground, companion, disabled:true });
const photoMode = createCinematicPhotoMode({ renderer, scene, camera, player, companion, portalTravel });
const graphicsDirector = createGraphicsDirector({ renderer, scene, sun });
window.addEventListener('cineverse-developer-settings-changed', () => {
  if (!featureOn('pets')) companion.hideEditor?.();
  if (!featureOn('miniGames') && adventureGames.openNow) adventureGames.stop('개발자 설정에서 미니게임을 껐어.');
  if (!featureOn('photo') && !featureOn('selfie') && photoMode.active) photoMode.closeMode();
});
const dayNight = createFixedFilmLighting({ scene, sun });
const cinematicArrival = createCinematicArrival({ camera });
const journeyAlbum = createJourneyAlbum({bonds:npcBonds});
portalTravel.setMemoryGallerySource(()=>journeyAlbum.data);
const friendshipNotice = document.createElement('div');
friendshipNotice.id = 'cineverse-friendship-unlock';
friendshipNotice.hidden = true;
friendshipNotice.setAttribute('role','status');
friendshipNotice.setAttribute('aria-live','polite');
friendshipNotice.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);z-index:114;max-width:calc(100vw - 32px);pointer-events:none;text-align:center;padding:10px 16px;border:1px solid #eed5b0;border-radius:13px;background:#292637f0;color:#fff2df;font:600 13px/1.5 system-ui;box-shadow:0 9px 25px #0006';
document.body.append(friendshipNotice);
let lastExplorationRewardArea = '';
let friendshipNoticeTimer = null;
function showFriendshipUnlock(name) {
  friendshipNotice.textContent = `${name}와 친해졌어! 다음에 함께 장소를 구경하면 특별 활동이 열려.`;
  friendshipNotice.hidden = false;
  clearTimeout(friendshipNoticeTimer);
  friendshipNoticeTimer = setTimeout(()=>{friendshipNotice.hidden=true;},4200);
}
const companionActivityPanel = createCompanionActivityPanel();
globalThis.addEventListener?.('cineverse-companion-activity-start',event => {
  if(companionActivityPanel.open(event.detail)) {
    event.preventDefault();
    keys.clear();
    walkTarget=null;
  }
});
globalThis.addEventListener?.('cineverse-companion-activity-end',event => {
  if(companionActivityPanel.actor===event.detail?.actor)companionActivityPanel.dismiss();
});
globalThis.addEventListener?.('cineverse-companion-activity-record',event => {
  const detail=event.detail;
  const before=npcBonds.level(detail.world,detail.actorId);
  npcBonds.share(detail);
  const after=npcBonds.level(detail.world,detail.actorId);
  if(before<2 && after>=2)showFriendshipUnlock(detail.actorName??'주민');
  npcDialogueMemory.rememberActivity(detail);
  journeyAlbum.recordActivity(event.detail);
});
globalThis.addEventListener?.('cineverse-npc-met',event => {
  const world=portalTravel.petContext.world;
  npcBonds.meet(world,event.detail);
  journeyAlbum.recordEncounter(world,event.detail);
});
const footprintTrails = createFootprintTrails(scene);
const filmGlints = createFilmAmbientSparkles(scene);
// Reuse the clock's solar illumination; weather adds 3D geometry and PBR puddles.
const reactiveWeather = createReactiveWeather({ scene, sun, readHour: () => dayNight.hour });
portalTravel.setWeatherReader(() => reactiveWeather.current);
portalTravel.setWorldHourReader(() => dayNight.hour);

// ============================================================
// 캐릭터 이벤트
// ============================================================

dog.onGreet.push((dg) => {
  player.wave(dg.pos);
});

player.onThrow.push((pl) => {
  dog.ballThrown(ball, pl.pos);
});

// ============================================================
// 사운드
// ============================================================

const sound = new Sound(scene);
let soundMutedBeforeDev = false;
let devSoundForced = false;
function applyDevAudio() {
  if (!featureOn('music')) {
    if (!devSoundForced) {soundMutedBeforeDev = sound.muted; devSoundForced = true;}
    if (!sound.muted) sound.toggleMute();
  } else if (devSoundForced) {
    devSoundForced = false;
    if (!soundMutedBeforeDev && sound.muted) sound.toggleMute();
  }
}
applyDevAudio();
window.addEventListener('cineverse-developer-settings-changed', applyDevAudio);

sound.load().catch((error) => {
  console.warn('Sound off:', error);
});

const up = (q, h) => (
  q.clone().add(new THREE.Vector3(0, h, 0))
);

player.onStep.push((pl) => {
  const {world, area}=portalTravel.petContext;
  sound.play('step_grass', pl.pos.clone(), footstepVolume(world, area));
});

player.onThrow.push((pl) => {
  sound.play('throw', up(pl.pos, 1.2));
});

ball.onHit.push((b, kind, velocity) => {
  sound.play(
    kind === 'ground' ? 'bounce' : 'wall',
    b.pos.clone(),
    Math.min(1, velocity / 5)
  );
});

dog.onBark.push((dg) => {
  sound.play('bark', up(dg.pos, 0.5));
});

for (const eventName of ['pointerdown', 'keydown']) {
  addEventListener(eventName, () => sound.resume());
}

// ============================================================
// 충돌 영역 표시
// ============================================================

const colliderView = new THREE.Group();
colliderView.visible = false;

for (const c of colliders) {
  const box = c.type === 'box'
    ? new THREE.Box3(
      new THREE.Vector3(
        c.lo[0], 0, c.lo[1]
      ),
      new THREE.Vector3(
        c.hi[0], c.height, c.hi[1]
      )
    )
    : new THREE.Box3(
      new THREE.Vector3(
        c.c[0] - c.r, 0, c.c[1] - c.r
      ),
      new THREE.Vector3(
        c.c[0] + c.r, c.height, c.c[1] + c.r
      )
    );

  colliderView.add(
    new THREE.Box3Helper(box, 0xff4433)
  );
}

scene.add(colliderView);

// ============================================================
// 클릭 이동 및 오브젝트 선택
// ============================================================

let selected = null;
let walkTarget = null;
let stuck = 0;

const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.18, 0.3, 24),
  new THREE.MeshBasicMaterial({
    color: 0x33ff66
  })
);

marker.rotation.x = -Math.PI / 2;
marker.visible = false;

scene.add(marker);

function setHighlight(obj, on) {
  obj.traverse((o) => {
    if (!o.isMesh) return;

    if (on) {
      o.userData.baseMaterial ??= o.material;
      o.material = o.material.clone();
      o.material.emissive = new THREE.Color(
        0.55, 0.42, 0.05
      );
    } else if (o.userData.baseMaterial) {
      o.material.dispose();
      o.material = o.userData.baseMaterial;
    }
  });
}

function select(obj) {
  if (selected) {
    setHighlight(selected, false);
  }

  selected = obj;

  if (selected) {
    setHighlight(selected, true);
  }

}

function click(mx, my) {
  if (portalTravel.screeningRoomOpen) return;
  if (portalTravel.controlsLocked || photoMode.active || companionActivityPanel.openNow) return;
  if (portalTravel.handleLobbyPosterClick(mx, my, camera, renderer.domElement)) {
    walkTarget = null;
    select(null);
    return;
  }
  const ray = mouseRay(
    mx, my,
    innerWidth, innerHeight,
    camera
  );

  let best = null;
  let bestT = Infinity;

  const pickable = portalTravel.inWorld
    ? []
    : [
      {
        obj: d.obj,
        box: new THREE.Box3().setFromObject(d.obj)
      }
    ];

  for (const item of pickable) {
    const t = rayAABB(ray, item.box);

    if (t !== null && t < bestT) {
      best = item.obj;
      bestT = t;
    }
  }

  const groundT = rayGround(ray, portalTravel.floorHeight);

  if (groundT !== null && groundT < bestT) {
    walkTarget = ray
      .at(groundT, new THREE.Vector3());

    stuck = 0;
    select(null);
    sound.play('move');
  } else {
    select(best);
    sound.play('select');
  }
}

// ============================================================
// 카메라
// - 마우스: 자유 360도 회전
// - 방향키 좌우: 카메라와 이동 방향 함께 회전
// ============================================================

const DEFAULT_CAMERA = {
  yaw: CINEMA_HOME.yaw,
  pitch: CINEMA_HOME.pitch,
  dist: CINEMA_HOME.distance
};

const cam = {
  ...DEFAULT_CAMERA,
  target: player.pos
    .clone()
    .add(new THREE.Vector3(0, player.cameraHeight, 0))
};
const lastCameraPlayerPosition = player.pos.clone();
const cameraMotion = new THREE.Vector3();
const cameraGoal = new THREE.Vector3();

function camForward() {
  return new THREE.Vector3(
    -Math.sin(cam.yaw),
    0,
    -Math.cos(cam.yaw)
  );
}

function resetCamera() {
  const inside = portalTravel.inWorld;
  const framing = portalTravel.cameraFraming;
  cam.yaw = inside ? portalTravel.cameraYaw : DEFAULT_CAMERA.yaw;
  cam.pitch = framing?.pitch ?? (portalTravel.indoor ? .25 : inside ? .35 : DEFAULT_CAMERA.pitch);
  cam.dist = framing?.distance ?? (portalTravel.indoor ? 5.35 : inside ? 9 : DEFAULT_CAMERA.dist);
}

function updateCamera(dt) {
  // Gentle look-ahead shows the route ahead without sudden camera snaps.
  // Teleports, conversations and camera locks suppress the prediction.
  const deltaX = player.pos.x - lastCameraPlayerPosition.x;
  const deltaZ = player.pos.z - lastCameraPlayerPosition.z;
  const offset = cameraLookAhead(deltaX, deltaZ, dt,
    portalTravel.controlsLocked || photoMode.active || journeyAlbum.openNow);
  cameraMotion.set(offset.x, 0, offset.z);
  lastCameraPlayerPosition.copy(player.pos);
  cameraGoal.copy(player.pos).setY(player.pos.y + player.cameraHeight).add(cameraMotion);
  if (Math.hypot(deltaX, deltaZ) > 2) cam.target.copy(cameraGoal);
  else cam.target.lerp(cameraGoal, 1 - Math.exp(-8.5 * dt));

  const cp = Math.cos(cam.pitch);

  camera.position
    .set(
      Math.sin(cam.yaw) * cp,
      Math.sin(cam.pitch),
      Math.cos(cam.yaw) * cp
    )
    .multiplyScalar(cam.dist)
    .add(cam.target);

  camera.position.y = Math.max(
    0.45,
    camera.position.y
  );

  portalTravel.adjustCamera(camera.position, cam.target);
  camera.lookAt(cam.target);
  camera.updateMatrixWorld();
  portalTravel.poseCamera(camera);

  sun.target.position.copy(player.pos);

  sun.position.copy(player.pos)
    .addScaledVector(dayNight.direction, 60);
}

// ============================================================
// 키보드
// ============================================================

const keys = new Set();

function afterWorldTravel() {
  walkTarget = null;
  stuck = 0;
  select(null);
  colliderView.visible = false;

  cam.target.copy(player.pos).add(
    new THREE.Vector3(
      0,
      player.cameraHeight,
      0
    )
  );
  lastCameraPlayerPosition.copy(player.pos);
  cameraMotion.set(0, 0, 0);
}

addEventListener('keydown', (e) => {
  if (portalTravel.screeningRoomOpen) {
    if (portalTravel.handleScreeningKey(e)) e.preventDefault();
    keys.clear(); walkTarget = null;
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Feature switches act on keyboard input as well as menu buttons.
  const disabledShortcut = (e.code === 'Tab' && !featureOn('map')) ||
    (e.code === 'KeyI' && !featureOn('inventory')) ||
    (e.code === 'KeyV' && !featureOn('wardrobe')) ||
    (e.code === 'KeyP' && !featureOn('pets')) ||
    (e.code === 'KeyU' && !featureOn('miniGames')) ||
    (e.code === 'KeyJ' && !featureOn('album')) ||
    (e.code === 'KeyO' && !(e.shiftKey ? featureOn('selfie') : featureOn('photo'))) ||
    (e.code === 'F12' && !featureOn('photo'));
  if (disabledShortcut) {e.preventDefault(); return;}
  if ((featureOn('miniGames') || adventureGames.openNow) && adventureGames.handleKey(e)) {e.preventDefault();return;}
  if (filmRelics.handleKey(e)) {e.preventDefault();return;}
  if (companionActivityPanel.openNow) {
    if (companionActivityPanel.handleKey(e)) e.preventDefault();
    return;
  }
  if (journeyAlbum.openNow) {
    if (journeyAlbum.handleKey(e)) e.preventDefault();
    return;
  }
  if (e.code === 'KeyJ' && !e.repeat && !portalTravel.controlsLocked && !portalTravel.bossPlaying &&
      !portalTravel.editorOpen && !photoMode.active && !companion.openNow) {
    journeyAlbum.open();
    keys.clear();
    walkTarget = null;
    e.preventDefault();
    return;
  }
  if (cgInspector.handleKey(e)) { e.preventDefault(); return; }
  if (photoMode.active) {
    if (photoMode.handleKey(e)) e.preventDefault();
    return;
  }
  if (featureOn('selfie') && e.code === 'KeyO' && e.shiftKey && !e.repeat && !portalTravel.controlsLocked && !portalTravel.bossPlaying && !companion.openNow) {
    if (photoMode.openSelfie(cam)) {
      keys.clear(); walkTarget = null;
      e.preventDefault();
      return;
    }
  }
  if (featureOn('photo') && e.code === 'KeyO' && !e.repeat && !portalTravel.controlsLocked && !portalTravel.bossPlaying && !companion.openNow) {
    if (photoMode.openMode(cam)) {
      keys.clear();
      walkTarget = null;
      e.preventDefault();
      return;
    }
  }
  if (companion.openNow) {
    if (companion.key(e)) e.preventDefault();
    return;
  }
  if (featureOn('pets') && !portalTravel.controlsLocked && !portalTravel.bossPlaying && !portalTravel.editorOpen && companion.key(e)) {
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyR' && !e.repeat && !portalTravel.controlsLocked && !portalTravel.bossPlaying && portalTravel.returnToCinema()) {
    keys.clear();
    resetCamera();
    afterWorldTravel();
    updateCamera(0);
    e.preventDefault();
    return;
  }
  if (portalTravel.editorOpen) {
    if (portalTravel.handleKey(e)) e.preventDefault();
    return;
  }
  if (portalTravel.handleKey(e)) {
    e.preventDefault();
    return;
  }

  if (
    e.code.startsWith('Arrow') ||
    e.code === 'Space'
  ) {
    e.preventDefault();
  }

  keys.add(e.code);

  // B: 충돌 영역
  if (
    e.code === 'KeyB' &&
    !e.repeat &&
    !portalTravel.inWorld
  ) {
    colliderView.visible = !colliderView.visible;
  }

  // F: 공 던지기
  if (
    e.code === 'KeyF' &&
    !e.repeat &&
    !portalTravel.inWorld
  ) {
    player.throw(ball, camForward());
  }

  // E: 각 세계의 상호작용
  if (e.code === 'KeyE' && !e.repeat) {
    if (portalTravel.interact()) {
      afterWorldTravel();
    } else if (portalTravel.controlsLocked) {
      walkTarget = null;
      keys.clear();
    }
  }

  // C: 카메라 초기화
  if (e.code === 'KeyC' && !e.repeat) {
    resetCamera();
  }

  // M: 음소거
  if (e.code === 'KeyM' && !e.repeat && featureOn('music')) {
    sound.toggleMute();
  }

  // F12: 스크린샷
  if (e.code === 'F12') {
    e.preventDefault();

    const a = document.createElement('a');
    renderer.render(scene,camera); // one explicit capture frame; preserveDrawingBuffer stays off
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `shot_${Date.now()}.png`;
    a.click();
  }
});

addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

addEventListener('blur', () => {
  keys.clear();
});

// ============================================================
// 마우스 카메라 회전
// ============================================================

let dragged = 0;

renderer.domElement.addEventListener(
  'contextmenu',
  (e) => e.preventDefault()
);

renderer.domElement.addEventListener(
  'pointerdown',
  (e) => {
    dragged = 0;

    if (e.button === 0 || e.button === 2) {
      renderer.domElement.setPointerCapture(
        e.pointerId
      );
    }
  }
);

renderer.domElement.addEventListener(
  'pointermove',
  (e) => {
    // Elsa's story may lock walking, but must never lock looking around.
    const frozenOrbit = portalTravel.frozenStoryCameraActive;
    if ((companionActivityPanel.openNow ||
        (portalTravel.controlsLocked && !frozenOrbit)) && !photoMode.active) return;
    const rotating =
      (e.buttons & 1) !== 0 ||
      (e.buttons & 2) !== 0;

    if (!rotating) return;

    dragged +=
      Math.abs(e.movementX) +
      Math.abs(e.movementY);

    if (dragged < CLICK_PIXELS) return;
    if (photoMode.active) {
      photoMode.drag(e.movementX, e.movementY);
      return;
    }
    if (frozenOrbit) {
      portalTravel.orbitFrozenStoryCamera(e.movementX, e.movementY);
      return;
    }

    cam.yaw -= e.movementX * 0.006;

    cam.yaw = THREE.MathUtils.euclideanModulo(
      cam.yaw,
      Math.PI * 2
    );

    cam.pitch = THREE.MathUtils.clamp(
      cam.pitch + e.movementY * 0.005,
      -1.3,
      1.45
    );
  }
);

renderer.domElement.addEventListener(
  'pointerup',
  (e) => {
    if (
      e.button === 0 &&
      dragged < CLICK_PIXELS
    ) {
      click(e.clientX, e.clientY);
    }

    if (
      renderer.domElement.hasPointerCapture(
        e.pointerId
      )
    ) {
      renderer.domElement.releasePointerCapture(
        e.pointerId
      );
    }
  }
);

renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (photoMode.active) {
      photoMode.zoom(e.deltaY);
      return;
    }
    if (portalTravel.frozenStoryCameraActive) {
      portalTravel.zoomFrozenStoryCamera(e.deltaY);
      return;
    }
    // World camera can zoom independently of movement locks. In tight
    // interiors the collision camera still prevents clipping through walls.
    let speed = 1;
    try {
      const preferences = JSON.parse(localStorage.getItem('cineverse-settings-v1') ?? '{}');
      speed = THREE.MathUtils.clamp(Number(preferences.zoom) || 1, .5, 2);
    } catch { /* private browsing still works */ }
    cam.dist = THREE.MathUtils.clamp(
      cam.dist * 0.9 ** (-Math.sign(e.deltaY) * speed),
      1.0,
      36
    );
  },
  { passive: false }
);

// ============================================================
// 방향키 회전
// ============================================================

function updateKeyboardCamera(dt) {
  // 좌우 방향키로 진행 방향을 회전시킨다.
  // 카메라의 yaw가 변하므로 시선도 함께 회전한다.
  const turnLeft = keys.has('ArrowLeft') ? 1 : 0;
  const turnRight = keys.has('ArrowRight') ? 1 : 0;

  const turning = turnLeft - turnRight;

  if (turning !== 0) {
    const TURN_SPEED = 1.85;

    cam.yaw += turning * TURN_SPEED * dt;

    cam.yaw = THREE.MathUtils.euclideanModulo(
      cam.yaw,
      Math.PI * 2
    );

    // 키보드로 방향을 돌리면 클릭 자동 이동을 취소한다.
    walkTarget = null;
  }
}

// ============================================================
// 플레이어 이동
// ============================================================

function moveInput() {
  const forward = camForward();

  const right = new THREE.Vector3(
    -forward.z,
    0,
    forward.x
  );

  const forwardInput =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);

  const sideInput =
    (keys.has('KeyD') ? 1 : 0) -
    (keys.has('KeyA') ? 1 : 0);

  const direction = new THREE.Vector3()
    .addScaledVector(forward, forwardInput)
    .addScaledVector(right, sideInput);

  if (direction.lengthSq() > 0) {
    walkTarget = null;
  } else if (walkTarget) {
    direction.subVectors(
      walkTarget,
      player.pos
    ).setY(0);

    if (direction.length() < 0.2) {
      walkTarget = null;
      direction.set(0, 0, 0);
    }
  }

  return direction.lengthSq() > 0
    ? direction.normalize()
    : direction;
}

// ============================================================
// 게임 업데이트
// ============================================================

let simT = 0;

const stopped = new THREE.Vector3();

function step(dt) {
  simT += dt;

  if (!portalTravel.inWorld) {
    cinema.update(simT);
  }

  // 플레이어 이동 전에 먼저 시선 방향을 바꾼다.
  const locked = portalTravel.controlsLocked || portalTravel.screeningRoomOpen || companion.openNow || photoMode.active || adventureGames.locksMovement ||
    journeyAlbum.openNow || companionActivityPanel.openNow;
  if (!locked) updateKeyboardCamera(dt);

  const sprint =
    keys.has('ShiftLeft') ||
    keys.has('ShiftRight');

  const before = player.pos.clone();

  // Seated characters can orbit the camera, but WASD must not step into the
  // furniture collider and snap them back every frame.
  const seated = portalTravel.sittingInLobby;
  player.update(dt, (locked || seated) ? stopped : moveInput(),
    !locked && !seated && sprint, portalTravel.guidedWalk);

  if (portalTravel.update(simT, keys, cam.yaw)) {
    if (portalTravel.lastTransitionContinuous) {
      // Cross an ordinary doorway without snapping zoom, pitch or heading:
      // the next room is the same scene viewed from its opposite side.
      cam.yaw = portalTravel.cameraYaw;
    } else {
      resetCamera();
    }
    afterWorldTravel();
  }

  if (walkTarget) {
    const moved = Math.hypot(
      player.pos.x - before.x,
      player.pos.z - before.z
    );

    stuck =
      moved < 0.3 * Player.WALK * dt
        ? stuck + dt
        : 0;

    if (stuck > 0.6) {
      walkTarget = null;
    }
  }

  if (!portalTravel.inWorld) {
    dog.update(dt, player.pos);
    ball.update(dt, colliders);
  }

  const petContext = portalTravel.petContext;
  const rewardArea = portalTravel.inWorld && !petContext.hidden
    ? `${petContext.world}:${petContext.area}` : '';
  if (rewardArea && rewardArea !== lastExplorationRewardArea) {
    globalThis.dispatchEvent?.(new CustomEvent('cineverse-exploration-visit', {
      detail:{world:petContext.world,area:petContext.area},
    }));
  }
  lastExplorationRewardArea = rewardArea;
  if (featureOn('pets')) companion.update(dt, petContext);
  companion.root.visible = featureOn('pets') && !portalTravel.kartRiding;
  if (featureOn('miniGames') || adventureGames.openNow) adventureGames.update(dt, petContext);
  filmRelics.update(dt, petContext);
  explorerBar.update(dt, petContext);
  const filmScope = petContext.world;
  const filmArea = petContext.area;
  if (portalTravel.inWorld && !petContext.hidden) journeyAlbum.recordVisit(filmScope, filmArea);
  footprintTrails.update(dt, player.pos, petContext, {
    indoor: portalTravel.indoor,
    locked: locked || petContext.hidden || !featureOn('footprints'),
    quality: renderBudget.mode,
  });
  filmGlints.update(dt, petContext, player.pos, featureOn('sparkles') ? renderBudget.mode : 'performance');
  // A single deterministic exposure per film/location; no lingering grade
  // from the previous visit to a different world.
  renderer.toneMappingExposure = FILM_EXPOSURE(filmScope, filmArea);
  graphicsDirector.update(filmScope, filmArea, dt);
  // The optional third-pass atmosphere respects the existing graphics setting.
  // In Auto it switches off only after dynamic resolution has dropped this far.
  setCinematicAtmosphereEnabled(featureOn('atmosphere') && (renderBudget.mode === 'quality' ||
    (renderBudget.mode !== 'performance' && renderBudget.ratio >= .95)));
  dayNight.update(dt, filmScope, filmArea, player.pos, portalTravel.indoor);
  reactiveWeather.update(dt, petContext, player.pos, {
    indoor: portalTravel.indoor, quality: renderBudget.mode, forceClear: !featureOn('weather'),
    floorY: portalTravel.floorHeight, busy: petContext.hidden,
  });

  marker.visible = walkTarget !== null;

  if (walkTarget) {
    marker.position
      .copy(walkTarget)
      .setY((portalTravel.floorHeight) + .02);
  }

  updateCamera(dt);
  photoMode.update(camera, dt, FILM_EXPOSURE(filmScope, filmArea));
  cinematicArrival.update(dt, {
    inWorld: portalTravel.inWorld,
    photoActive: photoMode.active,
    storyActive: !featureOn('arrivalCamera') || document.body.classList.contains('guided-story-active') ||
      document.body.classList.contains('frozen-story-open') ||
      document.body.classList.contains('frozen-castle-building') ||
      document.body.classList.contains('movie-photo-active') ||
      !!document.querySelector('.world-dialogue:not([hidden])'),
    controlsLocked: portalTravel.controlsLocked,
  });

  sound.setListener(
    up(player.pos, player.cameraHeight),
    camera.quaternion
  );
}

// ============================================================
// 렌더링
// ============================================================

function renderFrame() {
  if (portalTravel.screeningRoomOpen) {
    portalTravel.renderScreeningRoom(renderer);
    return;
  }
  portalViews.render(renderer, camera);
  portalTravel.renderInterior(renderer);

  cgInspector.update(performance.now() / 1000);
  renderer.render(scene, camera);
  portalTravel.renderTransition(renderer, camera);
  portalTravel.renderAvatarEditor(simT);
}

// ============================================================
// 애니메이션 루프
// ============================================================

// 이동 중 예외가 나더라도 requestAnimationFrame 루프가 조용히 멈추지 않도록 복구한다.
const runtimeNotice = document.createElement('aside');
runtimeNotice.hidden = true;
runtimeNotice.setAttribute('role', 'alert');
runtimeNotice.style.cssText = [
  'position:fixed', 'z-index:120', 'top:16px', 'left:50%',
  'transform:translateX(-50%)', 'max-width:min(610px,calc(100vw - 32px))',
  'padding:13px 18px', 'color:#fff7e7', 'background:#412b31f2',
  'border:1px solid #ffc2a0', 'border-radius:12px',
  'font:13px/1.6 system-ui,sans-serif', 'box-shadow:0 12px 36px #140d1b66'
].join(';');
const runtimeMessage = document.createElement('span');
const dismissNotice = document.createElement('button');
dismissNotice.type = 'button';
dismissNotice.textContent = '닫기';
dismissNotice.style.cssText = 'margin-left:12px;cursor:pointer;background:#ffe5c4;color:#30202a;border:0;border-radius:6px;padding:4px 9px';
dismissNotice.addEventListener('click', () => { runtimeNotice.hidden = true; });
runtimeNotice.append(runtimeMessage, dismissNotice);
document.body.append(runtimeNotice);

function showRuntimeNotice(text) {
  runtimeMessage.textContent = text;
  runtimeNotice.hidden = false;
}

const hudFps = document.getElementById('fps');
const startup = document.getElementById('startup');
const clock = new THREE.Clock();
let frames = 0;
let fpsTime = 0;

updateCamera(0);

// Read-only scene/state audit plus controlled placement for browser tests.
// It is NEVER available during normal gameplay.
if (new URLSearchParams(location.search).get('e2e') === '1') {
  const lobbyObject = scene.getObjectByName('CinemaLobby');
  Object.defineProperty(window, '__CINEVERSE_TEST__', {
    configurable: false,
    value: Object.freeze({
      ready: true,
      snapshot() {
        return {
          world: portalTravel.petContext.world,
          area: portalTravel.petContext.area,
          screening: portalTravel.screeningRoomOpen,
          controlsLocked: portalTravel.controlsLocked,
          kartDriving: portalTravel.e2eKartDriving(),
          screeningPhase: portalTravel.e2eScreeningPhase(),
          position: player.pos.toArray(),
          renderErrors: consecutiveRuntimeErrors,
          startupHidden: startup.hidden,
        };
      },
      // Reduce only the drawing buffer during software-rendered integration tests.
      // CSS viewport, real input, animation timing and scene logic stay unchanged.
      setTestRenderScale(scale) {
        const value = Math.max(.15, Math.min(1, Number(scale) || 1));
        renderer.setPixelRatio(value);
        return renderer.getDrawingBufferSize(new THREE.Vector2()).toArray();
      },
      place(x,z,y=0) {
        player.pos.set(x,y,z);
        walkTarget=null;
        return player.pos.toArray();
      },
      openFilm(id) { return portalTravel.e2eOpenFilm(id); },
      moveToRoom(id) { return portalTravel.e2eMoveToRoom(id); },
      walkGate() {
        const gate=portalTravel.e2eWalkGate();
        if(!gate)return null;
        // Place just INSIDE an existing paired doorway. The test then uses
        // an actual W keypress; no direct startPassage/enterRoom invocation.
        cam.yaw=Math.atan2(-gate.dx,-gate.dz);
        player.pos.set(gate.x-gate.dx*1.03,portalTravel.floorHeight,gate.z-gate.dz*1.03);
        walkTarget=null;
        return gate;
      },
      startKart() { return portalTravel.e2eStartKart(); },
      lobbyObjects() {
        const result=[];
        lobbyObject?.traverse(obj=>{
          if(!obj.isMesh && !obj.isGroup)return;
          if(!/Popcorn|BOX OFFICE|SNACKS|Main Title|Rear theatre accent|CinemaExhibitionWall|Poster-|Single Main Cinema Arch/i.test(obj.name))return;
          const world=obj.getWorldPosition(new THREE.Vector3());
          result.push({name:obj.name,x:world.x,y:world.y,z:world.z});
        });
        return result;
      },
      itemProps() {
        const result=[];
        scene.traverse(obj=>{
          if(obj.name==='Item popcorn'||obj.name==='Item juice'){
            const world=obj.getWorldPosition(new THREE.Vector3());
            result.push({name:obj.name,x:world.x,y:world.y,z:world.z});
          }
        });
        return result;
      },
    }),
  });
}

// One transient render/update exception must never teleport the player to the lobby.
// Preserve the current room, camera and inventory so a graphics hiccup does not
// accidentally restart an entire film. Consecutive errors stop the loop in place.
let consecutiveRuntimeErrors = 0;
let lastRuntimeErrorNotice = -Infinity;
renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  showRuntimeNotice('그래픽 장치 연결이 끊어졌어. 브라우저 탭을 다시 열거나 그래픽 설정을 낮춰 줘.');
  console.error('[CINEVERSE] WebGL 컨텍스트 손실 — 지도 이동 시 그래픽 메모리 점검 필요');
});

renderer.setAnimationLoop(() => {
  const elapsed = clock.getDelta();
  try {
    step(Math.min(elapsed, .05));
    renderFrame();
    if (!startup.hidden) startup.hidden = true;
    consecutiveRuntimeErrors = 0;
    frames++;
    fpsTime += elapsed;
    if (fpsTime > .5) {
      const fps = frames / fpsTime;
      hudFps.textContent = `${Math.round(fps)} fps · ${renderBudget.ratio.toFixed(2)}×`;
      if (visualDiagnostics.open) {
        const focus = portalTravel.petContext;
        visualDiagnostics.sample({ fps, ratio: renderBudget.ratio,
          world: focus.world, area: focus.area });
      }
      renderBudget.sample(fps, fpsTime, document.visibilityState !== 'hidden');
      frames = 0;
      fpsTime = 0;
    }
  } catch (error) {
    consecutiveRuntimeErrors++;
    console.error('[CINEVERSE] 일시적인 업데이트/렌더링 오류, 현재 위치 유지:', error);
    keys.clear();
    walkTarget = null;
    // Preserve room, player position, and camera; no automatic navigation during error recovery.
    // They previously caused a visible snap back to the beginning.
    if (simT - lastRuntimeErrorNotice > 3 || consecutiveRuntimeErrors >= 3) {
      const detail = String(error?.message ?? error).slice(0, 190);
      showRuntimeNotice(`현재 위치를 유지했어. 렌더링 오류: ${detail}`);
      lastRuntimeErrorNotice = simT;
    }
    if (consecutiveRuntimeErrors >= 3) {
      renderer.setAnimationLoop(null);
      showRuntimeNotice('반복 오류로 화면을 일시 정지했어. 현재 위치를 강제로 초기화하지 않았어. F12 콘솔의 첫 오류를 확인해 줘.');
    }
  }
});