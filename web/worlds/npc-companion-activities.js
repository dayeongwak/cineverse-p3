/** Optional, repeatable choices after a resident guides the player to a safe local landmark.
 * These are souvenir MEMORIES, never currency, purchasable inventory, or quest progress.
 */
export const COMPANION_ACTIVITIES = Object.freeze({
  wizard: Object.freeze([
    Object.freeze({id:'reading', name:'비밀 마법책 펼쳐 보기', action:'book',
      description:'친구가 오래된 마법책을 펼쳐 보여줬어. 신기한 주문을 함께 읽었어!',
      memory:'마법책에서 발견한 한 문장'}),
    Object.freeze({id:'feather', name:'깃털 띄우기 연습', action:'wand',
      description:'둘이 주문을 맞춰 외치자 하얀 깃털이 공중에 살짝 떠올랐어!',
      memory:'친구와 띄운 첫 번째 깃털'}),
    Object.freeze({id:'lumos', name:'루모스 불빛 밝히기', action:'wand',
      description:'작은 빛이 켜지고 주위가 따뜻하게 반짝였어.',
      memory:'손끝에서 빛난 루모스'}),
  ]),
  mario: Object.freeze([
    Object.freeze({id:'star', name:'반짝이는 별 배지 고르기', action:'offer',
      description:'반짝이는 별 모양 배지를 함께 골랐어. 정말 눈에 띄는 기념품이야!',
      memory:'버섯 마을의 별 배지'}),
    Object.freeze({id:'mushroom', name:'버섯 장식 살펴보기', action:'trade',
      description:'알록달록한 버섯 장식을 이리저리 돌려보며 구경했어.',
      memory:'빨간 버섯 장식'}),
    Object.freeze({id:'coin', name:'황금 코인 감상하기', action:'offer',
      description:'황금빛 코인이 빙글빙글 돌아가자 친구가 손뼉을 쳤어.',
      memory:'반짝이던 황금 코인'}),
  ]),
  frozen: Object.freeze([
    Object.freeze({id:'snowflake', name:'눈꽃 무늬 함께 만들기', action:'ice',
      description:'서로 다른 눈꽃 가지가 모여 아름다운 결정을 만들었어!',
      memory:'손으로 빚은 여섯 갈래 눈꽃'}),
    Object.freeze({id:'crystal', name:'푸른 얼음 결정 구경하기', action:'ice',
      description:'투명한 푸른 얼음에서 빛이 반짝이며 퍼졌어.',
      memory:'아렌델의 푸른 얼음 조각'}),
    Object.freeze({id:'aurora', name:'오로라빛 얼음 고르기', action:'ice',
      description:'옅은 분홍빛과 보랏빛이 얼음 위에서 번갈아 반짝였어.',
      memory:'오로라빛 얼음 장식'}),
  ]),
});

// A fourth moment is available only after the player has met the same resident
// and shared at least two different activities with them. The original three
// choices stay available to everyone and remain unchanged for old saves.
export const FRIENDSHIP_ACTIVITIES = Object.freeze({
  wizard: Object.freeze({id:'friendship-magic',name:'우리만의 별빛 주문',action:'wand',minLevel:2,
    description:'친구와 지팡이를 나란히 들자 별빛이 퍼졌어. 둘만의 특별한 주문이야!',
    memory:'친구와 만든 별빛 마법'}),
  mario: Object.freeze({id:'friendship-star',name:'우정의 별 기념사진',action:'celebrate',minLevel:2,
    description:'친구와 빛나는 별 앞에서 함께 포즈를 취했어!',
    memory:'버섯 왕국에서 빛난 우정의 별'}),
  frozen: Object.freeze({id:'friendship-aurora',name:'우정의 오로라 눈꽃',action:'ice',minLevel:2,
    description:'둘이 손을 모으자 오로라빛 눈꽃이 천천히 피어났어.',
    memory:'아렌델의 우정 오로라'}),
});

export function companionChoices(world, level = 0) {
  const base=COMPANION_ACTIVITIES[world] ?? [];
  const bonus=FRIENDSHIP_ACTIVITIES[world];
  return bonus && level >= bonus.minLevel ? [...base,bonus] : base;
}

export function resolveCompanionChoice(world, id) {
  return [...(COMPANION_ACTIVITIES[world]??[]),FRIENDSHIP_ACTIVITIES[world]]
    .find(item => item?.id === id) ?? null;
}
