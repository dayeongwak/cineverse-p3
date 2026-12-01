// Pure game-state timings for the real-time ice palace sequence.
export const ELSA_CASTLE_DURATION = 23.5;
export const ELSA_CASTLE_SAVE_KEY = 'movie-worlds-elsa-castle-v1';
export function castlePhase(seconds) {
  if (seconds < 3.6) return { index: 0, label: '눈꽃 마법이 땅 위로 퍼지고 있어' };
  if (seconds < 7.7) return { index: 1, label: '얼음 계단과 바닥이 자라나는 중' };
  if (seconds < 13.4) return { index: 2, label: '궁전의 벽과 유리 기둥을 올리는 중' };
  if (seconds < 19.7) return { index: 3, label: '높은 탑과 첨탑을 만드는 중' };
  return { index: 4, label: '마지막 눈꽃 장식을 완성하는 중' };
}
