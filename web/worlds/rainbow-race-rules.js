// Pure race rules: intentionally independent of Three.js for reliable tests.
export const BASE_WIDTH = 7.65;
export const NARROW_SECTIONS = Object.freeze([.17, .435, .68, .83]);
export const EDGE_MARGIN = .43;
export function rainbowWidthAt(u) {
  const t = ((u % 1) + 1) % 1;
  const narrow = NARROW_SECTIONS.reduce((n, c) => {
    const d = Math.min(Math.abs(t - c), 1 - Math.abs(t - c));
    return n + 3.35 * Math.exp(-.5 * (d / .024)**2);
  }, 0);
  return Math.max(4.15, BASE_WIDTH - narrow);
}
export function isOffRainbowRoad(lateral, u) {
  return !Number.isFinite(lateral) || Math.abs(lateral) > rainbowWidthAt(u) / 2 - EDGE_MARGIN;
}
export function rainbowRank(playerDistance, rivals) {
  return 1 + rivals.filter(r => r.distance > playerDistance).length;
}
export function podiumQualified(result, podium = 3) {
  return result?.type === 'finish' && Number.isInteger(result.rank) && result.rank >= 1 && result.rank <= podium;
}
