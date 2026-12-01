/**
 * Geometry-aware visual performance policy.
 * A thin horizontal paving slab should receive shadows, but should not itself
 * be drawn again in the sun's shadow atlas. True walls and tall props remain
 * shadow casters. The policies are pure so they can be regression-tested
 * without starting WebGL.
 */
export function shouldCastStageShadow(width, height, depth, unitBox = false) {
  if (![width, height, depth].every(Number.isFinite)) return false;
  if (Math.max(width, height, depth) < .72) return false;
  // Regular flat boxes, tiles, thin pavement, ground decals and floor strips.
  if (unitBox && height < .16) return false;
  return true;
}

export function shouldCastInstancedShadow(dimensions, vary = false) {
  if (!Array.isArray(dimensions) || dimensions.length < 3) return false;
  return !vary && shouldCastStageShadow(
    dimensions[0], dimensions[1], dimensions[2], true
  );
}

export function shouldApplyScreenGrade(mode = 'auto') {
  // Preserve the original colour treatment for Auto/Quality. Performance
  // skips a costly whole-screen browser CSS filter and three compositing layers.
  return mode !== 'performance';
}
