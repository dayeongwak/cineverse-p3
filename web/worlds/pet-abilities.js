/** Distinct but non-cheating world hints.  Pets never complete missions or
 * fabricate collectibles; they only point to existing nearby destinations. */
export const PET_WORLD_HINTS = Object.freeze({
  lobby: { color: '#f1c78c', label: '영화 포털', detail: '다음 모험의 입구를 살펴보는 중' },
  wizard: { color: '#d1acff', label: '마법 탐지', detail: '마법 소품과 교수들의 흔적을 살펴보는 중' },
  mario: { color: '#ffdb6e', label: '왕국 탐색', detail: '블록과 코인 주변을 살펴보는 중' },
  frozen: { color: '#b0f0ff', label: '눈꽃 탐지', detail: '얼음 결정과 왕실의 흔적을 살펴보는 중' },
});

// Animal species are cosmetic: all share a purchased progression tree.
export const PET_TARGET_KIND = Object.freeze({dog:'any',bunny:'any',cat:'any',fox:'any',penguin:'any'});

const HINT_WORDS = {
  wizard: /마법|지팡이|책|교수|수정/,
  mario: /블록|코인|별|버섯|성/,
  frozen: /얼음|눈|수정|왕궁|겨울/,
};

export function choosePetHint(type, world, targets = [], position = { x: 0, z: 0 }, range = Infinity) {
  // No species-dependent target bonuses; purchased gear/levels set scan range.
  const choices = targets.filter(target =>
    target && Number.isFinite(target.x) && Number.isFinite(target.z) &&
    typeof target.name === 'string' && target.name.length > 0 &&
    Math.hypot(target.x - position.x, target.z - position.z) > 1.4 &&
    Math.hypot(target.x - position.x, target.z - position.z) <= range
  );
  let best = null;
  let bestScore = Infinity;
  for (const target of choices) {
    const distance = Math.hypot(target.x - position.x, target.z - position.z);
    const bonus = HINT_WORDS[world]?.test(target.name) ? 1.5 : 0;
    const score = distance - bonus;
    if (score < bestScore) { best = target; bestScore = score; }
  }
  return best;
}

export function passivePetDiscovery(type, world, targets = [], position = { x: 0, z: 0 }, radius = 2.7) {
  let best = null;
  let distance = radius;
  for (const target of targets) {
    if (!target || typeof target.name !== 'string' ||
        !Number.isFinite(target.x) || !Number.isFinite(target.z)) continue;
    const gap = Math.hypot(target.x - position.x, target.z - position.z);
    if (gap < distance && gap > .5) { best = target; distance = gap; }
  }
  return best;
}
