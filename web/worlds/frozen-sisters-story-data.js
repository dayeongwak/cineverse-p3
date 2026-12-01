// This is an original, interactive adaptation. No movie dialogue or soundtrack.
export const FROZEN_SISTERS_KEY = 'movie-worlds-frozen-sisters-arc-v1';
export const FROZEN_STEPS = Object.freeze(['ballroom', 'mountain', 'glove', 'magic', 'complete']);
export function readFrozenStep(storage = globalThis.localStorage) {
  try {
    const step = storage?.getItem(FROZEN_SISTERS_KEY);
    return FROZEN_STEPS.includes(step) ? step : 'ballroom';
  } catch { return 'ballroom'; }
}
export function saveFrozenStep(step, storage = globalThis.localStorage) {
  if (!FROZEN_STEPS.includes(step)) throw new Error(`Unknown Frozen story step: ${step}`);
  try { storage?.setItem(FROZEN_SISTERS_KEY, step); } catch { /* ephemeral session */ }
  return step;
}
export const FROZEN_SCRIPT = Object.freeze([
  { who:'안나', line:'소개할 사람이 있어. 한스와 나는 서로를 특별하게 생각하게 됐어.', action:'greet' },
  { who:'한스', line:'안나의 진심을 소중히 여기고 있어요. 모두에게 좋은 소식이 되기를 바랍니다.', action:'greet' },
  { who:'엘사', line:'안나, 만난 지 얼마 되지 않았잖아. 서로를 조금 더 알아볼 시간이 필요해.', action:'look' },
  { who:'안나', line:'언니는 늘 나를 멀리했어. 이번만큼은 내 이야기를 끝까지 들어 줘.', action:'argue' },
  { who:'플레이어', line:'두 자매 사이의 공기가 차가워진다. 지금 무슨 말을 건넬까?', action:'choose' },
  { who:'엘사', line:'나도 너를 아끼고 있어. 하지만 지금은 감정을 다스리기 어려워…', action:'ice' },
  { who:'장면', line:'엘사 주위에 얼음 결정이 퍼진다. 놀란 사람들 사이로 엘사가 성 밖을 향해 달려간다.', action:'leave' },
]);
export const FROZEN_CASTLE_PAUSES = Object.freeze([7.7, 13.4, 19.7]);
export function nextCastleInterlude(progress) {
  if (progress < .001) return '눈꽃';
  if (progress < 13.4) return '계단';
  if (progress < 19.7) return '얼음벽';
  return '첨탑';
}
