/**
 * Screen-space HUD layout for Movie Worlds.
 *
 * Fixed-position HUDs are created independently by different game systems.
 * This manager assigns them lanes and measures their *actual* sizes so a
 * status card never covers another status card after resize/level-up.
 * Dialogues and fullscreen modals remain independent of gameplay HUDs.
 */
const HUD_GAP = 12;
const EDGE = 12;

const css = document.createElement('style');
css.id = 'movie-hud-layout-styles';
css.textContent = `
  /* Let text and buttons shrink inside their HUD instead of escaping it. */
  #movie-clock, #movie-progress-hud, #hw-spell-hud, .movie-pet-hud,
  #world-tools-dock, .world-map-compact, .held-item-panel,
  .mission-panel, .mission-notice, .story-objective, #guided-story-tracker,
  .world-places, #hud, .world-location-prompt {
    box-sizing: border-box;
    max-width: calc(100vw - 24px);
    overflow-wrap: anywhere;
  }
  #movie-progress-hud .mw-head, #movie-progress-hud .mw-meta { min-width: 0; }
  #movie-progress-hud .mw-head strong { min-width: 0; }
  .mission-panel, .world-places {
    max-height: calc(100dvh - 24px);
    overflow-y: auto;
  }
  .mw-clock-expand {
    display: none;
    min-width: 38px;
    padding: 4px 7px;
    border-radius: 7px;
    border: 1px solid #d7c29a99;
    background: #343e50;
    color: #fff3db;
    font: 600 11px system-ui, sans-serif;
    cursor: pointer;
  }
  .mw-clock-expand:focus-visible { outline: 2px solid #ffe0a6; }
  @media (max-width: 700px) {
    #movie-clock {
      width: min(186px, calc(100vw - 24px)) !important;
      padding: 9px 10px !important;
    }
    #movie-clock .mw-clock-expand { display: inline-block; }
    #movie-clock:not(.mw-clock-open) > :not(:first-child) { display: none !important; }
    #movie-clock:not(.mw-clock-open) #movie-clock-phase { display: none !important; }
    #movie-clock.mw-clock-open { width: min(260px, calc(100vw - 24px)) !important; }
    #movie-clock.mw-clock-open > div:first-child { flex-wrap: wrap; }
    /* The minimap is one of the three essential gameplay elements. Keep the
       actual map visible on phones rather than reducing it to a text label. */
    .world-map-compact canvas { display:block!important; width:128px!important; height:78px!important; max-width:100%; }
    .world-map-compact { width:min(152px,calc(100vw - 24px))!important; }
    /* Expanded clock settings temporarily take focus; background HUDs return
       as soon as settings are folded, even if an NPC dialogue was open. */
    body:has(#movie-clock.mw-clock-open) :is(
      #hud, .cinema-wardrobe-button, #world-tools-dock,
      .world-map-compact, .world-places, .mission-panel, .mission-notice,
      .kart-hud, .journey-hud, #movie-progress-hud, .movie-pet-hud,
      .held-item-panel, .story-objective, .world-dialogue
    ) { visibility: hidden !important; }
    #movie-progress-hud { width: min(210px, calc(100vw - 28px)) !important; }
    #hw-spell-hud { width: min(190px, calc(100vw - 28px)) !important; }
  }
  /* Navigation messages are short toast hints; never a huge bar across the
     bottom of the game over the level card or story objective. */
  .world-location-prompt {
    width: max-content !important;
    max-width: min(420px, calc(100vw - 24px)) !important;
    padding: 7px 12px !important;
    line-height: 1.4 !important;
    font-size: 12px !important;
    overflow-wrap: anywhere;
    box-shadow: 0 6px 18px #0007;
  }
  @media (max-height: 670px) {
    body.movie-world-exploring .story-objective {
      max-width: min(310px, calc(100vw - 24px)) !important;
      font-size: 11px !important;
      line-height: 1.35 !important;
      padding: 8px 10px !important;
    }
    body.movie-world-exploring #movie-progress-hud {
      padding: 7px 10px !important;
      font-size: 11px !important;
    }
    body.movie-world-exploring .world-location-prompt {
      max-width: min(360px, calc(100vw - 24px)) !important;
    }
  }
  @media (max-width: 530px) {
    #hud {
      width: max-content !important;
      max-width: calc(100vw - 24px) !important;
      padding: 5px !important;
    }
    #hud .hud-title, #hud .hud-hint, #hud #fps,
    #hud .quality-line, #hud #graphics-note { display: none !important; }
    #movie-progress-hud { width: min(238px, calc(100vw - 134px)) !important; }
    #movie-progress-hud .mw-head { gap: 4px; }
    #movie-progress-hud .mw-head strong { font-size: 11px; white-space: nowrap; }
    #movie-progress-hud .mw-head button { padding: 4px 6px; font-size: 11px; }
    #movie-progress-hud .mw-meta { font-size: 11px; white-space: nowrap; }
    #hw-spell-hud > div { font-size: 10px; }
    #hw-spell-hud button { padding: 3px 7px; }
    .held-item-panel { max-width: min(230px, calc(100vw - 24px)); }
    .world-location-prompt { max-width: calc(100vw - 24px) !important; font-size: 11px !important; }
    .world-dialogue { font-size: 12px; }
    /* A brief mission toast is less important than the NPC dialogue on phones. */
    body:has(.world-dialogue:not([hidden])) .mission-notice { display: none !important; }
  }
`;
document.head.append(css);

const select = selector => document.querySelector(selector);
const visible = element => Boolean(element && !element.hidden &&
  element.getClientRects().length &&
  getComputedStyle(element).display !== 'none' &&
  getComputedStyle(element).visibility !== 'hidden');
const rect = element => element.getBoundingClientRect();

// Writing only when values change prevents ResizeObserver/layout loops.
const lastStyles = new WeakMap();
function position(element, properties) {
  if (!element) return;
  let cache = lastStyles.get(element);
  if (!cache) { cache = {}; lastStyles.set(element, cache); }
  for (const [name, value] of Object.entries(properties)) {
    const next = String(value);
    if (cache[name] === next) continue;
    element.style.setProperty(name, next, 'important');
    cache[name] = next;
  }
}
function topLeft(element, top, left = EDGE) {
  position(element, {
    top: `${Math.round(top)}px`, left: `${Math.round(left)}px`,
    right: 'auto', bottom: 'auto',
  });
}
function topRight(element, top, right = EDGE) {
  position(element, {
    top: `${Math.round(top)}px`, right: `${Math.round(right)}px`,
    left: 'auto', bottom: 'auto',
  });
}
function bottomRight(element, bottom) {
  position(element, {
    bottom: `${Math.round(bottom)}px`, right: `${EDGE}px`,
    left: 'auto', top: 'auto',
  });
}
function bottomLeft(element, bottom) {
  position(element, {
    bottom: `${Math.round(bottom)}px`, left: `${EDGE}px`,
    right: 'auto', top: 'auto',
  });
}
function clampHeight(element, top, lowerLimit) {
  if (!visible(element)) return;
  const available = Math.max(58, lowerLimit - top - HUD_GAP);
  position(element, { 'max-height': `${Math.floor(available)}px`, 'overflow-y': 'auto' });
}

let queued = false;
let lastHudLayout = -Infinity;
function schedule() {
  if (queued) return;
  queued = true;
  // Coalesce frequent visibility/resize changes. Repeated DOM measurements
  // during a busy rendering frame can otherwise create tiny periodic freezes.
  const delay = Math.max(0, 90 - (performance.now() - lastHudLayout));
  setTimeout(() => requestAnimationFrame(now => {
    queued = false;
    lastHudLayout = now;
    layout();
  }), delay);
}

const tracked = new WeakSet();
const sizeObserver = new ResizeObserver(schedule);
const stateObserver = new MutationObserver(schedule);
function observe(element) {
  if (!element || tracked.has(element)) return;
  tracked.add(element);
  sizeObserver.observe(element);
  stateObserver.observe(element, { attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
}

function prepareClock(clock) {
  if (!clock || clock.querySelector('.mw-clock-expand')) return;
  const header = clock.firstElementChild;
  if (!header) return;
  const toggle = document.createElement('button');
  toggle.className = 'mw-clock-expand';
  toggle.type = 'button';
  toggle.textContent = '설정 ▾';
  toggle.setAttribute('aria-label', '시계 세부 설정 열기');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    const open = clock.classList.toggle('mw-clock-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '시계 세부 설정 접기' : '시계 세부 설정 열기');
    toggle.textContent = open ? '접기 ▴' : '설정 ▾';
    schedule();
  });
  header.append(toggle);
}

function overlayMenuVisible() {
  return document.body.classList.contains('mw-menu-open');
}

function layout() {
  const w = document.documentElement.clientWidth;
  const h = document.documentElement.clientHeight;
  if (!w || !h) return;
  const narrow = w <= 700;
  const clock = select('#movie-clock');
  const cleanMenu = select('#mw-menu-trigger');
  const wardrobe = select('.cinema-wardrobe-button');
  const tools = select('#world-tools-dock');
  const map = select('#world-map-small');
  const places = select('.world-places');
  const mission = select('.mission-panel');
  const notice = select('.mission-notice');
  const kart = select('.kart-hud');
  const journey = select('.journey-hud');
  const progress = select('#movie-progress-hud');
  const pet = select('.movie-pet-hud');
  const spellHud = select('#hw-spell-hud');
  const held = select('.held-item-panel');
  const info = select('#hud');
  const story = select('.story-objective');
  const guidedTracker = select('#guided-story-tracker');
  const locationPrompt = select('.world-location-prompt');
  const components = [cleanMenu, clock, wardrobe, tools, map, places, mission, notice, kart,
    journey, progress, spellHud, pet, held, info, guidedTracker, story, locationPrompt];
  components.forEach(observe);
  prepareClock(clock);

  // TOP LEFT: clock first, quest details immediately below it.
  if (visible(clock)) topLeft(clock, EDGE);
  let leftTopEnd = visible(clock) ? rect(clock).bottom : EDGE;

  // TOP RIGHT: wardrobe -> backpack/shop -> minimap -> places.
  // If the two top corners cannot fit side by side, stack right-hand controls
  // *under* the clock rather than over it (small screens and expanded clock).
  let rightTop = EDGE;
  // Menu can temporarily be visually hidden while an overlay closes. Its
  // reserved top-right area must still be respected by the minimap.
  const menuBox = cleanMenu?.getBoundingClientRect();
  if (visible(cleanMenu)) {
    topRight(cleanMenu, rightTop);
    rightTop = rect(cleanMenu).bottom + HUD_GAP;
  }
  if (visible(wardrobe)) {
    const overlapClock = visible(clock) &&
      rect(clock).width + rect(wardrobe).width + EDGE * 2 + HUD_GAP > w;
    rightTop = overlapClock ? leftTopEnd + HUD_GAP : EDGE;
    topRight(wardrobe, rightTop);
    rightTop = rect(wardrobe).bottom + HUD_GAP;
  }
  for (const element of [tools, map, places]) {
    if (!visible(element)) continue;
    if (element === map && menuBox?.height && !overlayMenuVisible())
      rightTop = Math.max(rightTop, menuBox.bottom + HUD_GAP);
    topRight(element, rightTop);
    rightTop = rect(element).bottom + HUD_GAP;
  }
  const rightTopEnd = rightTop;

  // BOTTOM RIGHT: spellbook HUD shares a single lane with game progress,
  // pet and item controls. This avoids the previously overlapping overlays.
  let rightBottom = EDGE;
  let rightBottomTop = h;
  for (const element of [progress, spellHud, pet, held]) {
    if (!visible(element)) continue;
    bottomRight(element, rightBottom);
    rightBottomTop = Math.min(rightBottomTop, rect(element).top);
    rightBottom += rect(element).height + HUD_GAP;
  }

  // BOTTOM LEFT: controls and current story objective have their own stack.
  let leftBottom = EDGE;
  let leftBottomTop = h;
  for (const element of [info, guidedTracker, story]) {
    if (!visible(element)) continue;
    if ((element === story || element === guidedTracker) && visible(progress)) {
      // A story card is wider than the compact help button on phones. If it
      // would overlap the right-hand column, raise it above that whole stack.
      const leftCardWidth = rect(element).width;
      const rightColumnLeft = Math.min(...[progress, spellHud, pet, held]
        .filter(visible).map(item => rect(item).left));
      if (EDGE + leftCardWidth + HUD_GAP > rightColumnLeft) {
        leftBottom = Math.max(leftBottom, h - rightBottomTop + HUD_GAP);
      }
    }
    bottomLeft(element, leftBottom);
    leftBottomTop = Math.min(leftBottomTop, rect(element).top);
    leftBottom += rect(element).height + HUD_GAP;
  }

  // On narrow screens the quest does not overlap the wardrobe/tools stack.
  if (visible(mission)) {
    const missionTop = narrow ? Math.max(leftTopEnd, rightTopEnd) + HUD_GAP
      : leftTopEnd + HUD_GAP;
    topLeft(mission, missionTop);
    clampHeight(mission, missionTop, leftBottomTop);
    leftTopEnd = rect(mission).bottom;
  }
  if (visible(places)) {
    clampHeight(places, rect(places).top, rightBottomTop);
  }

  // Notices and travel indicators occupy the center lane; if too wide to
  // fit between the corner widgets they move below them instead.
  let centerTop = EDGE;
  for (const element of [notice, kart, journey]) {
    if (!visible(element)) continue;
    const width = rect(element).width;
    const topIntersects = (w - width) / 2 <
      Math.max(visible(clock) ? rect(clock).right : 0, visible(mission) ? rect(mission).right : 0) + HUD_GAP ||
      (w + width) / 2 > Math.min(
        visible(wardrobe) ? rect(wardrobe).left : w,
        visible(tools) ? rect(tools).left : w,
        visible(map) ? rect(map).left : w
      ) - HUD_GAP;
    if (topIntersects) centerTop = Math.max(centerTop, leftTopEnd + HUD_GAP, rightTopEnd + HUD_GAP);
    position(element, { top: `${Math.round(centerTop)}px`, bottom: 'auto' });
    centerTop = rect(element).bottom + HUD_GAP;
  }

  // Put the nearest-door prompt in its own lane; status/location toasts
  // reserve the center-top lane first. Avoid stale rectangles after layout.
  // The interaction prompt never competes with a destination/title banner.
  const extraCenter = [...document.querySelectorAll(
    '#cine-relic-guide:not([hidden]), #cine-chest-hint:not([hidden]), #cineverse-place-name:not([hidden]), #movie-location-chapter.movie-chapter-show:not([hidden])'
  )].filter(visible);
  // Put the nearest-door prompt at the top center, not across the two
  // bottom corners. Compare its measured rectangle with existing panels.
  if (visible(locationPrompt)) {
    // Center the prompt inside the usable lane, including narrow viewports.
    const width = rect(locationPrompt).width;
    const edges = [clock, mission, wardrobe, tools, map, places, ...extraCenter, notice,
      kart, journey, story, guidedTracker, info, progress, spellHud, pet, held].filter(visible);
    const xCandidates = [w / 2, Math.max(width / 2 + EDGE, w * 0.50)];
    let selected = null;
    for (const centerX of xCandidates) {
      const left = Math.max(EDGE, Math.min(w - width - EDGE, centerX - width / 2));
      for (const top of [EDGE, 46, 84, 126, 170, Math.max(EDGE, (h - rect(locationPrompt).height) / 2)]) {
        const box = { left, top, right: left + width, bottom: top + rect(locationPrompt).height };
        const clashes = edges.some(el => {
          const r = rect(el);
          return r.left < box.right + HUD_GAP && r.right + HUD_GAP > box.left &&
            r.top < box.bottom + HUD_GAP && r.bottom + HUD_GAP > box.top;
        });
        if (!clashes && box.bottom < h - EDGE) { selected = box; break; }
      }
      if (selected) break;
    }
    const place = selected ?? {
      left: Math.max(EDGE, (w - width) / 2),
      top: Math.max(EDGE, Math.min(h - rect(locationPrompt).height - 105, h * .66)),
    };
    position(locationPrompt, {
      top: `${Math.round(place.top)}px`,
      left: `${Math.round(place.left)}px`,
      right: 'auto', bottom: 'auto', transform: 'none',
    });
  }

  // NPC conversation panels use their own cinematic, non-scrolling layout.
  // Do not constrain their height or reposition them in the HUD manager.

}

const bodyObserver = new MutationObserver(schedule);
bodyObserver.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
window.addEventListener('resize', schedule);
window.addEventListener('orientationchange', schedule);
window.addEventListener('cineverse-hud-reflow', schedule);
document.fonts?.ready.then(schedule);
schedule();
