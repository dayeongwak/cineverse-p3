/**
 * Movie Worlds Stage 9: adaptive graphics budget.
 * Resolution changes are deliberately slow to avoid frame oscillation on
 * world changes.  This does not dispose world resources or change gameplay.
 */
export function initialPixelRatio(devicePixelRatio = 1, deviceMemory = 8) {
  const dpr = Number.isFinite(devicePixelRatio) ? Math.max(1, devicePixelRatio) : 1;
  const memory = Number.isFinite(deviceMemory) ? deviceMemory : 8;
  const cap = memory <= 2 ? 1.05 : memory <= 4 ? 1.25 : 1.5;
  return Math.min(dpr, cap);
}

export function createRenderBudget(renderer, options = {}) {
  const max = initialPixelRatio(options.devicePixelRatio, options.deviceMemory);
  const min = Math.min(max, .85);
  let ratio = max;
  let slowSamples = 0;
  let fastSamples = 0;
  let cooldown = 0;
  const setRatio = value => {
    const next = Math.round(Math.max(min, Math.min(max, value)) * 100) / 100;
    if (next === ratio) return false;
    ratio = next;
    renderer.setPixelRatio(ratio);
    return true;
  };
  renderer.setPixelRatio(ratio);
  return {
    get ratio() { return ratio; },
    get ceiling() { return max; },
    sample(fps, seconds, visible = true) {
      if (!visible || !Number.isFinite(fps) || fps <= 0) return false;
      cooldown = Math.max(0, cooldown - seconds);
      // Only sustained low/high frame rates are allowed to change resolution.
      slowSamples = fps < 36 ? slowSamples + 1 : 0;
      fastSamples = fps > 56 ? fastSamples + 1 : 0;
      if (cooldown > 0) return false;
      if (slowSamples >= 4) {
        slowSamples = fastSamples = 0;
        cooldown = 5;
        return setRatio(ratio - .15);
      }
      if (fastSamples >= 12) {
        slowSamples = fastSamples = 0;
        cooldown = 10;
        return setRatio(ratio + .1);
      }
      return false;
    },
  };
}

export function portalPreviewInterval(distance) {
  if (!Number.isFinite(distance)) return 72;
  return distance <= 6 ? 8 : distance <= 11 ? 16 : 72;
}
