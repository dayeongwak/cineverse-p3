
import * as THREE from 'three';
import { createPortalTravel as createOriginalPortalTravel } from './portal-travel-core.js';
import { createBroomFlight } from './worlds/broom-flight.js';
import { createInterworldGameplay } from './worlds/interworld-gameplay.js';
import { hogwartsLayout } from './worlds/layout-hogwarts.js';
import { spiritedLayout } from './worlds/layout-spirited.js';
import { emotionLayout } from './worlds/layout-emotion.js';
import { marioLayout } from './worlds/layout-mario.js';
import { frozenLayout } from './worlds/layout-frozen.js';

// 기존 포털의 모든 이동·지도·미션 기능은 core에서 그대로 실행.
// 여기서는 공통 이동, 물리 충돌, 영화관 복귀 연출만 확장한다.
const FILMS = {
  wizard: hogwartsLayout,
  spirit: spiritedLayout,
  emotion: emotionLayout,
  mario: marioLayout,
  frozen: frozenLayout,
};

const clamp = THREE.MathUtils.clamp;
const SAVE_KEY = 'movie-worlds-progress-v1';
const MOVEMENT_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'Space', 'KeyQ', 'KeyM',
]);

function readSharedState() {
  try {
    return JSON.parse(
      globalThis.localStorage?.getItem(SAVE_KEY) ?? 'null'
    ) ?? {};
  } catch {
    return {};
  }
}

function makeExitOverlay() {
  const node = document.createElement('div');
  node.className = 'interworld-return-transition';
  node.hidden = true;

  node.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 55;
    pointer-events: none;
    opacity: 0;
    display: grid;
    place-items: center;
    color: #fff1db;
    text-align: center;
    font: 700 18px/1.5 system-ui;
    background: radial-gradient(
      circle at 50% 45%,
      #76589e 0%,
      #3e305c 20%,
      #15182c 58%,
      #050916 100%
    );
  `;

  node.textContent = '🎬 영화관으로 돌아가는 중…';
  node.style.display = 'none';
  document.body.append(node);
  return node;
}

function makeRewardToast() {
  const node = document.createElement('div');

  node.style.cssText = `
    position: fixed;
    top: 67px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 58;
    pointer-events: none;
    border: 1px solid #f5d8a3;
    background: #29243ce8;
    color: #fff2d7;
    border-radius: 999px;
    padding: 9px 15px;
    opacity: 0;
    font: 700 13px system-ui;
    text-align: center;
    transition: opacity .2s;
  `;

  document.body.append(node);
  return node;
}

export function createPortalTravel(options) {
  const core = createOriginalPortalTravel(options);
  const { scene, player, avatar } = options;

  const broom = createBroomFlight(player);
  const overlay = makeExitOverlay();
  const rewardToast = makeRewardToast();

  let saved = readSharedState();
  let toastTimer = 0;
  let previousClock = 0;
  let entryClock = -1;
  let leaving = null;

  const actorModels = new WeakMap();

  function notify(message) {
    rewardToast.textContent = message;
    rewardToast.style.opacity = '1';
    toastTimer = 3;
  }

  const gameplay = createInterworldGameplay({
    player,
    avatar,
    broom,

    progress: {
      get state() {
        return readSharedState();
      },
    },

    notify,
  });

  function actualRoom() {
    if (!core.inWorld) {
      return null;
    }

    const { world, area } = core.petContext;
    const data = FILMS[world]?.byId[area];

    const group = scene
      .getObjectByName(`World-${world}`)
      ?.getObjectByName(`Location-${area}`);

    if (!data || !group) {
      return null;
    }

    const actors = [];

    for (const model of group.children) {
      if (!model.name.startsWith('NPC-')) {
        continue;
      }

      if (!actorModels.has(model)) {
        const id = model.name.slice(4);

        const height = /bowser|kong|hagrid|troll/i.test(id)
          ? 2.5
          : /toad|olaf|sadness/i.test(id)
            ? 1.4
            : 1.75;

        actorModels.set(model, {
          model,
          id,
          height,
        });
      }

      actors.push(actorModels.get(model));
    }

    return {
      area: data,
      colliders: player.colliders,
      cast: { actors },
    };
  }

  function context() {
    const pet = core.petContext;
    const data = FILMS[pet.world]?.byId[pet.area];

    const floor = data?.floors?.findIndex(
      y => Math.abs(y - core.floorHeight) < .1
    ) ?? 0;

    return {
      room: actualRoom(),
      world: core.inWorld ? pet.world : null,
      floor: Math.max(0, floor),
      locked: core.controlsLocked || Boolean(leaving),
    };
  }

  function syncRewardToast(dt) {
    const next = readSharedState();

    const earnedXP = Math.max(
      0,
      (next.xp ?? 0) - (saved.xp ?? 0)
    );

    const earnedCoins = Math.max(
      0,
      (next.coins ?? 0) - (saved.coins ?? 0)
    );

    if (earnedXP || earnedCoins) {
      rewardToast.textContent =
        `✨ 미션 보상 +${earnedXP}XP · +${earnedCoins}코인`;

      rewardToast.style.opacity = '1';
      toastTimer = 3.2;
    }

    saved = next;
    toastTimer = Math.max(0, toastTimer - dt);

    if (toastTimer <= 0) {
      rewardToast.style.opacity = '0';
    }
  }

  function updateReturn(dt) {
    if (!leaving) {
      return false;
    }

    leaving.elapsed += dt;

    const t = clamp(
      leaving.elapsed / leaving.duration,
      0,
      1
    );

    const darken = THREE.MathUtils.smoothstep(t, .07, .57);
    const reveal = THREE.MathUtils.smoothstep(t, .66, 1);

    overlay.hidden = false;
    overlay.style.display = 'grid';

    overlay.style.opacity = String(
      darken * (1 - reveal)
    );

    if (!leaving.switched) {
      const twist = THREE.MathUtils.smoothstep(
        t,
        .08,
        .58
      );

      player.obj.rotation.y =
        leaving.yaw + twist * Math.PI * 1.17;

      player.obj.scale
        .copy(leaving.scale)
        .multiplyScalar(1 - .54 * twist);

      player.pos.x =
        leaving.from.x +
        .20 * Math.sin(t * Math.PI * 2) * twist;

      player.pos.z =
        leaving.from.z - .24 * twist;
    }

    let changed = false;

    if (t >= .59 && !leaving.switched) {
      leaving.switched = true;

      player.obj.scale.copy(leaving.scale);
      broom.stop();

      changed = core.returnToCinema();
      gameplay.restore();
    }

    if (t >= 1) {
      leaving = null;
      overlay.hidden = true;
      overlay.style.display = 'none';
      overlay.style.opacity = '0';
    }

    return changed;
  }

  // 기존 객체의 모든 메서드와 getter를 상속하고
  // 확장할 동작만 새로 정의한다.
  const enhanced = Object.create(core);

  Object.defineProperties(enhanced, {
    controlsLocked: {
      get() {
        return Boolean(
          leaving ||
          broom.active ||
          gameplay.controlsLocked ||
          core.controlsLocked
        );
      },
    },

    petContext: {
      get() {
        const original = core.petContext;

        const portal = leaving
          ? {
            kind: 'exit',
            progress: clamp(
              leaving.elapsed / leaving.duration,
              0,
              1
            ),
          }
          : entryClock >= 0
            ? {
              kind: 'enter',
              progress: clamp(
                entryClock / 1.45,
                0,
                1
              ),
            }
            : null;

        return portal
          ? { ...original, hidden: false, portal }
          : original;
      },
    },
  });

  enhanced.interact = function interact() {
    if (leaving) {
      return false;
    }

    // 기존 interact()는 소용돌이 시작에 성공해도 false를 반환한다.
    // 반환값 대신 실제 포털 상태를 비교한다.
    const wasEntering = !core.inWorld && core.petContext.hidden;
    const result = core.interact();

    if (
      !wasEntering &&
      !core.inWorld &&
      core.petContext.hidden
    ) {
      entryClock = 0;
    }

    return result;
  };

  enhanced.handleKey = function handleKey(event) {
    if (leaving) return true;

    // 기존 호그와트 전용 KeyB보다 공통 상점의 구매 여부를 먼저 검사
    if (event.code === 'KeyB' && core.inWorld) {
      if (!event.repeat) {
        const owned = readSharedState().shopOwned?.includes('broom');

        if (!owned) {
          notify('🧹 먼저 가방 · 상점에서 마법 빗자루를 구매해 줘.');
        } else if (core.controlsLocked) {
          notify('다른 활동이나 이동이 끝난 후 빗자루를 사용할 수 있어.');
        } else {
          gameplay.key(event, context());
        }
      }

      return true;
    }

    if (broom.active) {
      if (
        (event.code === 'KeyE' || event.code === 'Escape') &&
        !event.repeat
      ) {
        broom.land();
        return true;
      }

      // 이동 키는 main.js의 누르고 있는 키 집합에 전달한다.
      // 빗자루 탑승 중 일반 걷기는 이미 잠금 상태다.
      return !MOVEMENT_KEYS.has(event.code);
    }

    // 앉기·눕기는 이동이 잠겨 있어도 다시 해제할 수 있어야 한다.
    if (
      (event.code === 'KeyZ' || event.code === 'KeyX') &&
      gameplay.key(event, context())
    ) {
      return true;
    }

    // 대화, 미니게임, 지도, 카트 등 기존 게임 입력이 우선
    if (core.handleKey(event)) return true;

    return gameplay.key(event, context());
  };

  enhanced.returnToCinema = function returnToCinema(
    immediate = true
  ) {
    // main.js의 오류 복구는 즉시 복귀해야 한다.
    // 일반 R 키는 아래 별도 키보드 처리에서 연출을 시작한다.
    if (leaving && immediate) {
      leaving = null;
      overlay.hidden = true;
      overlay.style.display = 'none';
      overlay.style.opacity = '0';
    } else if (leaving) {
      return true;
    }

    if (!core.inWorld || immediate) {
      entryClock = -1;
      broom.stop();
      gameplay.restore();

      return core.returnToCinema();
    }

    gameplay.restore();
    broom.stop();

    leaving = {
      elapsed: 0,
      duration: 1.45,
      switched: false,
      from: player.pos.clone(),
      scale: player.obj.scale.clone(),
      yaw: player.obj.rotation.y,
    };

    overlay.hidden = false;
    overlay.style.display = 'grid';
    overlay.style.opacity = '0';

    return true;
  };

  enhanced.update = function update(time, keys) {
    const dt = clamp(time - previousClock, 0, .05);
    previousClock = time;

    if (entryClock >= 0) {
      entryClock += dt;

      if (entryClock > 2.05) {
        entryClock = -1;
      }
    }

    if (leaving) {
      const changed = updateReturn(dt);
      syncRewardToast(dt);
      return changed;
    }

    const portalWasEntering = !core.inWorld && core.petContext.hidden;

    let changed = core.update(time, keys);

    // E 키 이외의 경로에서 소용돌이가 시작되는 경우도 감지
    if (
      !portalWasEntering &&
      !core.inWorld &&
      core.petContext.hidden
    ) {
      entryClock = 0;
    }

    if (broom.active) {
      if (broom.update(dt, keys)) {
        gameplay.restore();
      }

      changed = changed || false;
    }

    gameplay.update(dt, context());
    syncRewardToast(dt);

    return changed;
  };

  enhanced.poseCamera = function poseCamera(camera) {
    core.poseCamera(camera);

    if (broom.active) {
      broom.camera(camera);
    }
  };

  // 기존 main.js는 R을 누른 즉시 카메라를 초기화한다.
  // R 키를 먼저 처리하고 연출이 끝난 뒤에만 카메라를 갱신하게 한다.
  const captureReturnKey = event => {
    if (
      event.code !== 'KeyR' ||
      event.repeat ||
      !core.inWorld
    ) return;

    if (
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    ) return;

    if (
      document.body.classList.contains('movie-photo-active')
    ) return;

    const tag = event.target?.tagName;

    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      event.target?.isContentEditable
    ) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    // 기존 main.js의 blur 핸들러가 이동 키를 모두 해제한다.
    globalThis.dispatchEvent?.(new Event('blur'));

    enhanced.returnToCinema(false);
  };

  globalThis.addEventListener?.(
    'keydown',
    captureReturnKey,
    true
  );

  return enhanced;
}
