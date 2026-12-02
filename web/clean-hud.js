import { featureOn } from './developer-features.js';

/**
 * Focused three-film HUD: only the objective, interaction hint and minimap
 * remain on screen. Secondary systems stay accessible through one menu.
 * No new render loop, polling timer or duplicate inventory/wardrobe state.
 */
const style = document.createElement('style');
style.id = 'mw-clean-hud-styles';
style.textContent = `
  body.mw-clean-ui :is(
    #movie-clock, #movie-progress-hud, .movie-pet-hud,
    #world-tools-dock, .cinema-wardrobe-button,
    #hw-spell-hud, #hud, .world-places
  ) { display:none!important; }
  body.mw-clean-ui .mission-panel:not(.mw-mission-peek) { display:none!important; }
  body.mw-clean-ui .mission-panel.mw-mission-peek {
    z-index: 34!important; max-height:min(46vh,300px)!important;
    width:min(300px,calc(100vw - 24px))!important; overflow-y:auto!important;
  }
  #mw-menu-trigger {
    position:fixed;z-index:41;top:12px;right:12px;
    box-sizing:border-box;min-height:42px;min-width:104px;padding:9px 13px;
    border:1px solid rgba(233,204,153,0.42);border-radius:14px;
    background:linear-gradient(180deg, rgba(32,37,46,0.95), rgba(22,26,34,0.97));
    color:#fff7ef;box-shadow:0 16px 35px rgba(5,9,16,0.32);
    font:750 13px/1.35 system-ui,'Malgun Gothic',sans-serif;
    cursor:pointer;backdrop-filter:blur(10px);
  }
  #mw-menu-trigger:hover,#mw-menu-trigger:focus-visible {
    background:#3a414a;outline:2px solid #e4c99c;outline-offset:2px;
  }
  #mw-menu-overlay[hidden] { display:none!important; }
  body.mw-menu-open #world-map-small,
  body:has(#world-tools-overlay:not([hidden])) #world-map-small,
  body:has(#world-map-overlay:not([hidden])) #world-map-small,
  body:has(#cine-mini-panel:not([hidden])) #world-map-small {visibility:hidden!important;pointer-events:none!important;}
  /* Keep both controls vertically separate even before the HUD observer
     receives the next MutationObserver/resize event. */
  body.mw-clean-ui:not(.mw-menu-open) #world-map-small {
    top:max(66px,env(safe-area-inset-top))!important;
    right:max(12px,env(safe-area-inset-right))!important;
  }
  @media(max-width:540px){body.mw-clean-ui:not(.mw-menu-open) #world-map-small{top:57px!important;right:8px!important;}}
  body:not(.mw-menu-open) #mw-menu-trigger {z-index:96;}

  #mw-menu-overlay {
    position:fixed;inset:0;z-index:130;box-sizing:border-box;
    background:radial-gradient(circle at top, rgba(34,42,61,0.34), rgba(6,8,12,0.82));display:grid;place-items:center;padding:16px;
    backdrop-filter:blur(8px);
  }
  #mw-menu-panel {
    width:min(620px,100%);max-height:min(88vh,88dvh);overflow:auto;
    padding:clamp(16px,3vw,24px);box-sizing:border-box;
    border:1px solid rgba(233,204,153,0.32);border-radius:22px;
    background:linear-gradient(180deg, rgba(28,33,45,0.98), rgba(17,21,29,0.99));
    color:#f7f2e8;font:13px/1.62 system-ui,'Malgun Gothic',sans-serif;
    box-shadow:0 24px 70px rgba(3,7,18,0.62);
    backdrop-filter:blur(12px);
  }
  .mw-menu-head { display:flex;justify-content:space-between;align-items:flex-start;gap:14px; }
  .mw-menu-head h2 {font-size:24px;margin:0 0 4px;font-weight:780;letter-spacing:.01em;}
  .mw-menu-head p {margin:0 0 16px;color:#d7cdbf;font-size:12px;line-height:1.6;}
  .mw-menu-hero {margin:16px 0 14px;padding:14px 15px;border-radius:16px;border:1px solid rgba(255,255,255,0.08);background:linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03));}
  .mw-menu-hero strong {display:block;color:#ffefc4;font-size:14px;margin-bottom:6px;}
  .mw-menu-hero span {display:block;color:#ddd4c6;font-size:12px;line-height:1.65;}
  .mw-menu-badges {display:flex;flex-wrap:wrap;gap:7px;margin-top:10px;}
  .mw-menu-badge {padding:4px 8px;border-radius:999px;border:1px solid rgba(255,255,255,0.10);background:rgba(255,255,255,0.05);color:#f3e6d0;font-size:11px;font-weight:650;}
  #mw-menu-panel button, #mw-menu-panel input, #mw-menu-panel select {font:inherit;}
  #mw-menu-close {white-space:nowrap;flex-shrink:0;background:#353941;color:#fff5e6;border:1px solid #85858a7a;border-radius:9px;padding:9px 12px;min-height:40px;cursor:pointer;}
  .mw-menu-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:14px;row-gap:14px;margin:12px 0 19px;}
  .mw-menu-section-title {margin:4px 0 6px;font-size:12px;letter-spacing:.04em;color:#dbc7a8;font-weight:700;}
  .mw-menu-more-grid {margin-bottom:8px;}
  .mw-menu-more-summary {display:flex;align-items:center;justify-content:space-between;gap:9px;}
  #mw-menu-panel button.mw-menu-action {
    min-height:86px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;
    gap:5px;background:linear-gradient(180deg, rgba(45,50,59,0.96), rgba(32,37,45,0.96));color:#fff3e2;border:1px solid rgba(255,255,255,0.10);
    border-radius:14px;padding:13px 12px;cursor:pointer;transition:background .16s,border-color .16s, transform .16s;
    text-align:left; box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
  }
  #mw-menu-panel button.mw-menu-action[hidden] {display:none!important;}
  .mw-menu-action strong {font-size:13px;}
  .mw-menu-action span {font-size:11px;color:#d0d1d7;line-height:1.45;}
  #mw-menu-panel button:hover:not(:disabled) {background:linear-gradient(180deg, rgba(65,71,84,0.98), rgba(43,48,58,0.98));border-color:#e2c38f;transform:translateY(-1px);}
  #mw-menu-panel button:focus-visible, #mw-menu-panel input:focus-visible,
  #mw-menu-panel select:focus-visible {outline:2px solid #ffdda6;outline-offset:2px;}
  #mw-menu-panel button:disabled {opacity:.45;cursor:default;}
  #mw-menu-panel details {border:1px solid #686a7180;border-radius:12px;margin-top:14px;background:#292e35;}
  #mw-menu-panel summary {padding:12px 13px;font-weight:650;cursor:pointer;list-style-position:inside;}
  #mw-menu-panel summary:focus-visible {outline:2px solid #ffe0b0;outline-offset:2px;}
  .mw-menu-detail {display:flex;flex-direction:column;gap:10px;padding:10px 15px 18px;}
  .mw-menu-row {display:flex;align-items:center;justify-content:space-between;gap:14px;margin:8px 0;flex-wrap:wrap;}
  .mw-menu-row :is(input,select) {border:1px solid #9eb2be;border-radius:7px;background:#303f51;color:#fff4e1;padding:6px 8px;}
  .mw-menu-row button, .mw-menu-detail > button {
    border:1px solid #b8c3bd;border-radius:8px;background:#40566a;color:#fff4e1;
    min-height:36px;padding:7px 10px;cursor:pointer;
  }
  .mw-menu-meter {height:7px;border-radius:6px;overflow:hidden;background:#101c2b;margin:8px 0;}
  .mw-menu-meter > div {height:100%;width:0;background:linear-gradient(90deg,#78cde8,#fbe2ab);}
  #mw-menu-panel .mw-menu-note {font-size:11px;color:#c4c8cb;margin:8px 0 2px;}
  /* Keep breathing room between the settings description and its action button. */
  #mw-menu-panel .mw-menu-note.mw-menu-settings-note {margin:8px 0 16px;line-height:1.7;}
  #mw-menu-panel .mw-menu-detail > button {align-self:flex-start;margin-top:4px;min-height:40px;padding:9px 13px;}
  #mw-menu-panel .mw-menu-grid button {min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.5;}
  @media (max-width:540px) {
    #mw-menu-trigger {top:8px;right:8px;padding:7px 9px;min-width:78px;min-height:35px;}
    .mw-menu-grid {grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
    #mw-menu-panel button.mw-menu-action {min-height:66px;}
    #mw-menu-panel {max-height:calc(100dvh - 20px);}
  }
  body:has(.world-dialogue:not([hidden])) #mw-menu-trigger,
  body:has(#world-tools-overlay:not([hidden])) #mw-menu-trigger,
  body:has(.wardrobe-backdrop:not([hidden])) #mw-menu-trigger,
  body:has(#hw-spellbook:not([hidden])) #mw-menu-trigger,
  body:has(#world-map-overlay:not([hidden])) #mw-menu-trigger,
  body.frozen-story-open #mw-menu-trigger,
  body.cine-activity-playing #mw-menu-trigger,
  body.movie-photo-active #mw-menu-trigger,
  body:has(#cv-album-overlay:not([hidden])) #mw-menu-trigger,
  body:has(#help-panel:not([hidden])) #mw-menu-trigger,
  body:has(#movie-settings-modal:not([hidden])) #mw-menu-trigger {visibility:hidden!important;pointer-events:none!important;}
  @media (prefers-reduced-motion:reduce) {
    #mw-menu-panel button.mw-menu-action {transition:none;}
  }
  @media (prefers-reduced-transparency:reduce) {
    #mw-menu-overlay, #mw-menu-trigger {backdrop-filter:none;}
  }
`;
document.head.append(style);
document.body.classList.add('mw-clean-ui');

const byId = id => document.getElementById(id);
const trigger = document.createElement('button');
trigger.id = 'mw-menu-trigger';
trigger.type = 'button';
trigger.textContent = '☰ 메뉴';
trigger.setAttribute('aria-label','게임 메뉴 열기');
trigger.setAttribute('aria-haspopup','dialog');
trigger.setAttribute('aria-expanded','false');
trigger.setAttribute('aria-controls','mw-menu-overlay');

const overlay = document.createElement('div');
overlay.id = 'mw-menu-overlay';
overlay.hidden = true;
const panel = document.createElement('section');
panel.id = 'mw-menu-panel';
panel.setAttribute('role','dialog');
panel.setAttribute('aria-modal','true');
panel.setAttribute('aria-labelledby','mw-menu-title');
panel.tabIndex = -1;
overlay.append(panel);
document.body.append(trigger, overlay);

const header = document.createElement('div');
header.className = 'mw-menu-head';
header.innerHTML = `<div><h2 id="mw-menu-title">게임 메뉴</h2><p>원하는 기능을 선택해 주세요. 언제든 F2로 열 수 있어요.</p></div>`;
const closeButton = document.createElement('button');
closeButton.id = 'mw-menu-close';
closeButton.type = 'button';
closeButton.textContent = '닫기 ×';
header.append(closeButton);
panel.append(header);

const primaryTitle = document.createElement('h3');
primaryTitle.className = 'mw-menu-section-title';
primaryTitle.textContent = '바로가기';
panel.append(primaryTitle);
const grid = document.createElement('div');
grid.className = 'mw-menu-grid';
panel.append(grid);
const more = document.createElement('details');
more.className = 'mw-menu-more';
const moreSummary = document.createElement('summary');
moreSummary.className = 'mw-menu-more-summary';
moreSummary.textContent = '상점 · 펫 · 도움말';
more.append(moreSummary);
const moreGrid = document.createElement('div');
moreGrid.className = 'mw-menu-grid mw-menu-more-grid';
more.append(moreGrid);
panel.append(more);

function close({restoreFocus = true} = {}) {
  if (overlay.hidden) return;
  overlay.hidden = true;
  more.open = false;
  trigger.setAttribute('aria-expanded','false');
  document.body.classList.remove('mw-menu-open');
  // The layout manager must remeasure the minimap after the menu returns.
  window.dispatchEvent(new Event('cineverse-hud-reflow'));
  requestAnimationFrame(() => window.dispatchEvent(new Event('cineverse-hud-reflow')));
  if (restoreFocus) trigger.focus({preventScroll:true});
}

const domVisible = el => Boolean(el && !el.hidden && el.getClientRects().length &&
  getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden');

function busyWithAnotherDialog() {
  if (document.body.classList.contains('cine-activity-playing') ||
      document.body.classList.contains('movie-photo-active') ||
      document.body.classList.contains('frozen-story-open') ||
      document.getElementById('cv-album-overlay')?.hidden === false) return true;
  return [
    '.world-dialogue:not([hidden])', '#world-tools-overlay:not([hidden])',
    '.wardrobe-backdrop:not([hidden])', '#hw-spellbook:not([hidden])',
    '#world-map-overlay:not([hidden])', '#movie-settings-modal:not([hidden])',
    '#help-panel:not([hidden])',
    '#guided-story-overlay:not([hidden])'
  ].some(selector => domVisible(document.querySelector(selector)));
}

function open() {
  if (busyWithAnotherDialog()) return;
  window.dispatchEvent(new Event('blur')); // release held WASD/arrow keys
  refresh();
  overlay.hidden = false;
  trigger.setAttribute('aria-expanded','true');
  document.body.classList.add('mw-menu-open');
  closeButton.focus({preventScroll:true});
}

function launch(action) {
  close({restoreFocus:false});
  action();
}
function pressKey(code, key, shiftKey = false) {
  window.dispatchEvent(new KeyboardEvent('keydown', {code, key, shiftKey, bubbles:true}));
  window.dispatchEvent(new KeyboardEvent('keyup', {code, key, shiftKey, bubbles:true}));
}
const featureForMenuLabel = {
  '🗺 지도':'map', '📜 스토리':'missions', '🎒 가방':'inventory',
  '🎭 꾸미기':'wardrobe', '📖 마법책':'miniGames',
  '📷 사진':'photo', '🤳 NPC 셀카':'selfie',
  '📔 여행 앨범':'album', '🛍 상점':'shop', '🐾 펫 강화':'pets',
  '🐾 펫':'pets', '📋 미션':'missions'
};
function addAction(label, hint, run, available = () => true, destination = grid, visible = () => true) {
  const b = document.createElement('button');
  b.className = 'mw-menu-action';
  b.type = 'button';
  const strong = document.createElement('strong');
  strong.textContent = label;
  const span = document.createElement('span');
  span.textContent = hint;
  b.append(strong, span);
  b.addEventListener('click', () => launch(run));
  destination.append(b);
  return () => {b.hidden = !visible();b.disabled = !available() || !featureOn(featureForMenuLabel[label]);};
}
const checks = [];
const safeClick = selector => document.querySelector(selector)?.click();
// The main menu presents only the actions people use during exploration.
checks.push(addAction('🗺 지도', '장소 찾기 · Tab', () => pressKey('Tab','Tab'),
  () => Boolean(byId('world-map-small') && !byId('world-map-small').hidden)));
checks.push(addAction('📜 스토리', '진행 내용 · L', () => pressKey('KeyL','l')));
checks.push(addAction('🎒 가방', '아이템 · I', () => safeClick('#world-inventory-button')));
checks.push(addAction('🎭 꾸미기', '캐릭터 외형 · V', () => safeClick('.cinema-wardrobe-button')));
checks.push(addAction('📖 마법책', '호그와트 · U', () => pressKey('KeyU','u'),
  () => document.body.dataset.filmWorld === 'wizard',grid,
  () => document.body.dataset.filmWorld === 'wizard'));
checks.push(addAction('📷 사진', '장면 촬영 · O', () => pressKey('KeyO','o')));
checks.push(addAction('🤳 NPC 셀카', '주변 캐릭터와 촬영 · Shift+O', () => pressKey('KeyO','O',true)));

checks.push(addAction('📔 여행 앨범', '방문 · 촬영 기록 · J', () =>
  window.dispatchEvent(new Event('cineverse-open-album'))));
// Optional actions stay one level deeper. All shortcuts still work as before.
checks.push(addAction('🛍 상점', '아이템 구매', () => safeClick('#world-shop-button'), () => true, moreGrid));


checks.push(addAction('🐾 펫', '동행 친구 · P', () => pressKey('KeyP','p'), () => true, moreGrid));


checks.push(addAction('❔ 도움말', '조작법 · F1', () => safeClick('#help-toggle'), () => true, moreGrid));

function detailsSection(title) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = title;
  details.append(summary);
  const inner = document.createElement('div');
  inner.className = 'mw-menu-detail';
  details.append(inner);
  panel.append(details);
  return {details,inner};
}

const progress = detailsSection('⭐ 레벨 · 코인 · 가방 용량');
const progressText = document.createElement('div');
const progressMeter = document.createElement('div');
progressMeter.className = 'mw-menu-meter';
const progressFill = document.createElement('div');
progressMeter.append(progressFill);
const progressNote = document.createElement('p');
progressNote.className = 'mw-menu-note';
const claim = document.createElement('button');
claim.type = 'button';
claim.addEventListener('click', () => {safeClick('#mw-level-claim'); refresh();});
progress.inner.append(progressText, progressMeter, progressNote, claim);

const settings = detailsSection('⚙ 게임 설정 · 성능');
const settingsInfo = document.createElement('p');
settingsInfo.className = 'mw-menu-note mw-menu-settings-note';
settingsInfo.textContent = '화질, 미니맵, 카메라 감도, 소리를 조절할 수 있어.';
const settingsButton = document.createElement('button');
settingsButton.type = 'button';
settingsButton.textContent = '게임 설정 열기';
settingsButton.addEventListener('click', () => launch(() => safeClick('#mw-settings-open')));
settings.inner.append(settingsInfo, settingsButton);
const developerButton = document.createElement('button');
developerButton.type = 'button';
developerButton.textContent = '🧰 개발자 설정 · 기능 ON / OFF';
developerButton.style.marginTop = '10px';
developerButton.addEventListener('click', () => launch(() => {
  safeClick('#mw-settings-open');
  const developer = document.querySelector('#mw-developer-settings');
  if (developer) {developer.open = true; developer.scrollIntoView({block:'nearest'});}
}));
settings.inner.append(developerButton);
window.addEventListener('cineverse-developer-settings-changed', () => {if (!overlay.hidden) refresh();});



function refresh() {
  checks.forEach(check => check());
  progressText.textContent = byId('mw-level-title')?.textContent ?? '레벨 정보를 불러오는 중';
  progressNote.textContent = [byId('mw-xp-current')?.textContent, byId('mw-bag-slots')?.textContent]
    .filter(Boolean).join(' · ');
  progressFill.style.width = byId('mw-xp-fill')?.style.width ?? '0%';
  const originalReward = byId('mw-level-claim');
  claim.hidden = !originalReward || originalReward.hidden;
  if (!claim.hidden) claim.textContent = originalReward.textContent;
}

trigger.addEventListener('click', () => overlay.hidden ? open() : close());
closeButton.addEventListener('click', () => close());
overlay.addEventListener('click', event => {if (event.target === overlay) close();});
window.addEventListener('keydown', event => {
  if (event.code === 'F2' && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
    if (['INPUT','SELECT','TEXTAREA'].includes(event.target?.tagName)) return;
    if (!overlay.hidden || !busyWithAnotherDialog()) {
      event.preventDefault(); event.stopImmediatePropagation();
      overlay.hidden ? open() : close();
    }
    return;
  }
  if (overlay.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault(); event.stopImmediatePropagation(); close(); return;
  }
  if (event.key !== 'Tab') {
    if (!['Shift','Control','Alt','Meta'].includes(event.key)) event.stopImmediatePropagation();
    return;
  }
  const focusables = [...panel.querySelectorAll('button:not([disabled]):not([hidden]), input, select, summary')]
    .filter(node => node.getClientRects().length && !node.closest('details:not([open])') && !node.closest('[hidden]'));
  if (!focusables.length) {event.preventDefault();panel.focus();return;}
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {event.preventDefault();last.focus();}
  if (!event.shiftKey && document.activeElement === last) {event.preventDefault();first.focus();}
}, true);

window.addEventListener('movie-worlds-progress-changed', () => {
  if (!overlay.hidden) refresh();
});

// Mission details are intentionally temporary; closing them restores the clean HUD.
document.addEventListener('toggle', event => {
  if (event.target?.matches?.('.mission-panel') && !event.target.open)
    event.target.classList.remove('mw-mission-peek');
}, true);

window.addEventListener('movie-worlds-location', () => {
  const mission = document.querySelector('.mission-panel');
  mission?.classList.remove('mw-mission-peek');
});
