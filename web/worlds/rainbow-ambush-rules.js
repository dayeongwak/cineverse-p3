/** Pure, deterministic combat rules for the Rainbow Road story race. */
export const MAX_RAINBOW_HEALTH = 3;
export const RAINBOW_DODGE_DURATION = .55;
export const RAINBOW_DODGE_COOLDOWN = 3.2;
export const RAINBOW_HIT_GRACE = 1.45;
export const RAINBOW_AMBUSH_WAVES = Object.freeze([
  Object.freeze({ at: .115, kind: 'shell', count: 1, label: '쿠파 돌격대 · 초록 등껍질!' }),
  Object.freeze({ at: .255, kind: 'bullet', count: 1, label: '쿠파 군단 · 포탄 발사!' }),
  Object.freeze({ at: .39, kind: 'shell', count: 2, label: '양쪽에서 등껍질 공격!' }),
  Object.freeze({ at: .545, kind: 'bullet', count: 2, label: '포탄 두 발! 빈 차선을 찾아!' }),
  Object.freeze({ at: .705, kind: 'shell', count: 1, label: '쿠파 군단이 추격 중!' }),
  Object.freeze({ at: .855, kind: 'blue', count: 1, label: '⚠ 쿠파 장군 · 파란 등껍질 돌진!' }),
]);
export const ATTACK_PROPERTIES = Object.freeze({
  shell: Object.freeze({ speed: 34, damage: 1, laneRadius: .69, distanceRadius: 1.05 }),
  bullet: Object.freeze({ speed: 36, damage: 1, laneRadius: .82, distanceRadius: 1.24 }),
  blue: Object.freeze({ speed: 33, damage: 2, laneRadius: 1.06, distanceRadius: 1.36 }),
});
export function attackTargetLane(lateral, width, index = 0, count = 1) {
  const offset = count > 1 ? (index === 0 ? -.85 : .85) : 0;
  const margin = 1.02;
  return Math.max(-width / 2 + margin, Math.min(width / 2 - margin, lateral + offset));
}
export function projectileCrossesPlayer(previous, current, playerDistance, projectileLane, playerLane, kind) {
  const cfg = ATTACK_PROPERTIES[kind];
  if (!cfg || !Number.isFinite(previous) || !Number.isFinite(current)) return false;
  return previous <= playerDistance + cfg.distanceRadius &&
    current >= playerDistance - cfg.distanceRadius &&
    Math.abs(projectileLane - playerLane) <= cfg.laneRadius;
}
export function healthAfterAmbush(health, kind, invulnerable = false) {
  if (invulnerable || !ATTACK_PROPERTIES[kind]) return health;
  return Math.max(0, health - ATTACK_PROPERTIES[kind].damage);
}
export function isAmbushFailure(result) { return result?.type === 'ambush'; }
