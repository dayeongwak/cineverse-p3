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
  { who:'장면', line:'두 자매의 말이 잠시 멈춘다. 엘사는 떨리는 손을 숨기려 하지만 차가운 마법이 조금씩 새어 나온다.', action:'quiet' },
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

/** One authoritative location for Elsa's story and the world-map marker.
 * No scheduled NPC shift can move Elsa ahead to the mountain before her scene.
 */
export function elsaLocationForStep(step) {
  if (step === 'complete') return 'iceHall';
  if (step === 'ballroom' || !FROZEN_STEPS.includes(step)) return 'ballroom';
  return 'mountain';
}
export function elsaLocationText(step) {
  const location = elsaLocationForStep(step);
  return location === 'ballroom' ? '아렌델 성 · 대관식 연회장 (이야기 시작)'
    : location === 'mountain' ? '북쪽 산 · 얼음 성 건설 중'
      : '얼음궁전 눈꽃 홀 · 성 완성';
}

/** One-time conversion from the earlier click-through edition.
 * Mid-scene saves restart at the coronation once, so upgrading never makes
 * Elsa appear to START on the mountain. Completed players keep their ending.
 */
export const FROZEN_AUTOPLAY_MIGRATION_KEY = 'movie-worlds-frozen-autoplay-v2';
export function migrateFrozenAutoplayStep(storage = globalThis.localStorage) {
  const step = readFrozenStep(storage);
  try {
    if (storage?.getItem(FROZEN_AUTOPLAY_MIGRATION_KEY) !== '1') {
      storage?.setItem(FROZEN_AUTOPLAY_MIGRATION_KEY, '1');
      if (step !== 'complete') return saveFrozenStep('ballroom', storage);
    }
  } catch { /* non-persistent browser: use the safe default */ }
  return step;
}
