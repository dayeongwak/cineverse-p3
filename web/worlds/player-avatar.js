
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import { Player } from '../actors.js';
import { pushOut } from '../physics.js';
import { makeModel } from './people.js';
import { makeMarioCharacter } from './mario-people.js';
import { createStage } from './stage.js';

import {
  CHARACTER_OPTIONS,
  STYLES,
  defaultLook,
} from './avatar-style.js';

export function mountPlayerModel(model) {
  const anchor = new THREE.Group();

  anchor.name = 'Player';
  anchor.position.copy(model.position);
  anchor.rotation.copy(model.rotation);

  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);

  model.parent.add(anchor);
  anchor.add(model);

  return anchor;
}

function buildAvatar(scope, look) {
  const spec = STYLES[scope] ?? STYLES.lobby;

  const style = {
    ...defaultLook(scope),
    ...look,
  };

  const classic = style.outfit === 'classic';

  // 캐릭터로 변신 / 영화 복장만 입기
  const character =
    style.appearanceMode !== 'costume'
      ? CHARACTER_OPTIONS[scope]?.find(
        item => item.id === style.character
      )
      : null;

  const chosenId = character?.id ?? `player-${scope}`;
  const species = character?.species ?? 'human';
  const height = character?.height ?? spec.height;

  const options = {
    style,

    glasses: style.accessory === 'glasses',

    scarf:
      style.accessory === 'scarf'
        ? '#edb56f'
        : scope === 'frozen' && classic
          ? '#c6a5d5'
          : null,

    badge: style.accessory === 'badge',

    cloak: classic && scope === 'wizard',

    apron:
      scope === 'spirit' && classic
        ? '#f2d7b0'
        : null,

    vest: !classic
      ? scope === 'spirit'
        ? '#b8d5c5'
        : '#e7bf90'
      : null,

    bun: style.hair === 'bun',
    braid: style.hair === 'braid',

    longHair: [
      'hermione',
      'haku',
      'elsa',
      'anna',
    ].includes(chosenId),

    pony: [
      'chihiro',
      'lin',
    ].includes(chosenId),

    dress:
      ['elsa', 'anna'].includes(chosenId) ||
      (scope === 'emotion' && classic),

    trim:
      scope === 'wizard'
        ? '#b78c57'
        : scope === 'frozen'
          ? '#b4ddde'
          : '#e3bfb1',
  };

  const stage = createStage(
    new THREE.Group(),
    []
  );

  const colors = [
    style.outfitColor,
    style.skin,
    style.hairColor,
  ];

  const marioId = character?.id ?? 'driver';

  // 마리오 계열은 기존 마리오 전용 제작기를 사용.
  // 다른 영화 캐릭터는 기존 makeModel 제작기를 사용.
  const model =
    scope === 'mario'
      ? makeMarioCharacter(
        stage,
        marioId,
        height,
        style
      )
      : makeModel(
        stage,
        chosenId,
        species,
        colors,
        height,
        options
      );

  model.root.name =
    `Player avatar ${scope} ${chosenId}`;

  return {
    ...model,
    focus: height * .77,
  };
}

export function disposeAvatar(model) {
  if (!model) return;

  model.root.removeFromParent();

  if (model.shared) return;

  const materials = new Set();

  model.root.traverse(object => {
    if (object.isMesh && object.material) {
      const list = Array.isArray(object.material)
        ? object.material
        : [object.material];

      for (const item of list) {
        materials.add(item);
      }
    }
  });

  for (const material of materials) {
    material.dispose();
  }
}

export function createPlayerAvatar(player, original) {
  const originalAnimator = player.anim;

  const stockHand = new THREE.Group();
  stockHand.name = 'Starter hand socket';

  const arm = original.getObjectByName('arm-right');

  (arm ?? original).add(stockHand);

  if (arm) {
    stockHand.position.set(0, -.125, .048);
  } else {
    stockHand.position.set(.27, .63, .17);
  }

  const hand = new THREE.Group();
  hand.name = 'Player hand attachment';

  stockHand.add(hand);

  let visual = null;
  let held = false;
  let override = null;
  let mood = 'calm';
  let clip = 'idle';
  let time = 0;
  let stride = 0;

  // 실제로 플레이하는 장소와 선택한 캐릭터의 세계를 구분
  let currentScope = 'lobby';
  let activeTheme = 'lobby';
  let appearanceSource = null;

  const motor = {
    play(next) {
      clip = next;
    },

    has() {
      return false;
    },

    update(dt) {
      time += dt;

      const moving =
        clip === 'walk' ||
        clip === 'sprint';

      if (moving) {
        stride += dt * (
          clip === 'sprint' ? 2.7 : 1.25
        );
      }

      visual?.pose(
        dt,
        override ?? (
          moving ? 'walk' : 'idle'
        ),
        time,
        stride,
        held,
        mood
      );
    },
  };

  const stockClips = {
    reach: 'pick-up',
    eat: 'interact-right',
    drink: 'interact-right',
    book: 'interact-right',
    wand: 'attack-melee-right',
    throw: 'attack-melee-right',
    pour: 'interact-right',
    memory: 'interact-right',
  };

  function apply(scope, look, nextMood) {
    mood = nextMood;
    override = null;
    currentScope = scope;

    const state = appearanceSource?.();
    const preferred = state?.avatarTheme;

    // 저장된 캐릭터 세계가 있으면
    // 실제 방문한 세계보다 해당 외형을 우선 사용
    activeTheme = Object.hasOwn(STYLES, preferred)
      ? preferred
      : scope;

    const activeLook =
      activeTheme === scope
        ? (
          state?.looks?.[activeTheme] ??
          look
        )
        : (
          state?.looks?.[activeTheme] ??
          null
        );

    hand.removeFromParent();
    disposeAvatar(visual);

    visual =
      activeTheme === 'lobby' && !activeLook
        ? null
        : buildAvatar(
          activeTheme,
          activeLook
        );

    original.visible = !visual;

    player.emote = 0;

    player.anim = visual
      ? motor
      : originalAnimator;

    player.anim.play('idle');

    player.cameraHeight =
      visual?.focus ??
      Player.CAMERA_HEIGHT;

    player.radius = Player.RADIUS;

    if (visual) {
      player.obj.add(visual.root);

      visual.pose(
        1,
        'idle',
        time,
        stride,
        held,
        mood
      );
    }

    (
      visual?.handSocket ??
      stockHand
    ).add(hand);

    pushOut(
      player.pos,
      player.radius,
      player.colliders
    );
  }

  function action(next) {
    if (next === override) return;

    override = next;

    if (!visual && stockClips[next]) {
      player.oneShot(stockClips[next]);
    }
  }

  function preview(scope, look) {
    if (
      scope !== 'lobby' ||
      look
    ) {
      return buildAvatar(scope, look);
    }

    const root = clone(original);

    root
      .getObjectByName('Starter hand socket')
      ?.removeFromParent();

    root.visible = true;

    return {
      root,
      shared: true,
      focus: Player.CAMERA_HEIGHT,
      pose() { },
    };
  }

  return {
    apply,
    preview,
    action,
    hand,

    // 기존 월드 저장 상태를 읽기만 함
    setAppearanceSource(reader) {
      appearanceSource =
        typeof reader === 'function'
          ? reader
          : null;
    },

    get currentScope() {
      return currentScope;
    },

    get activeTheme() {
      return activeTheme;
    },

    hold(value) {
      held = value;
    },

    mood(next) {
      mood = next;
    },
  };
}
