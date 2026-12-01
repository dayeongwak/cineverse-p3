import * as THREE from 'three';
import { poseCastActor } from './people.js';

// Optional, low-cost living-world vignettes for *background* NPCs only.
// Social scenes never move NPC positions, grant items, initiate dialogue,
// or override protagonists' schedules and guided-story actions.
const SAFE_ACTIONS = new Set(['look', 'greet', 'book', 'eat', 'trade']);
const ACTIVE_ACTIONS = new Set([...SAFE_ACTIONS, 'offer', 'talk', 'nod']);
const TOPICS = {
  wizard: {
    chat: ['오늘 수업은 어땠어?', '도서관에서 보자!'],
    exchange: ['이 책, 잠깐 빌려줄게.', '고마워! 잘 읽을게.'],
  },
  mario: {
    chat: ['오늘 광장에 사람들이 많네!', '맞아, 즐거운 하루야!'],
    exchange: ['이거 받아!', '고마워!'],
  },
  frozen: {
    chat: ['오늘은 눈이 참 예쁘네.', '따뜻하게 입어야겠어.'],
    exchange: ['이 물건 좀 맡아 줄래?', '물론이지!'],
  },
};
const DEFAULT_TOPIC = {
  chat: ['안녕! 오늘은 어때?', '좋은 하루야!'],
  exchange: ['이거 부탁할게.', '고마워!'],
};
const HOLD_SECONDS = 4.1;
const INITIAL_DELAY = 5.5;
const RANGE = 15.5;
const posA = new THREE.Vector3();
const posB = new THREE.Vector3();

export const socialBeat = (elapsed, type) => {
  if (elapsed < 0 || elapsed >= HOLD_SECONDS) return null;
  if (elapsed < .8) return { a: 'greet', b: 'greet', label: 0, gift: false };
  if (type === 'exchange') {
    if (elapsed < 3.15) return { a: 'offer', b: 'offer', label: elapsed < 2 ? 0 : 1, gift: true };
    return { a: 'greet', b: 'greet', label: 1, gift: false };
  }
  return { a: 'talk', b: elapsed < 2.3 ? 'nod' : 'talk', label: elapsed < 2.3 ? 0 : 1, gift: false };
};

const isBackground = (actor, prefix, active = false) =>
  typeof actor?.id === 'string' && actor.id.startsWith(prefix) &&
  actor?.model?.visible !== false && actor.model?.parent && !actor.followingPlayer &&
  actor.wait > .65 && (active ? ACTIVE_ACTIONS : SAFE_ACTIONS).has(actor.action);

/** Select the two nearest eligible stationary crowd actors, preferring pairs in player view. */
export function chooseSocialPair(actors, world, area, player) {
  if (!player) return null;
  const prefix = `${world}-${area}-`;
  const nearby = actors.filter(a => isBackground(a, prefix)).filter(a =>
    Math.hypot(a.model.position.x - player.x, a.model.position.z - player.z) < RANGE
  );
  let chosen = null;
  let score = Infinity;
  for (let i = 0; i < nearby.length; i++) {
    for (let j = i + 1; j < nearby.length; j++) {
      const a = nearby[i], b = nearby[j];
      const d = Math.hypot(a.model.position.x - b.model.position.x,
        a.model.position.z - b.model.position.z);
      if (d < 1.25 || d > 3.85) continue;
      const midX = (a.model.position.x + b.model.position.x) / 2;
      const midZ = (a.model.position.z + b.model.position.z) / 2;
      const candidateScore = Math.hypot(midX - player.x, midZ - player.z) + d * .15;
      if (candidateScore < score) {
        chosen = { a, b, type: d <= 2.25 ? 'exchange' : 'chat', distance: d };
        score = candidateScore;
      }
    }
  }
  return chosen;
}

function makeSharedProp(world) {
  const gift = new THREE.Group();
  gift.name = 'NPC shared parcel';
  const owned = [];
  const box = (color, size, position, luminous = false) => {
    const geometry = new THREE.BoxGeometry(...size);
    const material = new THREE.MeshStandardMaterial({
      color, metalness: .04, roughness: .63,
      emissive: luminous ? new THREE.Color(color) : new THREE.Color(0x000000),
      emissiveIntensity: luminous ? .16 : 0,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = false;
    gift.add(mesh);
    owned.push(mesh);
  };
  if (world === 'wizard') {
    box('#5b456d', [.21,.07,.16], [0,0,0]);
    box('#f3dfb4', [.178,.055,.146], [.013,.012,0]);
    box('#dcb56d', [.025,.077,.167], [-.085,.007,0]);
  } else {
    box(world === 'frozen' ? '#b78d68' : '#f2bd63', [.18,.18,.17], [0,0,0]);
    box(world === 'frozen' ? '#e9f2f8' : '#fbe8a4', [.035,.19,.18], [0,.01,0], true);
    box(world === 'frozen' ? '#e9f2f8' : '#fbe8a4', [.19,.03,.18], [0,.01,0], true);
  }
  gift.visible = false;
  return {
    gift,
    dispose() {
      for (const mesh of owned) {
        mesh.geometry.dispose(); mesh.material.dispose();
      }
      gift.removeFromParent();
    },
  };
}

function makeSpeechSprite(root) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true,
    depthWrite: false, opacity: .95 });
  const sprite = new THREE.Sprite(material);
  sprite.name = 'NPC quiet conversation caption';
  sprite.scale.set(2.35, .59, 1);
  sprite.visible = false;
  root.add(sprite);
  function text(line) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(24, 30, 43, .82)';
    ctx.beginPath(); ctx.roundRect(10, 9, 492, 96, 28); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,239,208,.65)'; ctx.stroke();
    ctx.font = 'bold 35px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3e4';
    ctx.fillText(line, 256, 58, 470);
    texture.needsUpdate = true;
  }
  return { sprite, text, dispose() { texture.dispose(); material.dispose(); sprite.removeFromParent(); } };
}

export function createNpcSocialLife(room, world) {
  const root = room.group;
  const prop = makeSharedProp(world);
  const gift = prop.gift;
  root.add(gift);
  let speech = null;
  let active = null;
  let nextAt = null;
  let lastLabel = -1;
  let lastTime = null;
  let count = 0;

  function reset() {
    active = null;
    gift.visible = false;
    if (speech) speech.sprite.visible = false;
    lastLabel = -1;
  }

  function update(dt, time, player, { busy = false, enabled = true } = {}) {
    // No new vignette while story, a conversation, a vehicle or a portal is active.
    if (!enabled || busy || !player || !Number.isFinite(time)) {
      reset();
      return;
    }
    if (lastTime !== null && time < lastTime) {
      reset();
      nextAt = time + INITIAL_DELAY;
    }
    lastTime = time;
    nextAt ??= time + INITIAL_DELAY;
    if (active) {
      const { a, b, start, type } = active;
      const elapsed = time - start;
      const beat = socialBeat(elapsed, type);
      if (!beat || !isBackground(a, `${world}-${room.area.id}-`, true) ||
          !isBackground(b, `${world}-${room.area.id}-`, true) ||
          !a.model.parent || !b.model.parent ||
          Math.hypot(a.model.position.x - b.model.position.x,
            a.model.position.z - b.model.position.z) > 4.2) {
        reset();
        nextAt = time + 12 + (count % 3) * 3;
        return;
      }
      const ax = a.model.position.x, az = a.model.position.z;
      const bx = b.model.position.x, bz = b.model.position.z;
      poseCastActor(a, Math.min(.08, Math.max(0, dt)), time,
        beat.a, Math.atan2(bx - ax, bz - az));
      poseCastActor(b, Math.min(.08, Math.max(0, dt)), time + .4,
        beat.b, Math.atan2(ax - bx, az - bz));
      const topic = (TOPICS[world] ?? DEFAULT_TOPIC)[type];
      if (speech) {
        speech.sprite.visible = true;
        speech.sprite.position.set((ax + bx) / 2, Math.max(a.height, b.height) + .45, (az + bz) / 2);
        if (beat.label !== lastLabel) {
          lastLabel = beat.label;
          speech.text(topic[beat.label]);
        }
      }
      gift.visible = beat.gift;
      if (beat.gift) {
        if (a.handSocket && b.handSocket) {
          a.handSocket.getWorldPosition(posA);
          b.handSocket.getWorldPosition(posB);
          root.worldToLocal(posA); root.worldToLocal(posB);
        } else {
          posA.set(ax, a.height * .56, az);
          posB.set(bx, b.height * .56, bz);
        }
        const t = THREE.MathUtils.smoothstep(elapsed, 1.0, 3.05);
        gift.position.lerpVectors(posA, posB, t);
        gift.position.y += .10 * Math.sin(Math.PI * t);
        gift.rotation.y += dt * 1.7;
      }
      return;
    }
    if (time < nextAt) return;
    const pair = chooseSocialPair(room.cast.actors ?? [], world, room.area.id, player);
    if (!pair) {
      nextAt = time + 2.5;
      return;
    }
    pair.a.wait = Math.max(pair.a.wait, HOLD_SECONDS + 1);
    pair.b.wait = Math.max(pair.b.wait, HOLD_SECONDS + 1);
    active = { ...pair, start: time };
    speech ??= makeSpeechSprite(root);
    count++;
    // On the next frame both base poses will be refreshed normally before the vignette.
    nextAt = time + HOLD_SECONDS + 13;
  }

  return {
    update, reset,
    get current() { return active; },
    dispose() {
      reset();
      prop.dispose(); speech?.dispose();
    },
  };
}
