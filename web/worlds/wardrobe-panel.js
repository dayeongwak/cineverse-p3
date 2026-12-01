
import * as THREE from 'three';

import {
  CHARACTER_OPTIONS,
  characterLook,
  defaultLook,
  MOODS,
  randomLook,
  STYLES,
} from './avatar-style.js';

import { disposeAvatar } from './player-avatar.js';
import { SHOP } from './world-economy.js';
import { createBackpack } from './backpack.js';

// 모든 영화 세계에 같은 화면 버튼을 제공한다. 기존 외형 저장값은 유지.
// 더 이상 알아보기 어려운 장식 거울/부스를 3D 공간에 배치하지 않는다.
export const WARDROBE_SPOTS = Object.freeze(Object.fromEntries(
  ['lobby', 'wizard', 'spirit', 'emotion', 'mario', 'frozen']
    .map(id => [id, { area: 'screen-only' }])
));

export const ACTIVE_WARDROBE_WORLDS = Object.freeze([
  'lobby', 'wizard', 'mario', 'frozen',
]);

// 기존 placeWardrobe API는 유지하지만 공간 속 거울은 생성하지 않는다
export function placeWardrobe(_stage, scope) {
  // 호환 API: 포털/저장 로직은 이 함수를 그대로 호출할 수 있다.
  // 버튼은 createWardrobePanel()에서 공통으로 한 번만 만든다.
  return STYLES[scope]?.name ?? '캐릭터 / 의상 꾸미기';
}

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);

  if (className) {
    node.className = className;
  }

  if (text) {
    node.textContent = text;
  }

  return node;
}

function button(text, onClick) {
  const node = element('button', '', text);

  node.type = 'button';
  node.addEventListener('click', onClick);

  return node;
}

const controls = {
  face: [
    '얼굴 형태',
    {
      soft: '부드러운 얼굴',
      round: '둥근 얼굴',
      slim: '갸름한 얼굴',
    },
  ],

  eyes: [
    '눈 모양',
    {
      soft: '기본 눈',
      wide: '큰 눈',
      almond: '가느다란 눈',
    },
  ],

  eyebrows: [
    '눈썹',
    {
      soft: '부드러운 눈썹',
      straight: '일자 눈썹',
      defined: '선명한 눈썹',
    },
  ],

  hair: [
    '헤어스타일',
    {
      short: '짧은 머리',
      bob: '단발',
      braid: '땋은 머리',
      bun: '올림머리',
      twin: '양쪽 번 헤어',
    },
  ],

  accessory: [
    '액세서리',
    {
      none: '없음',
      glasses: '안경',
      scarf: '스카프',
      badge: '배지',
    },
  ],

  skin: ['피부 색'],
  hairColor: ['머리 색'],
  eyeColor: ['눈 색'],
  outfitColor: ['의상 색'],
  shoeColor: ['신발 색'],
};

// 새로운 화면 버튼과 영화 선택 UI의 스타일
function installStyles() {
  if (
    document.getElementById(
      'movie-wardrobe-styles'
    )
  ) {
    return;
  }

  const style = element('style');
  style.id = 'movie-wardrobe-styles';

  style.textContent = `
    .cinema-wardrobe-button {
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 35;

      border: 1px solid #f4d5ae;
      border-radius: 999px;

      padding: 11px 17px;

      background: #29283eea;
      color: #ffe9cc;

      box-shadow: 0 8px 26px #0b112050;

      font: 700 13px/1.3 system-ui,
        'Malgun Gothic', sans-serif;

      cursor: pointer;
      backdrop-filter: blur(8px);
    }

    .cinema-wardrobe-button:hover {
      background: #46405a;
    }

    .cinema-wardrobe-button:focus-visible {
      outline: 3px solid #f0d5a0;
      outline-offset: 3px;
    }

    .cinema-wardrobe-button[hidden] {
      display: none !important;
    }
    /* 진행 중인 시네마틱/레이스에는 편집 버튼을 노출하지 않는다. */
    body.movie-photo-active .cinema-wardrobe-button,
    body:has(.kart-hud:not([hidden])) .cinema-wardrobe-button,
    body:has(.world-passage:not([hidden])) .cinema-wardrobe-button {
      display: none !important;
    }

    .wardrobe-panel {
      width: min(880px, 100%);
    }

    .wardrobe-description {
      font-size: 12px;
      line-height: 1.6;
      color: #dccfc2;
      margin: -4px 0 13px;
    }

    .wardrobe-world-tabs {
      display: grid;
      grid-template-columns:
        repeat(3, minmax(0, 1fr));

      gap: 7px;
      margin-bottom: 14px;
    }

    .wardrobe-world-tabs[hidden],
    .wardrobe-character-section[hidden] {
      display: none !important;
    }

    .wardrobe-world-tabs button {
      border-radius: 10px;
      padding: 8px 5px;
      font-size: 12px;
    }

    .wardrobe-world-tabs
      button[aria-pressed="true"] {
      background: #f3d29f;
      border-color: #ffeac4;
      color: #242635;
      font-weight: 800;
    }

    .wardrobe-character-section {
      margin: 0 0 14px;
    }

    .wardrobe-subheading {
      margin: 0 0 7px;
      font-size: 13px;
      color: #f6dab2;
      font-weight: 750;
    }

    .wardrobe-character-options {
      display: grid;
      grid-template-columns:
        repeat(auto-fit, minmax(105px, 1fr));

      gap: 7px;
    }

    .wardrobe-character-options button {
      border-radius: 10px;
      padding: 9px 5px;
      min-height: 39px;
    }

    .wardrobe-character-options
      button[aria-pressed="true"] {
      background: #615077;
      border-color: #edd6ff;
      color: #fff6fc;
      font-weight: 800;
    }

    .wardrobe-costume-note {
      display: block;
      color: #bcd1d4;
      margin-top: 6px;
      font-size: 11px;
    }

    @media (max-width: 560px) {
      .cinema-wardrobe-button {
        top: 10px;
        right: 10px;
        padding: 9px 12px;
        font-size: 12px;
      }

      .wardrobe-world-tabs {
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
      }

      .wardrobe-character-options {
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
      }
    }
  `;

  document.head.append(style);
}

export function createWardrobePanel(
  avatar,
  progress,
  onApply
) {
  installStyles();

  // 저장된 영화별 외형 설정을 플레이어와 연결
  avatar?.setAppearanceSource?.(
    () => progress.state
  );

  // 영화관과 모든 활성 세계에서 동일한 꾸미기 버튼을 보여 준다.
  const launch = button(
    '🎭 캐릭터 꾸미기',
    () => open(avatar?.currentScope ?? 'lobby')
  );

  launch.className = 'cinema-wardrobe-button';

  launch.setAttribute(
    'aria-label',
    '캐릭터와 의상 꾸미기 열기'
  );

  launch.hidden = true;

  document.body.append(launch);

  // 꾸미기 창
  const overlay = element(
    'div',
    'wardrobe-backdrop'
  );

  overlay.hidden = true;

  const panel = element(
    'section',
    'wardrobe-panel'
  );

  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');

  const header = element('header');

  const title = element(
    'h2',
    '',
    '캐릭터 · 의상 꾸미기'
  );

  title.id = 'wardrobe-title';

  panel.setAttribute(
    'aria-labelledby',
    title.id
  );

  const closeControl = button('×', close);

  closeControl.setAttribute(
    'aria-label',
    '꾸미기 창 닫기'
  );

  header.append(title, closeControl);

  const description = element(
    'p',
    'wardrobe-description',
    '원하는 영화 세계를 고른 뒤 캐릭터로 변신하거나, 내 모습에 영화 의상만 입힐 수 있어. 선택한 모습은 다른 세계로 이동해도 유지돼.'
  );

  // 영화 세계 선택 탭
  const tabs = element(
    'nav',
    'wardrobe-world-tabs'
  );

  tabs.setAttribute(
    'aria-label',
    '캐릭터 세계 선택'
  );

  // 세계별 캐릭터 선택
  const characterSection = element(
    'section',
    'wardrobe-character-section'
  );

  const subheading = element(
    'h3',
    'wardrobe-subheading',
    '캐릭터 선택'
  );

  const characterOptions = element(
    'div',
    'wardrobe-character-options'
  );

  const costumeNote = element(
    'small',
    'wardrobe-costume-note',
    '복장만 입기를 고르면 영화 캐릭터의 얼굴 대신 직접 꾸민 얼굴을 사용해.'
  );

  characterSection.append(
    subheading,
    characterOptions,
    costumeNote
  );

  // 캐릭터 미리보기
  const body = element(
    'div',
    'wardrobe-content'
  );

  const display = element(
    'div',
    'wardrobe-preview'
  );

  const frame = element(
    'canvas',
    'avatar-preview'
  );

  frame.setAttribute(
    'aria-label',
    '선택한 캐릭터의 3D 미리보기'
  );

  const turn = element(
    'label',
    'wardrobe-turn',
    '보기 방향'
  );

  const orbit = element('input');

  orbit.type = 'range';
  orbit.min = '0';
  orbit.max = '360';
  orbit.value = '0';

  turn.append(orbit);

  display.append(frame, turn);

  const fields = element(
    'div',
    'wardrobe-fields'
  );

  body.append(display, fields);

  // 저장 및 적용 버튼
  const footer = element(
    'footer',
    'wardrobe-actions'
  );

  const presets = element('select');

  presets.setAttribute(
    'aria-label',
    '외형 프리셋 슬롯'
  );

  for (let i = 0; i < 3; i++) {
    const option = element(
      'option',
      '',
      String(i + 1)
    );

    option.value = String(i);

    presets.append(option);
  }

  const saveSlot = button(
    '프리셋 저장',
    () => {
      const list =
        progress.state.presets[key] ??=
        [null, null, null];

      list[Number(presets.value)] = {
        ...defaultLook(scope),
        ...draft,
      };

      progress.save();
      syncSlots();

      feedback.textContent =
        `프리셋 ${+presets.value + 1} 저장 완료`;
    }
  );

  const loadSlot = button(
    '불러오기',
    () => {
      const look =
        progress.state.presets[key]?.[
        Number(presets.value)
        ];

      if (look) {
        draft = { ...look };
        buildFields();
        updatePreview();
      }

      feedback.textContent = look
        ? '저장한 외형을 불러왔어.'
        : '이 슬롯은 비어 있어.';
    }
  );

  const reset = button(
    '기본 외형',
    () => {
      draft =
        scope === 'lobby'
          ? null
          : characterLook(
            scope,
            CHARACTER_OPTIONS[scope][0].id
          );

      buildFields();
      updatePreview();

      feedback.textContent =
        '선택한 세계의 기본 외형으로 바꿨어.';
    }
  );

  const random = button(
    '랜덤 외형',
    () => {
      draft = randomLook(scope, draft);

      buildFields();
      updatePreview();

      feedback.textContent =
        '마음에 들면 적용을 눌러 줘.';
    }
  );

  random.className = 'wardrobe-random';

  const apply = button(
    '이 모습 적용',
    () => {
      // 최종 선택한 세계를 저장
      if (!onlyMood) {
        progress.state.avatarTheme = scope;
      }

      onApply({
        key,
        look: draft,
        mood,
        appearance: !onlyMood,
      });

      close();
    }
  );

  apply.className = 'wardrobe-apply';

  footer.append(
    presets,
    saveSlot,
    loadSlot,
    reset,
    random,
    apply
  );

  const feedback = element(
    'p',
    'wardrobe-feedback'
  );

  feedback.setAttribute(
    'role',
    'status'
  );

  panel.append(
    header,
    description,
    tabs,
    characterSection,
    body,
    footer,
    feedback
  );

  overlay.append(panel);

  overlay.addEventListener(
    'click',
    event => {
      if (event.target === overlay) {
        close();
      }
    }
  );

  document.body.append(overlay);

  let scope = 'lobby';
  let key = 'lobby';
  let draft = null;
  let mood = 'calm';
  let onlyMood = false;

  let visual = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let focused = null;

  // 개별 외형 조작 버튼 생성
  function addInput(
    name,
    label,
    options,
    value,
    change
  ) {
    const group = element(
      'label',
      'wardrobe-field',
      label
    );

    const input = element(
      options ? 'select' : 'input'
    );

    input.name = name;

    if (options) {
      for (
        const [id, text] of
        Object.entries(options)
      ) {
        const option = element(
          'option',
          '',
          text
        );

        option.value = id;
        input.append(option);
      }
    } else {
      input.type = 'color';
    }

    input.value = value;

    input.addEventListener(
      'change',
      () => change(input.value)
    );

    group.append(input);
    fields.append(group);
  }

  // 세계 선택 탭 구성
  function buildTabs() {
    tabs.replaceChildren();

    for (
      const id of ACTIVE_WARDROBE_WORLDS
    ) {
      const style = STYLES[id];
      const tab = button(
        style.name,
        () => {
          if (scope === id) return;

          scope = id;
          key = id;

          draft =
            progress.state.looks[id]
              ? {
                ...progress.state.looks[id],
              }
              : id === 'lobby'
                ? null
                : characterLook(
                  id,
                  CHARACTER_OPTIONS[id][0].id
                );

          orbit.value = '0';

          feedback.textContent =
            `${style.name} 스타일을 선택했어. 적용을 누르면 실제 캐릭터가 바뀌어.`;

          syncSlots();
          buildTabs();
          buildFields();
          updatePreview();
        }
      );

      tab.setAttribute(
        'aria-pressed',
        String(scope === id)
      );

      tabs.append(tab);
    }
  }

  // 세계별 대표 캐릭터 버튼 생성
  function buildCharacters() {
    characterOptions.replaceChildren();

    characterSection.hidden =
      onlyMood || scope === 'lobby';

    if (characterSection.hidden) {
      return;
    }

    const selected = {
      ...defaultLook(scope),
      ...draft,
    };

    const characterMode =
      selected.appearanceMode !== 'costume';

    for (
      const character of
      CHARACTER_OPTIONS[scope]
    ) {
      const option = button(
        character.name,
        () => {
          draft = characterLook(
            scope,
            character.id
          );

          buildFields();
          updatePreview();

          feedback.textContent =
            `${character.name} 캐릭터를 선택했어.`;
        }
      );

      option.setAttribute(
        'aria-pressed',
        String(
          characterMode &&
          selected.character === character.id
        )
      );

      characterOptions.append(option);
    }
  }

  // 얼굴, 헤어, 의상, 색상 설정
  function buildFields() {
    fields.replaceChildren();

    if (!onlyMood) {
      const current = {
        ...defaultLook(scope),
        ...draft,
      };

      const clothes = STYLES[scope].clothes;

      if (scope !== 'lobby') {
        addInput(
          'appearanceMode',
          '변신 방식',
          {
            character: '캐릭터로 변신',
            costume: '복장만 입기',
          },
          current.appearanceMode,
          value => {
            draft = {
              ...current,
              ...draft,
              appearanceMode: value,
            };

            buildFields();
            updatePreview();
          }
        );
      }

      for (
        const [
          property,
          [label, options],
        ] of Object.entries({
          ...controls,

          outfit: [
            '의상 종류',
            {
              classic: clothes[0],
              casual: clothes[1],
            },
          ],
        })
      ) {
        addInput(
          property,
          label,
          options,
          current[property],
          value => {
            draft = {
              ...current,
              ...draft,
              [property]: value,
            };

            updatePreview();
          }
        );
      }

      // 다섯 영화 공통 상점에서 구매한 가방을 선택한다.
      const owned = progress.state.shopOwned ?? ['canvas'];
      const bags = Object.fromEntries(
        Object.entries(SHOP)
          .filter(([id, product]) =>
            product.kind === 'bag' && owned.includes(id)
          )
          .map(([id, product]) => [id, product.name])
      );

      addInput(
        'bagStyle',
        '가방 디자인',
        bags,
        progress.state.bagStyle ?? 'canvas',
        value => {
          if (!Object.hasOwn(bags, value)) return;

          progress.state.bagStyle = value;
          progress.save();

          window.dispatchEvent(
            new Event('movie-worlds-bag-change')
          );
          updatePreview();
        }
      );
    }

    addInput(
      'mood',
      '현재 기분',
      MOODS,
      mood,
      value => {
        mood = value;
        updatePreview();
      }
    );

    buildCharacters();
  }

  // 프리셋 슬롯 표시 업데이트
  function syncSlots() {
    const slots =
      progress.state.presets[key];

    [...presets.children].forEach(
      (node, i) => {
        node.textContent =
          `프리셋 ${i + 1}` +
          (slots?.[i]
            ? ' · 저장됨'
            : ' · 비어 있음');
      }
    );
  }

  // 실제 3D 캐릭터 미리보기
  function updatePreview() {
    if (!renderer) {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: frame,
          alpha: true,
          antialias: true,
        });

        renderer.setSize(
          300,
          342,
          false
        );

        renderer.setPixelRatio(
          Math.min(
            globalThis.devicePixelRatio ?? 1,
            1.5
          )
        );

        renderer.setClearColor(0, 0);

        renderer.toneMapping =
          THREE.ACESFilmicToneMapping;

        scene = new THREE.Scene();

        scene.add(
          new THREE.HemisphereLight(
            '#fff1df',
            '#7f6fa1',
            2.4
          )
        );

        const light =
          new THREE.DirectionalLight(
            '#fff6e2',
            2.7
          );

        light.position.set(4, 6, 4);

        const rim =
          new THREE.DirectionalLight(
            '#a6ddf9',
            1.75
          );

        rim.position.set(-3, 4, -5);

        scene.add(light, rim);

        camera =
          new THREE.PerspectiveCamera(
            40,
            300 / 342,
            .1,
            16
          );
      } catch (error) {
        console.warn(
          '[Movie Worlds] 캐릭터 미리보기 WebGL 생성 실패:',
          error
        );

        display.hidden = true;
        return;
      }
    }

    disposeAvatar(visual);

    visual = avatar.preview(
      scope,
      draft
    );

    // 실제 캐릭터와 동일한 가방을 3D 미리보기에도 표시한다.
    const previewBag = createBackpack({ obj: visual.root });
    previewBag.update(progress.state.bagStyle ?? 'canvas');
    previewBag.setHeight(visual.focus);

    scene.add(visual.root);

    const center =
      visual.focus * .74;

    camera.position.set(
      .08,
      center + .21,
      visual.focus * 2.65
    );

    camera.lookAt(
      0,
      center,
      0
    );

    render(0);
  }

  // 꾸미기 화면 열기
  function open(
    world,
    moodOnly = false
  ) {
    if (!avatar || !overlay.hidden) {
      return;
    }

    onlyMood = moodOnly;

    const preferred =
      progress.state.avatarTheme;

    scope = onlyMood
      ? (
        preferred &&
          preferred !== 'auto' &&
          ACTIVE_WARDROBE_WORLDS.includes(preferred)
          ? preferred
          : world
      )
      : (
        world === 'lobby' &&
          preferred &&
          preferred !== 'auto' &&
          ACTIVE_WARDROBE_WORLDS.includes(preferred)
          ? preferred
          : world
      );

    if (!ACTIVE_WARDROBE_WORLDS.includes(scope) || !STYLES[scope]) {
      scope = 'lobby';
    }

    key = scope;

    draft =
      progress.state.looks[key]
        ? {
          ...progress.state.looks[key],
        }
        : scope === 'lobby'
          ? null
          : characterLook(
            scope,
            CHARACTER_OPTIONS[scope][0].id
          );

    mood = progress.state.mood;

    focused = document.activeElement;

    title.textContent = onlyMood
      ? '현재 기분'
      : '캐릭터 · 의상 꾸미기';

    description.hidden = onlyMood;
    tabs.hidden = onlyMood;
    characterSection.hidden = onlyMood;

    footer.classList.toggle(
      'mood-only',
      onlyMood
    );

    feedback.textContent = '';
    orbit.value = '0';

    syncSlots();
    buildTabs();
    buildFields();

    overlay.hidden = false;
    launch.hidden = true;

    updatePreview();

    closeControl.focus();
  }

  // 게임의 기존 렌더 루프에서 호출
  function render(time) {
    // 영화관/해리포터/마리오/겨울왕국에서 공통으로 항상 보이는 버튼.
    launch.hidden =
      !ACTIVE_WARDROBE_WORLDS.includes(avatar?.currentScope ?? 'lobby') ||
      !overlay.hidden;

    if (
      overlay.hidden ||
      !renderer ||
      !visual
    ) {
      return;
    }

    visual.root.rotation.y =
      +orbit.value *
      Math.PI / 180;

    visual.pose(
      1 / 60,
      'idle',
      time,
      0,
      false,
      mood
    );

    renderer.render(
      scene,
      camera
    );
  }

  function close() {
    if (overlay.hidden) {
      return;
    }

    overlay.hidden = true;

    disposeAvatar(visual);
    visual = null;

    launch.hidden =
      !ACTIVE_WARDROBE_WORLDS.includes(avatar?.currentScope ?? 'lobby');

    (document.body.classList.contains('mw-clean-ui')
      ? document.getElementById('mw-menu-trigger') : focused)?.focus?.();
  }

  return {
    open,
    close,
    render,

    get openNow() {
      return !overlay.hidden;
    },
  };
}
