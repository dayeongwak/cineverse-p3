import * as THREE from 'three';
import { CINEMA_PORTALS } from './cinema-lobby.js';
import { createStage } from './worlds/stage.js';
import { createCast } from './worlds/people.js';
import { createPortalVortex } from './portal-vortex.js';
import { createConversationPanel, createPlacePanel } from './worlds/conversation-panel.js';
import { expandDistricts, PLACES, WORLD_BOUNDS } from './worlds/districts.js';
import { BUILD_SET, WORLD_LIGHT } from './worlds/sets.js';

const RETURN = [-9, 4];
const ACTION = {
  walk: '이동 중', book: '책을 읽는 중', wand: '주문 연습 중', eat: '간식을 먹는 중',
  scrub: '청소 중', carry: '물건을 옮기는 중', stoke: '보일러를 돌보는 중',
  lever: '장치를 조작하는 중', write: '기록 중', memory: '기억 정리 중',
  argue: '이야기하는 중', trade: '물건을 살피는 중', offer: '손을 내미는 중',
  sing: '리허설 중', greet: '인사하는 중', ice: '얼음 마법을 쓰는 중',
  graze: '풀을 뜯는 중', haul: '얼음 운반 준비 중', look: '주변을 살피는 중',
};

function buildWorld(scene, portal) {
  const group = new THREE.Group();
  group.name = 'World-' + portal.id;
  group.visible = false;
  scene.add(group);

  const light = WORLD_LIGHT[portal.id];
  const colliders = [];
  const stage = createStage(group, colliders);
  const [x, z] = RETURN;

  const { west, east, north, south } = WORLD_BOUNDS;
  const width = east - west;
  const depth = south - north;
  const midZ = (north + south) / 2;
  stage.box(light.floor, 0, -.12, midZ, width + .6, .24, depth + .6);
  for (const edge of [[0,north,width,.6],[0,south,width,.6],[west,midZ,.6,depth],[east,midZ,.6,depth]]) {
    stage.solid(...edge, 10);
  }

  const ambient = new THREE.HemisphereLight(light.lamps, light.floor, light.intensity);
  const sun = new THREE.DirectionalLight(light.lamps, light.intensity * .84);
  sun.position.set(8, 16, 10);
  group.add(ambient, sun);

  BUILD_SET[portal.id](stage);
  expandDistricts(stage, portal.id);
  const cast = createCast(stage, portal.id);
  const exit = stage.mesh(
    new THREE.TorusGeometry(1.08, .073, 9, 48),
    new THREE.MeshStandardMaterial({
      color: '#f1d49a', emissive: '#f9bd66', emissiveIntensity: .54, roughness: .45,
    }), x, 1.63, z, 1, 1, 1,
  );
  exit.castShadow = false;
  stage.label('영화관으로 돌아가기', x, 3.13, z, 3.55);
  const exitLight = stage.cylinderLight(x, 1.7, z, '#ffd39a', 2.0, 4.6);

  return { ...portal, group, light, colliders, stage, cast, exitLight, sun, ambient, dusk: false };
}

function createPrompt() {
  const prompt = document.createElement('div');
  prompt.style.cssText = [
    'display:none', 'position:fixed', 'left:50%', 'bottom:27px', 'transform:translateX(-50%)',
    'border:1px solid #e6cf9a7a', 'border-radius:10px', 'background:#171921ea',
    'color:#fff4db', 'font:600 13px/1.45 system-ui,sans-serif', 'text-align:center',
    'padding:9px 16px', 'z-index:18', 'pointer-events:none', 'max-width:calc(100vw - 36px)',
    'width:max-content', 'box-shadow:0 6px 26px #14131955',
  ].join(';');
  document.body.append(prompt);
  return prompt;
}

export function createPortalTravel({ scene, player, dog, ballMesh, colliders, ground }) {
  const lobby = scene.getObjectByName('CinemaLobby');
  if (!lobby) throw new Error('영화관을 찾을 수 없습니다.');
  lobby.userData.player = player;

  const lobbyColliders = colliders.slice();
  const lobbySky = scene.background;
  const lobbyFog = scene.fog;
  const groundVisible = ground.visible;
  const dogVisible = dog.obj.visible;
  const ballVisible = ballMesh.visible;
  const librarySun = scene.children.find(object => object.isDirectionalLight);
  const lobbySun = librarySun?.intensity;

  const worlds = CINEMA_PORTALS.map(portal => buildWorld(scene, portal));
  const prompt = createPrompt();
  const dialogue = createConversationPanel();
  const places = createPlacePanel();
  const vortex = createPortalVortex();
  let active = null;
  let speaker = null;
  let timeOfLastUpdate;
  let lastPrompt;

  const distance = (x,z) => Math.hypot(player.pos.x-x,player.pos.z-z);

  function setPrompt(text) {
    if(text===lastPrompt) return;
    lastPrompt=text;
    prompt.textContent=text;
    prompt.style.display=text ? 'block' : 'none';
  }

  function nearestPortal() {
    let nearest = null;
    let best = 3.05;
    for(const world of worlds) {
      const d=distance(world.x,world.z);
      if(d<best) { best=d;nearest=world; }
    }
    return nearest;
  }

  function setEnvironment(world) {
    const color = world.dusk ? '#8a6572' : world.light.sky;
    scene.background = new THREE.Color(color);
    scene.fog = new THREE.FogExp2(color, world.dusk ? .012 : world.light.fog);
    world.sun.intensity = world.dusk ? 1.05 : world.light.intensity*.84;
    world.ambient.intensity = world.dusk ? .91 : world.light.intensity;
    if(librarySun) librarySun.intensity = world.id==='wizard' || world.id==='spirit' ? .22 : .65;
  }

  function open(world) {
    active=world;
    lobby.visible=false;
    world.group.visible=true;
    ground.visible=false;
    dog.obj.visible=false;
    ballMesh.visible=false;
    player.pos.set(0,0,8.3);
    player.obj.rotation.y=Math.PI;
    colliders.splice(0,colliders.length,...world.colliders);
    world.cast.load();
    setEnvironment(world);
    return true;
  }

  function endDialogue() {
    speaker = null;
    active?.cast.close();
  }

  function returnToCinema() {
    if (!active || vortex.active) return false;
    dialogue.close();
    places.close();
    active.group.visible=false;
    active=null;
    lobby.visible=true;
    ground.visible=groundVisible;
    dog.obj.visible=dogVisible;
    ballMesh.visible=ballVisible;
    colliders.splice(0,colliders.length,...lobbyColliders);
    scene.background=lobbySky;
    scene.fog=lobbyFog;
    if(librarySun) librarySun.intensity=lobbySun;
    player.pos.set(0,0,6);
    player.obj.rotation.y=Math.PI;
    setPrompt('');
    return true;
  }

  function interact() {
    if (vortex.active) return false;
    if (!active) {
      const portal = nearestPortal();
      if (portal) {
        setPrompt('');
        vortex.start(portal, player);
      }
      return false;
    }
    if (speaker) {
      dialogue.close();
      return false;
    }
    const npc = active.cast.findClosest(player.pos);
    if (npc) {
      places.close();
      speaker = npc;
      active.cast.speak(npc);
      dialogue.open(npc, endDialogue);
      return false;
    }
    return distance(...RETURN) < 2.18 && returnToCinema();
  }

  function handleKey(event) {
    if (vortex.active) return true;
    if (dialogue.handleKey(event)) return true;
    if (active && event.code === 'Tab') {
      if (!event.repeat) {
        if (places.openNow) places.close();
        else places.open(active, PLACES[active.id]);
      }
      return true;
    }
    if (places.openNow && event.code === 'Escape') {
      places.close();
      return true;
    }
    return false;
  }

  function toggleDusk() {
    if(active?.id!=='spirit') return;
    active.dusk=!active.dusk;
    setEnvironment(active);
  }

  function update(time) {
    const dt = timeOfLastUpdate === undefined ? 1/60 : THREE.MathUtils.clamp(time-timeOfLastUpdate,0,.05);
    timeOfLastUpdate=time;
    const changed = vortex.update(dt, player, open);
    if (speaker && distance(speaker.model.position.x, speaker.model.position.z) > 3.10) dialogue.close();

    // Keep schedules advancing in all worlds, including those visible through previews.
    for (const world of worlds) {
      world.cast.update(dt,time,world===active ? player.pos : null);
      for(const effect of world.stage.effects) effect(time);
      world.exitLight.intensity=1.9+Math.sin(time*2.7)*.5;
    }

    if (vortex.active) {
      setPrompt('');
      return changed;
    }
    if (!active) {
      const portal = nearestPortal();
      setPrompt(portal ? portal.label + ' · E 입장' : '');
      return changed;
    }
    places.update(player.pos);
    const nearbyPlace = PLACES[active.id].find(([, x, z]) => distance(x,z) < 7);
    const near = active.cast.findClosest(player.pos);
    if (speaker) setPrompt('클릭 또는 1–3 답변 · Esc 대화 닫기');
    else if (near) setPrompt(near.name + ' · ' + (ACTION[near.action] || near.role) + ' · E 대화');
    else if (distance(...RETURN) < 2.18) setPrompt('E 영화관으로 돌아가기');
    else setPrompt((nearbyPlace?.[0] || active.label) + ' · Tab 장소 · R 영화관'
      + (active.id === 'spirit' ? ' · N 밤과 황혼' : ''));
    return changed;
  }

  return {
    get inWorld() { return active !== null; },
    get controlsLocked() { return vortex.active || dialogue.openNow; },
    interact, returnToCinema, update, toggleDusk, handleKey,
    poseCamera: vortex.poseCamera,
    renderTransition: vortex.render,
  };
}
