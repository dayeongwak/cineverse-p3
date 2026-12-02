import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Player } from '../actors.js';
import { pushOut } from '../physics.js';
import { makeModel } from './people.js';
import { createStage } from './stage.js';
import { createBackpack } from './backpack.js';
import { CHARACTER_OPTIONS, STYLES, defaultLook } from './avatar-style.js';
import { hogwartsHouseColors, SORTED_SCHOOL_ROBE } from './hogwarts-house-colors.js';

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

function buildAvatar(scope, look, ownHeight = null, houseId = null) {
  const spec = STYLES[scope] ?? STYLES.lobby;
  const style = { ...defaultLook(scope), ...look };
  const house = scope === 'wizard' ? hogwartsHouseColors(houseId) : null;
  // A Sorting Hat result takes precedence over the previous generic outfit.
  // Appearance, hair, shoes and skin still use the player's own look.
  if (house) {
    style.outfit = 'classic';
    style.outfitColor = SORTED_SCHOOL_ROBE;
  }
  const classic = style.outfit === 'classic';
  const character = style.appearanceMode !== 'costume'
    ? CHARACTER_OPTIONS[scope]?.find(item => item.id === style.character)
    : null;
  const chosenId = character?.id ?? `player-${scope}`;
  const species = character?.species ?? 'human';
  const height = ownHeight ?? character?.height ?? spec.height;
  const options = {
    style,
    cuteAvatar: chosenId.startsWith('player-'),
    playerAvatar: chosenId.startsWith('player-'),
    glasses: style.accessory === 'glasses',
    hogwartsHouse: house?.id ?? null,
    scarf: house ? null : style.accessory === 'scarf' ? '#edb56f'
      : scope === 'frozen' && classic ? '#c6a5d5' : null,
    badge: style.accessory === 'badge',
    cloak: classic && scope === 'wizard',
    apron: scope === 'spirit' && classic ? '#f2d7b0' : null,
    vest: !classic ? (scope === 'spirit' ? '#b8d5c5' : '#e7bf90') : null,
    bun: style.hair === 'bun',
    braid: style.hair === 'braid',
    longHair: ['hermione', 'haku', 'elsa', 'anna'].includes(chosenId),
    pony: ['chihiro', 'lin'].includes(chosenId),
    dress: ['elsa', 'anna'].includes(chosenId) ||
      (scope === 'emotion' && classic) ||
      (chosenId.startsWith('player-') && scope === 'lobby'),
    hat: scope === 'mario' && classic ? 'cap' : null,
    trim: scope === 'wizard' ? '#b78c57'
      : scope === 'frozen' ? '#b4ddde' : '#e3bfb1',
  };
  const stage = createStage(new THREE.Group(), []);
  const colors = [style.outfitColor, style.skin, style.hairColor];
  // Use the SAME human body/face renderer in every film, including Mario.
  // Only its costume and accessories change between worlds.
  const model = makeModel(stage, chosenId, species, colors, height, options);
  model.root.name = `Player avatar ${scope} ${chosenId}`;
  return { ...model, focus: height * .77 };
}

export function disposeAvatar(model) {
  if (!model) return;
  model.root.removeFromParent();
  const bagRoot = model.root.getObjectByName('Player backpack');
  if (bagRoot) {
    bagRoot.traverse(object => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      object.material.dispose();
    });
    bagRoot.removeFromParent();
  }
  if (model.shared) return;
  const materials = new Set();
  model.root.traverse(object => {
    if (object.isMesh && object.material) {
      // The custom hairstyle and tapered-limb meshes are created for this
      // avatar only. Dispose their geometries when a wardrobe look changes.
      // Shared scene/primitive geometries must never be disposed here.
      if (object.userData.avatarOwnedGeometry) object.geometry?.dispose();
      if (object.isSkinnedMesh) object.skeleton?.dispose();
      const list = Array.isArray(object.material) ? object.material : [object.material];
      for (const item of list) materials.add(item);
    }
  });
  for (const material of materials) material.dispose();
}

export function createPlayerAvatar(player, original) {
  const originalAnimator = player.anim;
  const stockHand = new THREE.Group();
  stockHand.name = 'Starter hand socket';
  const arm = original.getObjectByName('arm-right');
  (arm ?? original).add(stockHand);
  if (arm) stockHand.position.set(0, -.125, .048);
  else stockHand.position.set(.27, .63, .17);
  const hand = new THREE.Group();
  hand.name = 'Player hand attachment';
  stockHand.add(hand);

  let visual = null;
  let held = false;
  let override = null;
  let mood = 'calm';
  let listening = null;
  let clip = 'idle';
  let time = 0;
  let stride = 0;
  let currentScope = 'lobby';
  let activeTheme = 'lobby';
  let appearanceSource = null;
  const backpack = createBackpack(player);
  const refreshBackpack = () => {
    const state = appearanceSource?.();
    backpack.update(state?.bagStyle ?? 'canvas');
    backpack.setHeight(player.cameraHeight ?? 1.5);
  };
  globalThis.addEventListener?.('movie-worlds-bag-change', refreshBackpack);
  // NPC dialogue is still controlled by the existing interaction panel.
  // Listening never stops walking, magic or any other player-controlled action.
  globalThis.addEventListener?.('movie-worlds-dialogue-reaction', event => {
    const cue = event?.detail;
    if (!cue || typeof cue.gesture !== 'string') return;
    listening = {
      gesture: cue.gesture,
      mood: cue.mood ?? 'calm',
      remaining: Math.max(0, Math.min(3, Number(cue.duration) || 1.5)),
    };
  });

  const motor = {
    play(next) { clip = next; },
    has() { return false; },
    update(dt) {
      time += dt;
      const moving = clip === 'walk' || clip === 'sprint';
      if (moving) stride += dt * (clip === 'sprint' ? 2.7 : 1.25);
      if (listening) {
        listening.remaining -= Math.max(0, dt);
        if (listening.remaining <= 0) listening = null;
      }
      const reaction = override ? null : listening;
      visual?.pose(dt, override === 'drive' && activeTheme === 'mario' ? 'ride' :
        override ?? (moving ? 'walk' : reaction?.gesture ?? 'idle'),
        time, stride, held, reaction?.mood ?? mood, 1, !reaction);
      backpack.updateMotion(dt, { moving, sprint: clip === 'sprint', stride });
    },
  };
  const stockClips = {
    reach: 'pick-up', eat: 'interact-right', drink: 'interact-right',
    book: 'interact-right', wand: 'attack-melee-right',
    throw: 'attack-melee-right', pour: 'interact-right',
    memory: 'interact-right',
  };

  function apply(scope, look, nextMood) {
    mood = nextMood;
    listening = null;
    override = null;
    currentScope = scope;

    const state = appearanceSource?.();
    // The player's face, skin, hair and proportions always originate in the
    // lobby. Entering a film changes costume only, never turns the player into
    // the lead movie character. Existing per-world outfit choices are retained.
    const lobbyLook = { ...defaultLook('lobby'), ...state?.looks?.lobby };
    // Existing players often have the old pink default stored in localStorage.
    // Update only that untouched default; preserve intentional custom outfits.
    if (lobbyLook.outfitColor?.toLowerCase() === '#bd91a2' || lobbyLook.outfitColor?.toLowerCase() === '#56739a') {
      lobbyLook.outfitColor = '#8ea8d4';
      lobbyLook.outfit = 'casual';
      if (!state?.looks?.lobby?.shoeColor || state.looks.lobby.shoeColor === '#493c54')
        lobbyLook.shoeColor = '#f2e8dc';
    }
    if (!state?.looks?.lobby) {
      lobbyLook.face = 'soft';
      lobbyLook.eyes = 'soft';
      lobbyLook.eyebrows = 'soft';
      lobbyLook.hair = 'long';
      lobbyLook.hairColor = '#6b4c42';
      lobbyLook.eyeColor = '#5a4a44';
      lobbyLook.skin = '#f0c9ad';
      lobbyLook.outfitColor = '#8ea8d4';
      lobbyLook.shoeColor = '#f2e8dc';
    }
    if (scope === 'lobby') {
      lobbyLook.hair = 'long';
      lobbyLook.eyes = 'soft';
      if (!state?.looks?.lobby?.outfitColor || ['#56739a','#bd91a2'].includes((state.looks.lobby.outfitColor||'').toLowerCase())) lobbyLook.outfitColor = '#8ea8d4';
      if (!state?.looks?.lobby?.hairColor || ['#5b4038'].includes((state.looks.lobby.hairColor||'').toLowerCase())) lobbyLook.hairColor = '#6b4c42';
    }
    const worldLook = scope === 'lobby'
      ? lobbyLook
      : { ...defaultLook(scope), ...state?.looks?.[scope], ...look };
    activeTheme = scope;
    const personal = ['face', 'eyes', 'eyebrows', 'hair', 'skin',
      'hairColor', 'eyeColor', 'shoeColor'];
    const activeLook = { ...worldLook };
    for (const key of personal) activeLook[key] = lobbyLook[key];
    activeLook.appearanceMode = 'costume';
    activeLook.character = null;
    const ownHeight = STYLES.lobby.height;

    hand.removeFromParent();
    disposeAvatar(visual);
    const houseId = scope === 'wizard' ? state?.hogwartsHouse : null;
    visual = buildAvatar(activeTheme, activeLook, ownHeight, houseId);
    original.visible = !visual;
    player.emote = 0;
    player.anim = visual ? motor : originalAnimator;
    player.anim.play('idle');
    player.cameraHeight = visual?.focus ?? Player.CAMERA_HEIGHT;
    player.radius = Player.RADIUS;
    refreshBackpack();
    backpack.updateMotion(.016);

    if (visual) {
      player.obj.add(visual.root);
      visual.pose(1, 'idle', time, stride, held, mood);
    }
    syncKartVisibility();
    (visual?.handSocket ?? stockHand).add(hand);
    pushOut(player.pos, player.radius, player.colliders);
  }

  function syncKartVisibility(nextAction = override) {
    const driving = nextAction === 'drive' || nextAction === 'ride' || nextAction === 'kart-seat';
    if (visual?.root) visual.root.visible = true;
    if (backpack?.root) backpack.root.visible = !driving;
    if (!visual) original.visible = !driving;
  }

  function action(next) {
    if (next === override) return;
    override = next;
    syncKartVisibility(next);
    if (!visual && stockClips[next]) player.oneShot(stockClips[next]);
  }

  function preview(scope, look) {
    if (scope !== 'lobby' || look) {
      const houseId = scope === 'wizard' ? appearanceSource?.()?.hogwartsHouse : null;
      return buildAvatar(scope, look, null, houseId);
    }
    const root = clone(original);
    root.getObjectByName('Starter hand socket')?.removeFromParent();
    root.visible = true;
    return { root, shared: true, focus: Player.CAMERA_HEIGHT, pose() { } };
  }

  return {
    apply,
    preview,
    action,
    hand,
    setAppearanceSource(reader) {
      appearanceSource = typeof reader === 'function' ? reader : null;
      refreshBackpack();
    },
    get currentScope() { return currentScope; },
    get activeTheme() { return activeTheme; },
    hold(value) { held = value; },
    mood(next) { mood = next; },
  };
}