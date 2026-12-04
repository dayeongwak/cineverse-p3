import { createCinemaProjectGallery } from './cinema-project-gallery.js';

import { createBroomFlight } from './worlds/broom-flight.js';
import { createNpcSocialLife } from './worlds/npc-social-life.js';
import { createNpcWorkplaceLife } from './worlds/npc-workplace-life.js';
import { createNpcCompanionWalk } from './worlds/npc-companion-walk.js';
import { createContextNpcReactions } from './worlds/context-npc-reactions.js';
import { createCinemaExhibits } from './cinema-exhibits.js';
import { createCinemaScreeningRoom } from './cinema-screening-room.js';
import { createKartRaceUi } from './kart-race-ui.js';
import * as THREE from 'three';
import { featureOn } from './developer-features.js';
import {
  CINEMA_CAMERA_SPACE,
  CINEMA_HOME,
  CINEMA_PORTALS,
  CINEMA_SCREENING_ENTRANCE,
} from './cinema-lobby.js';
import { createCameraClip } from './camera-collision.js';
import { createWorldSave } from './worlds/world-save.js';
import { createStage } from './worlds/stage.js';
import { STYLES } from './worlds/avatar-style.js';
import {
  createWardrobePanel,
  placeWardrobe,
  WARDROBE_SPOTS,
} from './worlds/wardrobe-panel.js';
import { createPlayerItems } from './worlds/player-items.js';
import {
  allLanternsLit,
  installFilmMissions,
  selectedEmotion,
} from './worlds/film-missions.js';
import { createMissionPanel } from './worlds/mission-panel.js';
import { createPortalVortex } from './portal-vortex.js';
import { selectMapDestination, guardedRoomActivation, nearbyWalkGate } from './worlds/map-navigation.js';
import { safeRoomArrival, safeArrivalNearVisibleDoor, inspectWorldRoutes } from './worlds/navigation-safety.js';
import { rainbowWalkingHeight } from './worlds/rainbow-walk-contact.js';
import { THEMES } from './worlds/architecture.js';
import { createFilmLighting } from './worlds/film-lighting.js';
import { movingToMessage } from './worlds/korean-direction.js';
import { createLocation } from './worlds/architecture.js';
import { installInteractiveFixtures } from './worlds/interactive-fixtures.js';
import { applyFilmLighting } from './worlds/film-lighting.js';
import { createConversationPanel } from './worlds/conversation-panel.js';
import { createHeroAdventures, installHeroAdventureProps } from './worlds/hero-adventures.js';
import { createKongArenaBattle } from './worlds/kong-arena-battle.js';
import { createGuidedStory } from './worlds/guided-story.js';
import { installFilmStorySetpieces } from './worlds/film-story-setpieces.js';
import { gateAt } from './worlds/layout-model.js';
import { automaticDoorTarget } from './worlds/automatic-door-policy.js';
import { createRoomVista } from './worlds/room-vista.js';
import { continuousDoorArrival, transformViewHeading } from './worlds/doorway-view-pose.js';
import {
  nearbyTrain,
  planTrainBoarding,
  createBoarding,
  advanceBoarding,
  lookAtBoarding,
} from './worlds/train-boarding.js';
import { hogwartsLayout } from './worlds/layout-hogwarts.js';
import { createHogwartsWandMagic } from './worlds/hogwarts-wand-magic.js';
import { createHogwartsSpellbook } from './worlds/hogwarts-spellbook.js';

import { isMemoryPanelOpen, closeMemoryPanel } from './worlds/inside-out-memory-system.js';
import { marioLayout } from './worlds/layout-mario.js';
import { PEACH_CASTLE, nearPeachCastleDoor, isAbstractPeachCastleGate } from './worlds/peach-castle-entry.js';
import {
  createKartHud,
  drivingKey,
} from './worlds/mario-kart.js';
import { frozenLayout } from './worlds/layout-frozen.js';
import { createFrozenSistersArc } from './worlds/frozen-sisters-arc.js';
import { createCast } from './worlds/people.js';
import {
  createNpcRoutines,
  describeActivity,
} from './worlds/npc-routines.js';
import {
  createWorldMap,
  getFloorName,
} from './worlds/world-map.js';
import {
  buildCrowd,
  majorCharacters,
} from './worlds/world-crowds.js';
import { decorateHogwarts } from './worlds/hogwarts-christmas.js';
import {
  chooseJourney,
  createJourney,
  createJourneyHud,
} from './worlds/journey-motion.js';

const FILMS = {
  wizard: hogwartsLayout,
  mario: marioLayout,
  frozen: frozenLayout,
};

const TRAVEL_TIME = {
  walk: 0.43,
  magic: 0.95,
  lift: 0.87,
  map: 0.52,
  arrive: 0.79,
  pipe: 1.32,
};

/** A failed scenic set should not permanently close an entire film route.
 * Emergency fallback keeps the door topology playable and reports the error.
 * It is used only when a detailed scene genuinely fails to build. */
function buildSafeRoom(group, area, world, error) {
  group.clear();
  const colliders = [];
  const theme = THEMES[area.theme] ?? THEMES.spiritRoad;
  const s = createStage(group, colliders, theme);
  const floorMesh = s.box(theme.ground, 0, -.10, 0, area.width+.25, .2, area.depth+.25);
  floorMesh.castShadow = false;
  for (const gate of area.gates ?? []) {
    const x = gate.x - gate.dx * .2;
    const z = gate.z - gate.dz * .2;
    const sidewaysX = gate.dz, sidewaysZ = -gate.dx;
    for (const sign of [-1,1]) {
      s.box(theme.trim, x + sidewaysX * sign * (gate.width/2+.16), 1.4,
        z + sidewaysZ * sign * (gate.width/2+.16), .16, 2.8, .16);
    }
    s.label(`E · ${gate.label}`,x-gate.dx*.7,3.3,z-gate.dz*.7,Math.min(4.2,gate.width+1));
  }
  const lighting=createFilmLighting(group,area,theme);
  const cast={actors:[],update(){},setVisitors(){},findClosest(){return null;},speak(){},close(){}};
  console.error(`[Movie Worlds] ${world.id}/${area.id} 장면 오류, 기본 공간으로 이동 가능하게 복구`,error);
  return {area,s,theme,group,colliders,lighting,trainBoards:[],trainRoutes:[],
    features:[],interactables:[],stairs:null,cast,emergency:true};
}

function getRoom(world, id, player = null, avatar = null, npcBonds = null) {
  if (world.rooms.has(id)) return world.rooms.get(id);

  const area = world.layout.byId[id];
  if (!area) throw new Error(`알 수 없는 장소: ${world.id}/${id}`);

  const group = new THREE.Group();
  group.name = 'Location-' + id;
  group.visible = false;
  world.group.add(group);

  // 장소를 생성하다 실패하면 미완성 그룹을 장면에서 제거한다.
  // world.rooms에는 정상적으로 준비된 장소만 등록한다.
  try {
    const room = createLocation(group, area, world.id);
    if (world.id === 'wizard') decorateHogwarts(room);

    installFilmMissions(room, world.id, world.missions);
    installHeroAdventureProps(room, world.id, world.missions.adventures);
    installFilmStorySetpieces(room, world.id);
    installInteractiveFixtures(
      room, world.id, world.missions.progress,
      world.missions.message, world.missions.focusFixture
    );

    const spot = WARDROBE_SPOTS[world.id];
    if (spot && id === spot.area) {
      const title = placeWardrobe(room.s, world.id);
      room.features.push({ x: spot.x, z: spot.z, label: title, color: '#e5a7d4' });
    }

    room.cast = createCast(
      room.s, world.id, area.cast ?? {},
      buildCrowd(world.id, room), world.routines.managed, {
        areaId: area.id,
        readBondLevel: actorId => (npcBonds ?? world.npcBonds)?.level(world.id, actorId) ?? 0,
      }
    );
    room.socialLife = createNpcSocialLife(room, world.id);
    room.workplaceLife = createNpcWorkplaceLife(room, world.id);
    room.companionWalk = createNpcCompanionWalk(room, world.id, world.missions.message,
      (worldId,actorId)=>(npcBonds ?? world.npcBonds)?.level(worldId,actorId)??0);

    if (world.id === 'wizard' && id === 'charms') {
      room.wandLesson = createHogwartsWandMagic({ room, player, avatar });
    }

    world.rooms.set(id, room);
    return room;
  } catch (error) {
    try {
      const fallback = buildSafeRoom(group, area, world, error);
      world.rooms.set(id, fallback);
      world.recovered ??= new Set();
      world.recovered.add(id);
      queueMicrotask(() => world.missions.message(`${area.name}: 일부 장면을 복구했어. 다른 장소 이동은 계속 가능해.`));
      return fallback;
    } catch (fallbackError) {
      group.removeFromParent();
      throw new Error(`${world.label ?? world.id} / ${area.name} 생성 실패: ${error.message}`, { cause: fallbackError });
    }
  }
}

function buildWorld(scene, portal, missions, npcBonds = null) {
  const group = new THREE.Group();

  group.name = 'World-' + portal.id;
  group.visible = false;
  scene.add(group);

  const layout = FILMS[portal.id];

  const majorByArea = new Map(
    layout.areas.map(area => [
      area.id,
      majorCharacters(portal.id, area),
    ])
  );

  const world = {
    ...portal,
    group,
    layout,
    missions,
    npcBonds,
    rooms: new Map(),
    seen: new Set(),
    dusk: false,
  };

  world.routines = createNpcRoutines(
    portal.id,
    layout,
    majorByArea,
    // Planning NPC shifts must never instantiate offscreen rooms. In the
    // previous version a single portal entry could eagerly construct most
    // of the film world and fail if *any* distant room had an issue.
    id => world.rooms.get(id)
  );

  world.majorByArea = world.routines.roster;
  const routes = inspectWorldRoutes(layout);
  if (routes.problems.length) console.warn(`[Movie Worlds] ${portal.id} 지도 연결 검사`, routes);
  world.routeReport = routes;
  world.entry = getRoom(world, layout.entry);
  world.entry.group.visible = true;

  const { area, screen, lighting } = world.entry;

  group.userData.preview = {
    position: area.camera ?? [0, 3.5, 7.3],
    look: area.cameraLook ?? [
      area.spawn?.[0] ?? 0,
      2.75,
      -Math.min(12, area.depth / 2 - 1.4),
    ],
    sky: lighting.grade.horizon,
    reflections: lighting.grade.reflection,
    screen,
  };

  return world;
}

function createPrompt() {
  const prompt = document.createElement('div');
  prompt.className = 'world-location-prompt';

  prompt.style.cssText = [
    'display:none',
    'position:fixed',
    'left:50%',
    'bottom:27px',
    'transform:translateX(-50%)',
    'border:1px solid #e6cf9a7a',
    'border-radius:10px',
    'background:#171921ea',
    'color:#fff4db',
    'font:600 13px/1.45 system-ui,sans-serif',
    'text-align:center',
    'align-items:center',
    'gap:8px',
    'padding:9px 16px',
    'z-index:18',
    'pointer-events:none',
    'max-width:calc(100vw - 36px)',
    'width:max-content',
    'box-shadow:0 6px 26px #14131955',
  ].join(';');

  document.body.append(prompt);

  return prompt;
}

function inward(gate, inset) {
  return new THREE.Vector3(
    gate.x - gate.dx * inset,
    gate.floorY,
    gate.z - gate.dz * inset
  );
}

function stairPoint(stair, bottom, t, turn = stair.yaw) {
  return new THREE.Vector3(
    stair.x - Math.sin(turn) * stair.length * t,
    bottom,
    stair.z - Math.cos(turn) * stair.length * t
  );
}

export function createPortalTravel({
  scene,
  player,
  dog,
  ballMesh,
  colliders,
  ground,
  avatar = null,
  npcBonds = null,
  npcDialogueMemory = null,
  screenCanvas = null,
}) {
  const lobby = scene.getObjectByName('CinemaLobby');

  if (!lobby) {
    throw new Error('영화관을 찾을 수 없습니다.');
  }

  lobby.userData.player = player;
  const screeningRoom = createCinemaScreeningRoom({ canvas: screenCanvas ?? document.querySelector('canvas') });
  const projectGallery = createCinemaProjectGallery();
  const cinemaExhibits = createCinemaExhibits(lobby, {
    onGuide: film => missionPanel.message(`🎟️ ${film.title} · 로비 중앙의 메인 상영관 문에서 E를 누른 뒤 스크린에서 영화를 선택하세요. 랜덤 상영도 가능해요.`),
  });

  let fixtureFocus = null;
  const MAP_TRACE_KEY = 'movie-worlds-map-transition';
  const markMapTravel = (id) => {
    try {
      sessionStorage.setItem(MAP_TRACE_KEY, JSON.stringify({
        world: active?.id, from: room?.area.id, to: id, at: Date.now()
      }));
    } catch { /* 비공개 모드에서도 이동 가능 */ }
  };
  const clearMapTravel = () => {
    try { sessionStorage.removeItem(MAP_TRACE_KEY); }
    catch { /* 저장소를 사용할 수 없어도 진행 */ }
  };
  const progress = createWorldSave();
  screeningRoom.setProgressReader(() => progress.state);
  // The seated 3D audience avatar uses the same saved lobby customisation.
  screeningRoom.setAppearanceReader(() => progress.state.looks?.lobby ?? {});
  const lobbyColliders = colliders.slice();
  const lobbySky = scene.background;
  const lobbyFog = scene.fog;
  const lobbyReflections = scene.environmentIntensity;
  const groundVisible = ground.visible;
  const dogVisible = dog.obj.visible;
  const ballVisible = ballMesh.visible;

  const librarySun = scene.children.find(
    object => object.isDirectionalLight
  );

  const lobbySun = librarySun?.intensity;

  const missions = {
    progress,

    message: text => missionPanel.message(text),
    focusFixture(root) {
      if (!root || !active) return;
      const focus = root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.05, 0));
      fixtureFocus = { focus, elapsed: 0, duration: 1.05 };
      player.lookAt = focus;
      avatar?.action('reach');
    },

    commit(text) {
      progress.save();

      if (
        active?.id === 'spirit' ||
        active?.id === 'emotion'
      ) {
        setEnvironment();
      }

      missionPanel.show(active?.id, progress.state);
      missionPanel.message(text);
    },
  };

  const adventures = createHeroAdventures({
    progress,
    notify: text => { missionPanel.show(active?.id, progress.state); missionPanel.message(text); },
    context: () => ({
      world: active?.id, area: room?.area.id, layout: active?.layout, room,
      player, broomActive: broom.active, kartActive: !!room?.kart?.driving,
      kartRacing: room?.kart?.status === 'racing',
    }),
    onChallengeResult: (type, result) => {
      if (type === 'quidditch') story.onQuidditchResult(result);
    },
    guide: (id, destination) => active?.routines.setGuide(id, destination),
    startBroom: () => {
      if (room?.area.id !== 'pitch' || items.occupied || items.busy || broom.active) return false;
      broom.start(room);
      avatar?.action('drive');
      return true;
    },
    startKart: () => {
      if (room?.area.id !== 'rainbow' || !room.kart || room.kart.driving || items.busy) return false;
      startKart();
      return true;
    },
  });
  missions.adventures = adventures;
  const kongDuel = createKongArenaBattle({
    context: () => ({world:active?.id,area:room?.area?.id,room,player}),
    onResult: result => {
      if (story.onKongResult(result)) return;
      // Standalone rematch for existing saves already beyond the Kong chapter.
      if (result.type === 'win') {
        progress.state.marioKongAlly = true;
        progress.save();
        missionPanel.message('🤝 동키콩과 진짜 승부에서 이겼어! 정글 왕국 동맹이 저장됐어. 이제 같은 편이야!');
      } else if (result.type !== 'cancel') {
        missionPanel.message('동키콩과의 결투에서 패배했어. 다시 대화해 재도전할 수 있어.');
      }
    },
    notify: text => missionPanel.message(text),
  });
  // Story mode observes existing saved activities and chapter locations.
  // It never changes portal topology, navigation or the missions themselves.
  const story = createGuidedStory({
    progress,
    notify: text => missionPanel.message(text),
    getFrozenArc: () => frozenSisters,
    startWand: options => {
      if (active?.id !== 'wizard' || room?.area?.id !== 'charms' ||
          !room.wandLesson || room.wandLesson.active || passage || boarding || ride || climb ||
          items.busy || adventures.busy || map.openNow) return false;
      return room.wandLesson.play({ ...options, onComplete: () => {
        if (options.caster === 'player') spellbook.unlock(options.spell);
        options.onComplete?.();
      } });
    },
    startQuidditch: () => {
      if (active?.id !== 'wizard' || room?.area?.id !== 'pitch' ||
          adventures.busy || adventures.playing || items.busy || passage ||
          map.openNow || wardrobe.openNow || broom.active || ride || boarding || climb) return false;
      return adventures.startChallenge('quidditch');
    },
    startKongDuel: () => {
      if(active?.id!=='mario' || room?.area.id!=='jungle' ||
          items.busy || adventures.playing || adventures.busy || kongDuel.playing ||
          passage || map.openNow || wardrobe.openNow || broom.active ||
          ride || boarding || climb || room?.kart?.driving) return false;
      return kongDuel.start();
    },
    startKart: () => {
      if(active?.id !== 'mario' || room?.area.id !== 'rainbow' || !room.kart ||
        room.kart.driving || items.busy || adventures.busy || passage || map.openNow) return false;
      startKart();
      return true;
    },
    context: () => ({
      world: active?.id, area: room?.area.id, room, player, layout: active?.layout,
      ready: !!active && !!room && !vortex.active && !passage && !boarding && !ride && !climb &&
        !dialogue.openNow && !map.openNow && !wardrobe.openNow && !items.busy &&
        !adventures.busy && !adventures.playing && !adventures.demonstrating && !room?.kart?.driving && !broom.active && !fixtureFocus,
    }),
  });

  const worlds = CINEMA_PORTALS.map(
    portal => buildWorld(scene, portal, missions, npcBonds)
  );

  const prompt = createPrompt();
  // Story-first Frozen: the Elsa/Anna/Hans argument begins at Arendelle,
  // not from a one-click magic button already waiting at the mountain.
  const frozenSisters = createFrozenSistersArc({
    context: () => ({world: active?.id, area: room?.area.id, room, player, worlds}),
    notify: text => missionPanel.message(text),
    travel: id => {
      if (active?.id !== 'frozen') return false;
      try { return enterRoom(id); }
      catch (error) {
        console.error('[Frozen Story] 장소 이동 실패',error);
        missionPanel.message(`겨울왕국 이야기 이동 오류: ${error.message} · Tab 지도에서 다시 이동할 수 있어.`);
        return false;
      }
    },
  });
  const dialogue = createConversationPanel(actor => [
    ...spellbook.teacherOptions(actor),
    ...(active?.id === 'wizard' && room?.area.id === 'charms' &&
      ['flitwick', 'harry-charms'].includes(actor.id) && room.wandLesson
      ? [[`🪄 ${actor.id === 'flitwick' ? '플리트윅 교수' : '해리'}의 지팡이 마법 시연`, () => {
          if (room?.wandLesson?.play({caster:actor.id === 'flitwick' ? 'teacher' : 'harry',spell:actor.id === 'flitwick' ? 'leviosa' : 'lumos'}))
            missionPanel.message('지팡이 마법 시연을 시작했어. 빛과 연습대의 깃털을 살펴봐!');
        }]] : []),
    ...adventures.chooseOffer(actor),
    ...(active?.id==='mario' && actor?.id==='dk'
      ? [[progress.state.marioKongAlly ? '🥊 동키콩과 친선 재대결' : '🥊 동키콩에게 정식 결투 신청',()=>{
          if (!kongDuel.start()) missionPanel.message('지금은 경기를 시작할 수 없어. 다른 활동을 먼저 종료해 줘.');
        }]] : []),
    ...(active?.id==='mario' && actor?.id==='dk' && progress.state.marioKongAlly
      ? [['🤝 동키콩과 동맹 이야기',()=>{
        room?.cast?.speak?.(actor);
        missionPanel.message('동키콩: 이제 우린 같은 편이지! 레인보우 로드에서도, 쿠파와 싸울 때도 함께할 거야!');
        avatar?.action('wave');
      }]] : []),
    ...((active?.id === 'frozen' && room?.area.id === 'ballroom' && actor?.id === 'anna')
      ? [] : story.dialogueOptions(actor)),
    ...(room?.companionWalk?.options(actor, !story.busy && !room?.kart?.driving, player.pos) ?? []),
    // The conversation panel prepends options in reverse array order:
    // keep Anna's cinematic start at the top, ahead of optional walks/gifts.
    ...((active?.id === 'frozen' && room?.area.id === 'ballroom' && actor?.id === 'anna')
      ? frozenSisters.options(actor)
      : (story.dialogueOptions(actor).length ? [] : frozenSisters.options(actor))),
  ], {
    getFriendship: actor => npcBonds?.get(active?.id, actor.id) ?? null,
    getWorld: () => active?.id ?? null,
    getArea: () => room?.area.id ?? null,
    getMemory: actor => npcDialogueMemory?.get(active?.id, actor.id) ?? null,
    rememberTopic: (actor, ask) => npcDialogueMemory?.rememberTopic(active?.id, actor, ask),
  });
  // A single, unobtrusive guide hint across rooms (no per-NPC DOM allocations).
  const npcGuideHint = document.createElement('div');
  npcGuideHint.className = 'cineverse-npc-guide-hint';
  npcGuideHint.setAttribute('role', 'status');
  npcGuideHint.setAttribute('aria-live', 'off');
  npcGuideHint.hidden = true;
  document.body.append(npcGuideHint);
  const vortex = createPortalVortex();

  const map = createWorldMap(
    () =>
      !vortex.active &&
      !passage &&
      !boarding &&
      !climb &&
      !dialogue.openNow &&
      !wardrobe.openNow &&
      !items.busy &&
      !adventures.busy && !story.busy &&
      !fixtureFocus,
    teleportTo
  );

  const journeys = new Map();
  const rideHud = createJourneyHud(selectRideCamera);

  const cover = document.createElement('div');
  cover.className = 'world-passage';
  cover.hidden = true;
  cover.setAttribute('aria-hidden', 'true');
  document.body.append(cover);

  const missionPanel = createMissionPanel();

  const wardrobe = createWardrobePanel(
    avatar,
    progress,
    saveAppearance
  );

  const items = createPlayerItems(
    player,
    avatar,
    progress,
    missions.message
  );

  const kartHud = createKartHud();
  const kartRaceUi = createKartRaceUi();
  let kartPetSource = () => null;
  const broom = createBroomFlight(player);

  // One Hogwarts spellbook for the entire game. It follows the active room,
  // keeping learned spells and their small effects out of offscreen worlds.
  const contextNpcReactions = createContextNpcReactions();
  let weatherReader = () => ({ kind: 'clear' });
  let worldHourReader = () => 12;
  globalThis.addEventListener?.('cineverse-spell-cast', event => {
    const details = event.detail || {};
    if (active?.id === 'wizard' && room)
      contextNpcReactions.onSpell(details.spell, active.id, room.area.id, player.pos, timeOfLastUpdate ?? 0);
  });
  const readWeather = () => { try { return weatherReader()?.kind ?? 'clear'; } catch { return 'clear'; } };
  const spellbook = createHogwartsSpellbook({
    player, avatar, progress,
    context: () => ({ world: active?.id, room,
      blocked: !!(vortex.active || passage || boarding || ride || climb ||
        dialogue.openNow || map.openNow || wardrobe.openNow || items.busy ||
        adventures.busy || story.busy || frozenSisters.busy || broom.active ||
        room?.kart?.driving || fixtureFocus),
    }),
    notify: text => missionPanel.message(text),
  });

  const lobbyContext = {
    world: 'lobby',
    area: 'cinema',
    group: lobby,
    width: 47,
    depth: 39.4,
  };

  placeWardrobe(createStage(lobby, []), 'lobby');

  const previous = new THREE.Vector3().copy(player.pos);
  const clipCamera = createCameraClip();
  const roomCameraSpace = new THREE.Box3();
  const moodTint = new THREE.Color();
  // Road-aware player grounding. One reusable ray avoids garbage every frame.
  const rainbowFootRay = new THREE.Raycaster();
  const rainbowFootRayOrigin = new THREE.Vector3();
  const rainbowFootDown = new THREE.Vector3(0, -1, 0);

  let active = null;
  let room = null;
  let speaker = null;
  let dialogueCameraEase = 0;
  let dialogueCameraActor = null;
  const dialogueCameraLook = new THREE.Vector3();
  let floor = 0;
  let cameraYaw = 0;
  let lastTransitionContinuous = false;
  let passage = null;
  let autoLobbyEntry = 0;
  let ride = null;
  let boarding = null;
  let previousFov = null;
  let climb = null;
  let timeOfLastUpdate;
  let lastLobbyWorldRefresh = -Infinity;
  let cooldown = 0;
  let lastPrompt;
  let lobbySeat = null;
  // Show exactly aligned neighbouring room geometry close to physical gates;
  // previews are decorative and restored before any actual room transition.
  const roomVista = createRoomVista({
    loadRoom: (world, id) => getRoom(world, id, player, avatar, npcBonds),
    deferLoading: true,
  });

  items.enter(lobbyContext);
  applyAvatar();

  function applyAvatar() {
    const scope = active?.id ?? 'lobby';

    avatar?.apply(
      scope,
      progress.state.looks[scope],
      progress.state.mood
    );

    items.reattach();
  }

  // The sorting quiz saves the house first, then asks the avatar to rebuild
  // immediately. Re-entering Hogwarts later also reads the persisted result.
  globalThis.addEventListener?.('cineverse-hogwarts-house-sorted', event => {
    if (active?.id !== 'wizard') return;
    if (event?.detail?.houseId !== progress.state.hogwartsHouse) return;
    applyAvatar();
  });

  function saveAppearance({
    key,
    look,
    mood,
    appearance,
  }) {
    if (appearance) {
      if (look) {
        progress.state.looks[key] = look;
      } else {
        delete progress.state.looks[key];
      }
    }

    // Personal traits always originate from the lobby identity. If a user
    // edits hair/face while INSIDE a film, merge these traits back into the
    // identity before rebuilding. Film costume stays world-specific.
    if (appearance && look && key !== 'lobby') {
      const personal = ['face','eyes','eyebrows','hair','skin','hairColor','eyeColor','shoeColor','accessory'];
      const lobbyLook = {...(progress.state.looks.lobby ?? {})};
      for (const trait of personal) if (look[trait] !== undefined) lobbyLook[trait] = look[trait];
      progress.state.looks.lobby = lobbyLook;
    }
    progress.state.mood = mood;
    progress.save();

    if (appearance) {
      applyAvatar();
    } else {
      avatar?.mood(mood);
    }
  }

  function wardrobeAction() {
    if (!featureOn('wardrobe') || !avatar || floor !== 0) {
      return null;
    }

    const scope = active?.id ?? 'lobby';
    const spot = WARDROBE_SPOTS[scope];

    if ((room?.area.id ?? 'cinema') !== spot.area) {
      return null;
    }

    const gap = distance(spot.x, spot.z);

    if (gap > 1.69) {
      return null;
    }

    return {
      label: 'E · ' + STYLES[scope].name,
      distance: gap,
      run: () => wardrobe.open(scope),
    };
  }

  function releaseLobbySeat() {
    if (lobbySeat && lobbySeat.occupiedBy === 'player') {
      lobbySeat.occupiedBy = null;
      lobbySeat.occupiedLabel = '';
      delete lobbySeat.returnPosition;
    }
    lobbySeat = null;
  }

  function lobbySeatAction() {
    if (active) return null;
    const seats = lobby?.userData?.loungeSeats ?? [];
    if (lobbySeat) {
      return {
        distance: 0,
        label: 'E · 자리에서 일어나기',
        run() {
          const was = lobbySeat;
          const originalPosition = was?.returnPosition?.clone();
          releaseLobbySeat();
          if (originalPosition) {
            player.pos.copy(originalPosition);
          } else if (was) {
            // Fall back to standing in front of the seat, not inside its collider.
            player.pos.set(was.x + Math.sin(was.yaw) * 1.05, 0,
              was.z + Math.cos(was.yaw) * 1.05);
          }
          avatar?.action(null);
          previous.copy(player.pos);
          setPrompt('');
        },
      };
    }
    let chosen = null;
    let best = Infinity;
    let occupiedSeat = null;
    let occupiedGap = Infinity;
    for (const seat of seats) {
      const gap = Math.hypot(player.pos.x - seat.x, player.pos.z - seat.z);
      if (gap >= 2.1) continue;
      if (seat.occupiedBy && seat.occupiedBy !== 'player') {
        if (gap < occupiedGap) { occupiedGap = gap; occupiedSeat = seat; }
      } else if (gap < best) { best = gap; chosen = seat; }
    }
    if (!chosen && occupiedSeat) { chosen = occupiedSeat; best = occupiedGap; }
    if (!chosen) return null;
    if (chosen.occupiedBy && chosen.occupiedBy !== 'player') {
      return {
        distance: best,
        label: chosen.occupiedLabel || '이미 다른 손님이 앉아 있어요',
        run() {},
      };
    }
    return {
      distance: best,
      label: chosen.label ?? 'E · 소파에 앉기',
      run() {
        chosen.returnPosition = player.pos.clone();
        chosen.occupiedBy = 'player';
        chosen.occupiedLabel = '이미 다른 손님이 앉아 있어요';
        lobbySeat = chosen;
        player.pos.set(chosen.x, chosen.y ?? 0.38, chosen.z);
        player.obj.rotation.y = chosen.yaw ?? 0;
        avatar?.action('lounge-seat');
        previous.copy(player.pos);
        setPrompt('E · 자리에서 일어나기');
      },
    };
  }

  function lobbyProjectGalleryAction() {
    if (active || projectGallery.openNow) return null;
    const spot = lobby?.userData?.projectGallerySpot;
    if (!spot) return null;
    const gap = Math.hypot(player.pos.x - spot.x, player.pos.z - spot.z);
    if (gap > 3.2) return null;
    return {
      distance: gap,
      label: spot.label ?? 'E · CINEVERSE 제작 갤러리',
      run() {
        releaseLobbySeat();
        avatar?.action(null);
        projectGallery.open();
        setPrompt('');
      },
    };
  }

  function localAction() {
    const seat = lobbySeatAction();
    const outfit = wardrobeAction();
    const object = items.closest();
    const gallery = lobbyProjectGalleryAction();
    const exhibition = !active ? cinemaExhibits.nearest(player.pos) : null;
    return [seat, outfit, object, gallery, exhibition].filter(Boolean)
      .sort((a,b) => a.distance - b.distance)[0] ?? null;
  }

  const distance = (x, z) =>
    Math.hypot(player.pos.x - x, player.pos.z - z);

  function setPrompt(text) {
    if (text && adventures.goal && !adventures.playing) text += ' · K 동행 종료';
    if (
      text && !broom.active &&
      active?.id === 'wizard' &&
      ['grounds', 'pitch'].includes(room?.area.id)
    ) {
      text += ' · B 빗자루 탑승';
    }

    if (text === lastPrompt) {
      return;
    }

    lastPrompt = text;
    const nearAction = String(text || '').trim();
    prompt.replaceChildren();
    if (nearAction) {
      const match = /^(?:❗\s*)?(E|F|K|H|N|Y|Space|Tab)(?=\s|[·:])/i.exec(nearAction);
      if (match) {
        const key = document.createElement('kbd');
        key.textContent = match[1].toUpperCase();
        key.className = 'cv-action-key';
        prompt.append(key);
        const hint = document.createElement('span');
        hint.textContent = nearAction.slice(match[0].length).replace(/^\s*[·:]\s*/, '') || '상호작용';
        prompt.append(hint);
      } else {
        prompt.textContent = nearAction;
      }
    }
    prompt.style.display = nearAction ? 'flex' : 'none';
  }

  function nearestPortal() {
    // CINEMA_PORTALS remain 3 world definitions; exactly one physical
    // cinema door can open the shared auditorium film-selection screen.
    const entrance = CINEMA_SCREENING_ENTRANCE;
    return distance(entrance.x, entrance.z) < 3.95 ? entrance : null;
  }

  function setEnvironment() {
    const profile = applyFilmLighting(room, false);
    const tone = new THREE.Color(profile.horizon);

    const mood = null;

    if (mood) {
      moodTint.set(mood.color);
      tone.lerp(moodTint, 0.32);
      room.lighting.hemisphere.color.lerp(moodTint, 0.55);
      room.lighting.sun.color.lerp(moodTint, 0.28);
    }

    const cleared = false;

    scene.background = tone;

    scene.fog = new THREE.FogExp2(
      tone,
      room.theme.fog *
      (cleared ? 0.57 : 1)
    );

    scene.environmentIntensity = profile.reflection;

    if (librarySun) {
      librarySun.intensity = room.area.indoor ? 0.20 : 0.33;
    }
  }

  function setFloor(nextFloor) {
    floor = nextFloor;

    colliders.splice(
      0,
      colliders.length,
      ...room.colliders.filter(
        collider => (collider.level ?? 0) === floor
      )
    );
  }

  function enterRoom(id, key) {
    // Preview rooms have temporary transforms and muted lights. Restore their
    // canonical state before activating a new room or calculating arrivals.
    roomVista.clear();
    const oldRoom = room;
    const oldFloor = floor;
    const oldPos = player.pos.clone();
    const oldPrevious = previous.clone();
    const oldYaw = cameraYaw;
    const oldPlayerYaw = player.obj.rotation.y;
    const oldLook = player.lookAt;
    const oldColliders = colliders.slice();
    const visited = active.seen.has(id);
    let createdRoom = null;

    const outcome = guardedRoomActivation(
      () => getRoom(active, id, player, avatar),
      next => {
        createdRoom = next;
        if (broom.active) {
          broom.stop();
          avatar?.action(null);
        }
        if (oldRoom && oldRoom !== next) {
          if (kongDuel.playing) kongDuel.leave();
          oldRoom.companionWalk?.stop();
          oldRoom.workplaceLife?.reset();
          oldRoom.socialLife?.reset();
          oldRoom.group.visible = false;
          oldRoom.elsaCastle?.setVisible(false);
          oldRoom.wandLesson?.cancel();
        }
        room = next;
        active.seen.add(id);
        next.group.visible = true;
        next.elsaCastle?.setVisible(true);

        const gate = key === undefined
          ? undefined
          : next.area.gates.find(candidate => candidate.key === key);
        setFloor(gate?.floor ?? 0);

        // Check *all* scenery colliders before placing the player. Otherwise
        // solid props beside a doorway can bounce the player into a wall and
        // make the next gate impossible to reach.
        // The visible Peach Castle front door is at z≈-4.3 within the plaza,
        // while the logical bidirectional gate lives at the north map edge.
        // Returning via the throne-room south door must emerge where the
        // player entered, not behind the castle at the abstract map boundary.
        // Map teleports (without a paired gate key) retain normal spawn rules.
        const fromPeachCastleDoor = active.id === 'mario' &&
          oldRoom?.area.id === 'peachCastle' && id === 'mushroom' &&
          gate?.target === PEACH_CASTLE.entranceTarget && gate.mode === 'walk';
        const visibleDoorExit = fromPeachCastleDoor
          ? { x: PEACH_CASTLE.doorX, z: PEACH_CASTLE.useZ }
          : null;
        const returnArrival = visibleDoorExit
          ? safeArrivalNearVisibleDoor(next.area, next.colliders, visibleDoorExit, player.radius)
          : null;
        // For a genuine walk-through, keep the player's position within the
        // opening and rotate the camera by the SAME transform used to render
        // the neighbouring room. This makes the view reversible A <-> B.
        const oldGate = gate && oldRoom?.area.gates.find(candidate =>
          candidate.key === gate.key && candidate.target === id);
        const continuousArrival = (!visibleDoorExit && oldGate && gate)
          ? continuousDoorArrival({
              world: active.id, source: oldRoom.area, destination: next.area,
              from: oldGate, to: gate, position: oldPos,
              colliders: next.colliders, radius: player.radius,
            })
          : null;
        const arrival = returnArrival ?? continuousArrival ??
          safeRoomArrival(next.area, next.colliders, gate, player.radius);
        if (!arrival) throw new Error(`${next.area.name}: 안전한 도착 공간이 없습니다`);
        player.pos.set(arrival.x, arrival.floorY, arrival.z);
        // Ground the initial Rainbow Road spawn before the first rendered frame.
        settleRainbowFooting();
        if (!arrival.safe) console.warn(`[Movie Worlds] ${next.area.name}: 모든 진입 후보에 장애물, 지도 이동은 허용`);
        lastTransitionContinuous = !!continuousArrival;
        cameraYaw = fromPeachCastleDoor
          ? Math.PI // camera behind player, looking from castle towards plaza (+Z)
          : continuousArrival
            ? transformViewHeading(oldYaw, {yaw:continuousArrival.heading})
            : (gate ? Math.atan2(gate.dx, gate.dz) : next.area.entryYaw ?? 0);

        // 잘못된 출입 좌표 때문에 카메라 또는 충돌 계산이 무너지지 않도록 한다.
        if (![player.pos.x, player.pos.y, player.pos.z, cameraYaw].every(Number.isFinite)) {
          throw new Error('유효하지 않은 장소 진입 좌표');
        }
        player.obj.rotation.y = fromPeachCastleDoor
          ? 0
          : continuousArrival
            ? transformViewHeading(oldPlayerYaw,{yaw:continuousArrival.heading})
            : cameraYaw + Math.PI;
        player.lookAt = null;
        previous.copy(player.pos);
        cooldown = 0.26;
        setEnvironment();
        items.enter({
          world: active.id,
          area: id,
          group: next.group,
          width: next.area.width,
          depth: next.area.depth,
          deck: () => room?.stairs?.decks?.[floor],
        });
        missionPanel.show(active.id, progress.state);
        document.body.dataset.filmWorld = active.id;
        window.dispatchEvent(new CustomEvent('movie-worlds-location', {
          detail: { world: active.id, title: active.label, area: next.area.name, recovered: !!next.emergency }
        }));
      },
      () => {
        if (createdRoom && createdRoom !== oldRoom) {
          createdRoom.group.visible = false;
          createdRoom.elsaCastle?.setVisible(false);
        }
        room = oldRoom;
        lastTransitionContinuous = false;
        if (oldRoom) {
          oldRoom.group.visible = true;
          oldRoom.elsaCastle?.setVisible(true);
        }
        if (!visited) active.seen.delete(id);
        floor = oldFloor;
        colliders.splice(0, colliders.length, ...oldColliders);
        player.pos.copy(oldPos);
        player.obj.rotation.y = oldPlayerYaw;
        player.lookAt = oldLook;
        cameraYaw = oldYaw;
        previous.copy(oldPrevious);
        if (oldRoom) {
          try {
            setEnvironment();
            items.enter({
              world: active.id,
              area: oldRoom.area.id,
              group: oldRoom.group,
              width: oldRoom.area.width,
              depth: oldRoom.area.depth,
              deck: () => room?.stairs?.decks?.[floor],
            });
          } catch (recoveryError) {
            console.error('[Movie Worlds] 아이템/환경 복원 오류', recoveryError);
          }
        }
      }
    );

    if (!outcome.ok) throw outcome.error;
    spellbook.enter(active?.id, room);
    if (active?.id === 'frozen') frozenSisters.onEnter(id);
    return true;
  }

  function open(world) {
    projectGallery.close();
    releaseLobbySeat();
    avatar?.action(null);
    active = world;
    document.body.dataset.filmWorld = world.id;
    try {
      try {
        world.routines.prepare();
      } catch (error) {
        // Broken NPC schedules must not block an entire film entrance.
        world.routinesBroken = true;
        console.error(`[Movie Worlds] ${world.id} NPC 시간표 준비 실패`, error);
        missionPanel.message(`${world.label}: NPC 일부가 멈췄지만 장소 탐험은 계속 가능해.`);
      }
      lobby.visible = false;
      world.group.visible = true;
      ground.visible = false;
      dog.obj.visible = false;
      ballMesh.visible = false;

      enterRoom(world.layout.entry);
      applyAvatar();
      adventures.leave();
      story.leave();
      return true;
    } catch (error) {
      console.error(`[Movie Worlds] ${world.label} 입장 실패:`, error);
      // Roll back as a single transaction; do not leave an invalid active
      // world which causes the subsequent frames to crash repeatedly.
      try { returnToCinema(); }
      catch (recoveryError) {
        console.error('[Movie Worlds] 영화관 복귀 중 추가 오류:', recoveryError);
        active = room = null;
        lobby.visible = true;
        world.group.visible = false;
        ground.visible = groundVisible;
        dog.obj.visible = dogVisible;
        ballMesh.visible = ballVisible;
      }
      missionPanel.message(`입장 실패: ${world.label} · ${error.message}`);
      return false;
    }
  }

  function endDialogue() {
    speaker = null;
    room?.cast.close();
  }

  function returnToCinema(openScreeningAfterReturn = false) {
    roomVista.clear();
    room?.companionWalk?.stop();
    room?.workplaceLife?.reset();
    room?.socialLife?.reset();
    spellbook.leave();
    room?.elsaCastle?.setVisible(false);
    room?.wandLesson?.cancel();
    cinemaExhibits.close();
    if (screeningRoom.openNow) { screeningRoom.close(); return true; }
    if (!active && !vortex.active) {
      return false;
    }

    fixtureFocus = null;
    closeMemoryPanel();
    kongDuel.leave();
    adventures.leave();
    story.leave();
    frozenSisters.leaveWorld();
    clearMapTravel();
    avatar?.action(null);
    vortex.cancel(player);
    dialogue.close();
    wardrobe.close();
    broom.stop();
    stopKart();
    items.cancel();

    if (ride) {
      stopRide();
    }

    boarding?.board.setOpen(0);
    boarding = passage = climb = null;
    cover.hidden = true;
    cover.textContent = '';

    map.hide();
    missionPanel.hide();

    if (active) {
      if (room) room.group.visible = false;
      active.entry.group.visible = true;
      active.group.visible = false;
    }

    active = room = null;
    document.body.dataset.filmWorld = 'lobby';
    floor = 0;
    cooldown = 0;

    lobby.visible = true;
    ground.visible = groundVisible;
    dog.obj.visible = dogVisible;
    ballMesh.visible = ballVisible;

    colliders.splice(
      0,
      colliders.length,
      ...lobbyColliders
    );

    scene.background = lobbySky;
    scene.fog = lobbyFog;
    scene.environmentIntensity = lobbyReflections;

    if (librarySun) {
      librarySun.intensity = lobbySun;
    }

    player.pos.set(...CINEMA_HOME.position);
    items.enter(lobbyContext);
    applyAvatar();

    lastTransitionContinuous = false;
    cameraYaw = CINEMA_HOME.yaw;
    player.obj.rotation.y = cameraYaw + Math.PI;
    player.lookAt = null;
    player.emote = 0;

    previous.copy(player.pos);
    setPrompt('');
    if (openScreeningAfterReturn) screeningRoom.open(null, true);

    return true;
  }

  function selectRideCamera(shot) {
    if (!ride || map.openNow) {
      return;
    }

    ride.journey.choose(shot);
    rideHud.select(shot);
  }

  function startRide(
    gate,
    definition,
    completedBoarding = null
  ) {
    roomVista.clear();
    if (!journeys.has(definition.key)) {
      journeys.set(
        definition.key,
        createJourney(definition)
      );
    }

    const journey = journeys.get(definition.key);

    const departure = completedBoarding?.departure ?? {
      pos: player.pos.clone(),
      obj: {
        rotation: {
          y: player.obj.rotation.y,
        },
      },
    };

    ride = {
      gate,
      journey,
      departure,
      elapsed: 0,
    };

    journey.reset(
      definition.reverse,
      !!completedBoarding
    );

    room.group.visible = false;
    scene.add(journey.group);

    scene.background = journey.sky;
    scene.fog = journey.fog;
    scene.environmentIntensity = journey.reflections;

    if (librarySun) {
      librarySun.intensity = 0.29;
    }

    player.lookAt = null;
    journey.update(0, 1 / 60, player);

    rideHud.show(
      room.area.name,
      active.layout.byId[gate.target].name,
      journey.type
    );

    cover.dataset.effect = 'arrive';
    cover.hidden = false;
    cover.textContent = '';
    cover.style.opacity = '1';

    setPrompt('');
  }

  function boardTrain(route) {
    const plan = planTrainBoarding(
      route,
      player.pos,
      room.area,
      colliders,
      player.radius
    );

    if (!plan) {
      return;
    }

    const departure = {
      pos: player.pos.clone(),
      obj: {
        rotation: {
          y: player.obj.rotation.y,
        },
      },
    };

    boarding = {
      ...createBoarding(plan, player.pos),
      departure,
    };

    player.lookAt = null;

    cover.dataset.effect = 'arrive';
    cover.textContent = '';
    cover.style.opacity = '0';
    cover.hidden = false;

    setPrompt('열차에 타는 중');
  }

  function updateBoarding(dt) {
    const done = advanceBoarding(
      boarding,
      player,
      dt
    );

    cover.style.opacity = String(boarding.fade);

    if (!done) {
      return;
    }

    const completed = boarding;
    const { gate } = completed.board;

    completed.board.setOpen(0);
    boarding = null;

    startRide(
      gate,
      chooseJourney(active.id, room.area.id, gate),
      completed
    );
  }

  function stopRide() {
    if (!ride) {
      return;
    }

    const { journey, departure } = ride;

    journey.group.removeFromParent();
    ride = null;

    rideHud.hide();
    cover.hidden = true;
    room.group.visible = true;

    player.pos.copy(departure.pos);
    player.obj.rotation.y = departure.obj.rotation.y;

    setEnvironment();
  }

  function updateRide(dt) {
    if (map.openNow) {
      return false;
    }

    const { gate, journey } = ride;

    ride.elapsed += dt;

    const done = journey.update(
      ride.elapsed,
      dt,
      player
    );

    rideHud.showProgress(
      journey.progress,
      journey.label()
    );

    const remain = journey.duration - ride.elapsed;

    cover.style.opacity = String(
      ride.elapsed < 0.48
        ? 1 - ride.elapsed / 0.48
        : 1 - THREE.MathUtils.smoothstep(remain, 0, 0.53)
    );

    if (!done) {
      return false;
    }

    stopRide();
    try {
      enterRoom(gate.target, gate.key);
    } catch (error) {
      return failMapTravel(error);
    }

    cover.hidden = false;
    cover.style.opacity = '1';

    passage = {
      gate,
      effect: 'arrive',
      start: player.pos.clone(),
      elapsed: 0.43,
      swapped: true,
      duration: TRAVEL_TIME.arrive,
    };

    return true;
  }

  function failMapTravel(error) {
    console.error('[Movie Worlds] 지도 장소 이동 실패:', error);
    passage = null;
    clearMapTravel();
    cover.hidden = true;
    cover.style.opacity = '0';
    cover.textContent = '';
    player.lookAt = null;
    setPrompt('지도 이동 오류 · R 영화관 복귀');
    const detail = String(error?.message ?? error ?? '알 수 없는 오류').slice(0, 120);
    missionPanel.message(`장소 이동 실패: ${detail} · 이전 장소 유지 · Tab 지도로 재시도`);
    return false;
  }

  function teleportTo(id) {
    if (
      !active || !active.layout.byId[id] ||
      vortex.active || passage || boarding || climb ||
      speaker || wardrobe.openNow || items.busy || fixtureFocus
    ) return false;

    if (id === room.area.id && !ride) return true;
    // A running minigame should not silently disable the world map.
    // End it cleanly before the requested move, preserving saved rewards.
    if (adventures.playing) adventures.stopChallenge('지도 이동을 위해 진행 중인 도전을 종료했어.');

    try {
      const destination = selectMapDestination(active.layout, id, room.area.id);
      if (!destination) return false;
      broom.stop();
      stopKart();
      if (ride) stopRide();
      markMapTravel(id);
      startPassage(destination);
      return true;
    } catch (error) {
      return failMapTravel(error);
    }
  }

  function startPassage(gate) {
    if (!active?.layout?.byId?.[gate?.target]) {
      missionPanel.message('연결된 목적지를 찾을 수 없어. Tab 지도에서 다른 장소를 선택해 줘.');
      return false;
    }
    const definition =
      gate.mode === 'ride'
        ? chooseJourney(active.id, room.area.id, gate)
        : null;

    if (definition) {
      startRide(gate, definition);
      return;
    }

    const effect = gate.effect ?? 'walk';

    passage = {
      gate,
      effect,
      elapsed: 0,
      swapped: false,
      start: player.pos.clone(),
      duration: TRAVEL_TIME[effect] ?? TRAVEL_TIME.walk,
    };

    cover.dataset.effect = effect;
    cover.textContent = gate.mode === 'ride'
      ? gate.label
      : effect === 'map'
        ? movingToMessage(active.layout.byId[gate.target]?.name)
        : '';
    cover.style.opacity = '0';
    cover.hidden = false;

    setPrompt('');
  }

  function updatePassage(dt) {
    passage.elapsed += dt;

    const {
      gate,
      effect,
      start,
      duration,
    } = passage;

    const t = Math.min(
      1,
      passage.elapsed / duration
    );

    let changed = false;

    const fadeIn = THREE.MathUtils.smoothstep(t, 0.02, 0.24);
    const fadeOut = 1 - THREE.MathUtils.smoothstep(t, 0.78, 0.98);
    cover.style.opacity = String(Math.min(fadeIn, fadeOut));

    if (effect === 'magic' && !passage.swapped) {
      const dist =
        1.40 * THREE.MathUtils.smoothstep(t, 0, 0.52);

      player.pos.set(
        start.x + gate.dx * dist,
        start.y,
        start.z + gate.dz * dist
      );
    }

    if (effect === 'pipe' && !passage.swapped) {
      player.pos.copy(start).lerp(
        inward(gate, 0.6),
        THREE.MathUtils.smoothstep(t, 0, 0.49)
      );

      player.obj.rotation.y = Math.atan2(
        gate.dx,
        gate.dz
      );
    }

    if (t >= 0.42 && !passage.swapped) {
      // 새 장소가 초기화 도중 예외를 던져도 검은 로딩 화면에 갇히지 않는다.
      try {
        enterRoom(gate.target, gate.key);
        passage.swapped = true;
        changed = true;
      } catch (error) {
        return failMapTravel(error);
      }
    }

    // Keep the collision-checked destination after the scene swap.
    // Moving to a fixed doorway inset here could put the character inside
    // geometry or a pipe collider after an otherwise successful arrival.

    if (t === 1) {
      if (effect === 'map') clearMapTravel();
      passage = null;
      cover.hidden = true;
      cover.textContent = '';
    }

    return changed;
  }

  function startKart() {
    if (!room?.kart || room.kart.driving) return false;
    player.lookAt = null;
    const pet=featureOn('pets') ? kartPetSource?.() : null;
    if (!room.kart.start(player, pet)) return false;
    avatar?.action('kart-seat');
    document.body.classList.add('cv-kart-riding');
    kartHud.hide();
    kartRaceUi.setStartAction(()=>{
      if (room?.kart?.beginCountdown?.()) kartRaceUi.show(room.kart);
    });
    kartRaceUi.show(room.kart);
    setPrompt('');
    return true;
  }

  function stopKart(reportedResult = false) {
    if (adventures?.type === 'kart') adventures.stopChallenge?.('카트 경기를 종료했어.');
    if (!room?.kart?.driving) {
      return false;
    }

    room.kart.stop();
    avatar?.action(null);
    kartHud.hide();
    kartRaceUi.hide();
    document.body.classList.remove('cv-kart-riding');

    previous.copy(player.pos);
    cooldown = 0.22;
    if (!reportedResult) story.onKartResult({type:'cancel'});
    return true;
  }

  function updateKart(dt, keys) {
    if (map.openNow) return;
    const lap = room.kart.update(dt, keys);
    kartRaceUi.show(room.kart);
    if (room.kart.status === 'staged' || room.kart.status === 'countdown') { kartHud.hide(); return; }
    const result = room.kart.takeResult();

    if (lap !== null && result?.type === 'finish') {
      adventures.onKartLap();
      const best = progress.state.bestKartLap;
      if (best === null || lap < best) {
        progress.state.bestKartLap = lap;
        missions.commit('레인보우 로드 최고 기록 · ' + lap.toFixed(1) + '초');
      }
      const bestRank = Number(progress.state.bestKartRank);
      if (!bestRank || result.rank < bestRank) {
        progress.state.bestKartRank = result.rank;
        progress.save();
      }
      stopKart(true);
      if (!story.onKartResult(result)) {
        missionPanel.message(`🏁 레인보우 로드 ${result.rank}위 · ${lap.toFixed(1)}초 완주!`);
      }
      return;
    }
    if (result?.type === 'fall' || result?.type === 'ambush') {
      stopKart(true);
      if (!story.onKartResult(result)) {
        missionPanel.message(result.type === 'ambush'
          ? '🐢 쿠파 군단 공격에 당했어! Shift 회피를 사용해 다시 도전해 봐.'
          : '💫 코스 밖으로 추락! 실패했어. E로 다시 카트에 탑승해 도전해 봐.');
      }
      return;
    }
    kartHud.show(room.kart, progress.state.bestKartLap);
  }

  function nearestStair() {
    if (!room.stairs) {
      return null;
    }

    for (const stair of room.stairs.links) {
      if (
        stair.from !== floor &&
        stair.to !== floor
      ) {
        continue;
      }

      const up = stair.from === floor;
      const node = stairPoint(stair, 0, up ? 0 : 1);

      if (distance(node.x, node.z) < 1.87) {
        return { stair, up };
      }
    }

    return null;
  }

  function startStair(approach) {
    const { stair, up } = approach;

    climb = {
      stair,
      up,
      elapsed: 0,
      start: player.pos.clone(),
    };

    stair.root.rotation.y = stair.yaw;
    setPrompt('');
  }

  function updateStair(dt) {
    const { stair, up, start } = climb;

    const fromY = room.stairs.floors[stair.from];
    const toY = room.stairs.floors[stair.to];

    climb.elapsed += dt;

    const align = THREE.MathUtils.clamp(
      climb.elapsed / 0.25,
      0,
      1
    );

    const t = THREE.MathUtils.clamp(
      (climb.elapsed - 0.25) / 3.52,
      0,
      1
    );

    const travel = THREE.MathUtils.smoothstep(t, 0, 1);
    const along = up ? travel : 1 - travel;
    const lift = Math.ceil(along * stair.steps) / stair.steps;
    const swing = stair.swing ?? 0.31;
    const yaw = stair.yaw + swing * Math.sin(Math.PI * t);

    stair.root.rotation.y = yaw;

    const point = stairPoint(
      stair,
      THREE.MathUtils.lerp(fromY, toY, lift),
      along,
      yaw
    );

    player.pos.copy(point).lerp(start, 1 - align);
    player.obj.rotation.y = up ? yaw + Math.PI : yaw;

    if (t === 1) {
      setFloor(up ? stair.to : stair.from);
      previous.copy(player.pos);
      climb = null;
      cooldown = 0.22;
    }
  }

  function isAbstractPeachMapDoor(gate) {
    return isAbstractPeachCastleGate(active?.id, room?.area.id, gate);
  }

  function nearestInteraction() {
    const kart = room.kart;

    if (
      kart &&
      distance(kart.launch[0], kart.launch[2]) < 5.5
    ) {
      return {
        label: 'E · 카트 운전석에 앉기 (경기는 출발 버튼으로 시작)',
        run: startKart,
      };
    }

    // Doorways must take precedence over nearby decorative props. Otherwise
    // E can repeatedly activate a prop while the actual route never opens.
    // The visible Peach Castle door is inside the plaza, not on the abstract
    // north map boundary. Reuse the original bidirectional gate transition.
    if (nearPeachCastleDoor(active?.id, room.area.id, floor, player.pos.x, player.pos.z)) {
      const palaceGate = room.area.gates.find(gate =>
        gate.target === PEACH_CASTLE.entranceTarget && gate.mode === 'walk');
      if (palaceGate) return {
        label: 'E · 피치 성 정문으로 들어가기',
        run: () => startPassage(palaceGate),
      };
    }
    const directGate = nearbyWalkGate(room.area, player.pos, floor, 2.55);
    if (directGate && !isAbstractPeachMapDoor(directGate)) return {
      label: `E 이동 · ${active.layout.byId[directGate.target]?.name ?? directGate.label}`,
      run: () => startPassage(directGate),
    };
    const directTrain = nearbyTrain(room.trainRoutes, player.pos, floor);
    if (directTrain) return {
      label: 'E 키로 탑승 · ' + directTrain.gate.label,
      run: () => boardTrain(directTrain),
    };
    const directRide = room.area.gates.find(gate =>
      gate.mode === 'ride' && gate.effect !== 'train' &&
      gateAt(gate, player.pos, floor, 2.55));
    if (directRide) return {
      label: 'E ' + directRide.label,
      run: () => startPassage(directRide),
    };

    let closest = null;
    const local = localAction();
    let best = local?.distance ?? Infinity;

    for (const item of room.interactables) {
      if (
        (item.floor ?? 0) !== floor ||
        item.enabled?.() === false
      ) {
        continue;
      }

      const gap = distance(item.x, item.z);

      if (gap < Math.min(best, item.radius ?? 2)) {
        closest = item;
        best = gap;
      }
    }

    if (closest) {
      return {
        label:
          typeof closest.label === 'function'
            ? closest.label()
            : closest.label,
        run: closest.run,
      };
    }

    if (local) {
      return local;
    }

    // Walking through the gate is still supported; E provides a reliable
    // fallback when scenery / a collider blocks the final half-metre.
    const walkGate = nearbyWalkGate(room.area, player.pos, floor);
    if (walkGate && !isAbstractPeachMapDoor(walkGate)) {
      return {
        label: `E 이동 · ${active.layout.byId[walkGate.target]?.name ?? walkGate.label}`,
        run: () => startPassage(walkGate),
      };
    }

    const stairs = nearestStair();

    if (stairs) {
      const to = stairs.up
        ? stairs.stair.to
        : stairs.stair.from;

      const name = getFloorName(room.area, to);

      const description =
        stairs.stair.swing === 0
          ? '계단'
          : '움직이는 대계단';

      return {
        label:
          'E ' +
          description +
          ' · ' +
          name +
          (stairs.up ? ' 올라가기' : ' 내려가기'),
        run: () => startStair(stairs),
      };
    }

    const train = nearbyTrain(
      room.trainRoutes,
      player.pos,
      floor
    );

    if (train) {
      return {
        label: 'E 키로 탑승 · ' + train.gate.label,
        run: () => boardTrain(train),
      };
    }

    const nearbyRide = room.area.gates.find(
      gate =>
        gate.mode === 'ride' &&
        gate.effect !== 'train' &&
        gateAt(gate, player.pos, floor, 2.55)
    );

    if (nearbyRide) {
      return {
        label: 'E ' + nearbyRide.label,
        run: () => startPassage(nearbyRide),
      };
    }

    return null;
  }

  function interact() {
    if (room?.kart?.driving && !map.openNow) {
      return stopKart();
    }

    if (
      vortex.active ||
      passage ||
      boarding ||
      ride ||
      climb ||
      map.openNow ||
      wardrobe.openNow ||
      items.busy ||
      cinemaExhibits.openNow || frozenSisters.busy || story.busy
    ) {
      return false;
    }

    if (!active) {
      const portal = nearestPortal();
      if (portal) {
        // Give the physical screening-room door priority over the poster
        // information hotspots, which are also located on the rear wall.
        releaseLobbySeat();
        avatar?.action(null);
        setPrompt('');
        screeningRoom.open();
        return false;
      }
      const local = localAction();
      if (local) local.run();
      return false;
    }

    if (speaker) {
      dialogue.close();
      return false;
    }

    // At the starting grid the kart itself takes precedence over an NPC
    // standing nearby. E always boards; it never begins racing immediately.
    if (room?.kart && !room.kart.driving &&
        distance(room.kart.launch[0], room.kart.launch[2]) < 5.5) {
      startKart();
      return false;
    }
    // Story NPCs with a floating ! get E-key priority over nearby props.
    // Otherwise a large decorative hitbox can make the story unplayable.
    const guideNpc = story.nearbyNpc(room, player.pos, floor);
    if (guideNpc && featureOn('npcDialogue')) {
      speaker = guideNpc;
      if(active?.id==='mario' && guideNpc.id==='dk')guideNpc.ally=progress.state.marioKongAlly===true;
      room.cast.speak(guideNpc);
      dialogue.open(guideNpc, endDialogue);
      return false;
    }
    const action = nearestInteraction();

    if (action) {
      action.run();
      return false;
    }

    const npc = room.cast.findClosest(
      player.pos,
      floor
    );

    if (npc && featureOn('npcDialogue')) {
      speaker = npc;
      if(active?.id==='mario' && npc.id==='dk')npc.ally=progress.state.marioKongAlly===true;
      room.cast.speak(npc);
      dialogue.open(npc, endDialogue);
    }

    return false;
  }

  function handleKey(event) {
    if (spellbook.openNow || spellbook.busy) return spellbook.key(event);
    if (isMemoryPanelOpen()) {
      if (event.code === 'Escape') closeMemoryPanel();
      return true;
    }
    if (kongDuel.key(event)) return true;
    if (cinemaExhibits.handleKey(event)) return true;
    if (frozenSisters.handleKey(event)) return true;
    if (story.key(event)) return true;
    const activityBeforeKey = adventures.type;
    if (adventures.key(event)) {
      if (event.code === 'Escape' && activityBeforeKey === 'quidditch' && broom.active) broom.land();
      if (event.code === 'Escape' && activityBeforeKey === 'kart') stopKart();
      return true;
    }
    if (broom.active) {
      if (
        event.code === 'KeyE' ||
        event.code === 'Escape'
      ) {
        broom.land();
      }

      return ![
        'KeyW',
        'KeyS',
        'KeyA',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
        'KeyQ',
        'ShiftLeft',
        'ShiftRight',
        'KeyM',
      ].includes(event.code);
    }

    if (
      event.code === 'KeyB' &&
      active?.id === 'wizard' &&
      ['grounds', 'pitch'].includes(room.area.id) &&
      !dialogue.openNow &&
      !map.openNow &&
      !wardrobe.openNow &&
      !items.busy &&
      !items.occupied &&
      !passage &&
      !ride &&
      !climb
    ) {
      if (!event.repeat) {
        broom.start(room);
        avatar?.action('drive');
      }

      return true;
    }

    if (fixtureFocus) return true;

    if (wardrobe.openNow) {
      if (event.code === 'Escape') {
        wardrobe.close();
        return true;
      }

      return false;
    }

    if (
      vortex.active ||
      passage ||
      boarding ||
      climb ||
      items.busy
    ) {
      return true;
    }

    if (dialogue.handleKey(event)) {
      return true;
    }
    // NPC dialogue is modal: never let V/I/J/Q or movement keys open a
    // second panel or begin an action behind the conversation.
    if (dialogue.openNow) return true;

    if (map.openNow) {
      if (event.code === 'Escape') {
        if (!event.repeat) {
          map.close();
        }

        return true;
      }

      if (event.code === 'Tab') {
        if (!event.repeat) {
          map.stepFocus(event.shiftKey ? -1 : 1);
        }

        return true;
      }

      return (
        event.code !== 'Enter' &&
        event.code !== 'Space'
      );
    }

    if (active && event.code === 'Tab' && featureOn('map')) {
      if (!event.repeat) {
        map.open();
      }

      return true;
    }

    if (room?.kart?.driving) {
      if (!event.repeat && (event.code === 'Escape' || event.code === 'KeyE')) {
        stopKart();
        return true;
      }
      if (!event.repeat && (event.code === 'Enter' || event.code === 'NumpadEnter') && room.kart.raceReady) {
        room.kart.beginCountdown();
        kartRaceUi.show(room.kart);
        return true;
      }
      // Staged / counting down: don't let held W move the kart early.
      return room.kart.status !== 'racing' || (event.code !== 'KeyM' && !drivingKey(event.code));
    }

    if (active?.id === 'wizard' && !ride && !broom.active && !speaker &&
        !dialogue.openNow && !map.openNow && !items.busy && !passage &&
        !boarding && !climb && !fixtureFocus && !story.busy && !adventures.busy) {
      if (spellbook.key(event)) return true;
    }

    if (!ride && avatar) {
      if (event.code === 'KeyV' && featureOn('wardrobe')) {
        if (!event.repeat) {
          wardrobe.open(active?.id ?? 'lobby', true);
        }

        return true;
      }

      if (event.code === 'KeyI' && featureOn('inventory')) {
        if (!event.repeat) {
          items.toggleInventory();
        }

        return true;
      }

      if (
        event.code === 'KeyG' &&
        items.occupied
      ) {
        if (!event.repeat) {
          items.drop();
        }

        return true;
      }

      if (
        event.code === 'KeyF' &&
        items.occupied
      ) {
        if (!event.repeat) {
          items.use();
        }

        return true;
      }
    }

    if (active && event.code === 'KeyJ') {
      if (!event.repeat) {
        missionPanel.toggle(progress.state);
      }

      return true;
    }

    if (ride) {
      const digit = /^(?:Digit|Numpad)([0-3])$/.exec(
        event.code
      );

      if (digit) {
        if (!event.repeat) {
          selectRideCamera(
            digit[1] === '0'
              ? null
              : Number(digit[1]) - 1
          );
        }

        return true;
      }

      return ![
        'KeyR',
        'Enter',
        'Space',
      ].includes(event.code);
    }

    return false;
  }

  function settleRainbowFooting(dt = 1 / 60) {
    if (room?.area.id !== 'rainbow' || !room.rainbowSurface || floor !== 0) return;
    // The scenery platform is at Y=0, but the actual Rainbow Road has climbs
    // and even overlaps its XZ footprint. The player must stand on the visible
    // surface, never continue walking below it with Y frozen at zero.
    const p = player.pos;
    const platformY = Number.isFinite(room.area.walkHeight) ? room.area.walkHeight : 0;
    rainbowFootRayOrigin.set(p.x, 64, p.z);
    rainbowFootRay.set(rainbowFootRayOrigin, rainbowFootDown);
    rainbowFootRay.far = 96;
    room.rainbowSurface.updateWorldMatrix(true, false);
    const contacts = rainbowFootRay.intersectObject(room.rainbowSurface, false);
    const roadY = rainbowWalkingHeight(contacts, p.y, platformY);
    if (roadY !== null) {
      // Snap to a real surface: interpolation leaves part of the avatar inside.
      p.y = roadY;
    } else {
      // Step off the track onto the normal platform without a sudden Y teleport.
      p.y = Math.max(platformY, p.y - Math.max(0, dt) * 13);
    }
  }

  function keepInRoom(dt = 1 / 60) {
    const { width, depth } = room.area;

    const deck =
      room.stairs?.decks?.[floor] ??
      room.area.walkBounds;

    player.pos.x = THREE.MathUtils.clamp(
      player.pos.x,
      -width / 2 + 0.04,
      width / 2 - 0.04
    );

    player.pos.z = THREE.MathUtils.clamp(
      player.pos.z,
      -depth / 2 + 0.04,
      depth / 2 - 0.04
    );

    if (deck) {
      player.pos.x = THREE.MathUtils.clamp(
        player.pos.x,
        ...deck.x
      );

      player.pos.z = THREE.MathUtils.clamp(
        player.pos.z,
        ...deck.z
      );
    }
    settleRainbowFooting(dt);
  }

  function update(time, keys, viewYaw = undefined) {
    // The 3D camera can be rotated freely. Cache its REAL direction before a
    // doorway transition, instead of restoring a hard-coded north/south view.
    if (Number.isFinite(viewYaw) && !passage && !ride && !boarding && !climb) {
      cameraYaw = viewYaw;
    }
    const dt =
      timeOfLastUpdate === undefined
        ? 1 / 60
        : THREE.MathUtils.clamp(
          time - timeOfLastUpdate,
          0,
          0.05
        );

    timeOfLastUpdate = time;
    // Physical doors start closed and swing/slide automatically at approach.
    // Visual-only leaves never block the logical gate or the player's collider.
    for (const door of room?.group?.userData?.autoDoors ?? []) {
      const target = automaticDoorTarget(door.gate, player.pos, floor);
      door.open = THREE.MathUtils.damp(door.open, target, 5.2, dt);
      if (door.kind === 'slide') {
        door.panel.position.y = door.open * 3.0;
      } else {
        door.hinges[0].rotation.y = -door.open * Math.PI * .54;
        door.hinges[1].rotation.y = door.open * Math.PI * .54;
      }
    }
    cinemaExhibits.update(time);

    if (fixtureFocus) {
      fixtureFocus.elapsed += dt;
      if (fixtureFocus.elapsed >= fixtureFocus.duration) {
        fixtureFocus = null;
        avatar?.action(null);
      }
    }
    missionPanel.update(dt);
    adventures.cooldown(dt);

    if (!ride) {
      items.update(dt);
    }

    let changed = vortex.update(
      dt,
      player,
      open
    );
    // Pause the cinematic timeline while the making-of exhibit is being read.
    const requestedFilm = projectGallery.openNow ? null : screeningRoom.update(dt);
    if (requestedFilm) {
      const targetWorld = worlds.find(w => w.id === requestedFilm);
      // Match the movie selected on the screen to the existing film world.
      if (targetWorld) changed = open(targetWorld) || changed;
    }
    if (screeningRoom.openNow) {
      setPrompt('');
      previous.copy(player.pos);
      return changed;
    }

    if (lobbySeat && !active) {
      player.pos.x = lobbySeat.x;
      player.pos.y = lobbySeat.y ?? 0.38;
      player.pos.z = lobbySeat.z;
      player.obj.rotation.y = lobbySeat.yaw ?? 0;
      setPrompt('E · 자리에서 일어나기');
      previous.copy(player.pos);
      return changed;
    }

    if (!room && !vortex.active && !map.openNow && !wardrobe.openNow && !items.busy && !cinemaExhibits.openNow) {
      const entrance = CINEMA_SCREENING_ENTRANCE;
      const dx = entrance.x - player.pos.x;
      const dz = entrance.z - player.pos.z;
      const nearDoor = Math.hypot(dx, dz) < 2.2;
      const towardDoor = (player.pos.x - previous.x) * dx + (player.pos.z - previous.z) * dz > 0.0005;
      const forwardHeld = keys?.has('KeyW') || keys?.has('ArrowUp');
      if (nearDoor && (towardDoor || forwardHeld)) autoLobbyEntry += dt;
      else autoLobbyEntry = 0;
      if (autoLobbyEntry > 0.12) {
        autoLobbyEntry = 0;
        setPrompt('');
        screeningRoom.open();
        previous.copy(player.pos);
        return changed;
      }
    } else {
      autoLobbyEntry = 0;
    }

    cooldown = Math.max(0, cooldown - dt);

    if (broom.active) {
      if (
        !map.openNow &&
        broom.update(dt, keys)
      ) {
        avatar?.action(null);
      }
    } else if (boarding) {
      updateBoarding(dt);
    } else if (ride) {
      changed = updateRide(dt) || changed;
    } else if (passage) {
      changed = updatePassage(dt) || changed;
    } else if (climb) {
      updateStair(dt);
    } else if (room?.kart?.driving) {
      updateKart(dt, keys);
    } else if (room) {
      const gate =
        !speaker &&
        !vortex.active &&
        !map.openNow &&
        !wardrobe.openNow &&
        !items.busy &&
        cooldown === 0 &&
        room.area.gates.find(
          candidate =>
            candidate.mode === 'walk' &&
            !isAbstractPeachMapDoor(candidate) &&
            gateAt(candidate, player.pos, floor, 1.65) &&
            (
              (player.pos.x - previous.x) * candidate.dx +
              (player.pos.z - previous.z) * candidate.dz
            ) > 0.008
        );

      const intoPeachDoor = active?.id === 'mario' && room.area.id === 'mushroom' &&
        nearPeachCastleDoor(active.id, room.area.id, floor, player.pos.x, player.pos.z) &&
        player.pos.z < PEACH_CASTLE.useZ + .65 &&
        (previous.z - player.pos.z) > .018;
      const peachGate = intoPeachDoor ? room.area.gates.find(g =>
        g.mode === 'walk' && g.target === PEACH_CASTLE.entranceTarget) : null;
      if (gate && !kongDuel.playing) {
        startPassage(gate);
      } else if (peachGate && !kongDuel.playing) {
        startPassage(peachGate);
      } else {
        keepInRoom(dt);
      }
    }

    // Preview the *real* adjacent geometry, aligned so the outgoing bridge,
    // road or indoor doorway matches the incoming scene. Never activate its
    // NPCs, collisions or quests; pause previews during travel and cutscenes.
    if (passage && !passage.swapped) {
      // Keep the neighbouring geometry visible during the first half of the
      // doorway fade. enterRoom() clears it at the actual room swap, when the
      // cover is opaque, so neither bridge nor castle suddenly disappears.
    } else if (active && room && !passage && !ride && !boarding && !climb &&
        !vortex.active && !room.kart?.driving && !map.openNow && !kongDuel.playing) {
      // Even on the low preset the opposite shore/room must remain visible.
      // Limit to one neighbouring scene there to control memory and draw calls.
      roomVista.update(active, room, player.pos, floor,
        document.body.dataset.graphicsMode === 'low' ? 1 : 2);
    } else {
      roomVista.clear();
    }

    adventures.update(dt);
    story.update(dt);
    previous.copy(player.pos);

    // In the lobby the five offscreen worlds only serve as portal previews.
    // Animate them at about 8 FPS rather than simulating five entire NPC and
    // decoration systems on every display frame.  NPC schedules still use
    // absolute time, so travel and dialogue states stay consistent.
    const previewTick = !room && time - lastLobbyWorldRefresh >= .125;
    if (previewTick) lastLobbyWorldRefresh = time;
    for (const world of room ? [active] : previewTick ? worlds : []) {
      const current = room ?? world.entry;

      const nearPlayer =
        room && !ride ? player.pos : null;

      if (!world.routinesBroken) {
        try {
          world.routines.update(current, dt, time, speaker, nearPlayer);
        } catch (error) {
          world.routinesBroken = true;
          console.error(`[Movie Worlds] ${world.id} NPC 갱신 중단`, error);
          missionPanel.message('NPC 이동 오류를 건너뛰고 탐험을 계속할게.');
        }
      }

      if (ride) continue;

      // Realtime construction only ticks in the visible mountain scene.
      // Leaving the room pauses the show without touching portal navigation.
      if (room && current.elsaCastle) current.elsaCastle.update(dt);

      // The same safety gate is shared by resident greetings, social moments,
      // and workstations. No autonomous approach during quests or overlays.
      const ambientBusy = Boolean(speaker) || Boolean(ride) || Boolean(room?.kart?.driving) ||
        Boolean(broom.active) || Boolean(vortex.active) || Boolean(passage) ||
        Boolean(boarding) || Boolean(climb) || Boolean(story.busy) ||
        Boolean(kongDuel.playing) || Boolean(adventures.busy) || Boolean(room?.group.userData.heroScene) ||
        Boolean(map.openNow) || Boolean(wardrobe.openNow) || Boolean(items.busy) ||
        Boolean(spellbook.openNow) || Boolean(spellbook.busy) ||
        document.body.classList.contains('guided-story-active') ||
        document.body.classList.contains('cineverse-dialogue-open') ||
        document.body.classList.contains('cineverse-companion-activity-open') ||
        document.body.classList.contains('movie-photo-active') ||
        document.body.classList.contains('frozen-story-open');
      if (!current.castBroken) {
        try {
          if (room && current === room) contextNpcReactions.update({
            actors: current.cast?.actors || [], world: world.id, area: current.area.id,
            weather: readWeather(), hour: worldHourReader(), player: nearPlayer,
            seconds: time, busy: ambientBusy, room: current,
          });
          current.cast.update(dt, time, nearPlayer, floor, { busy: ambientBusy });
        } catch (error) {
          current.castBroken = true;
          console.error(`[Movie Worlds] ${world.id}/${current.area.id} 등장인물 오류`, error);
        }
      }
      // Ambient moments run only in the active, visible room. Dialogue,
      // stories and vehicles always take priority over NPC leisure actions.
      if (room && current === room) {
        current.companionWalk?.update(dt, time, nearPlayer, {
          busy: ambientBusy, floor, playerYaw: player.obj.rotation.y,
        });
        current.socialLife?.update(dt, time, nearPlayer, { busy: ambientBusy });
        const socialPair = current.socialLife?.current;
        current.workplaceLife?.update(dt, time, nearPlayer, {
          busy: ambientBusy,
          exclude: socialPair ? [socialPair.a, socialPair.b] : [],
        });
      }
      for (const effect of current.s.effects) {
        if (effect.disabled) continue;
        try { effect(time); }
        catch (error) {
          effect.disabled = true;
          console.error(`[Movie Worlds] ${world.id}/${current.area.id} 장식 효과 오류`, error);
        }
      }

      if (room && current === room && current.wandLesson) {
        try { current.wandLesson.update(dt, time); }
        catch (error) {
          current.wandLesson.cancel();
          console.error('[Movie Worlds] 호그와트 지팡이 마법 연출 오류', error);
        }
      }

      if (room && current === room && active?.id === 'wizard') {
        try { spellbook.update(dt, time); }
        catch (error) {
          spellbook.cancel();
          console.error('[Movie Worlds] 배우고 쓰는 지팡이 주문 오류',error);
        }
      }

      if (!climb && current.stairs) {
        for (const stair of current.stairs.links) {
          stair.root.rotation.y =
            stair.yaw +
            (stair.swing ?? 0.31) *
            0.56 *
            Math.sin(
              time * 0.91 + stair.from * 1.40
            );
        }
      }
    }

    // Override the moving NPC's final transform after its normal schedule tick.
    // The authentic Donkey Kong character model becomes the boss, not a dummy.
    kongDuel.update(dt);
    const guideInfo = room?.companionWalk?.guideStatus;
    const hideGuideHint = !guideInfo || !room || !!speaker || !!passage ||
      !!boarding || !!vortex.active || !!ride || !!climb ||
      !!room.kart?.driving || !!broom.active || !!story.busy ||
      !!dialogue.openNow || !!wardrobe.openNow || !!map.openNow ||
      document.body.classList.contains('cineverse-companion-activity-open') ||
      !!items.busy || !!adventures.busy;
    npcGuideHint.hidden = hideGuideHint;
    if (!hideGuideHint && npcGuideHint.textContent !== guideInfo.hint)
      npcGuideHint.textContent = guideInfo.hint;

    // After the routine animation, the character speaking in a live 3D
    // story scene turns and gestures towards the player for this frame.
    story.stageActors(dt,time);
    frozenSisters.update(dt,time);

    if (broom.active) {
      setPrompt(
        broom.landingBlocked
          ? '발아래 장애물이 있어요 · 빈 공간으로 이동한 뒤 E로 착륙'
          : '빗자루 · WASD 이동 · Space 상승 · Q 하강 · Shift 가속 · E 현재 위치 착륙'
      );

      map.show(
        active,
        room,
        floor,
        player,
        time
      );

      return changed;
    }

    if (
      vortex.active ||
      passage ||
      boarding ||
      ride ||
      climb ||
      room?.kart?.driving
    ) {
      setPrompt(
        boarding ? '열차에 타는 중' : ''
      );

      if (room) {
        map.show(
          active,
          room,
          floor,
          ride?.departure ??
          boarding?.departure ??
          player,
          time
        );
      }

      return changed;
    }

    if (wardrobe.openNow || items.busy || isMemoryPanelOpen() || projectGallery.openNow) {
      setPrompt('');
      return changed;
    }

    if (!room) {
      const local = localAction();
      const portal = nearestPortal();

      setPrompt(
        (portal ? 'E · 상영관 입장' : null) ?? local?.label ?? ''
      );

      return changed;
    }

    map.show(
      active,
      room,
      floor,
      player,
      time
    );

    const action = nearestInteraction();

    const walk = room.area.gates.find(
      gate =>
        gate.mode === 'walk' &&
        gateAt(gate, player.pos, floor, 3.07)
    );

    const npc = room.cast.findClosest(
      player.pos,
      floor
    );
    const guideNpc = story.nearbyNpc(room, player.pos, floor);

    if (speaker) {
      setPrompt('클릭 또는 1–3 답변 · Esc 대화 닫기');
    } else if (room?.kart && action?.label?.includes('카트 운전석')) {
      setPrompt(action.label);
    } else if (guideNpc && featureOn('npcDialogue')) {
      setPrompt(`E · ${guideNpc.name}와 대화`);
    } else if (action) {
      setPrompt(action.label);
    } else if (walk) {
      setPrompt(
        walk.style === 'brick' &&
          walk.effect === 'magic'
          ? '9번과 10번 승강장 사이의 벽으로 걸어가세요'
          : active.layout.byId[walk.target].name +
          ' · 걸어서 이동'
      );
    } else if (npc && featureOn('npcDialogue')) {
      adventures.welcome(npc);
      setPrompt(
        'E · ' + npc.name + '와 대화'
      );
    } else {
      setPrompt('');
    }

    return changed;
  }

  function adjustCamera(position, target) {
    if (!room) {
      clipCamera(
        position,
        target,
        CINEMA_CAMERA_SPACE,
        lobbyColliders
      );

      return;
    }

    const {
      width,
      depth,
      ceiling = 16,
    } = room.area;

    const floorY = floor === 0 && Number.isFinite(room.area.walkHeight)
      ? room.area.walkHeight
      : room.area.floors?.[floor] ?? 0;

    roomCameraSpace.min.set(
      -width / 2,
      floorY,
      -depth / 2
    );

    roomCameraSpace.max.set(
      width / 2,
      ceiling,
      depth / 2
    );

    clipCamera(
      position,
      target,
      roomCameraSpace,
      colliders,
      floorY
    );
  }

  function poseCamera(camera) {
    if (frozenSisters.poseCamera(camera, adjustCamera)) return;
    if (story.poseCamera(camera, adjustCamera)) return;
    if (room?.wandLesson?.poseCamera(camera)) return;
    if (broom.active) {
      broom.camera(camera);
      return;
    }

    if (room?.kart?.driving) {
      room.kart.poseCamera(camera);
      return;
    }

    if (boarding) {
      lookAtBoarding(
        camera,
        boarding,
        player.pos,
        adjustCamera
      );

      return;
    }

    if (ride) {
      previousFov ??= camera.fov;
      ride.journey.poseCamera(camera);
      return;
    }

    if (previousFov !== null) {
      camera.fov = previousFov;
      camera.updateProjectionMatrix();
      previousFov = null;
    }

    items.cameraPose(camera, adjustCamera);
    if (fixtureFocus) {
      const { elapsed, duration, focus } = fixtureFocus;
      const fadeIn = THREE.MathUtils.smoothstep(elapsed, 0, .22);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(elapsed, duration - .33, duration);
      const blend = fadeIn * fadeOut * .68;
      const normal = player.pos.clone().add(new THREE.Vector3(0, player.cameraHeight, 0));
      const direction = camera.position.clone().sub(focus).normalize();
      const shot = focus.clone().addScaledVector(direction, 2.65);
      shot.y = Math.max(focus.y + 1.03, shot.y);
      adjustCamera(shot, focus);
      camera.position.lerp(shot, blend);
      camera.lookAt(normal.lerp(focus, blend));
    }
    // A gentle, clipped two-shot keeps the 3D character visible while talking.
    // It never changes the stored player position or steals control from a
    // ride, spell, cinematic, or quest mini-game.
    const talkingTo = dialogue.openNow ? speaker : story.focusActor;
    if (talkingTo?.model && room && !fixtureFocus) {
      if (dialogueCameraActor !== talkingTo) {
        dialogueCameraActor = talkingTo;
        dialogueCameraEase = 0;
        dialogueCameraLook.copy(player.pos).add(new THREE.Vector3(0, player.cameraHeight, 0));
      }
      dialogueCameraEase = Math.min(1, dialogueCameraEase + .075);
      const npc = talkingTo.model.getWorldPosition(new THREE.Vector3());
      const playerWorld = player.obj.getWorldPosition(new THREE.Vector3());
      const aim = npc.clone().add(new THREE.Vector3(0,
        Math.max(.90, (talkingTo.height || 1.8) * .74), 0));
      const playerEyes = playerWorld.clone().add(new THREE.Vector3(0, player.cameraHeight * .80, 0));
      const focus = playerEyes.lerp(aim, .72);
      const towardPlayer = playerWorld.sub(npc).setY(0);
      if (towardPlayer.lengthSq() < .15) {
        towardPlayer.copy(camera.position).sub(focus).setY(0);
      }
      if (towardPlayer.lengthSq() < 1e-5) towardPlayer.set(0, 0, 1);
      towardPlayer.normalize();
      const side = new THREE.Vector3(-towardPlayer.z, 0, towardPlayer.x);
      const shot = focus.clone().addScaledVector(towardPlayer, 3.05)
        .addScaledVector(side, .75);
      shot.y = focus.y + .95;
      adjustCamera(shot, focus);
      const blend = .19 * dialogueCameraEase;
      camera.position.lerp(shot, blend);
      dialogueCameraLook.lerp(focus, blend);
      camera.lookAt(dialogueCameraLook);
      return;
    }
    dialogueCameraActor = null;
    dialogueCameraEase = 0;
    vortex.poseCamera(camera);
  }

  const lobbyPetTargets = [{
    x:CINEMA_SCREENING_ENTRANCE.x,z:CINEMA_SCREENING_ENTRANCE.z,
    name:'메인 영화 상영관',kind:'portal',
  }];
  let lastPetTargetsRoom = null;
  let lastPetTargetsAt = -Infinity;
  let petTargets = [];

  return {
    get inWorld() {
      return active !== null;
    },
    // Only reachable with ?e2e=1: smoke tests still use the actual
    // startPassage/enterRoom/kart logic; never put these controls in the game UI.
    ...(new URLSearchParams(location.search).get('e2e') === '1' ? {
      e2eOpenFilm(id) {
        const chosen = worlds.find(w => w.id === id);
        if (!chosen) return false;
        if (screeningRoom.openNow) screeningRoom.close();
        if (active) returnToCinema();
        return !!open(chosen);
      },
      e2eMoveToRoom(id) {
        if (!active?.layout.byId[id]) return false;
        enterRoom(id);
        return room?.area.id === id;
      },
      e2eWalkGate() {
        if (!room || passage) return null;
        const gate = room.area.gates.find(g => g.mode === 'walk' &&
          !isAbstractPeachCastleGate(active.id, room.area.id, g));
        if (!gate) return null;
        return {
          from:room.area.id, target:gate.target,
          x:gate.x, z:gate.z, dx:gate.dx, dz:gate.dz,
        };
      },
      e2eStartKart() {
        if (room?.area?.id !== 'rainbow' || !room.kart || room.kart.driving) return false;
        startKart();
        return !!room.kart.driving;
      },
      e2eKartDriving() { return !!room?.kart?.driving; },
      e2eScreeningPhase() { return screeningRoom.screeningPhase; },
    } : {}),
    setKartPetSource(source) { if (typeof source === 'function') kartPetSource = source; },
    setMemoryGallerySource(reader) { cinemaExhibits.setMemoryGallerySource(reader); },
    setWeatherReader(reader) { if (typeof reader === 'function') weatherReader = reader; },
    setWorldHourReader(reader) { if (typeof reader === 'function') worldHourReader = reader; },

    // Click a real 3D wall poster, not a floating HUD button.
    handleLobbyPosterClick(x,y,camera,element) {
      if (active || vortex.active || cinemaExhibits.openNow) return false;
      return cinemaExhibits.handleClick(x,y,camera,element);
    },

    // Only read-only, local-coordinate context is exposed to the companion.
    // The pet is hidden while travelling so it never hangs outside the train.
    // Expose only living, visible cast references for the optional selfie
    // camera. The photo set clones them; the real NPC patrols are unchanged.
    get selfieGuests() {
      if (!active || !room) {
        return (scene.getObjectByName('CinemaLobby')?.userData.cinemaStaff ?? [])
          .filter(staff => staff.group?.parent && staff.group.visible)
          .map(staff => ({
            id: `lobby-${staff.id}`, name: ({ ticket:'매표소 직원', guide:'안내 직원',
              snack:'팝콘 직원' })[staff.id] ?? '상영관 안내 직원',
            model: staff.group, arm: staff.arm, lobbyStaff: true,
          }));
      }
      return (room.cast?.actors ?? [])
        .filter(actor => (actor.floor ?? 0) === floor && actor.model?.visible &&
          actor.model?.parent && !actor.id.startsWith('story-standin-'));
    },

    get kartRiding() { return !!room?.kart?.driving; },
    get petContext() {
      const hidden = !!(
        vortex.active || passage || boarding || ride || climb ||
        broom.active || room?.kart?.driving || kongDuel.playing
      );
      if (!active || !room) {
        return {
          world: 'lobby', area: 'cinema', floorY: 0, hidden,
          targets: lobbyPetTargets,
        };
      }
      if (room !== lastPetTargetsRoom ||
          (timeOfLastUpdate ?? 0) - lastPetTargetsAt >= 0.5) {
        // Pet discovery needs an up-to-date list occasionally, not a freshly
        // allocated feature/actor/item catalogue on every animation frame.
        const features = (room.features || []).map(f => ({
          x: f.x, z: f.z, name: String(f.label || '장소'), kind: 'place',
        }));
        const furniture = (room.interactables || [])
          .filter(item => (item.floor ?? 0) === floor && item.enabled?.() !== false)
          .map(item => ({
            x: item.x, z: item.z,
            name: typeof item.label === 'function'
              ? String(item.label()).replace(/^E\s*[·.]?\s*/, '')
              : String(item.label || '사용 가능한 소품'),
            kind: 'item',
          }));
        const residents = (room.cast?.actors || [])
          .filter(actor => (actor.floor ?? 0) === floor)
          .map(actor => ({
            x: actor.model.position.x, z: actor.model.position.z,
            name: actor.name, kind: 'npc',
          }));
        petTargets = [...furniture, ...residents, ...features];
        lastPetTargetsRoom = room;
        lastPetTargetsAt = timeOfLastUpdate ?? 0;
      }
      return {
        world: active.id, area: room.area.id,
        floorY: room.area.id === 'rainbow' ? player.pos.y : (room.area.floors?.[floor] ?? 0),
        rainbowSurface: room.area.id === 'rainbow' ? room.rainbowSurface : null,
        bounds: [room.area.width, room.area.depth],
        hidden,
        targets: petTargets,
      };
    },

    get bossPlaying() { return kongDuel.playing; },
    get editorOpen() {
      return wardrobe.openNow;
    },

    get sittingInLobby() { return !!lobbySeat && !active; },

    // Allow camera-only interaction while Elsa's scripted movement remains locked.
    get frozenStoryCameraActive() { return frozenSisters.cameraControllable; },
    orbitFrozenStoryCamera(dx, dy) { return frozenSisters.orbitCamera(dx, dy); },
    zoomFrozenStoryCamera(delta) { return frozenSisters.zoomCamera(delta); },

    get controlsLocked() {
      return (
        broom.active ||
        vortex.active ||
        !!passage ||
        !!boarding ||
        !!ride ||
        !!climb ||
        !!room?.kart?.driving ||
        dialogue.openNow ||
        map.openNow ||
        wardrobe.openNow ||
        isMemoryPanelOpen() ||
        items.busy ||
        !!fixtureFocus ||
        adventures.busy ||
        story.busy || frozenSisters.busy || spellbook.openNow || spellbook.busy ||
        cinemaExhibits.openNow || screeningRoom.openNow || projectGallery.openNow
      );
    },

    get guidedWalk() {
      return (
        passage?.effect === 'pipe' ||
        !!climb ||
        !!boarding?.moving ||
        (!!ride?.journey.boarding && !map.openNow)
      );
    },

    get floorHeight() {
      return floor === 0 && Number.isFinite(room?.area.walkHeight)
        ? room.area.walkHeight
        : room?.area.floors?.[floor] ?? 0;
    },

    get cameraYaw() {
      return cameraYaw;
    },

    get lastTransitionContinuous() {
      return lastTransitionContinuous;
    },

    get cameraFraming() {
      return room?.area.framing;
    },

    get indoor() {
      return !!room?.area.indoor;
    },

    interact,
    returnToCinema,
    update,
    get screeningRoomOpen(){ return screeningRoom.openNow; },
    handleScreeningKey(event){ return screeningRoom.handleKey(event); },
    renderScreeningRoom(renderer){ return screeningRoom.render(renderer); },
    handleKey,
    adjustCamera,

    renderInterior(renderer) {
      if (!ride) {
        room?.screen?.render(
          renderer,
          timeOfLastUpdate ?? 0
        );
      }
    },

    poseCamera,
    renderTransition: vortex.render,
    renderAvatarEditor: wardrobe.render,
  };
}
