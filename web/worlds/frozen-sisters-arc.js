import * as THREE from 'three';
import { dialogueCue } from './dialogue-performance.js';
import { FROZEN_SCRIPT, migrateFrozenAutoplayStep, saveFrozenStep } from './frozen-sisters-story-data.js';

const after = (x, min, max) => Math.max(min, Math.min(max, x));
const easing = t => { const x = after(t, 0, 1); return x*x*(3-2*x); };
const actorNamed = (room, id) => room?.cast?.actors?.find(a => a.id === id);

function createStoryCard() {
  if (!document.getElementById('frozen-arc-style')) {
    const style = document.createElement('style');
    style.id = 'frozen-arc-style';
    style.textContent = `
      .frozen-story-shade{position:fixed;inset:0;z-index:84;display:grid;align-items:end;
        justify-items:center;pointer-events:none;padding:14px 12px max(22px,4vh);
        box-sizing:border-box;background:linear-gradient(transparent 35%,#080d1a73 88%);}
      .frozen-story-shade[hidden]{display:none!important}
      .frozen-story-dialog{width:min(690px,calc(100vw - 24px));max-height:calc(100dvh - 26px);
        padding:clamp(12px,2.3vw,22px);border-radius:19px;box-sizing:border-box;
        border:1px solid #b7ddf4b5;background:linear-gradient(120deg,#14243bef,#243856ee);
        color:#f4faff;box-shadow:0 16px 44px #06132991;pointer-events:auto;
        font:500 clamp(13px,1.5vw,16px)/1.5 system-ui,'Malgun Gothic',sans-serif;
        backdrop-filter:blur(12px)}
      .frozen-story-heading{font-size:11px;letter-spacing:.1em;color:#add9ff;font-weight:800}
      .frozen-story-speaker{font-size:clamp(17px,2vw,21px);font-weight:800;color:#fff2d6;margin:5px 0}
      .frozen-story-text{margin:3px 0 13px;min-height:27px;white-space:pre-line}
      .frozen-story-actions{display:flex;flex-wrap:wrap;gap:7px}
      .frozen-story-actions button{flex:1 1 180px;cursor:pointer;border-radius:10px;
        border:1px solid #c4e6f3;color:#18354d;background:#d8f1ff;
        font:700 13px/1.4 system-ui,'Malgun Gothic',sans-serif;padding:9px 11px}
      .frozen-story-actions button:last-child:not(:first-child){background:#293e59;color:#e5f2ff}
      .frozen-story-actions button:focus-visible{outline:3px solid #fff3b6;outline-offset:2px}
      .frozen-story-actions button:disabled{opacity:.55;cursor:wait}
      .frozen-story-hint{font-size:11px;color:#c1dce9;margin-top:7px}
      body.frozen-story-open :is(#movie-clock,#world-tools-dock,#movie-progress-hud,
        .movie-pet-hud,.world-location-prompt,.world-map-compact,#hud,.mission-panel,
        .mission-notice,.story-objective,.cinema-wardrobe-button,#elsa-palace-status){visibility:hidden!important}
      /* Story stages leave the 3D scene visible; the compact palace progress
         remains in the lower corner instead of covering the construction. */
      body.frozen-castle-building :is(#cineverse-place-name,.world-location-prompt,
        #movie-clock,#world-tools-dock,#movie-progress-hud,.world-map-compact,
        #hud,.mission-panel,.mission-notice,.story-objective){display:none!important}
      @media(max-height:440px){.frozen-story-dialog{padding:10px 13px}.frozen-story-text{min-height:0;
        margin:2px 0 7px}.frozen-story-actions button{padding:6px}.frozen-story-heading{font-size:10px}}
    `;
    document.head.append(style);
  }
  const layer = document.createElement('div');
  layer.className = 'frozen-story-shade';
  layer.hidden = true;
  layer.setAttribute('role','dialog');
  layer.setAttribute('aria-modal','true');
  layer.setAttribute('aria-label','겨울왕국 엘사의 연속 스토리');
  const card = document.createElement('section');
  card.className = 'frozen-story-dialog';
  const heading = document.createElement('div');
  heading.className = 'frozen-story-heading';
  heading.textContent = '❄ 겨울왕국 · 눈의 여왕이 되는 길';
  const who = document.createElement('div');
  who.className = 'frozen-story-speaker';
  const line = document.createElement('p');
  line.className = 'frozen-story-text';
  line.setAttribute('aria-live', 'polite');
  const actions = document.createElement('div');
  actions.className = 'frozen-story-actions';
  const hint = document.createElement('div');
  hint.className = 'frozen-story-hint';
  hint.textContent = '엘사의 이야기가 펼쳐집니다.';
  card.append(heading, who, line, actions, hint);
  layer.append(card);
  document.body.append(layer);
  return { layer, who, line, actions };
}

function gloveProp(room) {
  const root = new THREE.Group();
  root.name = '엘사가 던진 장갑';
  const fabric = new THREE.MeshStandardMaterial({color:'#263b6e',roughness:.58,metalness:.12,
    transparent:true,opacity:1,depthWrite:false});
  // Single softly beveled silhouette, not five disconnected block fingers.
  const outline = new THREE.Shape();
  outline.moveTo(-.125,-.28);
  outline.lineTo(-.13,-.08);
  outline.quadraticCurveTo(-.23,-.02,-.28,.09); // thumb
  outline.quadraticCurveTo(-.30,.18,-.24,.19);
  outline.quadraticCurveTo(-.19,.20,-.155,.13);
  outline.lineTo(-.155,.315);
  outline.quadraticCurveTo(-.147,.405,-.10,.405);
  outline.quadraticCurveTo(-.055,.405,-.049,.335);
  outline.lineTo(-.045,.43);
  outline.quadraticCurveTo(-.039,.49,.01,.49);
  outline.quadraticCurveTo(.053,.49,.057,.43);
  outline.lineTo(.062,.38);
  outline.quadraticCurveTo(.069,.444,.112,.44);
  outline.quadraticCurveTo(.156,.44,.155,.37);
  outline.lineTo(.157,.30);
  outline.quadraticCurveTo(.168,.347,.207,.34);
  outline.quadraticCurveTo(.258,.33,.235,.255);
  outline.lineTo(.173,-.08);
  outline.lineTo(.135,-.28);
  outline.closePath();
  const fabricMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, {
    depth:.058, steps:1, curveSegments:6,
    bevelEnabled:true, bevelSegments:2, bevelSize:.014, bevelThickness:.015,
  }),fabric);
  fabricMesh.castShadow=false;
  root.add(fabricMesh);
  root.scale.setScalar(1.65);
  root.visible = false;
  room.group.add(root);
  return {root,fabric};
}

function frostPulse(room) {
  const group = new THREE.Group();
  group.name = '대관식 날 얼음 마법 파동';
  for(let i=0;i<14;i++) {
    const angle = (i/14)*Math.PI*2;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(.07,.35,5),
      new THREE.MeshStandardMaterial({color:i%2?'#bfedff':'#e7faff',emissive:'#76b6db',emissiveIntensity:.27,
        transparent:true,opacity:.77,depthWrite:false}));
    shard.position.set(-2.5+Math.cos(angle)*1.8,.22,-2+Math.sin(angle)*1.8);
    shard.rotation.z=(i%2?-.25:.23);
    shard.castShadow=false;
    group.add(shard);
  }
  group.visible = false;
  room.group.add(group);
  return group;
}

/** Interactive playable-story controller. No eager loading of distant rooms. */
export function createFrozenSistersArc({ context, travel, notify }) {
  let step = migrateFrozenAutoplayStep();
  let scene = '';
  let index = 0;
  let slideSeconds = 0;
  let sceneTime = 0;
  let gloveTime = 0;
  let finaleSeconds = 0;
  let ballFrost = null;
  let glove = null;
  let choice = 'comfort';
  let dramaticLine = null;
  let gloveThrown = false;
  let firstGuideShown = false;
  const ui = createStoryCard();
  const stagedFocus = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  // Story movement stays locked, but viewers can orbit the uninterrupted
  // film camera during dialogue, Elsa's glove flight and castle construction.
  let orbitYaw = 0;
  let orbitPitch = 0;
  let orbitZoom = 1;
  const cameraControllable = () => isFrozen() &&
    (isUiOpen() || ['glove-flight','castle'].includes(scene));
  function orbitCamera(dx, dy) {
    if (!cameraControllable()) return false;
    orbitYaw = (orbitYaw - dx * .006) % (2 * Math.PI);
    orbitPitch = after(orbitPitch + dy * .0045, -.95, .95);
    return true;
  }
  function zoomCamera(delta) {
    if (!cameraControllable()) return false;
    orbitZoom = after(orbitZoom * Math.pow(1.12, Math.sign(delta)), .60, 1.65);
    return true;
  }
  function resetOrbit() {
    orbitYaw = 0;
    orbitPitch = 0;
    orbitZoom = 1;
  }

  const save = value => { step = saveFrozenStep(value); return step; };
  const current = () => context();
  const isFrozen = () => current().world === 'frozen';
  const isUiOpen = () => !ui.layer.hidden;
  const stage = () => current().area;
  const castle = () => current().room?.elsaCastle;
  function close() {
    dramaticLine = null;
    ui.layer.hidden = true;
    document.body.classList.remove('frozen-story-open');
    document.body.classList.remove('frozen-castle-building');
    scene = '';
    current().player && (current().player.lookAt = null);
  }
  function show(who, text, options = []) {
    const id = ({ '엘사':'elsa', '안나':'anna', '한스':'hans' })[who] ?? null;
    dramaticLine = id ? { id, cue: dialogueCue(id, text, 'reply') } : null;
    ui.who.textContent = who;
    ui.line.textContent = text;
    ui.actions.replaceChildren();
    for (const [label, callback] of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', callback);
      ui.actions.append(button);
    }
    ui.layer.hidden = false;
    document.body.classList.add('frozen-story-open');
    ui.actions.querySelector('button')?.focus?.({preventScroll:true});
  }
  function prepareRoomProps(room) {
    if (!room || room.emergency) return;
    if (room.area.id === 'ballroom' && ballFrost?.parent !== room.group)
      ballFrost = frostPulse(room);
    if (room.area.id === 'mountain' && glove?.root?.parent !== room.group)
      glove = gloveProp(room);
  }
  function message(text) { notify?.(text); }
  function onEnter(area) {
    if (!isFrozen()) return;
    prepareRoomProps(current().room);
    syncActorVisibility();
    // The original story always opens with Elsa inside Arendelle Castle.
    // Previously the mountain's autonomous NPC and stale map roster made her
    // appear to start there before the coronation scene was played.
    if (area === 'market' && step === 'ballroom' && !firstGuideShown) {
      firstGuideShown = true;
      message('❄ 엘사는 지금 아렌델 성 대관식 연회장에 있어! Tab 지도에서 ❄ 엘사 표시를 눌러 대관식 장면을 만나 봐.');
    }
    if (area === 'ballroom' && step === 'ballroom' && scene !== 'ballroom') {
      // Do not auto-play the coronation when entering the ballroom.
      // The player should first meet Anna and start Elsa's story through E.
      message('❄ 연회장에서 안나를 찾아 E키로 대화한 뒤 엘사의 이야기를 시작해 봐.');
    }
    if (area === 'iceHall' && step !== 'complete') {
      message('아직 얼음 궁전 건설 전이야. ❄ 지도에 표시된 아렌델 성에서 엘사의 대관식을 먼저 봐.');
    }
    if (area !== 'mountain') return;
    if (step === 'ballroom') {
      castle()?.reset();
      message('엘사는 아직 아렌델 성에 있어. Tab 지도에서 ❄ 엘사 아이콘이 있는 대관식 연회장을 찾아가 줘.');
    } else if (step === 'mountain') {
      castle()?.reset();
      mountainIntro();
    } else if (step === 'glove') {
      castle()?.reset();
      throwGlove();
    } else if (step === 'magic') {
      const ice = castle();
      if (ice?.completed) finished();
      else beginCastle(); // Recover interrupted construction without a click.
    }
  }
  function syncActorVisibility() {
    if (!isFrozen()) return;
    // The world renders nearby loaded rooms together. Hiding Elsa only in the
    // current room left copies visible in the coronation hall, mountain and
    // ice palace at the same time. One story step owns exactly one Elsa.
    const frozen = current().worlds?.find(w => w.id === 'frozen');
    const activeRoom = current().room;
    const loadedRooms = frozen?.rooms?.values?.()
      ? [...frozen.rooms.values()]
      : [activeRoom];
    if (activeRoom && !loadedRooms.includes(activeRoom)) loadedRooms.push(activeRoom);
    const location = step === 'ballroom' ? 'ballroom'
      : step === 'complete' ? 'iceHall' : 'mountain';
    for (const room of loadedRooms) {
      const area = room?.area?.id;
      if (!area) continue;
      for (const actor of room?.cast?.actors ?? []) {
        if (actor.id === 'elsa' || actor.id === 'elsa-icehall') {
          actor.model.visible = area === location;
        }
      }
    }
  }

  function startBallroom() {
    if (!isFrozen() || stage() !== 'ballroom') return;
    if (step === 'complete') save('ballroom');
    choice = 'elsa';
    resetOrbit();
    scene = 'ballroom';
    index = 0;
    slideSeconds = 0;
    sceneTime = 0;
    prepareRoomProps(current().room);
    showBallroom();
  }
  function showBallroom() {
    const beat = FROZEN_SCRIPT[index];
    if (!beat) { leavePalace(); return; }
    slideSeconds = 0;
    // A subtitle-only, timed cutscene; no next/continue/choice buttons.
    show(beat.who, beat.line, []);
  }
  function leavePalace() {
    close();
    save('mountain');
    message('엘사가 아렌델 성을 떠나 북쪽 산에 도착했어. 장갑을 벗고 성을 만드는 장면이 자동으로 이어져.');
    if (!travel('mountain')) {
      message('자동 이동에 실패했어. Tab 지도에서 ❄ 엘사가 있는 「북쪽 산과 얼음궁전」을 눌러 이어서 봐.');
    }
  }
  function mountainIntro() {
    if (!isFrozen() || stage() !== 'mountain') return;
    scene = 'mountain-intro';
    sceneTime = 0;
    show('엘사', choice === 'anna'
      ? '안나의 마음을 알지만, 지금은 내 힘을 마주할 시간이 필요해. 이 산에서 자유롭게 얼음 마법을 펼쳐 볼래.'
      : '이제 숨지 않을 거야. 장갑을 벗고 내 힘으로 얼음 성을 지어 볼게.', []);
  }
  function throwGlove() {
    close();
    if (!isFrozen() || stage() !== 'mountain') return;
    scene = 'glove-flight';
    save('glove');
    gloveTime = 0;
    sceneTime = 0;
    gloveThrown = true;
    prepareRoomProps(current().room);
    if (glove) { glove.root.visible = true; glove.fabric.opacity = 1; }
    message('엘사가 장갑을 벗어 하늘로 날리는 중 · 다음 얼음 성 건설 장면은 자동으로 시작돼.');
  }
  function beginCastle() {
    const ice = castle();
    if (!ice) {
      close();
      message('얼음 궁전 모델을 찾지 못했어. Tab 지도에서 북쪽 산을 다시 선택해 줘.');
      return;
    }
    close();
    scene = 'castle';
    document.body.classList.add('frozen-castle-building');
    sceneTime = 0;
    save('magic');
    if (ice.running) {
      if (ice.paused) ice.resume();
    } else if (!ice.completed) {
      // Deliberately NO pauseAt: stairs, walls, spires and snowflakes complete
      // in a continuous 23.5-second timeline without any extra input.
      ice.start();
    }
    ice.setVisible(true);
    message('❄ 엘사가 눈꽃 바닥 → 얼음 계단 → 성벽 → 첨탑을 멈추지 않고 한 번에 만들어!');
  }
  function finished() {
    if (step === 'complete') return;
    save('complete');
    document.body.classList.remove('frozen-castle-building');
    scene = 'epilogue';
    sceneTime = 0;
    finaleSeconds = 0;
    show('엘사', '드디어 얼음 성이 완성됐어! 이제는 나 자신을 숨기지 않을 거야. 궁전 내부로 들어가 자유롭게 둘러봐.', []);
    message('❄ 엘사의 얼음 궁전 완성! Tab 지도에서 「얼음궁전 눈꽃 홀」로 들어갈 수 있어.');
  }
  function restart() {
    close();
    save('ballroom');
    gloveThrown = false;
    const c = current().worlds?.find(w => w.id === 'frozen')?.rooms?.get('mountain')?.elsaCastle;
    c?.reset();
    if (stage() !== 'ballroom' && !travel('ballroom')) {
      message('Tab 지도에서 ❄ 대관식 연회장을 선택해 다시 시작해 줘.');
      return;
    }
    if (stage() === 'ballroom' && scene !== 'ballroom') startBallroom();
  }

  function options(actor) {
    if (!isFrozen() || !actor) return [];
    const id = actor.id;
    if (stage() === 'ballroom') {
      if (id === 'anna' && step === 'ballroom') return [
        ['❄ 안나와 대화해 엘사의 이야기 시작', () => show('안나',
          '오늘은 언니 엘사의 대관식 날이야. 그런데 언니가 계속 걱정하는 것 같아. 나와 함께 무슨 일이 있는지 알아보지 않을래?', [
            ['🎬 엘사의 이야기 시작하기', startBallroom],
            ['조금 더 둘러볼게', close],
          ])],
      ];
      if (id === 'anna' && step !== 'complete') return [
        ['🎞️ 안나와 엘사의 이야기 처음부터 다시 보기', () => show('안나',
          '대관식부터 다시 보고 싶어? 처음부터 시작하면 지금 진행 중인 이야기는 다시 시작돼.', [
            ['처음부터 다시 시작', restart],
            ['지금 이야기 유지하기', close],
          ])],
      ];
      if (id === 'anna' && step === 'complete') return [
        ['엘사가 완성한 얼음 성 이야기', () => show('안나',
          '언니가 혼자 멋진 성을 만들었다고? 나도 가서 직접 보고 싶어!', [['대화 마치기', close]])],
        ['🎞️ 엘사의 이야기 처음부터 다시 보기', restart],
      ];
    }
    if (stage() === 'mountain' && id === 'elsa' && step !== 'ballroom') {
      if (step === 'complete') return [
        ['❄ 완성된 얼음 성 이야기', () => show('엘사',
          '고마워! 내부도 둘러봐. Tab 지도의 얼음궁전 눈꽃 홀로 들어갈 수 있어.', [['알겠어', close]])],
        ['🎞️ 대관식부터 한 번 더 보기', restart],
      ];
      return [['❄ 엘사의 얼음 성 연속 장면 재생', () => {
        if (step === 'mountain') mountainIntro();
        else if (step === 'glove') throwGlove();
        else if (step === 'magic') beginCastle();
      }]];
    }
    if (stage() === 'iceHall' && id === 'elsa-icehall' && step === 'complete')
      return [
        ['❄ 완성된 얼음 궁전 이야기', () => show('엘사',
          '자유롭게 지낸다는 게 이렇게 기분 좋은 일인 줄 몰랐어.', [['정말 멋진 궁전이야', close]])],
        ['🎞️ 대관식부터 다시 보기', restart],
      ];
    return [];
  }

  function update(dt, time) {
    if (!isFrozen()) return;
    syncActorVisibility();
    if (['castle','glove-flight','mountain-intro','epilogue'].includes(scene)) sceneTime += Math.max(0, dt);
    if (scene === 'epilogue' && sceneTime > 4.1) { close(); }
    if (scene === 'mountain-intro' && sceneTime > 2.6) { throwGlove(); }

    const room = current().room;
    if (stage() === 'ballroom' && scene === 'ballroom') {
      const frame = FROZEN_SCRIPT[index];
      slideSeconds += Math.max(0, dt);
      const beatDuration = index === FROZEN_SCRIPT.length - 1 ? 3.2 : 2.65;
      if (slideSeconds >= beatDuration) {
        index++;
        if (index >= FROZEN_SCRIPT.length) { leavePalace(); return; }
        showBallroom();
      }
      const positions = {
        elsa:[-2.6, index>=6 ? Math.min(4.6, -1.9 + slideSeconds*2.4) : -1.9],
        anna:[1.45,-1.75], hans:[3.6,-2.1],
      };
      for (const id of ['elsa','anna','hans']) {
        const actor=actorNamed(room,id);
        if (!actor) continue;
        const [x,z]=positions[id];
        actor.model.position.set(x,.025,z);
        actor.model.rotation.y=id==='elsa'?.35:-.33;
        const scriptedAction = id==='elsa' && index>=5?'ice': id==='anna'&&index>=3?'argue':
          id==='hans'&&index>=2?'look':'talk';
        const scriptedMood = id==='elsa'&&index>=5?'nervous':
          id==='anna'&&index>=3?'angry':'calm';
        const speakingCue = isUiOpen() && dramaticLine?.id === id ? dramaticLine.cue : null;
        const casting = scriptedAction === 'ice';
        actor.pose(dt, casting ? scriptedAction : speakingCue?.gesture ?? scriptedAction,
          time+actor.phase, 0, false, casting ? scriptedMood : speakingCue?.mood ?? scriptedMood,
          speakingCue?.intensity ?? 1);
      }
      if(index>=5) {
        prepareRoomProps(room);
        if(ballFrost){ballFrost.visible=true;ballFrost.scale.setScalar(.8+.18*Math.sin(time*3));}
      } else if(ballFrost)ballFrost.visible=false;
    } else if (ballFrost) ballFrost.visible=false;
    if (stage() === 'mountain' && step !== 'ballroom') {
      const elsa=actorNamed(room,'elsa');
      if (elsa){
        if (elsa.gloves?.[1]) elsa.gloves[1].visible = !(gloveThrown || step === 'magic' || step === 'complete');
        elsa.model.position.set(-1.8,.025,4.9);
        elsa.model.rotation.y=Math.PI;
        const casting=scene==='glove-flight'||(castle()?.running&&!castle()?.paused);
        const speakingCue = isUiOpen() && dramaticLine?.id === 'elsa' ? dramaticLine.cue : null;
        elsa.pose(dt,casting?'ice':speakingCue?.gesture ?? (scene==='mountain'?'talk':'look'),
          time+elsa.phase,0,false,casting?'excited':speakingCue?.mood ?? 'sad',
          speakingCue?.intensity ?? 1);
        // The emitting light and ribbons follow Elsa's actual animated hands.
        castle()?.setCasterHands?.(elsa.handSockets);
      }
      if (scene==='glove-flight') {
        gloveTime += Math.min(dt,.085);
        if(glove){
          const t=after(gloveTime/3.3,0,1);
          const p=glove.root;
          p.visible=t<.99;
          p.position.set(-1.9+1.65*t,1.6+7.7*(4*t*(1-t))+1.5*t,4.9-2.8*t);
          p.rotation.set(t*4,t*7,t*3);
          glove.fabric.opacity = after((1-t)*2,0,1);
        }
        if(gloveTime>=3.35){if(glove)glove.root.visible=false;beginCastle();}
      } else if(glove)glove.root.visible=false;
      const ice=castle();
      if(scene==='castle' && ice) {
        // Migrate old interrupted scenes: resume any saved internal pause
        // automatically, even if the user never clicks the story UI.
        if(ice.paused) ice.resume();
        if(ice.completed && step!=='complete') finished();
      }
    }
  }
  function poseCamera(camera, adjustCamera) {
    // Keep a continuous cinematic camera throughout the palace construction.
    // At no point should the scene cut back to an unrelated player view,
    // leaving the next part of the castle out of frame.
    const building = scene === 'castle';
    if (!isUiOpen() && scene !== 'glove-flight' && !building) return false;
    const inBallroom = stage() === 'ballroom';
    if (building) {
      const seconds = castle()?.seconds ?? sceneTime;
      const rise = easing((seconds - 4.5) / 9.2);
      const spires = easing((seconds - 12.8) / 8.0);
      cameraPosition.set(7.7 + 5.4 * spires,
        4.9 + 3.8 * rise + 3.1 * spires,
        8.4 + 2.3 * rise + 1.4 * spires);
      stagedFocus.set(-.25 * (1 - rise),
        2.8 + 3.5 * rise + 4.0 * spires,
        -4.8 - 9.5 * rise - 3.3 * spires);
    } else if (inBallroom) {
      stagedFocus.set(0,1.65,-1.4);
      cameraPosition.set(1.3,3.6,8.5);
    } else if (scene === 'epilogue') {
      stagedFocus.set(0,9,-17);
      cameraPosition.set(12.3,9.1,12.4);
    } else {
      stagedFocus.set(0,scene==='glove-flight'
        ? 2.4 + 4.2*Math.sin(Math.PI*after(gloveTime/3.3,0,1)) : 1.7,2.0);
      cameraPosition.set(4.9,3.5,11.0);
    }
    // Rotate around the CURRENT cinematic focus instead of replacing it.
    // A changing construction timeline still tracks new stairs and towers,
    // while user-controlled yaw/pitch/zoom are preserved until story exit.
    if (orbitYaw !== 0 || orbitPitch !== 0 || orbitZoom !== 1) {
      const dx = cameraPosition.x - stagedFocus.x;
      const dy = cameraPosition.y - stagedFocus.y;
      const dz = cameraPosition.z - stagedFocus.z;
      const radius = Math.max(.01, Math.hypot(dx, dy, dz)) * orbitZoom;
      const theta = Math.atan2(dx, dz) + orbitYaw;
      const elevation = after(Math.atan2(dy, Math.hypot(dx, dz)) + orbitPitch, -1.25, 1.25);
      const flat = radius * Math.cos(elevation);
      cameraPosition.set(stagedFocus.x + Math.sin(theta) * flat,
        stagedFocus.y + Math.sin(elevation) * radius,
        stagedFocus.z + Math.cos(theta) * flat);
    }
    // The ordinary follow camera is rebuilt before every render frame, so a
    // .105 blend from that position would weaken mouse orbit almost entirely.
    // Use the full calculated pose for construction and active user orbit.
    const handControlled = orbitYaw !== 0 || orbitPitch !== 0 || orbitZoom !== 1;
    camera.position.lerp(cameraPosition, building || handControlled ? 1 : .105);
    camera.lookAt(stagedFocus);
    return true;
  }
  function handleKey(event) {
    if (cameraControllable()) {
      // Keyboard alternatives to dragging also work during the button-free
      // palace construction timeline, without unlocking player movement.
      const orbitKey = {
        ArrowLeft: [-26, 0], ArrowRight: [26, 0],
        ArrowUp: [0, -26], ArrowDown: [0, 26],
      }[event.code];
      if (orbitKey) { orbitCamera(...orbitKey); return true; }
      if (event.code === 'KeyC' && !event.repeat) {
        resetOrbit(); return true;
      }
    }
    if (!isUiOpen()) return false;
    if(event.code==='Escape'){close();return true;}
    if((event.code==='Enter'||event.code==='Space')&&!event.repeat){
      ui.actions.querySelector('button')?.click();return true;
    }
    // A cinematic dialogue is modal: do not let L, Tab, inventory or E trigger
    // unrelated game panels while the story choice is visible.
    return true;
  }
  function leaveWorld() { close(); resetOrbit(); scene=''; if(glove)glove.root.visible=false; }
  return {options,onEnter,update,poseCamera,handleKey,leaveWorld,restart,
    orbitCamera,zoomCamera,
    get cameraControllable(){return cameraControllable();},
    get step(){return step;},get busy(){return isUiOpen()||scene==='glove-flight'||scene==='castle';},
  };
}
