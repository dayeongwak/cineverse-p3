import * as THREE from 'three';
import { buildDemonstration, sampleDemonstration } from './hero-demonstrations.js';

// The same scheduled NPC performs the companion's scene.
// We send a temporary pose to npc-routines rather than creating a duplicate actor.
// Nothing here changes colliders, navigation paths or mission save data.
const SOURCE = 'hero-action-director';
const ACTORS = Object.freeze({
  quidditch: { id: 'harry', world: 'wizard', area: 'pitch', label: '해리와 함께 퀴디치 경기 중' },
  jump: { id: 'mario', world: 'mario', area: 'jungle', label: '마리오와 함께 점프 중' },
  kart: { id: 'peach', world: 'mario', area: 'rainbow', label: '피치와 함께 카트 경기 중' },
  chores: { id: 'chihiro', world: 'spirit', area: 'baths', label: '치히로와 함께 수건 정리 중' },
  memoryPuzzle: { id: 'joy', world: 'emotion', area: 'headquarters', label: '기쁨이와 기억 구슬 정리 중' },
  icePuzzle: { id: 'elsa', world: 'frozen', area: 'iceHall', label: '엘사와 눈꽃 마법 중' },
});

export function partnerFor(type) {
  return ACTORS[type] ?? null;
}

export function partnerTarget(type, stage, { stations, platforms, hoops, player }) {
  const index = Math.max(0, Math.floor(stage ?? 0));
  if (type === 'jump') {
    const point = platforms[Math.min(index, platforms.length - 1)];
    return point ? { x: point.x + .82, z: point.z + .55, y: point.y + .025, action: 'greet' } : null;
  }
  if (type === 'quidditch') {
    const point = hoops[Math.min(index, hoops.length - 1)];
    return point ? { x: point.x + 1.28, z: point.z + .55, y: Math.max(.7, point.y - 1.22), action: 'ride' } : null;
  }
  if (type === 'kart') {
    const p = player?.pos;
    return p ? { x: p.x + 2.45, z: p.z + 1.15, y: .62, action: 'ride' } : null;
  }
  const points = stations[type]?.stations;
  const point = points?.[Math.min(index, points.length - 1)];
  const action = { chores: 'scrub', memoryPuzzle: 'memory', icePuzzle: 'ice' }[type];
  return point ? { x: point.x + 1.05, z: point.z + .55, y: .025, action } : null;
}

function makeEffect(room) {
  const root = new THREE.Group();
  root.name = 'Hero companion action effects';
  room.group.add(root);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(.47, .027, 6, 32),
    new THREE.MeshBasicMaterial({ color: '#fbe6ad', transparent: true, opacity: .74, depthWrite: false })
  );
  ring.rotation.x = Math.PI / 2;
  root.add(ring);
  const sparks = [];
  const geometry = new THREE.OctahedronGeometry(.063, 0);
  for (let i = 0; i < 8; i++) {
    const spark = new THREE.Mesh(geometry,
      new THREE.MeshBasicMaterial({ color: '#ffedae', transparent: true, opacity: .85, depthWrite: false }));
    root.add(spark);
    sparks.push(spark);
  }
  const broom = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, 1.45, 8),
    new THREE.MeshStandardMaterial({ color: '#9a744c', roughness: .8 }));
  shaft.rotation.x = Math.PI / 2;
  broom.add(shaft);
  const bristles = new THREE.Mesh(new THREE.ConeGeometry(.14, .49, 10),
    new THREE.MeshStandardMaterial({ color: '#c8a976' }));
  bristles.rotation.x = -Math.PI / 2;
  bristles.position.z = -.89;
  broom.add(bristles);
  root.add(broom);
  // A real 3D object is exchanged during a joint task: folded linen,
  // a memory orb or an ice crystal travels towards the companion's hand.
  const token = new THREE.Mesh(new THREE.OctahedronGeometry(.14, 1),
    new THREE.MeshStandardMaterial({ color: '#ffe6b6', emissive: '#ffd18b', emissiveIntensity: .8 }));
  root.add(token);
  // During Harry's practice throw the ball actually travels towards a hoop.
  // This effect is visual only: it cannot score or change the Quidditch record.
  const practiceBall = new THREE.Mesh(
    new THREE.SphereGeometry(.18, 14, 10),
    new THREE.MeshStandardMaterial({color:'#bf7845',roughness:.58,metalness:.06})
  );
  practiceBall.visible = false;
  root.add(practiceBall);
  const kart = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(.95, .24, 1.35),
    new THREE.MeshStandardMaterial({ color: '#ee8db9', roughness: .4 }));
  kart.add(base);
  const wheels = [];
  for (const x of [-.5, .5]) for (const z of [-.4, .4]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .14, 12),
      new THREE.MeshStandardMaterial({ color: '#343243', roughness: .88 }));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, -.04, z);
    kart.add(wheel);
    wheels.push(wheel);
  }
  root.add(kart);
  root.visible = false;
  return { root, ring, sparks, broom, kart, wheels, token, practiceBall };
}

export function createHeroActionDirector({ stations, platforms, hoops }) {
  const visual = new WeakMap();
  let lastRoom = null;
  let location = null;
  let lastType = null;
  let lastStage = -1;
  let elapsed = 0;
  let pulseSeconds = 0;
  let holdSeconds = 0;
  let freeze = null;
  let demo = null;

  function clear(room = lastRoom) {
    if (room?.group?.userData?.heroScene?.source === SOURCE) {
      delete room.group.userData.heroScene;
    }
    const effect = room && visual.get(room);
    if (effect) effect.root.visible = false;
  }

  function reset() {
    clear();
    lastRoom = null;
    location = null;
    lastType = null;
    lastStage = -1;
    elapsed = 0;
    pulseSeconds = 0;
    holdSeconds = 0;
    freeze = null;
    demo = null;
  }

  function startDemonstration(ctx, type) {
    const person = partnerFor(type);
    if (!person || !ctx?.room?.group || ctx.world !== person.world || ctx.area !== person.area) return false;
    const script = buildDemonstration(type, { stations, platforms, hoops, player: ctx.player });
    if (!script) return false;
    reset();
    demo = { script, seconds: 0, room: ctx.room };
    return true;
  }

  function cancelDemonstration() {
    if (!demo) return false;
    reset();
    return true;
  }

  function completed() {
    if (lastRoom && lastType) {
      holdSeconds = 2.0;
      pulseSeconds = 1.8;
    }
  }

  function stationDone() {
    if (!lastType) return;
    pulseSeconds = 1.1;
    freeze = location ? { ...location, remaining: .7 } : null;
  }

  function update(ctx, challenge, dt) {
    const room = ctx?.room;
    if (challenge && demo) cancelDemonstration();
    if (demo) {
      const person = partnerFor(demo.script.type);
      if (room !== demo.room || ctx?.world !== person?.world || ctx?.area !== person.area) {
        reset();
        return null;
      }
      demo.seconds += Math.max(0, Math.min(.05, dt || 0));
      const frame = sampleDemonstration(demo.script, demo.seconds);
      if (frame.finished) {
        const finishedType = demo.script.type;
        reset();
        return { demonstrationFinished: finishedType };
      }
    }
    const demoType = demo?.script.type;
    const data = challenge ? partnerFor(challenge.type) : demoType ? partnerFor(demoType) : partnerFor(lastType);
    const active = Boolean(data && room?.group && ctx?.world === data.world && ctx?.area === data.area &&
      (challenge || demo));
    const holding = Boolean(!challenge && !demo && holdSeconds > 0 && room === lastRoom);
    if (!active && !holding) { reset(); return null; }

    if (room !== lastRoom || (active && (challenge?.type ?? demoType) !== lastType)) {
      clear();
      location = null;
      elapsed = 0;
      lastStage = -1;
    }
    lastRoom = room;
    if (active) lastType = challenge?.type ?? demoType;
    const spec = partnerFor(lastType);
    if (!spec) { reset(); return null; }

    const amount = Math.max(0, Math.min(.05, dt || 0));
    elapsed += amount;
    pulseSeconds = Math.max(0, pulseSeconds - amount);
    if (holding) holdSeconds = Math.max(0, holdSeconds - amount);
    if (freeze) {
      freeze.remaining -= amount;
      if (freeze.remaining <= 0) freeze = null;
    }

    const demoFrame = demo ? sampleDemonstration(demo.script, demo.seconds) : null;
    let target = demoFrame ?? (active ? partnerTarget(lastType, challenge.stage, {
      stations, platforms, hoops, player: ctx.player
    }) : location);
    if (freeze && active && !demo) target = freeze;
    if (!target) { reset(); return null; }
    if (active) lastStage = challenge?.stage ?? 0;
    if (!location) location = { x: target.x, z: target.z, y: target.y };

    const dx = target.x - location.x;
    const dz = target.z - location.z;
    const length = Math.hypot(dx, dz);
    const velocity = lastType === 'quidditch' ? 5.2 : lastType === 'kart' ? 4.3 : 3.3;
    const step = Math.min(length, velocity * amount);
    if (length > 0.0001) {
      location.x += dx / length * step;
      location.z += dz / length * step;
    }
    location.y = demoFrame ? target.y : THREE.MathUtils.damp(location.y, target.y, 7, amount);
    const moving = length > .15;
    const player = ctx.player?.pos;
    const yaw = demoFrame ? demoFrame.yaw : moving ? Math.atan2(dx, dz) : player
      ? Math.atan2(player.x - location.x, player.z - location.z) : 0;
    const action = demoFrame ? demoFrame.action : holding ? 'greet' : pulseSeconds > .25 ? (lastType === 'icePuzzle' ? 'ice' : 'reach') :
      moving && !['quidditch','kart'].includes(lastType) ? 'walk' : target.action;
    const scene = {
      source: SOURCE, id: spec.id, x: location.x, y: location.y,
      z: location.z, yaw, action,
      activity: demoFrame ? demoFrame.activity : holding ? '플레이어와 활동을 마치고 기뻐하는 중' : spec.label,
      stride: elapsed * velocity,
    };
    room.group.userData.heroScene = scene;

    let effect = visual.get(room);
    if (!effect) { effect = makeEffect(room); visual.set(room, effect); }
    effect.root.visible = true;
    effect.root.position.set(location.x, location.y + 1.12, location.z);
    effect.root.rotation.y = yaw;
    effect.ring.rotation.z = elapsed * .9;
    effect.ring.material.opacity = demoFrame ? .76 : pulseSeconds > 0 ? .86 : .40;
    const tint = { wizard:'#deb8ff',spirit:'#f4cd9c',emotion:'#fff0a7',
      mario:'#fbd27d',frozen:'#b5f5ff' }[spec.world];
    effect.ring.material.color.set(tint);
    effect.sparks.forEach((spark, i) => {
      const angle = i * Math.PI / 4 + elapsed * (pulseSeconds ? 3 : .7);
      const radius = pulseSeconds ? .68 : .44;
      spark.position.set(Math.sin(angle) * radius,
        Math.sin(elapsed * 3.3 + i) * .22, Math.cos(angle) * radius);
      spark.scale.setScalar(pulseSeconds ? 1.35 : .65);
      spark.material.color.set(tint);
    });
    effect.token.visible = (pulseSeconds > 0 || demoFrame?.progress > .45) &&
      ['chores','memoryPuzzle','icePuzzle','quidditch'].includes(lastType);
    if (effect.token.visible) {
      const u = demoFrame ? demoFrame.progress : 1 - Math.min(1, pulseSeconds / 1.1);
      effect.token.position.set(.24 - u * .21, -.52 + Math.sin(u * Math.PI) * .38, .60 - u * .47);
      effect.token.rotation.y = elapsed * 5;
      effect.token.material.color.set(lastType === 'chores' ? '#fff0dc' : tint);
      effect.token.material.emissive.set(tint);
    }
    const practice = demoFrame?.progress ?? 0;
    effect.practiceBall.visible = Boolean(demoFrame && lastType === 'quidditch' && practice > .72);
    if (effect.practiceBall.visible && hoops[0]) {
      const t = Math.min(1, (practice - .72) / .28);
      const dx = hoops[0].x - location.x, dz = hoops[0].z - location.z;
      const destX = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const destZ = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      effect.practiceBall.position.set(
        THREE.MathUtils.lerp(.23, destX, t),
        THREE.MathUtils.lerp(-.25, hoops[0].y - location.y - 1.12, t) + .30 * Math.sin(t*Math.PI),
        THREE.MathUtils.lerp(.45, destZ, t)
      );
      effect.practiceBall.rotation.y += amount * 7;
    }
    effect.broom.visible = lastType === 'quidditch';
    effect.broom.position.y = -.55;
    effect.kart.visible = lastType === 'kart';
    effect.kart.position.y = -1.62;
    effect.wheels.forEach(wheel => { wheel.rotation.x += amount * 10; });
    if (holding && holdSeconds <= 0) reset();
    return scene;
  }

  return { update, reset, completed, stationDone, startDemonstration, cancelDemonstration,
    get demonstrating() { return demo !== null; },
    get demonstration() { return demo ? { ...demo.script, seconds: demo.seconds } : null; },
    get active() { return lastType !== null || demo !== null; } };
}
