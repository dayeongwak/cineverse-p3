import * as THREE from 'three';
import { createHeroActionDirector } from './hero-action-director.js';
import { demonstrationInfo } from './hero-demonstrations.js';

// Playable activities and companion invitations.
// Gameplay is kept separate from world rendering and navigation state.
export const HOUSES = Object.freeze([
  { id: 'gryffindor', name: '그리핀도르', color: '#b94b42', virtue: '용기' },
  { id: 'ravenclaw', name: '래번클로', color: '#5783bb', virtue: '지혜' },
  { id: 'hufflepuff', name: '후플푸프', color: '#e6b951', virtue: '성실' },
  { id: 'slytherin', name: '슬리데린', color: '#4f9773', virtue: '야망' },
]);

export const SORTING_QUESTIONS = Object.freeze([
  { text: '낯선 곳에서 가장 먼저 하고 싶은 일은?', answers: [
    ['모험에 나서서 새로운 길을 찾는다', 'gryffindor'],
    ['그곳의 비밀과 역사를 조사한다', 'ravenclaw'],
    ['함께 온 친구를 먼저 챙긴다', 'hufflepuff'],
    ['가장 큰 목표를 정하고 계획한다', 'slytherin'],
  ] },
  { text: '어려운 상황에서 나에게 가장 중요한 건?', answers: [
    ['두려워도 행동하는 용기', 'gryffindor'],
    ['상황을 정확히 이해하는 판단력', 'ravenclaw'],
    ['끝까지 포기하지 않는 태도', 'hufflepuff'],
    ['목표를 이루기 위한 결단력', 'slytherin'],
  ] },
  { text: '친구들과 함께할 때 나의 모습은?', answers: [
    ['앞장서서 도전을 시작한다', 'gryffindor'],
    ['아이디어를 내고 문제를 해결한다', 'ravenclaw'],
    ['모두가 즐거운지 살핀다', 'hufflepuff'],
    ['팀을 이길 수 있게 전략을 짠다', 'slytherin'],
  ] },
  { text: '호그와트에서 가장 얻고 싶은 것은?', answers: [
    ['잊지 못할 모험', 'gryffindor'],
    ['새로운 마법과 지식', 'ravenclaw'],
    ['오래 함께할 친구', 'hufflepuff'],
    ['뛰어난 마법사가 될 기회', 'slytherin'],
  ] },
]);

export function determineHouse(answers) {
  const score = Object.fromEntries(HOUSES.map(house => [house.id, 0]));
  for (const id of answers) if (Object.hasOwn(score, id)) score[id]++;
  // Stable tie-break: earliest answer among tied houses, then fixed order.
  const highest = Math.max(...Object.values(score));
  const tied = HOUSES.filter(house => score[house.id] === highest);
  return tied.find(house => answers.includes(house.id) &&
    answers.find(id => tied.some(candidate => candidate.id === id)) === house.id)?.id ?? tied[0].id;
}

// Coordinates are in the corresponding room's local coordinate system.
export const JUMP_PLATFORMS = Object.freeze([
  { x: 0, z: 9.0, y: 0.65 },
  { x: -2.4, z: 5.7, y: 1.02 },
  { x: 1.5, z: 2.2, y: 1.28 },
  { x: -1.7, z: -1.2, y: 1.03 },
  { x: 1.7, z: -4.5, y: 1.33 },
]);

export const COOPERATIVE_TASKS = Object.freeze({
  chores: {
    world:'spirit', area:'baths', title:'치히로와 목욕탕 수건 정리', save:'spiritChores',
    stations:[
      {name:'손님용 수건 담기',x:-2.8,z:5.1,color:'#f8d9b6'},
      {name:'깨끗한 수건 접기',x:2.8,z:1.2,color:'#f5e7cd'},
      {name:'세탁한 수건 전달하기',x:-2.7,z:-3.2,color:'#bdd7d2'},
    ],
  },
  memoryPuzzle: {
    world:'emotion', area:'headquarters', title:'기쁨이와 기억 구슬 정렬', save:'emotionTogether',
    stations:[
      {name:'노란 기억 구슬',x:0,z:4.7,color:'#f7d35c'},
      {name:'파란 기억 구슬',x:3.2,z:3.5,color:'#8bd1f5'},
      {name:'분홍 기억 구슬',x:5.8,z:3.5,color:'#edadd9'},
    ],
  },
  icePuzzle: {
    world:'frozen', area:'iceHall', title:'엘사와 눈꽃 마법 완성', save:'frozenTogether',
    stations:[
      {name:'첫 번째 눈꽃',x:-3.4,z:4.7,color:'#c2f6ff'},
      {name:'두 번째 눈꽃',x:0,z:2.7,color:'#9bdaff'},
      {name:'세 번째 눈꽃',x:3.3,z:4.7,color:'#e9faff'},
    ],
  },
});

export const QUIDDITCH_HOOPS = Object.freeze([
  { x: 0, y: 2.8, z: 3.5 },
  { x: -4.4, y: 3.6, z: -2.2 },
  { x: 4.2, y: 4.2, z: -7.1 },
]);

const ACTORS = {
  mcgonagall: { world: 'wizard', name: '맥고나걸 교수', action: 'sorting', area: 'great', label: '기숙사 배정받기' },
  harry: { world: 'wizard', name: '해리', action: 'quidditch', area: 'pitch', label: '함께 퀴디치 도전하기' },
  hermione: { world: 'wizard', name: '헤르미온느', action: 'guide', area: 'library', label: '도서관 안내받기' },
  ron: { world: 'wizard', name: '론', action: 'guide', area: 'pitch', label: '퀴디치 경기장 함께 가기' },
  chihiro: { world: 'spirit', name: '치히로', action: 'chores', area: 'baths', label: '함께 수건 정리하기' },
  haku: { world: 'spirit', name: '하쿠', action: 'guide', area: 'bridge', label: '붉은 다리까지 안내받기' },
  joy: { world: 'emotion', name: '기쁨이', action: 'memoryPuzzle', area: 'headquarters', label: '기억 구슬 함께 정리하기' },
  sadness: { world: 'emotion', name: '슬픔이', action: 'guide', area: 'headquarters', label: '기억 보관실 함께 살펴보기' },
  mario: { world: 'mario', name: '마리오', action: 'jump', area: 'jungle', label: '함께 점프 코스 도전하기' },
  pitToad: { world: 'mario', name: '카트 키노피오', action: 'kart', area: 'rainbow', label: '레인보우 로드 카트 경기' },
  toad: { world: 'mario', name: '키노피오', action: 'guide', area: 'peachCastle', label: '피치 성 안내받기' },
  peach: { world: 'mario', name: '피치', action: 'kart', area: 'rainbow', label: '카트 경기 참가하기' },
  anna: { world: 'frozen', name: '안나', action: 'guide', area: 'market', label: '아렌델 시장 함께 가기' },
  elsa: { world: 'frozen', name: '엘사', action: 'icePuzzle', area: 'iceHall', label: '함께 눈꽃 마법 만들기' },
};

export function heroOffer(id, worldId) {
  const offer = ACTORS[id];
  return offer?.world === worldId ? offer : null;
}

function makeOverlay() {
  const backdrop = document.createElement('div');
  backdrop.hidden = true;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#080d21c9;padding:16px;font-family:system-ui,sans-serif;color:#fff4df';
  const card = document.createElement('section');
  card.style.cssText = 'width:min(490px,94vw);background:linear-gradient(160deg,#2e2443,#152034);border:2px solid #cab478;border-radius:22px;padding:25px;box-shadow:0 24px 80px #0008;text-align:center';
  const title = document.createElement('h2');
  title.style.cssText = 'font-size:24px;margin:0 0 14px;color:#ffe7a3';
  const description = document.createElement('p');
  description.style.cssText = 'line-height:1.7;font-size:15px';
  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:grid;gap:9px;margin-top:18px';
  card.append(title, description, buttons);
  backdrop.append(card);
  document.body.append(backdrop);
  // The hidden attribute must override the element's grid display.
  backdrop.style.display = 'none';
  return { backdrop, title, description, buttons };
}

function makeHud() {
  const hud = document.createElement('section');
  hud.hidden = true;
  hud.style.cssText = 'position:fixed;top:82px;left:50%;transform:translateX(-50%);z-index:44;pointer-events:none;max-width:calc(100vw - 30px);min-width:265px;background:#101527e8;color:#fff3db;border:1px solid #d6b97a;border-radius:14px;padding:12px 18px;box-shadow:0 7px 30px #10101970;font:600 14px/1.6 system-ui;text-align:center';
  document.body.append(hud);
  return hud;
}

/**
 * The manager owns one active challenge. The portal controller supplies the
 * current context, starts the existing broom/kart systems and handles travel.
 */
export function createHeroAdventures({ progress, notify, context, guide, startBroom, startKart }) {
  const director = createHeroActionDirector({ stations: COOPERATIVE_TASKS, platforms: JUMP_PLATFORMS, hoops: QUIDDITCH_HOOPS });
  const overlay = makeOverlay();
  const hud = makeHud();
  let question = 0;
  let answers = [];
  let open = false;
  let challenge = null;
  let guideGoal = null;
  let welcomeKey = null;
  let promptCooldown = 0;

  function showOverlay(title, message, choices) {
    open = true;
    overlay.backdrop.hidden = false;
    overlay.backdrop.style.display = 'grid';
    overlay.title.textContent = title;
    overlay.description.textContent = message;
    overlay.buttons.replaceChildren(...choices.map(([text, callback]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.cssText = 'border:1px solid #d4bc87;border-radius:12px;background:#ede1c8;color:#262035;padding:11px 9px;font:600 14px system-ui;cursor:pointer';
      button.textContent = text;
      button.addEventListener('click', callback);
      return button;
    }));
    overlay.buttons.firstElementChild?.focus({ preventScroll: true });
  }

  function closeOverlay() {
    open = false;
    overlay.backdrop.hidden = true;
    overlay.backdrop.style.display = 'none';
  }

  function showQuestion() {
    const spec = SORTING_QUESTIONS[question];
    showOverlay('🎩 기숙사 배정 · ' + (question + 1) + '/4', spec.text,
      spec.answers.map(([label, id]) => [label, () => {
        answers.push(id);
        question++;
        if (question < SORTING_QUESTIONS.length) {
          showQuestion();
        } else {
          const houseId = determineHouse(answers);
          progress.state.hogwartsHouse = houseId;
          progress.save();
          const house = HOUSES.find(entry => entry.id === houseId);
          notify('기숙사 배정 완료 · ' + house.name);
          showOverlay('🎉 ' + house.name + '!',
            house.virtue + '을(를) 중요하게 생각하는 너에게 잘 어울리는 기숙사야. 배정 결과는 저장돼.',
            [['대연회장으로 돌아가기', closeOverlay]]);
        }
      }]));
  }

  function sorting() {
    if (context()?.world !== 'wizard' || context()?.area !== 'great') {
      notify('맥고나걸 교수를 따라 호그와트 대연회장으로 가 봐.');
      return false;
    }
    question = 0;
    answers = [];
    showQuestion();
    return true;
  }

  function startDemonstration(type) {
    const ctx = context();
    if (challenge || open || !demonstrationInfo(type)) return false;
    if (!director.startDemonstration(ctx, type)) return false;
    if (guideGoal) { guide(null); guideGoal = null; }
    const info = demonstrationInfo(type);
    notify(`${info.actor}: 내가 먼저 보여줄게! 움직임을 잘 보고 따라 해 봐.`);
    showHud();
    return true;
  }

  function startChallenge(type) {
    const ctx = context();
    if (challenge || open) return false;
    if (director.demonstrating) director.cancelDemonstration();
    if (type === 'quidditch') {
      if (ctx?.world !== 'wizard' || ctx.area !== 'pitch' || !startBroom()) return false;
      challenge = { type, stage: 0, seconds: 110, initial: 110, rivalPoints: 0, rivalTimer: 25, shot: null };
      notify('퀴디치 경기 시작! 상대 팀보다 먼저 3골을 넣어. 골대 가까이서 F로 퀘이플을 던져!');
    } else if (type === 'jump') {
      if (ctx?.world !== 'mario' || ctx.area !== 'jungle') return false;
      ctx.player.pos.set(JUMP_PLATFORMS[0].x, JUMP_PLATFORMS[0].y, JUMP_PLATFORMS[0].z);
      challenge = { type, stage: 1, seconds: 90, vy: 0, grounded: true, initial: 90 };
      notify('마리오 점프 도전! WASD로 움직이고 Space로 뛰어 다음 발판에 착지해.');
    } else if (type === 'kart') {
      if (ctx?.world !== 'mario' || ctx.area !== 'rainbow' || !startKart()) return false;
      challenge = { type, seconds: 180, initial: 180 };
      notify('키노피오의 카트 경기 시작! 레인보우 로드 한 바퀴를 완주해.');
    } else if (Object.hasOwn(COOPERATIVE_TASKS, type)) {
      const spec=COOPERATIVE_TASKS[type];
      if (ctx?.world!==spec.world || ctx.area!==spec.area) return false;
      challenge={type,stage:0,seconds:110,initial:110};
      notify(spec.title+' 시작! 반짝이는 물건을 순서대로 찾아 E로 상호작용해.');
    } else return false;
    if (guideGoal) { guide(null); guideGoal = null; }
    notify(({ quidditch: '해리', jump: '마리오', kart: '피치', chores: '치히로', memoryPuzzle: '기쁨이', icePuzzle: '엘사' })[type] + '도 네 옆에서 함께 움직이며 도와줄 거야!');
    showHud();
    return true;
  }

  function showHud() {
    if (!challenge) {
      const demo = director.demonstration;
      if (!demo) { hud.hidden = true; return; }
      hud.textContent = `🎬 ${demo.title} · ${Math.ceil(demo.duration - demo.seconds)}초\n` +
        `${demo.hint}\nEsc 시범 종료 · 끝난 뒤 E로 직접 도전`;
      hud.style.whiteSpace = 'pre-line';
      hud.hidden = false;
      return;
    }
    const stage = challenge.stage ?? 0;
    const name = { jump: '🍄 마리오 점프 미션', quidditch: '🧹 퀴디치 득점 경기', kart: '🏎️ 레인보우 로드 경기' }[challenge.type] ?? COOPERATIVE_TASKS[challenge.type]?.title;
    const progressText = challenge.type === 'jump' ? `${stage}/${JUMP_PLATFORMS.length - 1} 발판` :
      challenge.type === 'quidditch' ? `우리 팀 ${stage * 10}점 : 상대 팀 ${challenge.rivalPoints}점` :
      challenge.type === 'kart' ? '1바퀴 완주' : `${stage}/3 완료`;
    hud.textContent = name + ' · ' + progressText + ' · 남은 시간 ' + Math.ceil(challenge.seconds) + '초' +
      (challenge.type === 'jump' ? '\nWASD 이동 · Shift 달리기 · Space 점프 · Esc 취소' : challenge.type === 'quidditch' ? '\nWASD 비행 · Space 상승 · Q 하강 · 골대 가까이서 F 슛 · Esc 취소' :
      challenge.type === 'kart' ? '\nWASD 운전 · Space 브레이크 · Esc 취소' : '\n빛나는 소품에 다가가 E로 순서대로 사용 · Esc 취소');
    hud.style.whiteSpace = 'pre-line';
    hud.hidden = false;
  }

  function stopChallenge(message = '') {
    const prior = challenge;
    if (!prior) return;
    const ctx = context();
    if (prior.shot?.ball) {
      prior.shot.ball.removeFromParent();
      prior.shot.ball.geometry.dispose();
      prior.shot.ball.material.dispose();
    }
    challenge = null;
    if (message) director.reset();
    hud.hidden = true;
    if (prior.type === 'jump' && ctx?.player) {
      // Undo the vertical jump offset, avoiding a floating player on return.
      ctx.player.pos.set(0, 0, 11.6);
    }
    if (message) notify(message);
  }

  function completed() {
    const previous = challenge;
    if (!previous) return;
    const elapsed = previous.initial - previous.seconds;
    if (previous.type === 'quidditch' && previous.rivalPoints >= 30) {
      stopChallenge('경기 종료! 상대 팀이 앞섰어. 다시 도전해 봐.');
      return;
    }
    if (previous.type === 'jump') {
      progress.state.marioJumpBest = progress.state.marioJumpBest === null
        ? elapsed : Math.min(progress.state.marioJumpBest, elapsed);
      progress.state.marioJumpWins++;
    } else if (previous.type === 'quidditch') {
      progress.state.quidditchBest = progress.state.quidditchBest === null
        ? elapsed : Math.min(progress.state.quidditchBest, elapsed);
      progress.state.quidditchWins++;
    } else if (previous.type === 'kart') {
      progress.state.heroKartWins++;
    } else if (COOPERATIVE_TASKS[previous.type]) {
      progress.state[COOPERATIVE_TASKS[previous.type].save] = true;
    }
    progress.save();
    const achievement = { jump: '마리오 점프 코스', quidditch: '퀴디치 경기', kart: '레인보우 로드 카트 경기' }[previous.type] ?? COOPERATIVE_TASKS[previous.type]?.title;
    director.completed();
    stopChallenge();
    notify('🎉 ' + achievement + ' 성공! ' + elapsed.toFixed(1) + '초 · 기록 저장 완료');
  }

  function chooseOffer(actor) {
    const ctx = context();
    const offer = heroOffer(actor?.id, ctx?.world);
    if (!offer) return [];
    const options = [[offer.label, () => {
      if (offer.action !== 'guide' && ctx.area === offer.area) {
        if (!startChallenge(offer.action) && offer.action === 'sorting') sorting();
        return;
      }
      guideGoal = { world: ctx.world, area: offer.area, actor: actor.id, action: offer.action, label: offer.label, announced: false };
      if (!guide(actor.id, offer.area)) {
        guideGoal = null;
        notify('이 인물은 길 안내를 준비하지 못했어. Tab 지도에서 목적지를 찾아봐.');
        return;
      }
      const destination = ctx.layout?.byId[offer.area]?.name ?? offer.area;
      notify(`${offer.name}: ${destination}까지 함께 가자! Tab 지도로 길을 확인해. K키로 동행 종료.`);
    }]];
    if (offer.action !== 'guide' && offer.action !== 'sorting' && ctx.area === offer.area) {
      const info = demonstrationInfo(offer.action);
      if (info) options.unshift([`🎬 ${offer.name}의 시범 먼저 보기`, () => startDemonstration(offer.action)]);
    }
    return options;
  }

  function reachedGoal(ctx) {
    if (!guideGoal || guideGoal.announced || !ctx ||
      ctx.world !== guideGoal.world || ctx.area !== guideGoal.area) return;
    guideGoal.announced = true;
    notify(`${guideGoal.label} · 도착! 가까운 활동 표지판에서 E를 눌러 시작해.`);
  }

  function cancelGuide() {
    if (!guideGoal) return false;
    guide(null);
    guideGoal = null;
    notify('주인공과 동행을 종료했어.');
    return true;
  }

  function update(dt) {
    const ctx = context();
    const effect = director.update(ctx, challenge, dt);
    if (effect?.demonstrationFinished) {
      const info = demonstrationInfo(effect.demonstrationFinished);
      notify(`${info?.actor ?? '주인공'}: 시범은 여기까지야! 이제 네 차례야. E로 활동을 시작해 봐.`);
    }
    if (!challenge) showHud();
    if (guideGoal && (!ctx || guideGoal.world !== ctx.world)) cancelGuide();
    reachedGoal(ctx);
    if (!challenge) return;
    if (!ctx || (challenge.type === 'quidditch' && (ctx.area !== 'pitch' || !ctx.broomActive)) ||
      (challenge.type === 'kart' && (ctx.area !== 'rainbow' || !ctx.kartActive)) ||
      (challenge.type === 'jump' && ctx.area !== 'jungle') ||
      (COOPERATIVE_TASKS[challenge.type] && (ctx.area !== COOPERATIVE_TASKS[challenge.type].area || ctx.world !== COOPERATIVE_TASKS[challenge.type].world))) {
      stopChallenge('활동이 종료됐어. 다시 도전할 수 있어.');
      return;
    }
    challenge.seconds = Math.max(0, challenge.seconds - dt);
    if (challenge.seconds === 0) { stopChallenge('시간 종료! 다시 도전해 봐.'); return; }
    if (challenge.type === 'quidditch') {
      const c = challenge;
      c.rivalTimer -= dt;
      if (c.rivalTimer <= 0) {
        c.rivalTimer += 25;
        c.rivalPoints += 10;
        notify('상대 팀이 득점했어! 서둘러 퀘이플을 던져!');
        if (c.rivalPoints >= 30) {
          stopChallenge('퀴디치 경기 종료 · 상대 팀이 먼저 30점을 얻었어.');
          return;
        }
      }
      if (c.shot) {
        c.shot.elapsed = Math.min(.62, c.shot.elapsed + dt);
        const t = THREE.MathUtils.smoothstep(c.shot.elapsed, 0, .62);
        c.shot.ball.position.copy(c.shot.from).lerp(c.shot.to, t);
        c.shot.ball.rotation.y = t * 12;
        if (t >= 1) {
          c.shot.ball.removeFromParent();
          c.shot.ball.geometry.dispose();
          c.shot.ball.material.dispose();
          c.shot = null;
          c.stage++;
          notify('우리 팀 득점! ' + c.stage * 10 + '점');
          if (c.stage === QUIDDITCH_HOOPS.length) { completed(); return; }
        }
      }
    }
    if (challenge?.type === 'jump') {
      const c = challenge;
      const player = ctx.player;
      const base = JUMP_PLATFORMS[c.stage - 1];
      const next = JUMP_PLATFORMS[c.stage];
      if (!c.grounded) {
        const oldY = player.pos.y;
        c.vy -= 17 * dt;
        player.pos.y += c.vy * dt;
        if (c.vy <= 0 && oldY >= next.y && player.pos.y <= next.y &&
          Math.hypot(player.pos.x - next.x, player.pos.z - next.z) < 1.50) {
          player.pos.y = next.y;
          c.grounded = true;
          c.vy = 0;
          c.stage++;
          notify('착지 성공! ' + (c.stage - 1) + '/' + (JUMP_PLATFORMS.length - 1));
          if (c.stage === JUMP_PLATFORMS.length) { completed(); return; }
        } else if (player.pos.y <= 0) {
          // A failed jump returns to the last safe platform, never locks player movement.
          player.pos.set(base.x, base.y, base.z);
          c.vy = 0;
          c.grounded = true;
          notify('발판을 놓쳤어. 마지막 발판에서 다시 시도해!');
        }
      } else if (Math.hypot(player.pos.x - base.x, player.pos.z - base.z) > 1.35) {
        // Walking off a platform requires another attempt.
        player.pos.set(base.x, base.y, base.z);
        notify('다음 발판에는 Space로 점프해서 이동해!');
      }
    }
    showHud();
  }

  function shootQuaffle() {
    const c = challenge;
    const ctx = context();
    if (c?.type !== 'quidditch' || !ctx?.room || !ctx.broomActive || c.shot) return false;
    const hoop = QUIDDITCH_HOOPS[c.stage];
    if (!hoop) return false;
    const p = ctx.player.pos;
    if (Math.hypot(p.x - hoop.x, p.z - hoop.z) > 4.0 || Math.abs(p.y - hoop.y) > 2.25) {
      notify('빛나는 골대에 조금 더 가까이 날아가서 F로 슛해!');
      return false;
    }
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(.22, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#c58b49', roughness: .63, emissive: '#8a5a26', emissiveIntensity: .25 }),
    );
    ball.name = 'Quidditch quaffle shot';
    ctx.room.group.add(ball);
    const from = p.clone().add(new THREE.Vector3(0, .3, .15));
    const to = new THREE.Vector3(hoop.x, hoop.y, hoop.z);
    ball.position.copy(from);
    c.shot = { ball, from, to, elapsed: 0 };
    return true;
  }

  function activateCoop(type, station) {
    if (!COOPERATIVE_TASKS[type]) return false;
    const ctx=context();
    const spec=COOPERATIVE_TASKS[type];
    if (ctx?.world !== spec.world || ctx.area !== spec.area) return false;
    if (!challenge) startChallenge(type);
    if (challenge?.type !== type) { notify('진행 중인 활동을 먼저 끝내거나 Esc로 취소해.'); return false; }
    if (station !== challenge.stage) {
      notify('순서대로 해야 해! 지금은 '+spec.stations[challenge.stage]?.name+' 차례야.');
      return false;
    }
    director.stationDone();
    challenge.stage++;
    notify(spec.stations[station].name+' 완료! '+challenge.stage+'/3');
    if (challenge.stage === spec.stations.length) completed();
    return true;
  }

  function onKartLap() {
    if (challenge?.type === 'kart') completed();
  }

  function key(event) {
    if (open) {
      if (event.code === 'Escape') { closeOverlay(); return true; }
      const number = /^(?:Digit|Numpad)([1-4])$/.exec(event.code);
      if (number && !event.repeat) overlay.buttons.children[Number(number[1]) - 1]?.click();
      return true;
    }
    if (event.code === 'Escape' && director.demonstrating) {
      if (!event.repeat) {
        director.cancelDemonstration();
        showHud();
        notify('시범을 종료했어. 활동은 언제든 다시 시작할 수 있어.');
      }
      return true;
    }
    if (event.code === 'KeyK' && guideGoal) {
      if (!event.repeat) cancelGuide();
      return true;
    }
    if (challenge) {
      if (event.code === 'Escape') {
        if (!event.repeat) stopChallenge('활동을 중단했어.');
        return true;
      }
      if (event.code === 'KeyF' && challenge.type === 'quidditch') {
        if (!event.repeat) shootQuaffle();
        return true;
      }
      if (event.code === 'Space' && challenge.type === 'jump') {
        if (!event.repeat && challenge.grounded) {
          challenge.grounded = false;
          challenge.vy = 7.3;
        }
        return true;
      }
    }
    return false;
  }

  function leave() {
    director.reset();
    closeOverlay();
    stopChallenge();
    hud.hidden = true;
    if (guideGoal) { guide(null); guideGoal = null; }
    welcomeKey = null;
  }

  function welcome(actor) {
    const ctx = context();
    if (open || challenge || guideGoal || !ctx || !actor) return;
    const offer = heroOffer(actor.id, ctx.world);
    if (!offer) return;
    const key = ctx.world + '/' + ctx.area + '/' + actor.id;
    if (welcomeKey === key || promptCooldown > 0) return;
    welcomeKey = key;
    promptCooldown = 20;
    notify(`${offer.name}: ${offer.label} 어때? E로 대화해서 함께 해 보자!`);
  }
  function cooldown(dt) { promptCooldown = Math.max(0, promptCooldown - dt); }

  return { chooseOffer, sorting, startChallenge, startDemonstration, stopChallenge, activateCoop, update, key, leave,
    onKartLap, welcome, cooldown, cancelGuide,
    get busy() { return open; },
    get demonstrating() { return director.demonstrating; },
    get playing() { return challenge !== null; },
    get goal() { return guideGoal; },
    get type() { return challenge?.type ?? null; },
    get stage() { return challenge?.stage ?? 0; },
    get house() { return progress.state.hogwartsHouse ?? null; },
  };
}

export function installHeroAdventureProps(room, worldId, actions) {
  const { s } = room;
  const id = room.area.id;
  for (const [type, spec] of Object.entries(COOPERATIVE_TASKS)) {
    if (spec.world !== worldId || spec.area !== id) continue;
    spec.stations.forEach((station, index) => {
      const {x,z,color}=station;
      s.column('#665667',x,.30,z,.18,.60);
      const object = type === 'chores'
        ? s.box(color,x,.68,z,.43,.19,.30)
        : type === 'memoryPuzzle'
          ? s.ball(color,x,.87,z,.24,.24,.24)
          : s.mesh(new THREE.OctahedronGeometry(.28,1),s.paint(color,true),x,.89,z,1,1,1);
      const halo = s.glow(color,x,1.12,z,.11);
      const mat=object.material.clone();
      object.material=mat;
      s.effects.push(time => {
        const active = actions.type === type && actions.stage === index;
        halo.visible = active;
        object.rotation.y = time * (active ? 1.8 : .32);
        object.position.y = .87 + Math.sin(time*2+index)*.07;
        mat.emissive.set(active ? color : '#000000');
        mat.emissiveIntensity = active ? .7 : 0;
      });
      room.features.push({x,z,label:station.name,color});
      room.interactables.push({x,z,radius:1.7,floor:0,
        label:() => 'E · '+station.name+(actions.type===type && actions.stage===index?' · 지금 차례':' '),
        run:()=>actions.activateCoop(type,index)});
    });
  }
  if (worldId === 'wizard' && id === 'great') {
    // A sorting stool and pointed, wrinkled hat (no collision blocking the aisle).
    const x = 0, z = -7.8;
    s.column('#6a4b39', x, .38, z, .35, .76);
    s.box('#96714b', x, .81, z, .86, .13, .85);
    s.mesh(new THREE.ConeGeometry(.41, .89, 9), s.paint('#70513f'), x, 1.38, z, 1, 1, 1).rotation.z = -.14;
    s.mesh(new THREE.CylinderGeometry(.50, .50, .10, 13), s.paint('#5b4134'), x, .96, z, 1, 1, 1);
    s.box('#9d7956', x - .12, 1.37, z + .35, .25, .055, .04);
    const magic = s.glow('#cba2ff',x,2.03,z,.17);
    magic.visible = false;
    s.effects.push(time => {
      const house=HOUSES.find(item=>item.id===actions.house);
      magic.visible=!!house;
      if (house) magic.material.color.set(house.color);
      magic.position.y=2.03 + .12*Math.sin(time*2.1);
    });
    room.features.push({ x, z, label: '마법의 기숙사 배정 모자', color: '#e8b976' });
    room.interactables.push({ x, z, radius: 2.2, floor: 0, label: 'E · 기숙사 배정 모자 쓰기', run: actions.sorting });
  }
  if (worldId === 'wizard' && id === 'pitch') {
    s.box('#785640', 0, .27, 10, 1.5, .54, .94);
    s.glow('#ffd87c', 0, .72, 10, .24);
    room.features.push({ x: 0, z: 10, label: '퀴디치 연습 참가 접수', color: '#f2c770' });
    room.interactables.push({ x: 0, z: 10, radius: 2.2, floor: 0,
      label: 'E · 퀴디치 고리 경기 시작 (B 빗자루 비행)', run: () => actions.startChallenge('quidditch') });
    const rings = QUIDDITCH_HOOPS.map((hoop, i) => {
      const root = new THREE.Group();
      root.position.set(hoop.x, hoop.y, hoop.z);
      s.group.add(root);
      s.mesh(new THREE.TorusGeometry(.80, .10, 12, 32), s.paint('#f7d88c', true).clone(), 0, 0, 0, 1, 1, 1, root);
      s.glow('#ffe6a2', 0, 1.05, 0, .12, root);
      return root;
    });
    s.effects.push(time => rings.forEach((root, i) => {
      root.rotation.y = Math.sin(time * 1.4 + i) * .16;
      root.children[1].position.y = 1.05 + .09 * Math.sin(time * 3 + i);
      root.visible = actions.type === 'quidditch' && actions.stage <= i;
      root.children[0].material.color.set(actions.stage === i ? '#ffe69a' : '#788d91');
    }));
  }
  if (worldId === 'mario' && id === 'jungle') {
    for (const [index, part] of JUMP_PLATFORMS.entries()) {
      s.box(index ? '#f4d68f' : '#cf6b62', part.x, part.y - .20, part.z, 2.15, .40, 2.15);
      s.box('#fff0b4', part.x, part.y + .015, part.z, 2.07, .03, 2.07);
      s.glow(index % 2 ? '#fcea87' : '#abdf8c', part.x, part.y + .15, part.z, .10);
      s.box('#bd775a', part.x, Math.max(.18, part.y / 2), part.z, .13, Math.max(.3, part.y - .20), .14);
    }
    room.features.push({ x: 0, z: 9, label: '마리오 점프 발판 코스', color: '#ffca58' });
    room.interactables.push({ x: 0, z: 9, radius: 2.5, floor: 0,
      label: 'E · 마리오 점프 미션 시작 (WASD + Space)', run: () => actions.startChallenge('jump') });
  }
  if (worldId === 'mario' && id === 'rainbow') {
    room.features.push({ x: 0, z: 17, label: '키노피오의 카트 경기 접수', color: '#ffcc75' });
    room.interactables.push({ x: 0, z: 19.0, radius: 3.0, floor: 0,
      label: 'E · 키노피오 레인보우 로드 경기', run: () => actions.startChallenge('kart') });
  }
}
