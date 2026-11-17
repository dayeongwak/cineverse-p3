/** Distinct but non-cheating world hints.  Pets never complete missions or
 * fabricate collectibles; they only point to existing nearby destinations. */
export const PET_WORLD_HINTS = Object.freeze({
  lobby: { color: '#f1c78c', label: '영화 포털', detail: '다음 모험의 입구를 살펴보는 중' },
  wizard: { color: '#d1acff', label: '마법 탐지', detail: '마법 소품과 교수들의 흔적을 살펴보는 중' },
  spirit: { color: '#f6b184', label: '목욕탕 길잡이', detail: '약탕과 직원의 위치를 살펴보는 중' },
  emotion: { color: '#f5ace4', label: '기억 탐지', detail: '기억 구슬과 감정 장치를 살펴보는 중' },
  mario: { color: '#ffdb6e', label: '왕국 탐색', detail: '블록과 코인 주변을 살펴보는 중' },
  frozen: { color: '#b0f0ff', label: '눈꽃 탐지', detail: '얼음 결정과 왕실의 흔적을 살펴보는 중' },
});

export const PET_TARGET_KIND = Object.freeze({
  dog: 'item', bunny: 'item', cat: 'place', fox: 'npc', penguin: 'place',
});

const HINT_WORDS = {
  wizard: /마법|지팡이|책|교수|수정/,
  spirit: /수건|약탕|보일러|청소|목욕/,
  emotion: /기억|버튼|구슬|감정/,
  mario: /블록|코인|별|버섯|성/,
  frozen: /얼음|눈|수정|왕궁|겨울/,
};

export function choosePetHint(type, world, targets = [], position = { x: 0, z: 0 }) {
  const priority = PET_TARGET_KIND[type] || 'item';
  const choices = targets.filter(target =>
    target && Number.isFinite(target.x) && Number.isFinite(target.z) &&
    typeof target.name === 'string' && target.name.length > 0 &&
    Math.hypot(target.x - position.x, target.z - position.z) > 1.4
  );
  let best = null;
  let bestScore = Infinity;
  for (const target of choices) {
    const distance = Math.hypot(target.x - position.x, target.z - position.z);
    const bonus = (target.kind === priority ? 5.5 : 0) + (HINT_WORDS[world]?.test(target.name) ? 1.5 : 0);
    const score = distance - bonus;
    if (score < bestScore) { best = target; bestScore = score; }
  }
  return best;
}

export function passivePetDiscovery(type, world, targets = [], position = { x: 0, z: 0 }) {
  const priority = PET_TARGET_KIND[type] || 'item';
  let best = null;
  let distance = 2.7;
  for (const target of targets) {
    if (!target || target.kind !== priority || typeof target.name !== 'string' ||
        !Number.isFinite(target.x) || !Number.isFinite(target.z)) continue;
    const gap = Math.hypot(target.x - position.x, target.z - position.z);
    if (gap < distance && gap > .5) { best = target; distance = gap; }
  }
  return best;
}
