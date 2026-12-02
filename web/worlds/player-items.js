import * as THREE from 'three';
import { pushOut } from '../physics.js';
import { ITEMS, itemModel } from './item-models.js';
import { connectGiftInventory } from './npc-gifts.js';
import { canStoreItem, bagCapacity, bagUsed } from './game-progression.js';

const { smoothstep, clamp } = THREE.MathUtils;

export function createPlayerItems(player, avatar, progress, notify) {
  const items = new Map();
  const { state } = progress;

  let context = null;
  let action = null;
  let flight = null;
  let giftReaction = 0;

  const panel = document.createElement('div');
  panel.className = 'held-item-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', '손에 든 소품');

  const text = document.createElement('span');

  const useButton = document.createElement('button');
  useButton.type = 'button';
  useButton.addEventListener('click', use);

  const dropButton = document.createElement('button');
  dropButton.type = 'button';
  dropButton.textContent = '내려놓기 G';
  dropButton.addEventListener('click', drop);

  const bagList = document.createElement('div');
  bagList.className = 'held-bag-items';
  bagList.style.cssText =
    'width:100%;display:grid;gap:5px;margin-top:4px';

  panel.append(
    text,
    useButton,
    dropButton,
    bagList
  );

  document.body.append(panel);

  function visibleInventory() {
    const inHand = held();

    const bag = contextItems().filter(
      item => saved(item)?.place === 'bag'
    );

    text.textContent = inHand
      ? '손에 든 소품 · ' + inHand.spec.name
      : '손이 비어 있어';

    useButton.hidden = dropButton.hidden = !inHand;

    if (inHand) {
      useButton.textContent = inHand.spec.verb + ' F';
    }

    const buttons = bag.map(item => {
      const button = document.createElement('button');

      button.type = 'button';
      button.textContent =
        '가방에서 꺼내기 · ' + item.spec.name;

      button.addEventListener(
        'click',
        () => equipBagItem(item.spec.id)
      );

      return button;
    });

    bagList.replaceChildren(...buttons);
  }

  function contextItems() {
    return [...items.values()].filter(item =>
      item.spec.world === context?.world ||
      (item.spec.portable && ['held', 'bag'].includes(saved(item)?.place))
    );
  }

  function saved(item) {
    return state.items[item.spec.id];
  }

  function held() {
    return contextItems().find(
      item => saved(item)?.place === 'held'
    );
  }

  function atHome(spec) {
    return {
      place: 'ground',
      area: spec.area,
      x: spec.x,
      y: spec.y,
      z: spec.z,
    };
  }

  function reattach() {
    for (const { root } of items.values()) {
      root.removeFromParent();
    }

    if (!avatar || !context) return;

    const itemInHand = held();
    avatar.hold(Boolean(itemInHand));

    for (const item of contextItems()) {
      const record = saved(item) ??
        (item.spec.gift ? null : atHome(item.spec));

      if (!record) continue;

      if (item === itemInHand) {
        avatar.hand.add(item.root);

        const scale = avatar.hand.getWorldScale(
          new THREE.Vector3()
        );

        item.root.scale.set(
          .94 / scale.x,
          .94 / scale.y,
          .94 / scale.z
        );

        item.root.position.set(
          0,
          .015 / scale.y,
          .105 / scale.z
        );

        item.root.rotation.set(.16, 0, 0);

      } else if (
        record.place === 'ground' &&
        record.area === context.area
      ) {
        context.group.add(item.root);

        item.root.position.set(
          record.x,
          record.y,
          record.z
        );

        item.root.scale.setScalar(1);
        item.root.rotation.set(0, 0, 0);
      }
    }

    visibleInventory();
  }

  function enter(next) {
    if (!avatar) return;

    cancel();
    context = next;

    for (const spec of ITEMS) {
      if (
        (spec.world === context.world || spec.portable) &&
        !items.has(spec.id)
      ) {
        items.set(spec.id, {
          spec,
          ...itemModel(spec),
        });
      }
    }

    reattach();
  }

  // NPC 선물은 해당 영화 세계에서 받는다.
  function canReceiveGift(id) {
    const spec = ITEMS.find(
      item => item.id === id && item.gift
    );

    return Boolean(
      spec &&
      context?.world === spec.world &&
      !state.items[id] &&
      !action
    );
  }

  function receiveGift(id) {
    if (!canReceiveGift(id)) {
      return {
        ok: false,
        message: '지금은 이 물건을 받을 수 없어.',
      };
    }

    const spec = ITEMS.find(
      item => item.id === id
    );

    if (!canStoreItem(state)) {
      return {
        ok: false,
        message: `가방이 가득 찼어 (${bagUsed(state)}/${bagCapacity(state)}칸). 더 큰 가방으로 바꾸거나 소품을 사용해 줘.`
      };
    }

    const cost = spec.costCoins ?? 0;

    const available =
      (state.marioCoins?.length ?? 0) -
      (state.marioSpent ?? 0);

    if (cost > available) {
      return {
        ok: false,
        message:
          `별 코인이 ${cost}개 필요해. 지금 사용 가능한 코인은 ${Math.max(0, available)}개야.`,
      };
    }

    if (!items.has(id)) {
      items.set(id, {
        spec,
        ...itemModel(spec),
      });
    }

    const place = held()
      ? 'bag'
      : 'held';

    state.items[id] = { place };

    if (cost) {
      state.marioSpent =
        (state.marioSpent ?? 0) + cost;
    }

    progress.save();
    reattach();

    giftReaction = .85;
    avatar.action('reach');

    const message = place === 'held'
      ? '손에 들었어. F 사용 · G 내려놓기'
      : '가방에 보관했어. I를 눌러 꺼낼 수 있어.';

    notify(
      spec.name + '을(를) 받았어. ' + message
    );

    return {
      ok: true,
      message,
    };
  }

  connectGiftInventory({
    canReceive: canReceiveGift,
    receive: receiveGift,
  });

  function equipBagItem(id) {
    if (
      action ||
      flight ||
      !context
    ) {
      return false;
    }

    const item = items.get(id);

    if (
      !item ||
      (item.spec.world !== context.world && !item.spec.portable) ||
      saved(item)?.place !== 'bag'
    ) {
      return false;
    }

    const inHand = held();

    if (inHand) {
      state.items[inHand.spec.id] = {
        place: 'bag',
      };
    }

    state.items[id] = {
      place: 'held',
    };

    progress.save();
    reattach();

    notify(
      item.spec.name + '을(를) 손에 들었어.'
    );

    return true;
  }

  // 새 인벤토리에서 선택한 소품을 기존 3D 소품과 연결
  globalThis.addEventListener?.(
    'movie-worlds-equip-souvenir',
    event => {
      const id = event.detail?.id;

      const ok =
        typeof id === 'string' &&
        equipBagItem(id);

      globalThis.dispatchEvent?.(
        new CustomEvent(
          'movie-worlds-inventory-result',
          {
            detail: {
              ok,
              message: ok
                ? '아이템을 손에 들었어. 게임으로 돌아가 F키로 사용해.'
                : '현재 세계에서 사용할 수 없거나 이미 손에 들고 있는 아이템이야.',
            },
          }
        )
      );
    }
  );

  // Inventory's Use button requests the exact same F-key action.
  globalThis.addEventListener?.('movie-worlds-use-souvenir', event => {
    const id = event.detail?.id;
    const current = held();
    if (current?.spec.id === id && !action && !flight) {
      if (!use()) notify('지금은 아이템을 사용할 수 없어.');
    }
  });

  function closest() {
    if (!context || held()) return null;

    let nearest = null;
    let best = 1.62;

    for (const item of contextItems()) {
      if (
        item.root.parent !== context.group ||
        flight?.item === item
      ) {
        continue;
      }

      const { x, y, z } = item.root.position;

      const gap = Math.hypot(
        x - player.pos.x,
        z - player.pos.z
      );

      if (
        gap < best &&
        Math.abs(y - player.pos.y) < 1.40
      ) {
        nearest = item;
        best = gap;
      }
    }

    return nearest
      ? {
        label:
          'E · ' + nearest.spec.name + ' 집기',
        distance: best,
        run: () => start('pick', nearest, .76),
      }
      : null;
  }

  function start(kind, item, duration) {
    if (!item || action) return false;
    if (kind === 'pick' && !canStoreItem(state)) {
      notify(`가방이 가득 찼어 (${bagUsed(state)}/${bagCapacity(state)}칸). 상점에서 더 큰 가방을 구매해 줘.`);
      return false;
    }

    action = {
      kind,
      item,
      duration,
      elapsed: 0,
      committed: false,
    };

    if (kind === 'pick') {
      const dx =
        item.root.position.x - player.pos.x;

      const dz =
        item.root.position.z - player.pos.z;

      if (Math.hypot(dx, dz) > .05) {
        player.obj.rotation.y = Math.atan2(
          dx,
          dz
        );
      }
    }

    player.lookAt = null;

    avatar.action(
      kind === 'use'
        ? item.spec.pose
        : 'reach'
    );

    return true;
  }

  function use() {
    return start(
      'use',
      held(),
      held()?.spec.time
    );
  }

  function drop() {
    return start(
      'drop',
      held(),
      .68
    );
  }

  function groundNear() {
    const yaw = player.obj.rotation.y;

    const point = new THREE.Vector3();
    const probe = new THREE.Vector3();

    for (
      const angle of [
        0,
        .78,
        -.78,
        1.65,
        -1.65,
        Math.PI,
      ]
    ) {
      point.copy(player.pos);

      point.x +=
        Math.sin(yaw + angle) * .73;

      point.z +=
        Math.cos(yaw + angle) * .73;

      pushOut(
        probe.copy(point),
        .18,
        player.colliders
      );

      const deck = context.deck?.();

      const inside = deck
        ? (
          point.x > deck.x[0] + .20 &&
          point.x < deck.x[1] - .20 &&
          point.z > deck.z[0] + .20 &&
          point.z < deck.z[1] - .20
        )
        : (
          Math.abs(point.x) <
          context.width * .5 - .34 &&
          Math.abs(point.z) <
          context.depth * .5 - .34
        );

      if (
        inside &&
        point.distanceToSquared(probe) < .008
      ) {
        return point;
      }
    }

    return null;
  }

  function groundRecord(point) {
    return {
      place: 'ground',
      area: context.area,
      x: point.x,
      y: point.y + .053,
      z: point.z,
    };
  }

  function launch(item) {
    const safe = groundNear();

    if (!safe) {
      notify('옆에 빈 공간을 찾아 던져.');
      return;
    }

    const release = avatar.hand.getWorldPosition(
      new THREE.Vector3()
    );

    const yaw = player.obj.rotation.y;

    state.items[item.spec.id] =
      groundRecord(safe);

    progress.save();
    reattach();

    item.root.position.copy(release);

    flight = {
      item,
      vy: 2.84,
      dx: Math.sin(yaw) * 4.85,
      dz: Math.cos(yaw) * 4.85,
      floor: safe.y + .053,
    };
  }

  function stepFlight(dt) {
    if (!flight) return;

    const { item, floor } = flight;
    const p = item.root.position;

    const previousX = p.x;
    const previousZ = p.z;

    flight.vy -= 9.8 * dt;

    p.x += flight.dx * dt;
    p.z += flight.dz * dt;
    p.y += flight.vy * dt;

    const check = p.clone();

    pushOut(
      check,
      .15,
      player.colliders
    );

    p.x = clamp(
      p.x,
      -context.width / 2 + .22,
      context.width / 2 - .22
    );

    p.z = clamp(
      p.z,
      -context.depth / 2 + .22,
      context.depth / 2 - .22
    );

    if (
      Math.hypot(
        p.x - check.x,
        p.z - check.z
      ) > .023
    ) {
      flight.dx = 0;
      flight.dz = 0;
      p.x = previousX;
      p.z = previousZ;
    }

    if (p.y <= floor) {
      p.y = floor;

      pushOut(
        check.copy(p),
        .15,
        player.colliders
      );

      if (
        p.distanceToSquared(check) < .008
      ) {
        state.items[item.spec.id] = {
          place: 'ground',
          area: context.area,
          x: p.x,
          y: p.y,
          z: p.z,
        };
      }

      progress.save();
      flight = null;
      reattach();
    }
  }

  function resetMotion(item) {
    if (item.cover) {
      item.cover.rotation.z = 0;
    }

    if (item.splash) {
      item.splash.visible = false;
    }

    if (item.sparks) {
      item.sparks.visible = false;
    }

    if (item.core) {
      item.core.material.emissiveIntensity = .54;
    }

    if (item.serving) {
      item.serving.scale.setScalar(1);
    }

    if (item.towel) {
      item.towel.rotation.z = 0;
    }

    if (saved(item)?.place === 'held') {
      item.root.rotation.set(.16, 0, 0);
    }
  }

  function update(dt) {
    stepFlight(dt);

    if (giftReaction > 0) {
      giftReaction = Math.max(
        0,
        giftReaction - dt
      );

      if (
        giftReaction === 0 &&
        !action
      ) {
        avatar.action(null);
      }
    }

    if (!action) return;

    const {
      kind,
      item,
      duration,
    } = action;

    action.elapsed += dt;

    const phase = Math.min(
      1,
      action.elapsed / duration
    );

    if (
      !action.committed &&
      phase >= .51 &&
      kind !== 'use'
    ) {
      action.committed = true;

      const spot = kind === 'drop'
        ? groundNear()
        : null;

      if (kind === 'pick' || spot) {
        state.items[item.spec.id] =
          kind === 'pick'
            ? { place: 'held' }
            : groundRecord(spot);

        progress.save();
        reattach();
      } else {
        notify(
          '바닥이 비어 있는 쪽에서 내려놓아 줘.'
        );
      }
    }

    if (kind === 'use') {
      if (item.cover) {
        item.cover.rotation.z =
          -Math.PI * .86 *
          smoothstep(phase, .12, .48) *
          (1 - smoothstep(phase, .79, 1));
      }

      if (item.sparks) {
        item.sparks.visible =
          phase > .31 &&
          phase < .90;

        item.sparks.rotation.y = phase * 9.5;

        item.sparks.scale.setScalar(
          .55 + phase * 1.5
        );
      }

      if (item.splash) {
        const tip =
          smoothstep(phase, .18, .50) *
          (
            1 -
            smoothstep(phase, .79, 1)
          );

        item.splash.visible = tip > .60;

        item.root.rotation.z =
          -tip * 1.31;
      }

      if (item.core) {
        item.core.material.emissiveIntensity =
          .54 +
          2.0 * Math.sin(Math.PI * phase);
      }

      if (item.towel) {
        item.towel.rotation.z =
          .24 *
          Math.sin(phase * Math.PI * 5) *
          Math.sin(phase * Math.PI);
      }

      if (item.serving) {
        const bite =
          1 -
          .93 * smoothstep(
            phase,
            .42,
            .91
          );

        item.serving.scale.setScalar(bite);
      }

      if (item.spec.pose === 'drink') {
        item.root.rotation.z =
          -.77 * Math.sin(Math.PI * phase);
      }

      if (
        item.spec.pose === 'throw' &&
        !action.committed &&
        phase > .56
      ) {
        action.committed = true;
        launch(item);
      }
    }

    if (phase === 1) {
      if (
        kind === 'use' &&
        [
          'eat',
          'drink',
        ].includes(item.spec.pose)
      ) {
        state.items[item.spec.id] = {
          place: 'used',
        };

        progress.save();
        reattach();
      }

      resetMotion(item);

      avatar.action(
        giftReaction > 0
          ? 'reach'
          : null
      );

      action = null;
    }
  }

  function cancel() {
    if (action) {
      resetMotion(action.item);
      avatar.action(null);
    }

    flight = null;
    action = null;
    giftReaction = 0;

    avatar?.action(null);
    panel.hidden = true;
  }

  function findShot(body, clip) {
    const yaw = player.obj.rotation.y;
    const position = player.pos;

    let best = null;
    let score = -Infinity;

    for (
      const [rank, angle] of [
        .76,
        -.76,
        1.33,
        -1.33,
        1.88,
        -1.88,
        2.73,
        -2.73,
      ].entries()
    ) {
      const eye = new THREE.Vector3(
        position.x +
        Math.sin(yaw + angle) * 2.54,
        position.y +
        player.cameraHeight + .61,
        position.z +
        Math.cos(yaw + angle) * 2.54
      );

      clip(eye, body);

      const distance = eye.distanceTo(body);

      if (distance < 1.45) {
        continue;
      }

      const rating =
        distance - rank * .085;

      if (rating > score) {
        best = eye;
        score = rating;
      }
    }

    return best;
  }

  function cameraPose(camera, clip) {
    if (!action) return;

    const {
      item,
      elapsed,
      duration,
    } = action;

    const body = player.pos.clone().add(
      new THREE.Vector3(
        0,
        player.cameraHeight * .77,
        0
      )
    );

    if (action.shot === undefined) {
      action.shot = findShot(body, clip);
    }

    if (!action.shot) return;

    const blend =
      .95 *
      smoothstep(elapsed, 0, .25) *
      (
        1 -
        smoothstep(
          elapsed,
          duration - .26,
          duration
        )
      );

    const focus = item.root
      .getWorldPosition(new THREE.Vector3())
      .lerp(body, .63);

    const aim = camera
      .getWorldDirection(new THREE.Vector3())
      .multiplyScalar(
        camera.position.distanceTo(body)
      )
      .add(camera.position);

    const eye = camera.position.clone().lerp(
      action.shot,
      blend
    );

    clip(eye, body);

    if (
      blend > .45 &&
      eye.distanceToSquared(body) < 1.32
    ) {
      eye.copy(action.shot);
    }

    camera.position.copy(eye);

    camera.lookAt(
      aim.lerp(focus, blend)
    );
  }

  globalThis.addEventListener?.('cineverse-dev-inventory-updated', reattach);

  return {
    closest,
    enter,
    reattach,
    update,
    cancel,
    cameraPose,
    use,
    drop,

    get busy() {
      return Boolean(action);
    },

    get occupied() {
      return Boolean(held());
    },

    toggleInventory() {
      // 기존 I키도 새 인벤토리로 연결
      panel.hidden = true;

      globalThis.dispatchEvent?.(
        new Event(
          'movie-worlds-toggle-inventory'
        )
      );
    },
  };
}