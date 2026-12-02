/**
 * CINEVERSE developer switches. All switches are saved separately from game
 * progress and never unlock paid/earned items or erase a save.
 * Keep controls for essential travel, saving and accessibility always active.
 */
// Migration to v2 restores automatic film playback for users who previously
// saved every developer switch as OFF. An explicit v2 choice is still kept.
export const DEV_FEATURE_KEY = 'cineverse-developer-features-v2';
const LEGACY_DEV_FEATURE_KEY = 'cineverse-developer-features-v1';
export const DEV_FEATURES = Object.freeze([
  { id:'shadows', group:'그래픽·연출', label:'실시간 그림자', detail:'그림자 렌더링' },
  { id:'weather', group:'그래픽·연출', label:'날씨 효과', detail:'눈·비·바람·물웅덩이' },
  { id:'atmosphere', group:'그래픽·연출', label:'영화 분위기 효과', detail:'후광·공간 분위기 패스' },
  { id:'sparkles', group:'그래픽·연출', label:'공중 반짝임', detail:'주변 장식 입자' },
  { id:'footprints', group:'그래픽·연출', label:'발자국', detail:'겨울왕국 눈 위 발자국' },
  { id:'arrivalCamera', group:'그래픽·연출', label:'장소 도착 카메라', detail:'첫 방문 시 카메라 연출' },
  { id:'lobbyGuests', group:'그래픽·연출', label:'로비 대기 손님', detail:'소파 손님과 직원 표시' },
  { id:'cinemaAutoEnter', group:'영화관', label:'영화 세계 자동 입장', detail:'3D 안경 착용 뒤 자동 진입' },
  { id:'npcDialogue', group:'영화·상호작용', label:'NPC 대화', detail:'E키 대화 및 대화 안내' },
  { id:'pets', group:'영화·상호작용', label:'펫 동행', detail:'펫 업데이트·메뉴' },
  { id:'miniGames', group:'영화·상호작용', label:'미니게임', detail:'체험 및 활동 단축키' },
  { id:'optionalChallenges', group:'영화·상호작용', label:'추가 챌린지(선택)', detail:'선택 기능' },
  { id:'missions', group:'영화·상호작용', label:'미션 안내', detail:'미션 HUD·안내 표시' },
  { id:'map', group:'메뉴·도구', label:'지도', detail:'Tab 지도 / 메뉴 지도' },
  { id:'inventory', group:'메뉴·도구', label:'가방', detail:'I키 가방 / 메뉴 가방' },
  { id:'shop', group:'메뉴·도구', label:'상점', detail:'게임 메뉴의 상점 이용' },
  { id:'wardrobe', group:'메뉴·도구', label:'캐릭터 꾸미기', detail:'V키 꾸미기 / 메뉴 꾸미기' },
  { id:'photo', group:'메뉴·도구', label:'일반 사진', detail:'O키·F12 촬영' },
  { id:'selfie', group:'메뉴·도구', label:'NPC 셀카', detail:'Shift+O 셀카' },
  { id:'album', group:'메뉴·도구', label:'여행 앨범', detail:'J키 앨범' },
  { id:'music', group:'메뉴·도구', label:'게임 소리', detail:'OFF면 음소거' },
]);
const ids = new Set(DEV_FEATURES.map(feature => feature.id));
const state = Object.fromEntries(DEV_FEATURES.map(feature => [feature.id, feature.id !== 'optionalChallenges']));
try {
  const currentSettings = globalThis.localStorage?.getItem(DEV_FEATURE_KEY);
  const migrated = currentSettings == null;
  const saved = JSON.parse(currentSettings ?? globalThis.localStorage?.getItem(LEGACY_DEV_FEATURE_KEY) ?? '{}');
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    for (const [id, value] of Object.entries(saved)) {
      // Previous versions sometimes left automatic entry OFF after a test.
      // Restore cinema autoplay once; future explicit choices stay saved.
      if (migrated && id === 'cinemaAutoEnter') continue;
      if (ids.has(id) && typeof value === 'boolean') state[id] = value;
    }
  }
} catch { /* sandboxed storage or invalid old values: start with safe defaults */ }

export const featureOn = id => ids.has(id) ? state[id] !== false : true;
/** Visibility of matching UI elements; scripts independently guard gameplay. */
function applyFeatureVisibility() {
  if (!globalThis.document?.body) return;
  for (const id of ids) document.body.classList.toggle(`cv-dev-${id}-off`, state[id] === false);
}
if (globalThis.document?.body) applyFeatureVisibility();
else globalThis.document?.addEventListener?.('DOMContentLoaded', applyFeatureVisibility, { once:true });
export const featureSnapshot = () => ({ ...state });
function publish() {
  applyFeatureVisibility();
  try { globalThis.localStorage?.setItem(DEV_FEATURE_KEY, JSON.stringify(state)); } catch {}
  globalThis.dispatchEvent?.(new CustomEvent('cineverse-developer-settings-changed', { detail:featureSnapshot() }));
}
export function setFeature(id, enabled) {
  if (!ids.has(id)) return false;
  const newValue = Boolean(enabled);
  if (state[id] !== newValue) { state[id] = newValue; publish(); }
  return true;
}
export function setAllFeatures(enabled) {
  for (const id of ids) state[id] = Boolean(enabled);
  publish();
}
export function resetFeatures() { setAllFeatures(true); }

/** Add controls INSIDE the existing settings dialog, not over the game. */
export function mountDeveloperSettings(settingsSection, progress = null) {
  if (!settingsSection || settingsSection.querySelector('#mw-developer-settings')) return;
  const css = document.createElement('style');
  css.textContent = `
    body.cv-dev-missions-off :is(.mission-notice,.mission-panel,.story-objective,#guided-story-tracker){display:none!important;}
    body.cv-dev-inventory-off #world-inventory-button,
    body.cv-dev-shop-off #world-shop-button{display:none!important;}
    body.cv-dev-map-off :is(.world-map-compact,#world-map-small){display:none!important;}
    body.cv-dev-miniGames-off :is(#cine-mini-launch,#cine-mini-panel){display:none!important;}
    body.cv-dev-pets-off :is(.movie-pet-hud,#movie-pet-overlay){display:none!important;}
    body.cv-dev-wardrobe-off .cinema-wardrobe-button{display:none!important;}
    body.cv-dev-sparkles-off #cineverse-sparkles-badge{display:none!important;}
    #movie-settings-modal section{width:min(610px,100%)!important;}
    #mw-developer-settings{margin-top:19px;border:1px solid #ae9375aa;border-radius:12px;background:#1b202c;overflow:hidden}
    #mw-developer-settings > summary{cursor:pointer;padding:13px 14px;font-weight:750;color:#f8e8d3;background:#30303c}
    #mw-developer-settings .dev-body{padding:12px 14px 15px}
    #mw-developer-settings .dev-note{font-size:12px;line-height:1.65;color:#d4c5b6;margin:1px 0 12px}
    #mw-developer-settings .dev-toolbar{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:15px}
    #mw-developer-settings .dev-tools{border-top:1px solid #ffffff1b;margin-top:15px;padding-top:15px}
    #mw-developer-settings .dev-tools button{min-height:40px;border-radius:9px;padding:8px 12px}
    #mw-developer-settings .dev-tools p{color:#dbd2c8;font-size:12px;line-height:1.6;white-space:normal}
    #mw-developer-settings .dev-toolbar button{min-width:88px;padding:9px 13px}
    #mw-developer-settings .dev-toolbar button{min-width:86px;min-height:35px;background:#3e3240}
    #mw-developer-settings .dev-group{margin:12px 0 4px;font-size:12px;letter-spacing:.04em;color:#efc998}
    #mw-developer-settings .dev-switch{display:flex!important;align-items:center;gap:12px;justify-content:space-between;
      border-bottom:1px solid #ffffff12;margin:0!important;padding:9px 0!important;cursor:pointer}
    #mw-developer-settings .dev-switch span{display:flex;min-width:0;flex-direction:column;gap:1px}
    #mw-developer-settings .dev-switch strong{font-weight:670;color:#f2ece8}
    #mw-developer-settings .dev-switch small{font-size:11px;color:#bcb3b4}
    #mw-developer-settings .dev-switch input{appearance:none;position:relative;flex:none;width:44px;height:25px;
      border:1px solid #77758a;border-radius:20px;background:#41424c;cursor:pointer}
    #mw-developer-settings .dev-switch input:checked{background:#4c9574;border-color:#91c9aa}
    #mw-developer-settings .dev-switch input::after{content:'';position:absolute;top:3px;left:3px;width:17px;height:17px;
      border-radius:50%;background:#fff4ed;transition:transform .15s}
    #mw-developer-settings .dev-switch input:checked::after{transform:translateX(19px)}
    #mw-developer-settings .dev-switch input:focus-visible{outline:3px solid #ffe2ac;outline-offset:3px}
    @media(max-width:450px){#mw-developer-settings .dev-body{padding:9px 11px}}
  `;
  document.head.append(css);
  const details = document.createElement('details');
  details.id = 'mw-developer-settings';
  const summary = document.createElement('summary');
  summary.textContent = '개발자 설정';
  const body = document.createElement('div');
  body.className = 'dev-body';
  const note = document.createElement('p');
  note.className = 'dev-note';
  note.textContent = '변경 사항은 자동 저장됩니다.';
  const toolbar = document.createElement('div');
  toolbar.className = 'dev-toolbar';
  const buttons = [
    ['모두 ON', () => setAllFeatures(true)],
    ['모두 OFF', () => setAllFeatures(false)],
    ['기본값 복원', resetFeatures],
  ];
  for (const [label, handler] of buttons) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', handler);
    toolbar.append(button);
  }
  body.append(note, toolbar);
  const checks = new Map();
  let currentGroup = '';
  for (const feature of DEV_FEATURES) {
    if (currentGroup !== feature.group) {
      currentGroup = feature.group;
      const heading = document.createElement('h3');
      heading.className = 'dev-group';
      heading.textContent = currentGroup;
      body.append(heading);
    }
    const label = document.createElement('label');
    label.className = 'dev-switch';
    const words = document.createElement('span');
    const strong = document.createElement('strong'); strong.textContent = feature.label;
    const small = document.createElement('small'); small.textContent = feature.detail;
    words.append(strong, small);
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.feature = feature.id;
    checkbox.checked = featureOn(feature.id);
    checkbox.setAttribute('aria-label', `${feature.label} 켜기`);
    checkbox.addEventListener('change', () => setFeature(feature.id, checkbox.checked));
    checks.set(feature.id, checkbox);
    label.append(words, checkbox); body.append(label);
  }
  // Testing-only sandbox actions. These do not make regular visitors pay or
  // change the game rules; a developer can grant progress for demo/testing.
  // The save remains real and can be reset with the standard reset control.
  if (progress?.state && typeof progress.save === 'function') {
    const tools = document.createElement('div');
    tools.className = 'dev-tools';
    tools.innerHTML = '<h3 class="dev-group">🧪 시연·테스트 도구</h3>';
    const desc = document.createElement('p');
    desc.textContent = '변경 사항은 저장 기록에 반영됩니다.';
    tools.append(desc);
    const actionRow = document.createElement('div');
    actionRow.className = 'dev-toolbar';
    const status = document.createElement('p');
    status.setAttribute('role','status');
    status.textContent = '';
    function runTool(label, mutate) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label;
      btn.addEventListener('click', async () => {
        try {
          const [{SHOP,COLLECTIBLES},{ITEMS}] = await Promise.all([
            import('./worlds/world-economy.js'), import('./worlds/item-models.js')
          ]);
          setAllFeatures(true);
          mutate(progress.state,SHOP,COLLECTIBLES,ITEMS);
          progress.save();
          globalThis.dispatchEvent?.(new Event('cineverse-dev-inventory-updated'));
          status.textContent = `${label} 완료`;
        } catch (error) {
          console.warn('[CINEVERSE] Developer tool unavailable:', error);
          status.textContent = '적용 실패. 개발자 콘솔을 확인하세요.';
        }
      });
      actionRow.append(btn);
    }
    runTool('전체 상점 아이템 획득', state => {
      state.shopOwned = [...new Set(['canvas', ...Object.keys(SHOP).filter(id =>
        !['consumable','upgrade'].includes(SHOP[id].kind))])];
      state.bagStyle = 'crystal';
      state.petUpgradeLevel = 5;
      state.supplies = { petTreat:12, luckyFilm:12 };
      state.equippedTools = ['treasureLens','explorerCompass','luckyCharm','petLantern'];
    });
    runTool('모든 3D 소품 가방에 넣기', (state,_shop,_collect,ITEMS) => {
      state.items ??= {};
      state.bagStyle = 'crystal';
      state.shopOwned = [...new Set([...(state.shopOwned || []), 'canvas', 'crystal'])];
      for (const item of ITEMS) state.items[item.id] = {place:'bag'};
    });
    runTool('모든 수집품 30개', state => {
      state.collectibles ??= {};
      for (const entry of Object.values(COLLECTIBLES).flat()) state.collectibles[entry.id] = 30;
    });
    runTool('코인 · XP 추가', state => {
      state.coins = Math.min(1e7, (state.coins || 0) + 100000);
      state.xp = Math.min(1e7, (state.xp || 0) + 15000);
    });
    runTool('영화 세트 해금', state => {
      state.dioramas = {wizard:true,mario:true,frozen:true};
      state.dioramaDecor = {wizard:3,mario:3,frozen:3};
      state.shopOwned = [...new Set([...(state.shopOwned || []),'craftKit','curatorLamp','magicCamera'])];
    });
    tools.append(actionRow, status);
    body.append(tools);
  }
  const synchronize = () => {
    for (const [id, checkbox] of checks) checkbox.checked = featureOn(id);
  };
  globalThis.addEventListener?.('cineverse-developer-settings-changed', synchronize);
  details.append(summary, body);
  settingsSection.insertBefore(details, settingsSection.querySelector('.mw-actions'));
  return { details, synchronize };
}

// Prevent mouse/touch shortcuts from reopening a feature explicitly switched OFF.
// The developer settings dialog itself always remains reachable through F2.
if (globalThis.document?.addEventListener) {
  const protectedClicks = [
    ['inventory', '#world-inventory-button'], ['shop', '#world-shop-button'],
    ['wardrobe', '.cinema-wardrobe-button'], ['map', '#world-map-small'],
    ['miniGames', '#cine-mini-launch'],
  ];
  document.addEventListener('click', event => {
    if (event.target?.closest?.('#movie-settings-modal,#mw-menu-overlay')) return;
    for (const [id, selector] of protectedClicks) {
      if (!featureOn(id) && event.target?.closest?.(selector)) {
        event.preventDefault(); event.stopImmediatePropagation?.(); return;
      }
    }
  }, true);
}

