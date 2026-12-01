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
    box-sizing:border-box;min-height:39px;min-width:90px;padding:8px 11px;
    border:1px solid #bca98a88;border-radius:11px;
    background:#20252cdd;color:#fff7ef;box-shadow:0 5px 18px #070c1855;
    font:650 13px/1.35 system-ui,'Malgun Gothic',sans-serif;
    cursor:pointer;backdrop-filter:blur(5px);
  }
  #mw-menu-trigger:hover,#mw-menu-trigger:focus-visible {
    background:#3a414a;outline:2px solid #e4c99c;outline-offset:2px;
  }
  #mw-menu-overlay[hidden] { display:none!important; }
  #mw-menu-overlay {
    position:fixed;inset:0;z-index:130;box-sizing:border-box;
    background:#080a10c2;display:grid;place-items:center;padding:16px;
    backdrop-filter:blur(3px);
  }
  #mw-menu-panel {
    width:min(530px,100%);max-height:min(86vh,86dvh);overflow:auto;
    padding:clamp(15px,3vw,23px);box-sizing:border-box;
    border:1px solid #baa88d75;border-radius:17px;
    background:#20242c;
    color:#f7f2e8;font:13px/1.55 system-ui,'Malgun Gothic',sans-serif;
    box-shadow:0 22px 65px #030712aa;
  }
  .mw-menu-head { display:flex;justify-content:space-between;align-items:flex-start;gap:14px; }
  .mw-menu-head h2 {font-size:20px;margin:0 0 3px;font-weight:720;}
  .mw-menu-head p {margin:0 0 16px;color:#bfc0c4;font-size:12px;}
  #mw-menu-panel button, #mw-menu-panel input, #mw-menu-panel select {font:inherit;}
  #mw-menu-close {white-space:nowrap;flex-shrink:0;background:#353941;color:#fff5e6;border:1px solid #85858a7a;border-radius:9px;padding:9px 12px;min-height:40px;cursor:pointer;}
  .mw-menu-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:7px 0 14px;}
  .mw-menu-section-title {margin:4px 0 6px;font-size:12px;letter-spacing:.04em;color:#dbc7a8;font-weight:700;}
  .mw-menu-more-grid {margin-bottom:8px;}
  .mw-menu-more-summary {display:flex;align-items:center;justify-content:space-between;gap:9px;}
  #mw-menu-panel button.mw-menu-action {
    min-height:72px;display:flex;flex-direction:column;justify-content:center;align-items:center;
    gap:4px;background:#2d323b;color:#fff3e2;border:1px solid #65666b80;
    border-radius:10px;padding:10px 6px;cursor:pointer;transition:background .16s,border-color .16s;
  }
  #mw-menu-panel button.mw-menu-action[hidden] {display:none!important;}
  .mw-menu-action strong {font-size:13px;}
  .mw-menu-action span {font-size:11px;color:#bec1c9;}
  #mw-menu-panel button:hover:not(:disabled) {background:#414754;border-color:#c2a77f;}
  #mw-menu-panel button:focus-visible, #mw-menu-panel input:focus-visible,
  #mw-menu-panel select:focus-visible {outline:2px solid #ffdda6;outline-offset:2px;}
  #mw-menu-panel button:disabled {opacity:.45;cursor:default;}
  #mw-menu-panel details {border:1px solid #686a7180;border-radius:10px;margin-top:9px;background:#292e35;}
  #mw-menu-panel summary {padding:12px 13px;font-weight:650;cursor:pointer;list-style-position:inside;}
  #mw-menu-panel summary:focus-visible {outline:2px solid #ffe0b0;outline-offset:2px;}
  .mw-menu-detail {padding:2px 13px 14px;}
  .mw-menu-row {display:flex;align-items:center;justify-content:space-between;gap:12px;margin:9px 0;flex-wrap:wrap;}
  .mw-menu-row :is(input,select) {border:1px solid #9eb2be;border-radius:7px;background:#303f51;color:#fff4e1;padding:6px 8px;}
  .mw-menu-row button, .mw-menu-detail > button {
    border:1px solid #b8c3bd;border-radius:8px;background:#40566a;color:#fff4e1;
    min-height:36px;padding:7px 10px;cursor:pointer;
  }
  .mw-menu-meter {height:7px;border-radius:6px;overflow:hidden;background:#101c2b;margin:8px 0;}
  .mw-menu-meter > div {height:100%;width:0;background:linear-gradient(90deg,#78cde8,#fbe2ab);}
  #mw-menu-panel .mw-menu-note {font-size:11px;color:#c4c8cb;margin:8px 0 2px;}
  @media (max-width:540px) {
    #mw-menu-trigger {top:8px;right:8px;padding:7px 9px;min-width:78px;min-height:35px;}
    .mw-menu-grid {grid-template-columns:repeat(2,minmax(0,1fr));}
    #mw-menu-panel button.mw-menu-action {min-height:66px;}
    #mw-menu-panel {max-height:calc(100dvh - 20px);}
  }
  body:has(.world-dialogue:not([hidden])) #mw-menu-trigger,
  body:has(#world-tools-overlay:not([hidden])) #mw-menu-trigger,
  body:has(.wardrobe-backdrop:not([hidden])) #mw-menu-trigger,
  body:has(#hw-spellbook:not([hidden])) #mw-menu-trigger,
  body:has(#world-map-overlay:not([hidden])) #mw-menu-trigger,
  body.frozen-story-open #mw-menu-trigger,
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
moreSummary.textContent = '더 많은 기능 · 상점 / 펫 / 미션 / 도움말';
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
  if (restoreFocus) trigger.focus({preventScroll:true});
}

const domVisible = el => Boolean(el && !el.hidden && el.getClientRects().length &&
  getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden');

function busyWithAnotherDialog() {
  if (document.body.classList.contains('movie-photo-active') ||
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
function pressKey(code, key) {
  window.dispatchEvent(new KeyboardEvent('keydown', {code, key, bubbles:true}));
  window.dispatchEvent(new KeyboardEvent('keyup', {code, key, bubbles:true}));
}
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
  return () => {b.hidden = !visible();b.disabled = !available();};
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
checks.push(addAction('📔 여행 앨범', '방문 · 촬영 기록 · J', () =>
  window.dispatchEvent(new Event('cineverse-open-album'))));
// Optional actions stay one level deeper. All shortcuts still work as before.
checks.push(addAction('🛍 상점', '아이템 구매', () => safeClick('#world-shop-button'), () => true, moreGrid));
checks.push(addAction('🐾 펫', '동행 친구 · P', () => pressKey('KeyP','p'), () => true, moreGrid));
checks.push(addAction('📋 미션', '활동 현황', () => {
  const el = document.querySelector('.mission-panel');
  if (!el || el.hidden) return;
  el.classList.add('mw-mission-peek'); el.open = true;
}, () => Boolean(document.querySelector('.mission-panel:not([hidden])')),moreGrid));
checks.push(addAction('📊 3D 성능', 'FPS · 드로콜 · F8', () => pressKey('F8','F8'), () => true, moreGrid));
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

const time = detailsSection('🕒 게임 시간 · 조명');
const timeRow = document.createElement('label');
timeRow.className = 'mw-menu-row';
timeRow.textContent = '게임 시각';
const timeInput = document.createElement('input');
timeInput.type = 'time';
timeInput.setAttribute('aria-label','게임 시각 직접 변경');
timeRow.append(timeInput);
const speedRow = document.createElement('label');
speedRow.className = 'mw-menu-row';
speedRow.textContent = '시간 흐름';
const speedSelect = document.createElement('select');
speedSelect.setAttribute('aria-label','게임 시간 흐름 속도');
for (const [value,label] of [['0','정지'],['1','1×'],['4','4×'],['12','12×']]) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  speedSelect.append(option);
}
speedRow.append(speedSelect);
const timeHint = document.createElement('p');
timeHint.className = 'mw-menu-note';
timeHint.textContent = '설정을 바꾸면 하늘과 조명이 바로 반영되고 기존 시간 저장값도 유지돼.';
time.inner.append(timeRow, speedRow, timeHint);
timeInput.addEventListener('change', () => {
  const original = byId('movie-clock-manual');
  if (!original || !timeInput.value) return;
  original.value = timeInput.value;
  original.dispatchEvent(new Event('change', {bubbles:true}));
});
speedSelect.addEventListener('change', () => {
  const original = byId('movie-clock-speed');
  if (!original) return;
  original.value = speedSelect.value;
  original.dispatchEvent(new Event('change', {bubbles:true}));
});

const settings = detailsSection('⚙ 게임 설정 · 성능');
const settingsInfo = document.createElement('p');
settingsInfo.className = 'mw-menu-note';
settingsInfo.textContent = '화질, 미니맵, 카메라 감도, 소리를 조절할 수 있어.';
const settingsButton = document.createElement('button');
settingsButton.type = 'button';
settingsButton.textContent = '게임 설정 열기';
settingsButton.addEventListener('click', () => launch(() => safeClick('#mw-settings-open')));
settings.inner.append(settingsInfo, settingsButton);

function refresh() {
  checks.forEach(check => check());
  progressText.textContent = byId('mw-level-title')?.textContent ?? '레벨 정보를 불러오는 중';
  progressNote.textContent = [byId('mw-xp-current')?.textContent, byId('mw-bag-slots')?.textContent]
    .filter(Boolean).join(' · ');
  progressFill.style.width = byId('mw-xp-fill')?.style.width ?? '0%';
  const originalReward = byId('mw-level-claim');
  claim.hidden = !originalReward || originalReward.hidden;
  if (!claim.hidden) claim.textContent = originalReward.textContent;
  timeInput.value = byId('movie-clock-manual')?.value ?? '';
  speedSelect.value = byId('movie-clock-speed')?.value ?? '1';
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
