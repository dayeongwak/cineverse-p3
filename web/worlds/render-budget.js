
/**
 * Movie Worlds — adaptive render resolution and user-selectable quality.
 *
 * Only the WebGL pixel ratio is changed. Models, materials, shadow settings,
 * portal render targets, NPC routines, and saved game data are left intact.
 * In the browser the setting is connected to #graphics-quality in index.html.
 */
const QUALITY_KEY = 'movie-worlds-graphics-quality';
const MODES = new Set(['auto', 'quality', 'performance']);

export function initialPixelRatio(devicePixelRatio = 1, deviceMemory = 8) {
  const dpr = Number.isFinite(devicePixelRatio)
    ? Math.max(1, devicePixelRatio)
    : 1;

  const memory = Number.isFinite(deviceMemory) ? deviceMemory : 8;
  const cap = memory <= 2 ? 1.05 : memory <= 4 ? 1.25 : 1.5;

  return Math.min(dpr, cap);
}

export function qualityPixelRatio(mode, devicePixelRatio = 1, deviceMemory = 8) {
  const baseline = initialPixelRatio(devicePixelRatio, deviceMemory);

  if (mode === 'performance') {
    return Math.min(baseline, 0.90);
  }

  if (mode === 'quality') {
    // Explicit quality mode is still capped to avoid huge 3×/4× buffers.
    const memory = Number.isFinite(deviceMemory) ? deviceMemory : 8;
    const cap = memory <= 2 ? 1.05 : memory <= 4 ? 1.25 : 1.75;

    const dpr = Number.isFinite(devicePixelRatio)
      ? Math.max(1, devicePixelRatio)
      : 1;

    return Math.min(dpr, cap);
  }

  return baseline;
}

function loadPreference() {
  try {
    const saved = globalThis.localStorage?.getItem(QUALITY_KEY);
    return MODES.has(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

function savePreference(mode) {
  try {
    globalThis.localStorage?.setItem(QUALITY_KEY, mode);
  } catch {
    // Private browsing can prevent localStorage access.
  }
}

export function createRenderBudget(renderer, options = {}) {
  const dpr = options.devicePixelRatio ?? 1;
  const memory = options.deviceMemory ?? 8;

  const selector = typeof document === 'undefined'
    ? null
    : document.getElementById('graphics-quality');

  const info = typeof document === 'undefined'
    ? null
    : document.getElementById('graphics-note');

  let mode = selector ? loadPreference() : 'auto';
  let max = qualityPixelRatio(mode, dpr, memory);
  let min = Math.min(max, 0.85);
  let ratio = max;

  let slowSamples = 0;
  let fastSamples = 0;
  let cooldown = 0;

  function syncLabel() {
    if (selector) {
      selector.value = mode;
    }

    if (info) {
      info.textContent = mode === 'auto'
        ? `FPS에 맞춰 자동 조절 · 현재 ${ratio.toFixed(2)}배`
        : mode === 'quality'
          ? `선명한 화면 우선 · ${ratio.toFixed(2)}배`
          : `프레임 속도 우선 · ${ratio.toFixed(2)}배`;
    }
  }

  function setRatio(value) {
    const next = Math.round(
      Math.max(min, Math.min(max, value)) * 100
    ) / 100;

    if (next === ratio) {
      return false;
    }

    ratio = next;
    renderer.setPixelRatio(ratio);
    syncLabel();

    return true;
  }

  function setMode(next, persist = true) {
    if (!MODES.has(next)) {
      return false;
    }

    const changed = next !== mode;
    mode = next;

    max = qualityPixelRatio(mode, dpr, memory);
    min = Math.min(max, 0.85);

    slowSamples = 0;
    fastSamples = 0;
    cooldown = 0;

    const adjusted = setRatio(max);

    syncLabel();

    if (persist) {
      savePreference(mode);
    }

    return changed || adjusted;
  }

  renderer.setPixelRatio(ratio);
  syncLabel();

  if (selector) {
    selector.addEventListener('change', () => {
      setMode(selector.value);
    });
  }

  return {
    get ratio() {
      return ratio;
    },

    get ceiling() {
      return max;
    },

    get mode() {
      return mode;
    },

    setMode,

    sample(fps, seconds, visible = true) {
      if (
        !visible ||
        !Number.isFinite(fps) ||
        fps <= 0 ||
        !Number.isFinite(seconds) ||
        seconds <= 0
      ) {
        slowSamples = 0;
        fastSamples = 0;
        return false;
      }

      // Manual profiles stay fixed; only Auto changes resolution.
      if (mode !== 'auto') {
        return false;
      }

      cooldown = Math.max(0, cooldown - seconds);

      slowSamples = fps < 36
        ? slowSamples + 1
        : 0;

      fastSamples = fps > 56
        ? fastSamples + 1
        : 0;

      if (cooldown > 0) {
        return false;
      }

      // FPS가 계속 낮으면 조금씩 해상도를 낮춘다.
      if (slowSamples >= 4) {
        slowSamples = 0;
        fastSamples = 0;
        cooldown = 5;

        return setRatio(ratio - 0.15);
      }

      // Do not repeatedly reallocate GPU targets while playing. A high-FPS
      // stretch is not sufficient proof that an upsize won't stutter.
      // Manual "quality" selection still allows the player to raise detail.
      if (fastSamples >= 12) fastSamples = 0;

      return false;
    },
  };
}

export function portalPreviewInterval(distance) {
  if (!Number.isFinite(distance)) {
    return 72;
  }

  return distance <= 6
    ? 8
    : distance <= 11
      ? 16
      : 72;
}
