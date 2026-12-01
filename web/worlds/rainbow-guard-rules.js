import { rainbowWidthAt, isOffRainbowRoad } from './rainbow-race-rules.js';

// Gaps coincide with the four narrow airborne curves, so a missed turn still
// has a meaningful consequence. All other spans have physical protection.
export const RAINBOW_GUARD_SPANS = Object.freeze([
  Object.freeze([0, .142]),
  Object.freeze([.200, .402]),
  Object.freeze([.471, .646]),
  Object.freeze([.718, .796]),
  Object.freeze([.871, 1]),
]);

// The kart is approximately 1.3 units wide; limit its center so neither tire
// crosses the edge. The old center-only test allowed visibly hanging wheels.
export const RAINBOW_KART_HALF_WIDTH = .69;
export const RAINBOW_EDGE_TOLERANCE = .06;

export function hasRainbowGuard(u) {
  if (!Number.isFinite(u)) return false;
  const t = ((u % 1) + 1) % 1;
  return RAINBOW_GUARD_SPANS.some(([from, to]) => t >= from && t <= to);
}

export function rainbowSafeLateral(u) {
  return Math.max(.5, rainbowWidthAt(u) / 2 - RAINBOW_KART_HALF_WIDTH - RAINBOW_EDGE_TOLERANCE);
}

/**
 * Returns a deterministic action for a kart CENTER measured from the road's
 * sampled frame. The road and guard rails share the same width/arc-length u.
 */
export function resolveRainbowEdge(lateral, u) {
  if (!Number.isFinite(lateral) || !Number.isFinite(u)) {
    return { kind: 'fall', lateral: 0, amount: Infinity };
  }
  const limit = rainbowSafeLateral(u);
  const excess = Math.abs(lateral) - limit;
  if (excess <= 0) return { kind: 'clear', lateral, amount: 0 };
  if (hasRainbowGuard(u)) {
    return { kind: 'guard', lateral: Math.sign(lateral) * limit, amount: excess };
  }
  // Maintain the original explicit unguarded-edge check while using the kart's
  // actual half-width as the stricter threshold. Never clip into the pavement.
  if (isOffRainbowRoad(lateral, u) || excess > 0) {
    return { kind: 'fall', lateral, amount: excess };
  }
  return { kind: 'clear', lateral, amount: 0 };
}
