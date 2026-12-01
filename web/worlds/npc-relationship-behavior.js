/** Relationship-driven greetings that never take control away from the player.
 * Only background residents can approach repeatedly; major story actors retain
 * their authored scripts and may offer a single, non-modal hello as before. */
const TIERS = [
  '',
  '다시 만나서 반가워! 오늘도 좋은 시간 보내자.',
  '왔구나! 지난번에 같이 돌아다녔던 게 생각나. 오늘은 어디부터 가 볼까?',
  '기다리고 있었어! 너랑 함께한 추억이 정말 소중해. 오늘도 반가워!',
];

export function relationshipGreeting(original, bond, actor = null) {
  const level = Math.max(0, Math.min(3, Number(bond?.level) || 0));
  if (!level || !actor?.id) return original;
  // Retain the movie character's original voice and scripted introduction.
  return `${TIERS[level]}\n${original}`;
}

export function isFriendlyBackground(actor, world, area, level) {
  return Number(level) >= 2 && !!world && !!area &&
    typeof actor?.id === 'string' && actor.id.startsWith(`${world}-${area}-`) &&
    !actor.followingPlayer && actor.model?.visible && !!actor.model?.parent &&
    (actor.floor ?? 0) === 0 && actor.wait > 0;
}

export function eligibleFriendlyVisitor(actor, world, area, level, time, cooldownUntil = 0) {
  return isFriendlyBackground(actor, world, area, level) &&
    Number.isFinite(time) && time >= cooldownUntil;
}

export function greetingAction(level) {
  return level >= 3 ? 'celebrate' : level >= 2 ? 'greet' : 'greet';
}

export function friendshipInvitation(actor, level) {
  const name = String(actor?.name ?? '주민').slice(0, 56);
  return level >= 3
    ? `${name}가 반갑게 손을 흔들어! · E로 이야기하기`
    : level >= 2
      ? `${name}가 알아보고 다가왔어! · E로 이야기하기`
      : `${name}가 인사했어 · 가까이에서 E로 이야기하기`;
}
