/** Lightweight, Three.js-independent Rainbow Road item rules. */
export const RAINBOW_ITEMS = Object.freeze({
  mushroom: Object.freeze({ name: '버섯', icon: '🍄', description: '3초 동안 최고속도 증가' }),
  green: Object.freeze({ name: '초록 등껍질', icon: '🐢', description: '정면으로 발사해 경쟁자 감속' }),
  red: Object.freeze({ name: '빨간 등껍질', icon: '🔴', description: '앞선 경쟁자를 추적해 감속' }),
  banana: Object.freeze({ name: '바나나', icon: '🍌', description: '뒤에 설치해 추격 차량 방해' }),
  star: Object.freeze({ name: '스타', icon: '⭐', description: '5초 무적 + 속도 증가' }),
});

// No boxes at start/finish or inside the narrowest bends. Rows have two
// collectible positions, so players must steer instead of receiving free items.
export const RAINBOW_ITEM_ROWS = Object.freeze([
  .058, .134, .211, .285, .365, .469, .567, .646, .741, .811, .901,
]);
export const RAINBOW_ITEM_BOXES = Object.freeze(
  RAINBOW_ITEM_ROWS.flatMap((u, row) => {
    const lanes = row % 3 === 0 ? [-1.18, 1.18] : row % 3 === 1 ? [-.60, 1.36] : [-1.36, .60];
    return lanes.map((lane, index) => Object.freeze({id: `${row}-${index}`, u, lane}));
  }),
);
export const ITEM_PICKUP_RADIUS = 1.05;
export const ITEM_RESPAWN_SECONDS = 12;
export const ITEM_ROULETTE_SECONDS = .85;
export const ITEM_STAR_SECONDS = 5;
export const ITEM_MUSHROOM_SECONDS = 2.9;
export const ITEM_STUN_SECONDS = 2.55;

/** Weighted odds: falling behind gives more opportunities to catch up. */
export function rollRainbowItem(rank, random = Math.random) {
  const back = Math.max(1, Number(rank) || 1) >= 4;
  const weights = back
    ? [['mushroom', 29], ['green', 16], ['red', 29], ['banana', 7], ['star', 19]]
    : [['mushroom', 27], ['green', 26], ['red', 20], ['banana', 19], ['star', 8]];
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  const sampled = Number(random());
  let p = Math.max(0, Math.min(1 - Number.EPSILON, Number.isFinite(sampled) ? sampled : 0)) * total;
  for (const [id, weight] of weights) {
    p -= weight;
    if (p < 0) return id;
  }
  return 'mushroom';
}

/** A single swept check catches pickups even during one dropped frame. */
export function crossesItemBox(before, after, lane, boxDistance, boxLane) {
  return Number.isFinite(before) && Number.isFinite(after) && Number.isFinite(lane) &&
    after >= before && before <= boxDistance + .85 && after >= boxDistance - .85 &&
    Math.abs(lane - boxLane) <= ITEM_PICKUP_RADIUS;
}

/** Find target ahead: red shell homes, green shell only hits its lane. */
export function selectShellTarget(rivals, distance, lane, kind = 'red') {
  const reachable = rivals.filter(r => r.elapsed === null && r.distance > distance + .8 &&
    r.distance - distance <= 100 && (kind !== 'green' || Math.abs((r.lateral ?? 0) - lane) < 1.05));
  return reachable.sort((a, b) => a.distance - b.distance)[0] ?? null;
}

export function itemEffect(kind) {
  return RAINBOW_ITEMS[kind] ?? null;
}
