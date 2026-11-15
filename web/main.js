
// Movie Worlds P3
// Three.js Starter Pack + Cinema + 360 Camera + Portal Views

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
import { createPortalViews } from './portal-views.js';

const MODELS = '../assets/models/';
const params = new URLSearchParams(location.search);
const IS_CINEMA = params.get('cinema') === '1';
const CLICK_PIXELS = 5;

// -------------------------------------------------------
// Renderer and scene
// -------------------------------------------------------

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
  50, innerWidth / innerHeight, 0.1, 300
);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const response = await fetch(
  '../' + (params.get('scene') ?? 'scene.json')
);

if (!response.ok) {
  throw new Error('scene.json을 불러오지 못했습니다.');
}

const data = await response.json();

const sky = new THREE.Color('#b8d6f7');
scene.background = sky;
scene.fog = new THREE.FogExp2(sky, 0.012);

// HDR environment
const hdr = await new RGBELoader().loadAsync(
  '../assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr'
);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(hdr).texture;
scene.environmentIntensity = 0.6;
hdr.dispose();
pmrem.dispose();

// Sun
const sunDir = new THREE.Vector3(...data.sun.direction).normalize();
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

// Ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(data.ground.size, data.ground.size),
  new THREE.MeshStandardMaterial({
    color: data.ground.color,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;
scene.add(ground);

// -------------------------------------------------------
// Model loading
// -------------------------------------------------------

const loader = new GLTFLoader();
const cache = new Map();

function loadGLB(path) {
  if (!cache.has(path)) {
    cache.set(path, loader.loadAsync(MODELS + path));
  }
  return cache.get(path);
}

async function place(desc) {
  const gltf = await loadGLB(desc.model);
  const kit = desc.model.split('/')[0];
  const obj = SkeletonUtils.clone(gltf.scene);

  obj.name = desc.model.split('/').pop().replace('.glb', '');

  obj.traverse((o) => {
    if (!o.isMesh) return;

    o.castShadow = true;
    o.receiveShadow = true;

    if (o.material.map) {
      o.material.map.magFilter = THREE.NearestFilter;
    }
  });

  obj.position.set(...(desc.pos ?? [0, 0, 0]));
  obj.rotation.y = THREE.MathUtils.degToRad(desc.rotY ?? 0);
  obj.scale.setScalar(
    (desc.scale ?? 1) * (data.kitScale[kit] ?? 1)
  );

  scene.add(obj);
  return { obj, clips: gltf.animations };
}

// -------------------------------------------------------
// Starter town / Cinema lobby
// -------------------------------------------------------

const props = await Promise.all(
  (IS_CINEMA ? [] : data.props).map(place)
);

for (const prop of props) {
  prop.obj.updateMatrixWorld(true);
  prop.box = new THREE.Box3().setFromObject(prop.obj);
}

const colliders = props
  .map((prop) => makeCollider(prop.obj.name, prop.box, prop.obj.position))
  .filter(Boolean);

const cinema = IS_CINEMA
  ? createCinemaLobby(scene, ground, sun, colliders)
  : null;

// -------------------------------------------------------
// Player, dog and ball
// -------------------------------------------------------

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

// -------------------------------------------------------
// Movie world travel and portal previews
// -------------------------------------------------------

const portalTravel = IS_CINEMA
  ? createPortalTravel({
      scene,
      player,
      dog,
      ballMesh,
      colliders,
      ground
    })
  : null;

const portalViews = IS_CINEMA
  ? createPortalViews({
      scene,
      player,
      dog,
      ballMesh,
      ground
    })
  : null;

dog.onGreet.push((dg) => player.wave(dg.pos));
player.onThrow.push((pl) => dog.ballThrown(ball, pl.pos));

// -------------------------------------------------------
// Sound
// -------------------------------------------------------

const sound = new Sound(scene);
sound.load().catch((error) => console.warn('Sound off:', error));

const hardGround = props
  .filter((prop) =>
    prop.obj.name.includes('road') ||
    prop.obj.name.includes('tile')
  )
  .map((prop) => prop.box);

const surface = (q) => (
  hardGround.some((b) =>
    q.x >= b.min.x &&
    q.x <= b.max.x &&
    q.z >= b.min.z &&
    q.z <= b.max.z
  ) ? 'hard' : 'grass'
);

const up = (q, h) => q.clone().add(new THREE.Vector3(0, h, 0));

player.onStep.push((pl) =>
  sound.play('step_' + surface(pl.pos), pl.pos.clone())
);

player.onThrow.push((pl) =>
  sound.play('throw', up(pl.pos, 1.2))
);

ball.onHit.push((b, kind, velocity) =>
  sound.play(
    kind === 'ground' ? 'bounce' : 'wall',
    b.pos.clone(),
    Math.min(1, velocity / 5)
  )
);

dog.onBark.push((dg) =>
  sound.play('bark', up(dg.pos, 0.5))
);

for (const eventName of ['pointerdown', 'keydown']) {
  addEventListener(eventName, () => sound.resume());
}

// -------------------------------------------------------
// Collider debug
// -------------------------------------------------------

const colliderView = new THREE.Group();
colliderView.visible = false;

for (const c of colliders) {
  const box = c.type === 'box'
    ? new THREE.Box3(
        new THREE.Vector3(c.lo[0], 0, c.lo[1]),
        new THREE.Vector3(c.hi[0], c.height, c.hi[1])
      )
    : new THREE.Box3(
        new THREE.Vector3(c.c[0] - c.r, 0, c.c[1] - c.r),
        new THREE.Vector3(c.c[0] + c.r, c.height, c.c[1] + c.r)
      );

  colliderView.add(new THREE.Box3Helper(box, 0xff4433));
}

scene.add(colliderView);

// -------------------------------------------------------
// Picking and click-to-move
// -------------------------------------------------------

let selected = null;
let walkTarget = null;
let stuck = 0;

const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.18, 0.3, 24),
  new THREE.MeshBasicMaterial({ color: 0x33ff66 })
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
      o.material.emissive = new THREE.Color(0.55, 0.42, 0.05);
    } else if (o.userData.baseMaterial) {
      o.material.dispose();
      o.material = o.userData.baseMaterial;
    }
  });
}

function select(obj) {
  if (selected) setHighlight(selected, false);

  selected = obj;

  if (selected) setHighlight(selected, true);

  const label = document.getElementById('selected');
  if (label) label.textContent = selected ? selected.name : '-';
}

const minimap = new Minimap(scene);

function click(mx, my) {
  if (!IS_CINEMA && minimap.contains(mx, my)) {
    walkTarget = minimap.toWorld(mx, my);
    stuck = 0;
    sound.play('move');
    return;
  }

  const ray = mouseRay(mx, my, innerWidth, innerHeight, camera);
  let best = null;
  let bestT = Infinity;

  const pickable = portalTravel?.inWorld
    ? []
    : [
        ...props,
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

  const groundT = rayGround(ray);

  if (groundT !== null && groundT < bestT) {
    walkTarget = ray.at(groundT, new THREE.Vector3()).setY(0);
    stuck = 0;
    select(null);
    sound.play('move');
  } else {
    select(best);
    sound.play('select');
  }
}

// -------------------------------------------------------
// Camera: full 360-degree horizontal orbit
// -------------------------------------------------------

const DEFAULT_CAMERA = {
  yaw: THREE.MathUtils.degToRad(data.camera?.yaw ?? 0),
  pitch: 0.35,
  dist: 9
};

const cam = {
  ...DEFAULT_CAMERA,
  target: player.pos.clone().add(new THREE.Vector3(0, 1.4, 0))
};

if (params.get('cam')) {
  const [yaw, pitch, dist] = params.get('cam').split(',').map(Number);

  if (
    Number.isFinite(yaw) &&
    Number.isFinite(pitch) &&
    Number.isFinite(dist)
  ) {
    cam.yaw = THREE.MathUtils.degToRad(yaw);
    cam.pitch = THREE.MathUtils.clamp(pitch, -1.3, 1.45);
    cam.dist = THREE.MathUtils.clamp(dist, 3, 30);
  }
}

function camForward() {
  return new THREE.Vector3(
    -Math.sin(cam.yaw),
    0,
    -Math.cos(cam.yaw)
  );
}

function resetCamera() {
  cam.yaw = DEFAULT_CAMERA.yaw;
  cam.pitch = DEFAULT_CAMERA.pitch;
  cam.dist = DEFAULT_CAMERA.dist;
}

function updateCamera(dt) {
  const goal = player.pos.clone().add(new THREE.Vector3(0, 1.4, 0));

  cam.target.lerp(goal, 1 - Math.exp(-10 * dt));

  const cp = Math.cos(cam.pitch);

  camera.position
    .set(
      Math.sin(cam.yaw) * cp,
      Math.sin(cam.pitch),
      Math.cos(cam.yaw) * cp
    )
    .multiplyScalar(cam.dist)
    .add(cam.target);

  camera.position.y = Math.max(0.45, camera.position.y);

  camera.lookAt(cam.target);
  camera.updateMatrixWorld();

  sun.target.position.copy(player.pos);
  sun.position.copy(player.pos).addScaledVector(sunDir, -60);
}

// -------------------------------------------------------
// Keyboard controls
// -------------------------------------------------------

const keys = new Set();

function afterWorldTravel() {
  walkTarget = null;
  stuck = 0;
  select(null);
  colliderView.visible = false;
  cam.target.copy(player.pos).add(new THREE.Vector3(0, 1.4, 0));
}

addEventListener('keydown', (e) => {
  keys.add(e.code);

  if (e.code === 'KeyB' && !e.repeat && !portalTravel?.inWorld) {
    colliderView.visible = !colliderView.visible;
  }

  if (e.code === 'KeyF' && !e.repeat && !portalTravel?.inWorld) {
    player.throw(ball, camForward());
  }

  if (e.code === 'KeyE' && !e.repeat) {
    if (portalTravel) {
      if (portalTravel.interact()) afterWorldTravel();
    } else {
      player.wave();
    }
  }

  if (e.code === 'KeyR' && !e.repeat && portalTravel?.inWorld) {
    if (portalTravel.returnToCinema()) afterWorldTravel();
  }

  if (e.code === 'KeyC' && !e.repeat) {
    resetCamera();
  }

  if (e.code === 'KeyM' && !e.repeat) {
    sound.toggleMute();
  }

  if (e.code === 'F12') {
    e.preventDefault();

    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `shot_${Date.now()}.png`;
    a.click();
  }
});

addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

// -------------------------------------------------------
// Mouse controls
// -------------------------------------------------------

let dragged = 0;

renderer.domElement.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  dragged = 0;

  if (e.button === 0 || e.button === 2) {
    renderer.domElement.setPointerCapture(e.pointerId);
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  const rotating = (e.buttons & 1) !== 0 || (e.buttons & 2) !== 0;
  if (!rotating) return;

  dragged += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (dragged < CLICK_PIXELS) return;

  // No left/right limitation: full 360 degrees.
  cam.yaw -= e.movementX * 0.006;
  cam.yaw = THREE.MathUtils.euclideanModulo(cam.yaw, Math.PI * 2);

  // Wider vertical orbit while protecting the floor.
  cam.pitch = THREE.MathUtils.clamp(
    cam.pitch + e.movementY * 0.005,
    -1.3,
    1.45
  );
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (e.button === 0 && dragged < CLICK_PIXELS) {
    click(e.clientX, e.clientY);
  }

  if (renderer.domElement.hasPointerCapture(e.pointerId)) {
    renderer.domElement.releasePointerCapture(e.pointerId);
  }
});

renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();

  cam.dist = THREE.MathUtils.clamp(
    cam.dist * 0.9 ** (-Math.sign(e.deltaY)),
    3,
    30
  );
}, { passive: false });

// -------------------------------------------------------
// Movement input
// -------------------------------------------------------

function moveInput() {
  const fwd = camForward();
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);

  const direction = new THREE.Vector3()
    .addScaledVector(
      fwd,
      (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0)
    )
    .addScaledVector(
      right,
      (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0)
    );

  if (direction.lengthSq() > 0) {
    walkTarget = null;
  } else if (walkTarget) {
    direction.subVectors(walkTarget, player.pos).setY(0);

    if (direction.length() < 0.2) {
      walkTarget = null;
      direction.set(0, 0, 0);
    }
  }

  return direction.lengthSq() > 0
    ? direction.normalize()
    : direction;
}

// -------------------------------------------------------
// Original Starter Pack demo support
// -------------------------------------------------------

let demo = null;
let camGoal = null;

if (params.get('demo')) {
  demo = (
    await (await fetch(params.get('demo'))).json()
  ).sort((a, b) => a.t - b.t);
}

function demoStep(t, dt) {
  while (demo.length && demo[0].t <= t) {
    const event = demo.shift();

    if (event.walk) {
      walkTarget = new THREE.Vector3(event.walk[0], 0, event.walk[1]);
      stuck = 0;
    }

    if (event.throw && !portalTravel?.inWorld) {
      player.throw(
        ball,
        new THREE.Vector3(event.throw[0], 0, event.throw[1])
      );
    }

    if (event.click) {
      const c = new THREE.Vector3(...event.click).project(camera);

      click(
        (c.x + 1) / 2 * innerWidth,
        (1 - c.y) / 2 * innerHeight
      );
    }

    if (event.mapclick && !IS_CINEMA) {
      const r = minimap.rect();
      const [x, z] = event.mapclick;

      click(
        r.left + (x - player.pos.x + RANGE) / (2 * RANGE) * SIZE,
        r.top + (z - player.pos.z + RANGE) / (2 * RANGE) * SIZE
      );
    }

    if (event.cam) {
      camGoal = [
        THREE.MathUtils.degToRad(event.cam[0]),
        event.cam[1],
        event.cam[2]
      ];

      if (event.cut) {
        [cam.yaw, cam.pitch, cam.dist] = camGoal;
      }
    }

    if ('boxes' in event && !portalTravel?.inWorld) {
      colliderView.visible = event.boxes;
    }

    if (event.deselect) select(null);
  }

  if (camGoal) {
    const k = 1 - Math.exp(-2.5 * dt);

    let dy = (camGoal[0] - cam.yaw + Math.PI) % (2 * Math.PI);
    if (dy < 0) dy += 2 * Math.PI;

    cam.yaw += (dy - Math.PI) * k;
    cam.pitch += (camGoal[1] - cam.pitch) * k;
    cam.dist += (camGoal[2] - cam.dist) * k;
  }
}

// -------------------------------------------------------
// Game loop
// -------------------------------------------------------

let simT = 0;

if (params.get('soundlog')) {
  sound.log = [];
}

function step(dt) {
  simT += dt;

  if (!portalTravel?.inWorld) {
    cinema?.update(simT);
  }

  sound.time = simT;

  if (demo) demoStep(simT, dt);

  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const before = player.pos.clone();

  player.update(dt, moveInput(), sprint);
  portalTravel?.update(simT);

  if (walkTarget) {
    const moved = Math.hypot(
      player.pos.x - before.x,
      player.pos.z - before.z
    );

    stuck = moved < 0.3 * Player.WALK * dt
      ? stuck + dt
      : 0;

    if (stuck > 0.6) walkTarget = null;
  }

  if (!portalTravel?.inWorld) {
    dog.update(dt, player.pos);
    ball.update(dt, colliders);
  }

  marker.visible = walkTarget !== null;
  if (walkTarget) marker.position.copy(walkTarget).setY(0.02);

  updateCamera(dt);
  sound.setListener(up(player.pos, 1.4), camera.quaternion);

  if (!IS_CINEMA) {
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

function renderFrame() {
  portalViews?.render(renderer, camera);
  renderer.render(scene, camera);

  if (!IS_CINEMA) {
    minimap.render(renderer);
  }
}

// -------------------------------------------------------
// Cinema HUD
// -------------------------------------------------------

if (IS_CINEMA) {
  const hud = document.getElementById('hud');

  if (hud) {
    hud.style.top = 'auto';
    hud.style.bottom = '12px';
    hud.style.maxWidth = '420px';

    hud.innerHTML = `
      <strong>스크린 너머의 세계들</strong><br>
      WASD 이동 · Shift 달리기<br>
      마우스 드래그: 360° 카메라 · 휠: 확대/축소<br>
      E 포털 입장 · R 영화관 복귀 · C 시점 초기화<br>
      M 소리
      <span id="dogstate" style="display:none">-</span>
      <span id="selected" style="display:none">-</span>
      <span id="fps"></span>
    `;
  }
}

// -------------------------------------------------------
// FPS and animation
// -------------------------------------------------------

const hudDog = document.getElementById('dogstate');
const hudFps = document.getElementById('fps');
const clock = new THREE.Clock();

let frames = 0;
let fpsTime = 0;

updateCamera(0);

if (params.get('t')) {
  const n = Math.round(Number(params.get('t')) * 60);

  for (let i = 0; i < n; i++) {
    step(1 / 60);
  }

  renderer.setAnimationLoop(renderFrame);

  if (hudDog) hudDog.textContent = dog.state;

  if (sound.log) {
    document.body.dataset.sounds = JSON.stringify(
      sound.log.map(([t, r]) => [Math.round(t * 100) / 100, r])
    );
  }

  document.title = 'READY';
} else {
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);

    step(dt);
    renderFrame();

    if (hudDog) hudDog.textContent = dog.state;

    frames++;
    fpsTime += dt;

    if (fpsTime > 0.5) {
      if (hudFps) {
        hudFps.textContent = `${Math.round(frames / fpsTime)} fps`;
      }

      frames = 0;
      fpsTime = 0;
    }
  });
}
