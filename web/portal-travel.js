
import { createBroomFlight } from './worlds/broom-flight.js';
import { createCinemaExhibits } from './cinema-exhibits.js';
import * as THREE from 'three';
import {
  CINEMA_CAMERA_SPACE,
  CINEMA_HOME,
  CINEMA_PORTALS,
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
import { selectMapDestination, guardedRoomActivation } from './worlds/map-navigation.js';
import { createLocation } from './worlds/architecture.js';
import { installInteractiveFixtures } from './worlds/interactive-fixtures.js';
import { applyFilmLighting } from './worlds/film-lighting.js';
import { createConversationPanel } from './worlds/conversation-panel.js';
import { createHeroAdventures, installHeroAdventureProps } from './worlds/hero-adventures.js';
import { createFilmStoryMode } from './worlds/film-story-mode.js';
import { installFilmStorySetpieces } from './worlds/film-story-setpieces.js';
import { gateAt } from './worlds/layout-model.js';
import {
  nearbyTrain,
  planTrainBoarding,
  createBoarding,
  advanceBoarding,
  lookAtBoarding,
} from './worlds/train-boarding.js';
import { hogwartsLayout } from './worlds/layout-hogwarts.js';
import { spiritedLayout } from './worlds/layout-spirited.js';
import { emotionLayout } from './worlds/layout-emotion.js';
import { marioLayout } from './worlds/layout-mario.js';
import {
  createKartHud,
  drivingKey,
} from './worlds/mario-kart.js';
import { frozenLayout } from './worlds/layout-frozen.js';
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
  spirit: spiritedLayout,
  emotion: emotionLayout,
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

function getRoom(world, id) {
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
      buildCrowd(world.id, room), world.routines.managed
    );

    world.rooms.set(id, room);
    return room;
  } catch (error) {
    group.removeFromParent();
    throw new Error(`${world.label ?? world.id} / ${area.name} 생성 실패: ${error.message}`, { cause: error });
  }
}

function buildWorld(scene, portal, missions) {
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
    rooms: new Map(),
    seen: new Set(),
    dusk:
      portal.id === 'spirit' &&
      missions.progress.state.dusk,
  };

  world.routines = createNpcRoutines(
    portal.id,
    layout,
    majorByArea,
    id => getRoom(world, id)
  );

  world.majorByArea = world.routines.roster;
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
}) {
  const lobby = scene.getObjectByName('CinemaLobby');

  if (!lobby) {
    throw new Error('영화관을 찾을 수 없습니다.');
  }

  lobby.userData.player = player;
  const cinemaExhibits = createCinemaExhibits(lobby, {
    onGuide: film => missionPanel.message(`🎟️ ${film.title} · 뒤쪽 SCREEN ${CINEMA_PORTALS.findIndex(p => p.id===film.id)+1} 포털을 찾아가세요.`),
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
    }),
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
  // Story mode observes existing saved activities and chapter locations.
  // It never changes portal topology, navigation or the missions themselves.
  const story = createFilmStoryMode({
    progress,
    notify: text => missionPanel.message(text),
    context: () => ({
      world: active?.id, area: room?.area.id, room, player, layout: active?.layout,
      ready: !!active && !!room && !vortex.active && !passage && !boarding && !ride && !climb &&
        !dialogue.openNow && !map.openNow && !wardrobe.openNow && !items.busy &&
        !adventures.busy && !adventures.playing && !adventures.demonstrating && !room?.kart?.driving && !broom.active && !fixtureFocus,
    }),
  });

  const worlds = CINEMA_PORTALS.map(
    portal => buildWorld(scene, portal, missions)
  );

  const prompt = createPrompt();
  const dialogue = createConversationPanel(actor => [
    ...adventures.chooseOffer(actor), ...story.dialogueOptions(actor),
  ]);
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
      !adventures.busy && !adventures.playing && !story.busy &&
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
  const broom = createBroomFlight(player);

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

  let active = null;
  let room = null;
  let speaker = null;
  let floor = 0;
  let cameraYaw = 0;
  let passage = null;
  let ride = null;
  let boarding = null;
  let previousFov = null;
  let climb = null;
  let timeOfLastUpdate;
  let lastLobbyWorldRefresh = -Infinity;
  let cooldown = 0;
  let lastPrompt;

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

    progress.state.mood = mood;
    progress.save();

    if (appearance) {
      applyAvatar();
    } else {
      avatar?.mood(mood);
    }
  }

  function wardrobeAction() {
    if (!avatar || floor !== 0) {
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

  function localAction() {
    const outfit = wardrobeAction();
    const object = items.closest();
    const exhibition = !active ? cinemaExhibits.nearest(player.pos) : null;
    return [outfit, object, exhibition].filter(Boolean)
      .sort((a,b) => a.distance - b.distance)[0] ?? null;
  }

  const distance = (x, z) =>
    Math.hypot(player.pos.x - x, player.pos.z - z);

  function setPrompt(text) {
    if (adventures.goal && !adventures.playing) text += ' · K 동행 종료';
    if (
      !broom.active &&
      active?.id === 'wizard' &&
      ['grounds', 'pitch'].includes(room?.area.id)
    ) {
      text += ' · B 빗자루 탑승';
    }

    if (text === lastPrompt) {
      return;
    }

    lastPrompt = text;
    prompt.textContent = text;
    prompt.style.display = text ? 'block' : 'none';
  }

  function nearestPortal() {
    let best = 3.05;
    let result = null;

    for (const world of worlds) {
      const gap = distance(world.x, world.z);

      if (gap < best) {
        best = gap;
        result = world;
      }
    }

    return result;
  }

  function setEnvironment() {
    const profile = applyFilmLighting(room, active.dusk);
    const tone = new THREE.Color(profile.horizon);

    const mood =
      active.id === 'emotion'
        ? selectedEmotion(progress.state)
        : null;

    if (mood) {
      moodTint.set(mood.color);
      tone.lerp(moodTint, 0.32);
      room.lighting.hemisphere.color.lerp(moodTint, 0.55);
      room.lighting.sun.color.lerp(moodTint, 0.28);
    }

    const cleared =
      active.id === 'spirit' &&
      allLanternsLit(progress.state);

    scene.background = tone;

    scene.fog = new THREE.FogExp2(
      tone,
      (active.dusk ? 0.016 : room.theme.fog) *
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
      () => getRoom(active, id),
      next => {
        createdRoom = next;
        if (broom.active) {
          broom.stop();
          avatar?.action(null);
        }
        if (oldRoom && oldRoom !== next) oldRoom.group.visible = false;
        room = next;
        active.seen.add(id);
        next.group.visible = true;

        const gate = key === undefined
          ? undefined
          : next.area.gates.find(candidate => candidate.key === key);
        setFloor(gate?.floor ?? 0);

        if (gate) {
          const trainDoor = next.trainBoards.find(door => door.gate.key === gate.key);
          if (trainDoor) {
            player.pos.copy(trainDoor.door).addScaledVector(trainDoor.outward, 2.04);
            cameraYaw = Math.atan2(-trainDoor.outward.x, -trainDoor.outward.z);
          } else {
            player.pos.copy(inward(gate, next.area.entryInset ?? 2.04));
            cameraYaw = Math.atan2(gate.dx, gate.dz);
          }
        } else {
          const [x, z] = next.area.spawn ?? [0, next.area.depth / 4];
          player.pos.set(x, 0, z);
          cameraYaw = next.area.entryYaw ?? 0;
        }

        // 잘못된 출입 좌표 때문에 카메라 또는 충돌 계산이 무너지지 않도록 한다.
        if (![player.pos.x, player.pos.y, player.pos.z, cameraYaw].every(Number.isFinite)) {
          throw new Error('유효하지 않은 장소 진입 좌표');
        }
        player.obj.rotation.y = cameraYaw + Math.PI;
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
      },
      () => {
        if (createdRoom && createdRoom !== oldRoom) createdRoom.group.visible = false;
        room = oldRoom;
        if (oldRoom) oldRoom.group.visible = true;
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
    return true;
  }

  function open(world) {
    active = world;
    world.routines.prepare();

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
  }

  function endDialogue() {
    speaker = null;
    room?.cast.close();
  }

  function returnToCinema() {
    cinemaExhibits.close();
    if (!active && !vortex.active) {
      return false;
    }

    fixtureFocus = null;
    adventures.leave();
    story.leave();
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
      room.group.visible = false;
      active.entry.group.visible = true;
      active.group.visible = false;
    }

    active = room = null;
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

    cameraYaw = CINEMA_HOME.yaw;
    player.obj.rotation.y = cameraYaw + Math.PI;
    player.lookAt = null;
    player.emote = 0;

    previous.copy(player.pos);
    setPrompt('');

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
    enterRoom(gate.target, gate.key);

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
    missionPanel.message('장소 이동 오류가 발생했어. 이전 장소를 유지했어. R키로 영화관에 돌아갈 수 있어.');
    return false;
  }

  function teleportTo(id) {
    if (
      !active || !active.layout.byId[id] ||
      vortex.active || passage || boarding || climb ||
      speaker || wardrobe.openNow || items.busy || fixtureFocus
    ) return false;

    if (id === room.area.id && !ride) return true;
    if (adventures.playing) return false;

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
        ? `${active.layout.byId[gate.target]?.name ?? '다음 장소'}로 이동 중…`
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

    cover.style.opacity = String(
      t < 0.5
        ? THREE.MathUtils.smoothstep(t, 0.03, 0.49)
        : 1 - THREE.MathUtils.smoothstep(t, 0.54, 1)
    );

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

    if (t >= 0.5 && !passage.swapped) {
      // 새 장소가 초기화 도중 예외를 던져도 검은 로딩 화면에 갇히지 않는다.
      try {
        enterRoom(gate.target, gate.key);
        passage.swapped = true;
        changed = true;
      } catch (error) {
        return failMapTravel(error);
      }
    }

    if (effect === 'pipe' && passage.swapped) {
      const exit = room.area.gates.find(
        candidate => candidate.key === gate.key
      );

      const inset = THREE.MathUtils.lerp(
        0.7,
        2.34,
        THREE.MathUtils.smoothstep(t, 0.51, 0.93)
      );

      player.pos.copy(inward(exit, inset));
    }

    if (t === 1) {
      if (effect === 'map') clearMapTravel();
      passage = null;
      cover.hidden = true;
      cover.textContent = '';
    }

    return changed;
  }

  function startKart() {
    player.lookAt = null;
    room.kart.start(player);

    avatar?.action('drive');

    kartHud.show(
      room.kart,
      progress.state.bestKartLap
    );

    setPrompt('');
  }

  function stopKart() {
    if (adventures?.type === 'kart') adventures.stopChallenge?.('카트 경기를 종료했어.');
    if (!room?.kart?.driving) {
      return false;
    }

    room.kart.stop();
    avatar?.action(null);
    kartHud.hide();

    previous.copy(player.pos);
    cooldown = 0.22;

    return true;
  }

  function updateKart(dt, keys) {
    if (map.openNow) {
      return;
    }

    const lap = room.kart.update(dt, keys);

    if (lap !== null) {
      adventures.onKartLap();
      const best = progress.state.bestKartLap;

      if (best === null || lap < best) {
        progress.state.bestKartLap = lap;

        missions.commit(
          '레인보우 로드 최고 기록 · ' +
          lap.toFixed(1) +
          '초'
        );
      } else {
        missionPanel.message(
          '한 바퀴 완주 · ' +
          lap.toFixed(1) +
          '초'
        );
      }
    }

    kartHud.show(
      room.kart,
      progress.state.bestKartLap
    );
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

  function nearestInteraction() {
    const kart = room.kart;

    if (
      kart &&
      distance(kart.launch[0], kart.launch[2]) < 3.05
    ) {
      return {
        label: 'E · 카트 탑승',
        run: startKart,
      };
    }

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
      cinemaExhibits.openNow
    ) {
      return false;
    }

    if (!active) {
      const local = localAction();

      if (local) {
        local.run();
        return false;
      }

      const portal = nearestPortal();

      if (portal) {
        setPrompt('');

        vortex.start(
          portal,
          player,
          lobby.getObjectByName('Portal-' + portal.id)
        );
      }

      return false;
    }

    if (speaker) {
      dialogue.close();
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

    if (npc) {
      speaker = npc;
      room.cast.speak(npc);
      dialogue.open(npc, endDialogue);
    }

    return false;
  }

  function handleKey(event) {
    if (cinemaExhibits.handleKey(event)) return true;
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

    if (active && event.code === 'Tab') {
      if (!event.repeat) {
        map.open();
      }

      return true;
    }

    if (room?.kart?.driving) {
      if (
        event.code === 'Escape' &&
        !event.repeat
      ) {
        stopKart();
      }

      return (
        event.code !== 'KeyE' &&
        event.code !== 'KeyM' &&
        !drivingKey(event.code)
      );
    }

    if (!ride && avatar) {
      if (event.code === 'KeyV') {
        if (!event.repeat) {
          wardrobe.open(active?.id ?? 'lobby', true);
        }

        return true;
      }

      if (event.code === 'KeyI') {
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

  function toggleDusk() {
    if (
      active?.id !== 'spirit' ||
      ride ||
      boarding
    ) {
      return;
    }

    active.dusk = !active.dusk;
    progress.state.dusk = active.dusk;
    progress.save();
    setEnvironment();
  }

  function keepInRoom() {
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
  }

  function update(time, keys) {
    const dt =
      timeOfLastUpdate === undefined
        ? 1 / 60
        : THREE.MathUtils.clamp(
          time - timeOfLastUpdate,
          0,
          0.05
        );

    timeOfLastUpdate = time;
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
            gateAt(candidate, player.pos, floor, 0.46) &&
            (
              (player.pos.x - previous.x) * candidate.dx +
              (player.pos.z - previous.z) * candidate.dz
            ) > 0.001
        );

      if (gate) {
        startPassage(gate);
      } else {
        keepInRoom();
      }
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

      world.routines.update(
        current,
        dt,
        time,
        speaker,
        nearPlayer
      );

      if (ride) {
        continue;
      }

      current.cast.update(
        dt,
        time,
        nearPlayer,
        floor
      );

      for (const effect of current.s.effects) {
        effect(time);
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

    // After the routine animation, the character speaking in a live 3D
    // story scene turns and gestures towards the player for this frame.
    story.stageActors(dt,time);

    if (broom.active) {
      setPrompt(
        '빗자루 · WASD 이동 · Space 상승 · Q 하강 · Shift 가속 · E 출발점 착륙'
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

    if (wardrobe.openNow || items.busy) {
      setPrompt('');
      return changed;
    }

    if (!room) {
      const local = localAction();
      const portal = nearestPortal();

      setPrompt(
        local?.label ??
        (portal ? portal.label + ' · E 입장' : '')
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

    if (speaker) {
      setPrompt('클릭 또는 1–3 답변 · Esc 대화 닫기');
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
    } else if (npc) {
      adventures.welcome(npc);
      setPrompt(
        npc.name +
        ' · ' +
        describeActivity(npc) +
        ' · E 대화'
      );
    } else {
      const name = getFloorName(room.area, floor);

      const route =
        active.id === 'wizard'
          ? {
            kingsCross:
              '9번과 10번 사이의 벽으로 걸어가세요',
            platform:
              '빨간 열차 옆으로 걸어가세요',
            station:
              '등불을 든 해그리드를 따라 역 북쪽으로',
            launch:
              '선착장 끝에서 E로 신입생과 나룻배 타기',
            lake:
              '따뜻한 불빛을 따라 성 입구로',
          }[room.area.id]
          : null;

      setPrompt(
        (
          route ??
          (
            room.area.name +
            (
              name && !room.area.name.includes(name)
                ? ' · ' + name
                : ''
            )
          )
        ) +
        ' · Tab 지도 · R 영화관'
      );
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

    const floorY = room.area.floors?.[floor] ?? 0;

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
    if (story.poseCamera(camera, adjustCamera)) return;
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
    vortex.poseCamera(camera);
  }

  return {
    get inWorld() {
      return active !== null;
    },

    // Click a real 3D wall poster, not a floating HUD button.
    handleLobbyPosterClick(x,y,camera,element) {
      if (active || vortex.active || cinemaExhibits.openNow) return false;
      return cinemaExhibits.handleClick(x,y,camera,element);
    },

    // Only read-only, local-coordinate context is exposed to the companion.
    // The pet is hidden while travelling so it never hangs outside the train.
    get petContext() {
      const hidden = !!(
        vortex.active || passage || boarding || ride || climb ||
        broom.active || room?.kart?.driving
      );
      if (!active || !room) {
        return {
          world: 'lobby', area: 'cinema', floorY: 0, hidden,
          targets: CINEMA_PORTALS.map(p => ({ x: p.x, z: p.z,
            name: p.label || '영화 포털', kind: 'portal' })),
        };
      }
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
      return {
        world: active.id, area: room.area.id,
        floorY: room.area.floors?.[floor] ?? 0,
        bounds: [room.area.width, room.area.depth],
        hidden,
        targets: [...furniture, ...residents, ...features],
      };
    },

    get editorOpen() {
      return wardrobe.openNow;
    },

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
        items.busy ||
        !!fixtureFocus ||
        adventures.busy ||
        story.busy ||
        cinemaExhibits.openNow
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
      return room?.area.floors?.[floor] ?? 0;
    },

    get cameraYaw() {
      return cameraYaw;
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
    toggleDusk,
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
