
// P3 Starter Pack + Movie Worlds Project 3
// 기본 마을 모드와 영화관 포털 모드를 지원한다.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

import { Animator, Dog, Player } from './actors.js';
import { Ball, makeCollider, mouseRay, rayAABB, rayGround } from './physics.js';
import { Minimap, RANGE, SIZE } from './minimap.js';
import { Sound } from './sound.js';
import { createCinemaLobby } from './cinema-lobby.js';
import { createPortalTravel } from './portal-travel.js';

const MODELS = '../assets/models/';
const params = new URLSearchParams(location.search);
const CLICK_PIXELS = 5;

// ------------------------------------------------------------
// 렌더러와 3D 장면
// ------------------------------------------------------------

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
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

// ------------------------------------------------------------
// 장면 데이터
// ------------------------------------------------------------

const data = await (
  await fetch('../' + (params.get('scene') ?? 'scene.json'))
).json();

const sky = new THREE.Color('#b8d6f7');

scene.background = sky;
scene.fog = new THREE.FogExp2(sky, 0.012);

// HDRI 환경 조명
const hdr = await new RGBELoader().loadAsync(
  '../assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr'
);

const pmrem = new THREE.PMREMGenerator(renderer);

scene.environment = pmrem.fromEquirectangular(hdr).texture;
scene.environmentIntensity = 0.6;

hdr.dispose();

// 태양광과 그림자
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

// 기본 지면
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

// ------------------------------------------------------------
// 3D 모델 로딩
// ------------------------------------------------------------

const loader = new GLTFLoader();
const cache = new Map();

function loadGLB(rel) {
  if (!cache.has(rel)) {
    cache.set(rel, loader.loadAsync(MODELS + rel));
  }

  return cache.get(rel);
}

async function place(desc) {
  const gltf = await loadGLB(desc.model);

  const kit = desc.model.split('/')[0];

  const obj = SkeletonUtils.clone(gltf.scene);

  obj.name = desc.model
    .split('/')
    .pop()
    .replace('.glb', '');

  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;

      if (o.material.map) {
        o.material.map.magFilter = THREE.NearestFilter;
      }
    }
  });

  obj.position.set(...(desc.pos ?? [0, 0, 0]));

  obj.rotation.y = THREE.MathUtils.degToRad(
    desc.rotY ?? 0
  );

  obj.scale.setScalar(
    (desc.scale ?? 1) * (data.kitScale[kit] ?? 1)
  );

  scene.add(obj);

  return {
    obj,
    clips: gltf.animations
  };
}

// ------------------------------------------------------------
// 마을 또는 영화관 생성
// ------------------------------------------------------------

const props = await Promise.all(
  (
    params.get('cinema') === '1'
      ? []
      : data.props
  ).map(place)
);

// 월드 좌표계 AABB 계산
for (const p of props) {
  p.obj.updateMatrixWorld(true);

  p.box = new THREE.Box3().setFromObject(p.obj);
}

const colliders = props
  .map((p) =>
    makeCollider(p.obj.name, p.box, p.obj.position)
  )
  .filter(Boolean);

// cinema=1인 경우에만 영화관 생성
const cinema = params.get('cinema') === '1'
  ? createCinemaLobby(scene, ground, sun, colliders)
  : null;

// ------------------------------------------------------------
// 플레이어와 강아지
// ------------------------------------------------------------

const p = await place(data.player);

const player = new Player(
  p.obj,
  new Animator(p.obj, p.clips),
  colliders
);

const d = await place(data.dog);

const dog = new Dog(
  d.obj,
  new Animator(d.obj, d.clips),
  data.dog.home ?? data.dog.pos,
  data.dog.wanderRadius ?? 4,
  colliders
);

// ------------------------------------------------------------
// 공 생성
// ------------------------------------------------------------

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

// ------------------------------------------------------------
// 영화 포털 이동 시스템
// ------------------------------------------------------------

const portalTravel = cinema
  ? createPortalTravel({
    scene,
    player,
    dog,
    ballMesh,
    colliders,
    ground
  })
  : null;

// ------------------------------------------------------------
// 이벤트 연결
// ------------------------------------------------------------

dog.onGreet.push((dg) => player.wave(dg.pos));

player.onThrow.push((pl) =>
  dog.ballThrown(ball, pl.pos)
);

// ------------------------------------------------------------
// 사운드 시스템
// ------------------------------------------------------------

const sound = new Sound(scene);

sound.load().catch((e) =>
  console.warn('sound off:', e)
);

const hardGround = props
  .filter((p) =>
    p.obj.name.includes('road') ||
    p.obj.name.includes('tile')
  )
  .map((p) => p.box);

const surface = (q) => (
  hardGround.some((b) =>
    q.x >= b.min.x &&
    q.x <= b.max.x &&
    q.z >= b.min.z &&
    q.z <= b.max.z
  )
    ? 'hard'
    : 'grass'
);

const up = (q, h) =>
  q.clone().add(new THREE.Vector3(0, h, 0));

player.onStep.push((pl) =>
  sound.play(
    'step_' + surface(pl.pos),
    pl.pos.clone()
  )
);

player.onThrow.push((pl) =>
  sound.play(
    'throw',
    up(pl.pos, 1.2)
  )
);

ball.onHit.push((b, kind, v) =>
  sound.play(
    kind === 'ground' ? 'bounce' : 'wall',
    b.pos.clone(),
    Math.min(1, v / 5)
  )
);

dog.onBark.push((dg) =>
  sound.play(
    'bark',
    up(dg.pos, 0.5)
  )
);

for (const ev of ['pointerdown', 'keydown']) {
  addEventListener(ev, () => sound.resume());
}

// ------------------------------------------------------------
// 충돌 영역 디버그 표시
// ------------------------------------------------------------

const colliderView = new THREE.Group();
colliderView.visible = false;

for (const c of colliders) {
  const box = c.type === 'box'
    ? new THREE.Box3(
      new THREE.Vector3(
        c.lo[0],
        0,
        c.lo[1]
      ),
      new THREE.Vector3(
        c.hi[0],
        c.height,
        c.hi[1]
      )
    )
    : new THREE.Box3(
      new THREE.Vector3(
        c.c[0] - c.r,
        0,
        c.c[1] - c.r
      ),
      new THREE.Vector3(
        c.c[0] + c.r,
        c.height,
        c.c[1] + c.r
      )
    );

  colliderView.add(
    new THREE.Box3Helper(box, 0xff4433)
  );
}

scene.add(colliderView);

// ------------------------------------------------------------
// 마우스 선택과 클릭 이동
// ------------------------------------------------------------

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
        0.55,
        0.42,
        0.05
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

  document.getElementById('selected').textContent =
    selected ? selected.name : '-';
}

const minimap = new Minimap(scene);

function click(mx, my) {
  // 영화관에서는 기존 마을 미니맵을 사용하지 않음
  if (!cinema && minimap.contains(mx, my)) {
    walkTarget = minimap.toWorld(mx, my);
    stuck = 0;
    sound.play('move');
    return;
  }

  const ray = mouseRay(
    mx,
    my,
    innerWidth,
    innerHeight,
    camera
  );

  let best = null;
  let bestT = Infinity;

  // 영화 세계에서는 숨겨진 강아지를 선택하지 않음
  const pickable = portalTravel?.inWorld
    ? []
    : [
      ...props,
      {
        obj: d.obj,
        box: new THREE.Box3().setFromObject(d.obj)
      }
    ];

  for (const it of pickable) {
    const t = rayAABB(ray, it.box);

    if (t !== null && t < bestT) {
      best = it.obj;
      bestT = t;
    }
  }

  const tg = rayGround(ray);

  if (tg !== null && tg < bestT) {
    walkTarget = ray
      .at(tg, new THREE.Vector3())
      .setY(0);

    stuck = 0;
    select(null);
    sound.play('move');
  } else {
    select(best);
    sound.play('select');
  }
}

// ------------------------------------------------------------
// 플레이어 추적 카메라
// ------------------------------------------------------------

const cam = {
  yaw: THREE.MathUtils.degToRad(
    data.camera?.yaw ?? 0
  ),
  pitch: 0.35,
  dist: 9,
  target: player.pos
    .clone()
    .add(new THREE.Vector3(0, 1.4, 0))
};

if (params.get('cam')) {
  const [y, pt, r] = params
    .get('cam')
    .split(',')
    .map(Number);

  Object.assign(cam, {
    yaw: THREE.MathUtils.degToRad(y),
    pitch: pt,
    dist: r
  });
}

const camForward = () =>
  new THREE.Vector3(
    -Math.sin(cam.yaw),
    0,
    -Math.cos(cam.yaw)
  );

function updateCamera(dt) {
  const goal = player.pos
    .clone()
    .add(new THREE.Vector3(0, 1.4, 0));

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

  camera.lookAt(cam.target);
  camera.updateMatrixWorld();

  sun.target.position.copy(player.pos);

  sun.position
    .copy(player.pos)
    .addScaledVector(sunDir, -60);
}

// ------------------------------------------------------------
// 키보드 입력
// ------------------------------------------------------------

const keys = new Set();

addEventListener('keydown', (e) => {
  keys.add(e.code);

  // B: 충돌 영역 표시
  if (
    e.code === 'KeyB' &&
    !e.repeat &&
    !portalTravel?.inWorld
  ) {
    colliderView.visible = !colliderView.visible;
  }

  // F: 기존 공 던지기
  // 영화 세계에 있는 동안에는 실행하지 않음
  if (
    e.code === 'KeyF' &&
    !e.repeat &&
    !portalTravel?.inWorld
  ) {
    player.throw(ball, camForward());
  }

  // E: 영화관에서는 포털 입장 또는 복귀
  // 일반 마을에서는 기존 손 흔들기
  if (e.code === 'KeyE' && !e.repeat) {
    if (portalTravel) {
      if (portalTravel.interact()) {
        walkTarget = null;

        cam.target.copy(player.pos).add(
          new THREE.Vector3(0, 1.4, 0)
        );

        colliderView.visible = false;
      }
    } else {
      player.wave();
    }
  }

  // R: 영화 세계에서 영화관 복귀
  if (
    e.code === 'KeyR' &&
    !e.repeat &&
    portalTravel?.inWorld
  ) {
    if (portalTravel.returnToCinema()) {
      walkTarget = null;

      cam.target.copy(player.pos).add(
        new THREE.Vector3(0, 1.4, 0)
      );

      colliderView.visible = false;
    }
  }

  // M: 소리 켜기 / 끄기
  if (e.code === 'KeyM' && !e.repeat) {
    sound.toggleMute();
  }

  // F12: 실행 화면 저장
  if (e.code === 'F12') {
    e.preventDefault();

    const a = document.createElement('a');

    a.href = renderer.domElement.toDataURL(
      'image/png'
    );

    a.download = `shot_${Date.now()}.png`;
    a.click();
  }
});

addEventListener('keyup', (e) =>
  keys.delete(e.code)
);

// ------------------------------------------------------------
// 마우스 카메라 조작
// ------------------------------------------------------------

let dragged = 0;

renderer.domElement.addEventListener(
  'pointerdown',
  () => {
    dragged = 0;
  }
);

renderer.domElement.addEventListener(
  'pointermove',
  (e) => {
    if (!(e.buttons & 1)) return;

    dragged +=
      Math.abs(e.movementX) +
      Math.abs(e.movementY);

    if (dragged >= CLICK_PIXELS) {
      cam.yaw -= e.movementX * 0.005;

      cam.pitch = THREE.MathUtils.clamp(
        cam.pitch + e.movementY * 0.005,
        0.05,
        1.35
      );
    }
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
  }
);

addEventListener('wheel', (e) => {
  cam.dist = THREE.MathUtils.clamp(
    cam.dist * 0.9 ** (-Math.sign(e.deltaY)),
    3,
    30
  );
});

// ------------------------------------------------------------
// 이동 입력 계산
// ------------------------------------------------------------

function moveInput() {
  const fwd = camForward();

  const right = new THREE.Vector3(
    -fwd.z,
    0,
    fwd.x
  );

  const m = new THREE.Vector3()
    .addScaledVector(
      fwd,
      (keys.has('KeyW') ? 1 : 0) -
      (keys.has('KeyS') ? 1 : 0)
    )
    .addScaledVector(
      right,
      (keys.has('KeyD') ? 1 : 0) -
      (keys.has('KeyA') ? 1 : 0)
    );

  if (m.lengthSq() > 0) {
    walkTarget = null;
  } else if (walkTarget) {
    m.subVectors(
      walkTarget,
      player.pos
    ).setY(0);

    if (m.length() < 0.2) {
      walkTarget = null;
      m.set(0, 0, 0);
    }
  }

  return m.lengthSq() > 0
    ? m.normalize()
    : m;
}

// ------------------------------------------------------------
// 기존 Starter Pack 데모 기능
// ------------------------------------------------------------

let demo = null;
let camGoal = null;

if (params.get('demo')) {
  demo = (
    await (
      await fetch(params.get('demo'))
    ).json()
  ).sort((a, b) => a.t - b.t);
}

function demoStep(t, dt) {
  while (
    demo.length &&
    demo[0].t <= t
  ) {
    const e = demo.shift();

    if (e.walk) {
      walkTarget = new THREE.Vector3(
        e.walk[0],
        0,
        e.walk[1]
      );

      stuck = 0;
    }

    if (e.throw) {
      player.throw(
        ball,
        new THREE.Vector3(
          e.throw[0],
          0,
          e.throw[1]
        )
      );
    }

    if (e.click) {
      const c = new THREE.Vector3(
        ...e.click
      ).project(camera);

      click(
        (c.x + 1) / 2 * innerWidth,
        (1 - c.y) / 2 * innerHeight
      );
    }

    if (e.mapclick) {
      const r = minimap.rect();
      const [x, z] = e.mapclick;

      click(
        r.left +
        (x - player.pos.x + RANGE) /
        (2 * RANGE) * SIZE,
        r.top +
        (z - player.pos.z + RANGE) /
        (2 * RANGE) * SIZE
      );
    }

    if (e.cam) {
      camGoal = [
        THREE.MathUtils.degToRad(e.cam[0]),
        e.cam[1],
        e.cam[2]
      ];

      if (e.cut) {
        [
          cam.yaw,
          cam.pitch,
          cam.dist
        ] = camGoal;
      }
    }

    if ('boxes' in e) {
      colliderView.visible = e.boxes;
    }

    if (e.deselect) {
      select(null);
    }
  }

  if (camGoal) {
    const k = 1 - Math.exp(-2.5 * dt);

    let dy =
      (camGoal[0] - cam.yaw + Math.PI) %
      (2 * Math.PI);

    if (dy < 0) {
      dy += 2 * Math.PI;
    }

    cam.yaw +=
      (dy - Math.PI) * k;

    cam.pitch +=
      (camGoal[1] - cam.pitch) * k;

    cam.dist +=
      (camGoal[2] - cam.dist) * k;
  }
}

// ------------------------------------------------------------
// 게임 업데이트
// ------------------------------------------------------------

let simT = 0;

if (params.get('soundlog')) {
  sound.log = [];
}

function step(dt) {
  simT += dt;

  // 영화관 포털 애니메이션
  if (!portalTravel?.inWorld) {
    cinema?.update(simT);
  }

  sound.time = simT;

  if (demo) {
    demoStep(simT, dt);
  }

  const sprint =
    keys.has('ShiftLeft') ||
    keys.has('ShiftRight');

  const before = player.pos.clone();

  player.update(
    dt,
    moveInput(),
    sprint
  );

  portalTravel?.update(simT);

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

  // 영화 세계에서는 기존 강아지와 공 업데이트 중지
  if (!portalTravel?.inWorld) {
    dog.update(dt, player.pos);
    ball.update(dt, colliders);
  }

  marker.visible = walkTarget !== null;

  if (walkTarget) {
    marker.position
      .copy(walkTarget)
      .setY(0.02);
  }

  updateCamera(dt);

  sound.setListener(
    up(player.pos, 1.4),
    camera.quaternion
  );

  // 미니맵은 기존 마을에서만 사용
  if (!cinema) {
    minimap.update({
      player,
      dog,
      ball,
      walkTarget,
      mainCamera: camera,
      camYaw: cam.yaw
    });
  }
}

// ------------------------------------------------------------
// 화면 렌더링
// ------------------------------------------------------------

function renderFrame() {
  renderer.render(scene, camera);

  if (!cinema) {
    minimap.render(renderer);
  }
}

// ------------------------------------------------------------
// 영화관 HUD
// ------------------------------------------------------------

if (cinema) {
  const hud = document.getElementById('hud');

  hud.style.top = 'auto';
  hud.style.bottom = '12px';
  hud.style.maxWidth = '370px';

  hud.innerHTML = `
    WASD 이동 · Shift 달리기 · 마우스 드래그 카메라<br>
    <b>E</b> 포털 입장 / 복귀 · <b>R</b> 복귀 · M 소리<br>
    <span style="display:none" id="dogstate">-</span>
    <span style="display:none" id="selected">-</span>
    <span id="fps"></span>
  `;
}

// ------------------------------------------------------------
// FPS 및 애니메이션 루프
// ------------------------------------------------------------

const hudDog = document.getElementById('dogstate');
const hudFps = document.getElementById('fps');

const clock = new THREE.Clock();

let frames = 0;
let fpsTime = 0;

updateCamera(0);

if (params.get('t')) {
  const n = Math.round(
    Number(params.get('t')) * 60
  );

  for (let i = 0; i < n; i++) {
    step(1 / 60);
  }

  renderer.setAnimationLoop(renderFrame);

  hudDog.textContent = dog.state;

  if (sound.log) {
    document.body.dataset.sounds =
      JSON.stringify(
        sound.log.map(([t, r]) => [
          Math.round(t * 100) / 100,
          r
        ])
      );
  }

  document.title = 'READY';
} else {
  renderer.setAnimationLoop(() => {
    const dt = Math.min(
      clock.getDelta(),
      0.05
    );

    step(dt);
    renderFrame();

    hudDog.textContent = dog.state;

    frames++;
    fpsTime += dt;

    if (fpsTime > 0.5) {
      hudFps.textContent =
        `${Math.round(frames / fpsTime)} fps`;

      frames = 0;
      fpsTime = 0;
    }
  });
}
