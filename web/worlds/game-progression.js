import { SHOP, levelForXP, inventoryEntries } from './world-economy.js';
import { mountDeveloperSettings } from '../developer-features.js';
import { normalizeMovementSpeed } from '../player-movement-settings.js';

// Only carried/held movie props consume inventory slots. Gear is equipped,
// never a hidden extra prop slot. Large bags increase capacity, not carry size.
export const BAG_CAPACITY = Object.freeze({
    canvas: 2,
    leather: 4,
    star: 6,
    crystal: 9,
});

export const XP_LEVEL_MAX = 100;
export function levelThreshold(level) {
    const n = Math.max(0, Math.floor(level));
    return 50 * n * (n + 1);
}
export function levelProgress(totalXP) {
    const xp = Math.max(0, Math.floor(Number(totalXP) || 0));
    const level = levelForXP(xp);
    const start = levelThreshold(level - 1);
    const end = level >= XP_LEVEL_MAX ? xp : levelThreshold(level);
    return {
        level, current: xp - start,
        required: level >= XP_LEVEL_MAX ? Math.max(1, xp - start) : end - start,
        total: xp,
        toNext: level >= XP_LEVEL_MAX ? 0 : Math.max(0, end - xp),
    };
}
export function bagCapacity(state) {
    const chosen = state?.bagStyle ?? 'canvas';
    return BAG_CAPACITY[chosen] ?? BAG_CAPACITY.canvas;
}
export function bagUsed(state) {
    return Object.values(state?.items ?? {}).filter(item =>
        item && (item.place === 'bag' || item.place === 'held')
    ).length;
}
export function canStoreItem(state, count = 1) {
    return bagUsed(state) + count <= bagCapacity(state);
}

// A level reward is claimed by the player, rather than silently changing
// mission rewards. Claim records are persistent and cannot be claimed twice.
export function pendingLevelRewards(state) {
    const awarded = new Set(state.rewarded ?? []);
    const result = [];
    for (let level = 2; level <= levelForXP(state.xp ?? 0); level++) {
        if (!awarded.has(`level-up:${level}`)) {
            result.push({ level, coins: 25 + 15 * level + 2 * level * level });
        }
    }
    return result;
}
export function claimLevelReward(state, level) {
    const pending = pendingLevelRewards(state).find(r => r.level === level);
    if (!pending) return 0;
    state.rewarded ??= [];
    state.rewarded.push(`level-up:${level}`);
    state.coins = (state.coins ?? 0) + pending.coins;
    return pending.coins;
}

export function installProgressUI(state, save) {
    if (typeof document === 'undefined' || !document.body ||
        typeof document.getElementById !== 'function' ||
        typeof document.createElement !== 'function' ||
        document.getElementById('movie-progress-hud')) return null;

    const style = document.createElement('style');
    style.textContent = `
    #movie-progress-hud{position:fixed;right:14px;bottom:12px;z-index:37;
      width:min(275px,calc(100vw - 28px));box-sizing:border-box;padding:11px 13px;
      background:#21293fe8;border:1px solid #e2cda5;border-radius:13px;
      color:#ffedce;font:12px/1.45 system-ui;box-shadow:0 5px 20px #0007}
    #movie-progress-hud .mw-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    body.movie-photo-active #movie-progress-hud{display:none!important}
    /* Keep held-item controls above the level panel, never under it. */
    body:not(.mw-clean-ui):has(#movie-progress-hud) .held-item-panel{bottom:160px!important}
    #movie-progress-hud .mw-track{height:9px;margin:8px 0 5px;border-radius:20px;
      overflow:hidden;background:#10182b;border:1px solid #5f7691}
    #movie-progress-hud .mw-fill{height:100%;background:linear-gradient(90deg,#88cce1,#ffe3a0);
      transition:width .25s}
    #movie-progress-hud .mw-meta{display:flex;justify-content:space-between;font-variant-numeric:tabular-nums}
    #movie-progress-hud button,#movie-settings-modal button,#movie-settings-modal select{
      cursor:pointer;border:1px solid #ddc8a2;border-radius:8px;padding:6px 9px;
      background:#34394d;color:#fff0da}
    #movie-settings-modal[hidden]{display:none!important}
    #movie-settings-modal{position:fixed;inset:0;z-index:120;display:grid;place-items:center;
      padding:15px;background:#0c1020c7;color:#ffefda;font:14px/1.55 system-ui}
    #movie-settings-modal section{width:min(450px,100%);max-height:90vh;overflow:auto;
      box-sizing:border-box;padding:20px;background:#263046;border:1px solid #e3cba7;border-radius:17px}
    #movie-settings-modal h2{margin:0 0 12px}#movie-settings-modal label{display:flex;
      justify-content:space-between;gap:10px;align-items:center;margin:12px 0}
    #movie-settings-modal .mw-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}
    #movie-settings-modal section{display:flex;flex-direction:column;gap:14px}
    #movie-settings-modal section > label{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
    #movie-settings-modal section button{min-height:40px;padding:10px 13px}
    #movie-settings-modal section > p{line-height:1.6;margin:4px 0}
    #movie-settings-modal .mw-danger{background:#673f46}
    @media(max-width:620px){#movie-progress-hud{bottom:8px;right:8px;width:210px}}
  `;
    document.head.append(style);

    const hud = document.createElement('aside');
    hud.id = 'movie-progress-hud';
    hud.setAttribute('aria-label', '레벨과 경험치');
    hud.innerHTML = `<div class="mw-head"><strong id="mw-level-title"></strong>
    <button id="mw-settings-open" type="button">⚙ 설정</button></div>
    <div class="mw-track" role="progressbar" aria-label="레벨 경험치" aria-valuemin="0" aria-valuemax="100"><div class="mw-fill" id="mw-xp-fill"></div></div>
    <div class="mw-meta"><span id="mw-xp-current"></span><span id="mw-bag-slots"></span></div>
    <button id="mw-level-claim" type="button" hidden style="margin-top:8px;width:100%"></button>`;
    document.body.append(hud);

    const overlay = document.createElement('div');
    overlay.id = 'movie-settings-modal';
    overlay.hidden = true;
    overlay.innerHTML = `<section role="dialog" aria-modal="true" aria-label="게임 설정">
    <h2>⚙ 게임 설정</h2>
    <label>미니맵 표시 <input type="checkbox" id="mw-minimap" checked></label>
    <label>캐릭터 이동 속도 <select id="mw-movement-speed" aria-label="캐릭터 이동 속도">
      <option value="0.75">느긋하게</option>
      <option value="1">기본 · 빠른 이동</option>
      <option value="1.25">빠르게</option>
      <option value="1.5">아주 빠르게</option></select></label>
    <label>카메라 휠 감도 <select id="mw-zoom-speed"><option value="0.7">느리게</option>
      <option value="1">보통</option><option value="1.5">빠르게</option></select></label>
    <label>그래픽 품질 <select id="mw-quality"><option value="auto">자동</option>
      <option value="quality">선명하게</option><option value="performance">성능 우선</option></select></label>
    <div class="mw-actions"><button type="button" id="mw-mute">🔊 음소거 전환 (M)</button>
      <button type="button" id="mw-camera-reset">카메라 초기화 (C)</button>
      <button type="button" class="mw-danger" id="mw-reset">게임 데이터 초기화</button>
      <button type="button" id="mw-settings-close">닫기</button></div>
    <p>초기화하면 미션·코인·레벨·의상·구매 내역이 이 브라우저에서 삭제돼.</p>
  </section>`;
    document.body.append(overlay);
    const developerPanel = mountDeveloperSettings(overlay.querySelector('section'), {state,save});

    let prefs = {};
    try { prefs = JSON.parse(localStorage.getItem('movie-worlds-settings-v1') || '{}') || {}; }
    catch { prefs = {}; }
    const byId = id => document.getElementById(id);
    const mini = byId('mw-minimap');
    const zoom = byId('mw-zoom-speed');
    const movement = byId('mw-movement-speed');
    const quality = byId('mw-quality');
    mini.checked = prefs.minimap !== false;
    movement.value = String(normalizeMovementSpeed(prefs.movementSpeed));
    zoom.value = ['0.7', '1', '1.5'].includes(String(prefs.zoom)) ? String(prefs.zoom) : '1';
    quality.value = ['auto', 'quality', 'performance'].includes(prefs.quality)
        ? prefs.quality : (byId('graphics-quality')?.value || 'auto');
    const persist = () => {
        prefs = { ...prefs, minimap: mini.checked, zoom: Number(zoom.value),
            movementSpeed: normalizeMovementSpeed(movement.value), quality: quality.value };
        try { localStorage.setItem('movie-worlds-settings-v1', JSON.stringify(prefs)); } catch { }
        window.dispatchEvent(new CustomEvent('movie-worlds-movement-speed-changed', {
            detail: { movementSpeed: prefs.movementSpeed }
        }));
        const mainQuality = byId('graphics-quality');
        if (mainQuality && mainQuality.value !== quality.value) {
            mainQuality.value = quality.value;
            mainQuality.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };
    for (const element of [mini, movement, zoom, quality]) element.addEventListener('change', persist);
    const close = () => {
        overlay.hidden = true;
        (document.body.classList.contains('mw-clean-ui')
            ? byId('mw-menu-trigger') : byId('mw-settings-open'))?.focus();
    };
    const open = () => {
        overlay.hidden = false; window.dispatchEvent(new Event('blur'));
        byId('mw-settings-close').focus();
    };
    // Reject switching to a smaller bag while the occupied slots exceed it.
    // Capture before the original inventory UI's click/change handlers run.
    document.addEventListener('click', event => {
        const tile = event.target?.closest?.('.world-inventory-slot');
        if (!tile || event.target?.tagName !== 'BUTTON') return;
        const label = tile.querySelector('strong')?.textContent;
        const next = Object.entries(SHOP).find(([id, item]) =>
            item.kind === 'bag' && item.name === label)?.[0];
        if (next && bagUsed(state) > (BAG_CAPACITY[next] ?? 0)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            window.alert(`가방 용량이 부족해. 현재 ${bagUsed(state)}칸 사용 중이고 ${label}은(는) ${BAG_CAPACITY[next]}칸이야.`);
        }
    }, true);
    // An item already held can be used directly from the inventory. This
    // also avoids requiring a second F keystroke after the overlay closes.
    document.addEventListener('click', event => {
        const tile = event.target?.closest?.('.world-inventory-slot');
        if (!tile || event.target?.tagName !== 'BUTTON' ||
            event.target.textContent?.trim() !== '사용: F') return;
        const name = tile.querySelector('strong')?.textContent;
        const entry = inventoryEntries(state).find(item =>
            item.kind === 'prop' && item.place === 'held' && item.name === name);
        if (!entry) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        document.querySelector('#world-tools-panel .world-tools-close')?.click();
        window.dispatchEvent(new CustomEvent('movie-worlds-use-souvenir', {
            detail: { id: entry.id }
        }));
    }, true);
    document.addEventListener('change', event => {
        if (event.target?.name !== 'bagStyle') return;
        const next = event.target.value;
        if (bagUsed(state) > (BAG_CAPACITY[next] ?? 0)) {
            event.stopImmediatePropagation();
            event.target.value = state.bagStyle ?? 'canvas';
            window.alert(`사용 중인 ${bagUsed(state)}칸보다 적은 가방으로는 교체할 수 없어.`);
        }
    }, true);
    byId('mw-settings-open').onclick = open;
    byId('mw-level-claim').onclick = () => {
        const prize = pendingLevelRewards(state)[0];
        if (!prize) return;
        claimLevelReward(state, prize.level);
        save();
        refresh();
    };
    byId('mw-settings-close').onclick = close;
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    window.addEventListener('keydown', e => {
        if (!overlay.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
    }, true);
    const sendKey = (code, key) => {
        close();
        window.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true }));
    };
    byId('mw-mute').onclick = () => sendKey('KeyM', 'm');
    byId('mw-camera-reset').onclick = () => sendKey('KeyC', 'c');
    byId('mw-reset').onclick = () => {
        if (!window.confirm('레벨, 미션, 인벤토리, 캐릭터 꾸미기 내역을 모두 초기화할까? 되돌릴 수 없어.')) return;
        try { localStorage.removeItem('movie-worlds-progress-v1'); } catch { }
        window.location.reload();
    };

    function refresh() {
        const xp = levelProgress(state.xp);
        const used = bagUsed(state);
        const capacity = bagCapacity(state);
        byId('mw-level-title').textContent = `⭐ Lv.${xp.level} · ${state.coins ?? 0}코인`;
        byId('mw-xp-current').textContent = `${xp.current} / ${xp.required} XP`;
        byId('mw-bag-slots').textContent = `🎒 ${used}/${capacity}칸`;
        const pending = pendingLevelRewards(state);
        const claim = byId('mw-level-claim');
        claim.hidden = pending.length === 0;
        if (pending.length) claim.textContent = `🎁 Lv.${pending[0].level} 달성 보상 +${pending[0].coins}코인 받기`;
        byId('mw-xp-fill').style.width = `${Math.min(100, xp.current / xp.required * 100)}%`;
        const track = hud.querySelector('[role=progressbar]');
        track.setAttribute('aria-valuenow', String(Math.floor(xp.current / xp.required * 100)));
        track.setAttribute('aria-valuetext', `${xp.current} / ${xp.required} XP`);

        // Remove the redundant shortcut letter, and show proper drink artwork.
        const bagButton = byId('world-inventory-button');
        if (bagButton && bagButton.textContent !== '🎒 가방') bagButton.textContent = '🎒 가방';
        for (const tile of document.querySelectorAll('.world-inventory-slot')) {
            if (tile.querySelector('strong')?.textContent === '과일 음료') {
                const icon = tile.querySelector('.world-inventory-icon');
                if (icon) icon.textContent = '🧃';
            }
        }
        const inventory = byId('world-tools-panel');
        const slots = byId('mw-inventory-capacity');
        if (inventory && !byId('world-tools-overlay')?.hidden &&
            inventory.querySelector('.world-inventory-grid,.world-inventory-empty')) {
            if (!slots) {
                const label = document.createElement('p');
                label.id = 'mw-inventory-capacity';
                label.style.cssText = 'color:#ffe1a7;font-size:12px;margin:8px 0';
                inventory.querySelector('.world-inventory-filter')?.after(label);
            }
            const result = byId('mw-inventory-capacity');
            if (result) result.textContent = `현재 가방 보관량: ${used} / ${capacity}칸`;
        }
        const map = byId('world-map-small');
        if (map) map.style.visibility = mini.checked ? '' : 'hidden';
    }
    // Sync both the existing UI and inventory whenever progress or modal changes.
    window.addEventListener('movie-worlds-progress-changed', refresh);
    // Progress changes also emit an event. This timer is only a fallback,
    // not a constant 350 ms full inventory/DOM scan during 3D rendering.
    window.setInterval(refresh, 1500);
    refresh();
    return { refresh, open, close };
}