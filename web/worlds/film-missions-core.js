
import { installSceneQuests, questRows } from './film-quests.js';
import * as THREE from 'three';
import { getMemoryOrbStore } from './inside-out-memory-system.js';
import { emotionFloor } from './world-effects.js';
import { softGlow } from './film-props.js';
import { ribbonStar } from './mario-props.js';

const RUNES = [
  { id: 'entry', name: '입구 홀의 수정', area: 'entry', x: -3.80, z: 3.27, color: '#d2a3f9' },
  { id: 'library', name: '도서관의 수정', area: 'library', x: 3.50, z: -6.10, color: '#86c5f4' },
  { id: 'dungeon', name: '마법 약 교실의 수정', area: 'dungeon', x: 2.85, z: 1.82, color: '#edaa86' },
];

const LANTERNS = [
  { id: 'food', name: '음식 거리의 등불', area: 'food', x: -2.80, z: 6.52 },
  { id: 'bridge', name: '붉은 다리의 등불', area: 'bridge', x: -1.91, z: 7.11 },
  { id: 'baths', name: '2층 약탕의 등불', area: 'baths', x: 3.55, z: 7.35 },
  { id: 'boiler', name: '보일러실의 등불', area: 'boiler', x: -3.45, z: 3.83 },
];

const MEMORIES = [
  { id: 'joy', name: '기쁨', x: -7.37, z: 2.30, color: '#ffe082', amp: .19, rate: 1.80, speed: 1.60 },
  { id: 'sadness', name: '슬픔', x: -4.26, z: 5.84, color: '#77bcfa', amp: .11, rate: 1.25, speed: .65 },
  { id: 'anger', name: '분노', x: 4.26, z: 5.84, color: '#ff7774', amp: .46, rate: 3.60, speed: 3.20 },
  { id: 'anxiety', name: '불안 · 2편', x: 7.37, z: 2.30, color: '#ffbb78', amp: .32, rate: 5.20, speed: 4.10 },
  { id: 'curiosity', name: '호기심', x: 0, z: -7.22, color: '#84e4d6', amp: .27, rate: 2.90, speed: 2.10 },
];

const STAR_COINS = [
  { id: 'fountain', name: '버섯 마을 코인', area: 'mushroom', x: 8.30, z: 3.66 },
  { id: 'palace', name: '피치 성 코인', area: 'peachCastle', x: -7.33, z: -5.62 },
  { id: 'arena', name: '콩 경기장 코인', area: 'jungle', x: 4.19, z: -3.04 },
  { id: 'fortress', name: '쿠파 요새 코인', area: 'darklands', x: -2.84, z: -9.63 },
];

const knowsAll = (entries, done) => entries.every(entry => done.includes(entry.id));

export const learnedLevitation = state => knowsAll(RUNES, state.runes);
export const allLanternsLit = state => knowsAll(LANTERNS, state.lanterns);
export const selectedEmotion = state => MEMORIES.find(memory => memory.id === state.emotion);

function objective(room, entry, kind, display, run, enabled = () => true) {
  const { x, z } = entry;

  room.interactables.push({
    x, z, radius: 2, kind, label: display, run, enabled
  });

  room.features.push({
    x, z, label: entry.name, color: '#9cddd2', enabled
  });
}

function activate(context, key, id, message) {
  const { state } = context.progress;

  if (!state[key].includes(id)) {
    state[key].push(id);
  }

  context.commit(
    typeof message === 'function'
      ? message()
      : message
  );
}

function starCoin(room, spec, context) {
  const { s } = room, { x, z } = spec;
  const coin = new THREE.Group();

  coin.name = 'Star coin ' + spec.id;
  room.group.add(coin);

  const metal = new THREE.MeshStandardMaterial({
    color: '#f3b94a',
    emissive: '#cf7723',
    emissiveIntensity: .36,
    metalness: .48,
    roughness: .31,
  });

  s.mesh(
    new THREE.CylinderGeometry(.286, .286, .092, 32),
    metal, 0, 0, 0, 1, 1, 1, coin
  ).rotation.x = Math.PI / 2;

  const ring = new THREE.TorusGeometry(.239, .023, 7, 32);

  for (const side of [-1, 1]) {
    s.mesh(
      ring, s.paint('#ffe6a1', true),
      0, 0, side * .063, 1, 1, 1, coin
    );

    ribbonStar(
      s, 0, 0, side * .066, .149,
      '#fff0b3', coin
    ).rotation.y = side === -1 ? Math.PI : 0;
  }

  const ready = () => !context.progress.state.marioCoins.includes(spec.id);

  const halo = softGlow(
    s, '#fff083', x, 1.04, z, 1.39, .29
  );

  s.effects.push(t => {
    coin.visible = halo.visible = ready();
    coin.position.set(x, 1.05 + .13 * Math.sin(t * 1.9), z);
    coin.rotation.y = t * 1.8 + x;
  });

  objective(
    room, spec, 'coin',
    'E · ' + spec.name + ' 줍기',
    () => {
      activate(
        context, 'marioCoins', spec.id,
        () => context.progress.state.marioCoins.length === STAR_COINS.length
          ? '왕국의 별 코인 네 개를 모두 모았어.'
          : '별 코인 · ' + context.progress.state.marioCoins.length + '/' + STAR_COINS.length
      );
    },
    ready
  );
}

function rune(room, spec, context) {
  const { x, z, color } = spec, { s } = room;

  const done = () => context.progress.state.runes.includes(spec.id);

  s.column('#5a495b', x, .42, z, .26, .84);
  s.column('#b1959a', x, .88, z, .37, .08);

  const gem = s.mesh(
    new THREE.OctahedronGeometry(.33),
    s.paint(color, true),
    x, 1.30, z, 1, 1.42, 1
  );

  const halo = softGlow(
    s, color, x, 1.38, z, 1.29, .43
  );

  gem.name = 'Magic rune ' + spec.id;

  s.effects.push(t => {
    gem.position.y = 1.32 + .14 * Math.sin(t * 2.0);
    gem.scale.set(.82, done() ? 1.75 : 1.35, .82);
    gem.rotation.set(.24, t * .76, .29);
    halo.position.y = gem.position.y;
    halo.material.opacity = done() ? .59 : .33;
  });

  objective(
    room, spec, 'rune',
    'E · ' + spec.name + ' 활성화',
    () => {
      activate(
        context, 'runes', spec.id,
        () => learnedLevitation(context.progress.state)
          ? '부유 마법을 배웠어. 겨울왕국 얼음 채집 호수에서 사용할 수 있어.'
          : '수정 활성화 · ' + context.progress.state.runes.length + '/3'
      );
    },
    () => !done()
  );
}

function bathLantern(room, spec, context) {
  const { x, z } = spec, { s } = room;

  const dark = '#5c433d', gold = '#ecaf76';

  s.column(dark, x, .73, z, .09, 1.46);
  s.box(dark, x, 1.60, z, .39, .07, .37);
  s.box('#6c3b36', x, 2.26, z, .43, .12, .42);

  const paper = s.box(gold, x, 1.93, z, .32, .61, .33);

  paper.name = 'Bathhouse lantern ' + spec.id;

  for (const side of [-1, 1]) {
    s.box(dark, x + side * .16, 1.94, z, .033, .61, .36);
    s.box(dark, x, 1.93, z + side * .18, .32, .043, .025);
  }

  const lit = new THREE.MeshStandardMaterial({
    color: gold,
    emissive: '#dc8a43',
    emissiveIntensity: 1.3,
    roughness: .69
  });

  const idle = s.paint('#6a574d');

  const halo = softGlow(
    s, '#ffb06a', x, 1.92, z, 1.62, .59
  );

  const light = s.cylinderLight(
    x, 1.92, z, '#ffaf69', 0, 6.6
  );

  const done = () => context.progress.state.lanterns.includes(spec.id);

  function sync() {
    paper.material = done() ? lit : idle;
    halo.visible = done();
    light.intensity = done() ? 19 : 0;
  }

  sync();

  objective(
    room, spec, 'lantern',
    'E · ' + spec.name + ' 켜기',
    () => {
      activate(
        context, 'lanterns', spec.id,
        () => allLanternsLit(context.progress.state)
          ? '등불 네 개에 불을 밝혔어. 주변 안개가 옅어졌어.'
          : '등불 켜기 · ' + context.progress.state.lanterns.length + '/4'
      );

      sync();
    },
    () => !done()
  );
}

function addMemory(room, spec, context) {
  const { x, z, color } = spec, { s } = room;
  const state = context.progress.state;

  const locked = () => spec.id === 'curiosity' && !knowsAll(
    MEMORIES.slice(0, 4),
    state.memories
  );

  const sphere = s.ball(color, x, 1.37, z, .29, .29, .29);
  sphere.name = 'Memory orb ' + spec.id;

  const material = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    roughness: .19,
    clearcoat: .94,
    emissiveIntensity: .56,
  });

  sphere.material = material;

  s.column('#997fa8', x, .515, z, .235, 1.03);
  s.column('#e1b9d8', x, 1.039, z, .29, .084);

  const halo = softGlow(
    s, color, x, 1.38, z, 1.35, .38
  );

  s.effects.push(t => {
    sphere.position.y = 1.37 + .084 * Math.sin(t * 2.3 + x);

    material.emissiveIntensity =
      locked() ? .08 : state.emotion === spec.id ? .95 : .51;

    material.color.set(locked() ? '#82768c' : color);

    halo.visible = !locked();
    halo.position.y = sphere.position.y;
  });

  objective(
    room,
    { ...spec, name: spec.name + ' 기억 구슬' },
    'memory',
    () => locked()
      ? 'E · 호기심 해금 조건 보기'
      : 'E · ' + spec.name + ' 기억 구슬 활성화',
    () => {
      if (locked()) {
        context.message(
          '기쁨, 슬픔, 분노, 불안의 기억을 먼저 활성화해.'
        );
        return;
      }

      state.emotion = spec.id;

      // Existing emotion-console interactions now record a real memory orb.
      // Event keys avoid filling the saved shelf by pressing E repeatedly.
      room.screen?.react(spec.id);
      const memoryStore = getMemoryOrbStore();
      const sceneIndex = Number.isInteger(room.screen?.shotIndex) ? room.screen.shotIndex : 0;
      memoryStore.capture({
        shotIndex:sceneIndex, emotion:spec.id,
        title:`${spec.name} · ${['가족','학교','하키','친구','이사'][sceneIndex] ?? '라일리'}의 기억`,
        note:`${spec.name}이 라일리의 감정 통제실을 움직였어.`,
        eventKey:`mission-${spec.id}-${sceneIndex}`,automatic:true,
      });

      const previous = room.group.userData.emotionCue;

      room.group.userData.emotionCue = {
        emotion: spec.id,
        serial: (previous?.serial ?? 0) + 1,
        startedAt: null,
      };

      activate(context, 'memories', spec.id, () => {
        if (knowsAll(MEMORIES, state.memories)) {
          return spec.name + ' 파동 · 모든 기억 구슬을 활성화했어.';
        }

        if (knowsAll(MEMORIES.slice(0, 4), state.memories)) {
          return spec.name + ' 파동 · 호기심의 기억을 사용할 수 있어.';
        }

        return spec.name + ' 파동이 통제실 바닥에 퍼져.';
      });
    }
  );
}

function frozenIce(room, context) {
  const { s, levitation } = room;
  const { x, z, parts } = levitation;

  const heights = parts.map(
    part => part.position.y
  );

  const aura = softGlow(
    s, '#a7ddfd', x, .58, z, 3.2, .46
  );

  aura.visible = false;

  let clock = 0, liftedAt = null;

  s.effects.push(t => {
    clock = t;

    if (liftedAt === null) {
      return;
    }

    const elapsed = t - liftedAt;

    const rising = THREE.MathUtils.smoothstep(
      elapsed, 0, .8
    );

    const landing = 1 - THREE.MathUtils.smoothstep(
      elapsed, 1.55, 2.7
    );

    const lift = rising * landing * (
      1.18 + Math.sin(elapsed * .9) * .12
    );

    for (const [i, piece] of parts.entries()) {
      piece.position.y = heights[i] + lift;
    }

    aura.visible = elapsed < 2.7;
    aura.position.y = .58 + lift;

    if (!aura.visible) {
      liftedAt = null;
    }
  });

  objective(
    room,
    { name: '부유 마법 얼음 조각', x, z },
    'ice',
    'E · 얼음에 부유 마법',
    () => {
      if (!learnedLevitation(context.progress.state)) {
        context.message(
          '호그와트에서 마법 수정 세 개를 활성화하면 사용할 수 있어.'
        );
        return;
      }

      if (liftedAt !== null) {
        return;
      }

      liftedAt = clock;
      context.progress.state.levitationUses++;

      context.commit(
        '얼음 조각에 부유 마법을 사용했어.'
      );
    }
  );
}

export function installFilmMissions(
  room,
  world,
  context
) {
  if (world === 'wizard') {
    const target = RUNES.find(
      entry => entry.area === room.area.id
    );

    if (target) {
      rune(room, target, context);
    }
  } else if (world === 'spirit') {
    const target = LANTERNS.find(
      entry => entry.area === room.area.id
    );

    if (target) {
      bathLantern(room, target, context);
    }
  } else if (
    world === 'emotion' &&
    room.area.id === 'headquarters'
  ) {
    room.screen?.setEmotion(
      context.progress.state.emotion
    );

    for (const spec of MEMORIES) {
      addMemory(room, spec, context);
    }

    emotionFloor(
      room.s,
      () => selectedEmotion(context.progress.state)
    );
  } else if (world === 'mario') {
    const target = STAR_COINS.find(
      entry => entry.area === room.area.id
    );

    if (target) {
      starCoin(room, target, context);
    }
  } else if (
    world === 'frozen' &&
    room.levitation
  ) {
    frozenIce(room, context);
  }

  // 기존 미션 설치 후 새 영화 장면 미션을 추가한다.
  installSceneQuests(
    room,
    world,
    context
  );
}

export function missionStatus(world, state) {
  const list = (entries, done) =>
    entries.map(entry => ({
      name: entry.name,
      done: done.includes(entry.id)
    }));

  switch (world) {
    case 'wizard':
      return {
        name: '호그와트 활동과 마법 수정',
        rows: [
          { name: '기숙사 배정받기', done: !!state.hogwartsHouse },
          { name: '퀴디치 연습 완주', done: state.quidditchWins > 0 },
          ...list(RUNES, state.runes),
          ...questRows(world, state),
        ],
        note: state.hogwartsHouse
          ? '나의 기숙사 · ' + ({
            gryffindor: '그리핀도르',
            ravenclaw: '래번클로',
            hufflepuff: '후플푸프',
            slytherin: '슬리데린'
          }[state.hogwartsHouse])
          : '대연회장에서 기숙사 배정 모자를 찾아봐.',
      };

    case 'spirit':
      return {
        name: '목욕탕 등불과 치히로의 일과',
        rows: [
          { name: '치히로와 수건 3개 정리', done: state.spiritChores },
          ...list(LANTERNS, state.lanterns),
          ...questRows(world, state),
        ],
        note: '치히로에게 대화하면 함께 수건을 정리할 수 있어. · N 낮과 밤 전환',
      };

    case 'emotion':
      return {
        name: '감정 구슬',
        rows: [
          { name: '기쁨이와 기억 구슬 3개 정렬', done: state.emotionTogether },
          ...list(MEMORIES, state.memories),
          ...questRows(world, state),
        ],
        note: '기쁨이에게 대화해 기억 구슬을 함께 분류해 봐.',
      };

    case 'mario':
      return {
        name: '별 코인과 카트',
        rows: [
          ...list(STAR_COINS, state.marioCoins),
          ...questRows(world, state),
          { name: '레인보우 로드 한 바퀴', done: state.bestKartLap !== null },
          { name: '키노피오 카트 경기 완주', done: state.heroKartWins > 0 },
          { name: '마리오 점프 코스 완주', done: state.marioJumpWins > 0 },
        ],
        note: state.marioJumpBest !== null
          ? '점프 최고 기록 · ' + state.marioJumpBest.toFixed(1) + '초'
          : '정글 왕국의 점프 발판을 찾아봐.',
      };

    case 'frozen':
      return {
        name: '겨울왕국 마법',
        rows: [
          { name: '엘사와 눈꽃 마법 3개 완성', done: state.frozenTogether },
          { name: '얼음 채집 호수의 얼음 조각', done: state.levitationUses > 0 },
          ...questRows(world, state),
        ],
        note: learnedLevitation(state)
          ? '엘사와 함께 눈꽃 만들기 · 호수에서 부유 마법'
          : '엘사에게 눈꽃 마법을 배우고 호그와트에서 부유 마법을 배워 봐.',
      };

    default:
      return null;
  }
}
