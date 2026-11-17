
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
import { createRenderBudget } from './worlds/render-budget.js';
import { createCinematicPhotoMode } from './worlds/cinematic-photo.js';
import { createGraphicsDirector } from './worlds/graphics-director.js';

// ============================================================
// 기본 설정
// ============================================================

const MODELS = './assets/models/';
const CLICK_PIXELS = 5;

// ============================================================
// 렌더러와 카메라
// ============================================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true
});

const renderBudget = createRenderBudget(renderer, {
  devicePixelRatio: globalThis.devicePixelRatio ?? 1,
  deviceMemory: navigator.deviceMemory ?? 8,
});
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMappingExposure = 1.02;
const FILM_EXPOSURE = { lobby: 1.02, wizard: .95, spirit: 1.00, emotion: 1.08, mario: 1.11, frozen: 1.03 };
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);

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
const sunDir = new THREE.Vector3(
  ...data.sun.direction
).normalize();

const sun = new THREE.DirectionalLight(
  new THREE.Color(...data.sun.color),
  data.sun.intensity * 1.2
);

sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);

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
const portalTravel = createPortalTravel({ scene, player, dog, ballMesh, colliders, ground, avatar });
const companion = await createPetCompanion({ scene, player, dog });
const portalViews = createPortalViews({ scene, player, dog, ballMesh, ground, companion });
const photoMode = createCinematicPhotoMode({ renderer, camera, player, companion, portalTravel });
const graphicsDirector = createGraphicsDirector({ renderer, scene, sun });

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

sound.load().catch((error) => {
  console.warn('Sound off:', error);
});

const up = (q, h) => (
  q.clone().add(new THREE.Vector3(0, h, 0))
);

player.onStep.push((pl) => {
  sound.play(
    'step_grass',
    pl.pos.clone()
  );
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
  if (portalTravel.controlsLocked || photoMode.active) return;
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
  const goal = player.pos.clone().add(
    new THREE.Vector3(0, player.cameraHeight, 0)
  );

  cam.target.lerp(
    goal,
    1 - Math.exp(-10 * dt)
  );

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
    .addScaledVector(sunDir, -60);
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
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (photoMode.active) {
    if (photoMode.handleKey(e)) e.preventDefault();
    return;
  }
  if (e.code === 'KeyO' && !e.repeat && !portalTravel.controlsLocked && !companion.openNow) {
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
  if (!portalTravel.controlsLocked && !portalTravel.editorOpen && companion.key(e)) {
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyR' && !e.repeat && portalTravel.returnToCinema()) {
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

  // N: 목욕탕의 밤과 황혼
  if (e.code === 'KeyN' && !e.repeat) portalTravel.toggleDusk();

  // C: 카메라 초기화
  if (e.code === 'KeyC' && !e.repeat) {
    resetCamera();
  }

  // M: 음소거
  if (e.code === 'KeyM' && !e.repeat) {
    sound.toggleMute();
  }

  // F12: 스크린샷
  if (e.code === 'F12') {
    e.preventDefault();

    const a = document.createElement('a');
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
    if (portalTravel.controlsLocked && !photoMode.active) return;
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
    if (portalTravel.controlsLocked) return;

    cam.dist = THREE.MathUtils.clamp(
      cam.dist * 0.9 ** (-Math.sign(e.deltaY)),
      3,
      30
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
  const locked = portalTravel.controlsLocked || companion.openNow || photoMode.active;
  if (!locked) updateKeyboardCamera(dt);

  const sprint =
    keys.has('ShiftLeft') ||
    keys.has('ShiftRight');

  const before = player.pos.clone();

  player.update(dt, locked ? stopped : moveInput(), !locked && sprint, portalTravel.guidedWalk);

  if (portalTravel.update(simT, keys)) {
    resetCamera();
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
  companion.update(dt, petContext);
  const filmScope = petContext.world;
  const filmArea = petContext.area;
  renderer.toneMappingExposure = THREE.MathUtils.damp(
    renderer.toneMappingExposure, FILM_EXPOSURE[filmScope] ?? 1.02, 2.6, dt
  );
  graphicsDirector.update(filmScope, filmArea, dt);

  marker.visible = walkTarget !== null;

  if (walkTarget) {
    marker.position
      .copy(walkTarget)
      .setY((portalTravel.floorHeight) + .02);
  }

  updateCamera(dt);
  photoMode.update(camera, dt, FILM_EXPOSURE[filmScope] ?? 1.02);

  sound.setListener(
    up(player.pos, player.cameraHeight),
    camera.quaternion
  );
}

// ============================================================
// 렌더링
// ============================================================

function renderFrame() {
  portalViews.render(renderer, camera);
  portalTravel.renderInterior(renderer);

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
  'position:fixed','z-index:120','top:16px','left:50%',
  'transform:translateX(-50%)','max-width:min(610px,calc(100vw - 32px))',
  'padding:13px 18px','color:#fff7e7','background:#412b31f2',
  'border:1px solid #ffc2a0','border-radius:12px',
  'font:13px/1.6 system-ui,sans-serif','box-shadow:0 12px 36px #140d1b66'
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

let recoveryCount = 0;
let lastRecovery = -Infinity;

renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  showRuntimeNotice('그래픽 장치 연결이 끊어졌어. 브라우저 탭을 다시 열거나 그래픽 설정을 낮춰 줘.');
  console.error('[Movie Worlds] WebGL 컨텍스트 손실 — 지도 이동 시 그래픽 메모리 점검 필요');
});

renderer.setAnimationLoop(() => {
  const elapsed = clock.getDelta();
  try {
    step(Math.min(elapsed, .05));
    renderFrame();
    if (!startup.hidden) startup.hidden = true;
    frames++;
    fpsTime += elapsed;
    if (fpsTime > .5) {
      const fps = frames / fpsTime;
      hudFps.textContent = `${Math.round(fps)} fps · ${renderBudget.ratio.toFixed(2)}×`;
      renderBudget.sample(fps, fpsTime, document.visibilityState !== 'hidden');
      frames = 0;
      fpsTime = 0;
    }
  } catch (error) {
    console.error('[Movie Worlds] 게임 업데이트/렌더링 오류:', error);
    const enoughTimePassed = simT - lastRecovery > 8;
    recoveryCount = enoughTimePassed ? 1 : recoveryCount + 1;
    lastRecovery = simT;
    if (recoveryCount > 2) {
      renderer.setAnimationLoop(null);
      showRuntimeNotice('게임을 계속 실행할 수 없는 오류가 반복됐어. F12 개발자 도구의 Console 오류를 확인하고 페이지를 새로고침해 줘.');
      return;
    }
    try {
      keys.clear();
      walkTarget = null;
      portalTravel.returnToCinema();
      resetCamera();
      afterWorldTravel();
      showRuntimeNotice('장소 이동 또는 렌더링 중 오류가 발생해서 영화관으로 안전하게 복귀했어. 다시 시도하기 전에 F12 Console의 오류를 확인해 줘.');
    } catch (recoveryError) {
      console.error('[Movie Worlds] 영화관 복구 오류:', recoveryError);
      renderer.setAnimationLoop(null);
      showRuntimeNotice('복구에 실패했어. F12 Console의 오류를 확인하고 게임을 새로고침해 줘.');
    }
  }
});
