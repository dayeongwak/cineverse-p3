// Stage 12: original, interactive story scenes inspired by the five film settings.
// Each chapter refers to an EXISTING room and an EXISTING, playable activity.
// No dialogue from the original film scripts is reproduced.
export const FILM_STORIES = Object.freeze({
  wizard: {
    title: '마법학교의 첫 학기', color: '#d3aeff',
    chapters: [
      {
        id: 'ticket', area: 'kingsCross', title: '1장 · 특별한 승차권',
        goal: '킹스크로스에서 9와 ¾번 승강장을 찾아가기',
        lines: [
          ['내레이션', '사람들로 붐비는 킹스크로스. 낡은 트렁크를 든 네 앞에 평범하지 않은 승차권 한 장이 놓여 있다.'],
          ['해그리드', '여기서부터는 네가 직접 걸어가야 해. 새로운 길을 찾는 건 마법을 배우는 첫 단계니까.'],
          ['내레이션', '승강장 표지판을 따라가 보자. 기차가 출발하기 전에 학교에 도착해야 한다.'],
        ],
        choice: { key: 'wizard', options: [
          { id: 'brave', label: '용기를 내서 먼저 출발한다', reply: '손에 든 승차권을 꼭 쥐고 새로운 세계로 걸어간다.' },
          { id: 'friend', label: '주변 친구들을 살피며 함께 간다', reply: '낯선 출발도 함께라면 덜 두려울 것 같다.' },
        ] },
      },
      {
        id: 'train', area: 'platform', title: '2장 · 마법학교로 향하는 열차',
        goal: '호그와트의 대연회장에 도착하기',
        lines: [
          ['해리', '기차가 곧 출발해. 창밖 풍경을 놓치지 마!'],
          ['내레이션', '붉은 열차와 승강장의 여행 가방들. 이제 이야기는 성으로 향한다. 열차에 올라 여행을 이어가 보자.'],
        ],
      },
      {
        id: 'hall', area: 'great', title: '3장 · 촛불이 떠 있는 대연회장',
        goal: '맥고나걸 교수 또는 배정 모자에게 E로 말 걸어 기숙사 배정받기',
        lines: [
          ['맥고나걸 교수', '신입생의 선택은 앞으로 마주할 모험의 시작이란다. 자, 모자 앞에 서렴.'],
          ['내레이션', '길게 늘어선 식탁과 머리 위의 빛. 네가 속할 기숙사를 결정할 시간이다.'],
        ],
      },
      {
        id: 'house', area: 'great', require: 'house', title: '4장 · 나의 기숙사',
        goal: '교정에서 빗자루를 익힌 뒤 퀴디치 경기장에 가기',
        lines: [
          ['배정 모자', '너에게 어울리는 곳은 {house}! 선택한 용기와 생각을 잊지 말렴.'],
          ['헤르미온느', '기숙사 배정이 끝났으니 이제 학교를 둘러보자. 경기장에서는 직접 빗자루를 타 볼 수도 있대.'],
        ],
      },
      {
        id: 'pitch', area: 'pitch', title: '5장 · 하늘을 나는 경기',
        goal: '퀴디치 접수대에서 E로 경기 시작, 골대 가까이 F로 3골 넣기',
        lines: [
          ['해리', '빗자루를 타면 경기장이 전혀 다르게 보여. 우리가 함께 점수를 내 보자!'],
          ['내레이션', '세 개의 황금빛 골대가 공중에 떠 있다. 방향을 조절하고 적절한 거리에서 퀘이플을 던지자.'],
        ],
      },
      {
        id: 'victory', area: 'pitch', require: 'quidditch', title: '마지막 장 · 첫 번째 승리',
        goal: '이야기 완료 · 자유 탐험과 추가 마법 미션을 즐겨 보기',
        lines: [
          ['해리', '네가 해냈어! 앞으로도 함께 도전할 일이 많을 것 같아.'],
          ['내레이션', '{house}의 새 학생으로서 첫 모험을 마쳤다. {choiceEcho}이(가) 앞으로의 모험에도 빛이 될 것이다. 금지된 숲과 마법 교실에는 아직 새로운 이야기가 기다린다.'],
        ],
      },
    ],
  },
  spirit: {
    title: '목욕탕에서 길을 찾다', color: '#efb57c',
    chapters: [
      { id: 'tunnel', area: 'tunnel', title: '1장 · 붉은 터널 너머', goal: '음식 거리를 지나 붉은 다리로 가기',
        lines: [
          ['내레이션', '터널을 지나니 낯선 거리와 저녁 안개가 펼쳐진다. 어디선가 음식 냄새가 풍겨온다.'],
          ['치히로', '이곳을 무작정 돌아다니면 길을 잃기 쉬워. 먼저 목욕탕의 불빛을 찾아보자.'],
        ],
        choice: { key: 'spirit', options: [
          { id: 'help', label: '주변 사람을 돕고 길을 알아본다', reply: '작은 일부터 도우며 이 세계의 규칙을 배워 보기로 했다.' },
          { id: 'observe', label: '소리와 등불을 따라 조심히 움직인다', reply: '너무 서두르지 않고 낯선 세계를 관찰하기로 했다.' },
        ] },
      },
      { id: 'bridge', area: 'bridge', title: '2장 · 다리 위의 약속', goal: '목욕탕 지하 보일러실로 내려가기',
        lines: [
          ['하쿠', '붉은 다리를 건넜다면 이제 안으로 들어갈 차례야. 이곳의 생활에 익숙해져야 해.'],
          ['내레이션', '다리 위에는 붉은 등불이 흔들린다. 아래층 기계가 움직이는 소리가 들려온다.'],
        ],
      },
      { id: 'boiler', area: 'boiler', title: '3장 · 보일러실의 열기', goal: '2층 약탕으로 이동해 치히로와 수건 정리 미션을 완료하기',
        lines: [
          ['가마지', '큰 기계도 작은 일들이 모여 움직이는 거야. 맡은 일을 차근차근 해 보렴.'],
          ['내레이션', '수증기와 기어가 쉼 없이 움직인다. 목욕탕에서 맡을 첫 일을 찾아보자.'],
        ],
      },
      { id: 'chores', area: 'baths', require: 'chores', title: '4장 · 치히로와 함께 일한 날', goal: '물이 차오른 기차역을 찾아가기',
        lines: [
          ['치히로', '함께 수건을 정리하니 일이 훨씬 빨리 끝났어. 이제 멀리 있는 친구를 찾아가야 해.'],
          ['내레이션', '작은 도움들이 모여 문이 열린다. 이번에는 물 위를 달리는 열차로 향하자.'],
        ],
      },
      { id: 'station', area: 'station', title: '5장 · 물 위를 달리는 열차', goal: '제니바의 오두막까지 이동하기',
        lines: [
          ['내레이션', '조용한 역, 물 위로 이어지는 철길. 기차 창밖에는 작은 불빛이 천천히 멀어진다.'],
          ['하쿠', '서두르지 않아도 돼. 중요한 건 네가 어디로 가고 싶은지 기억하는 거야.'],
        ],
      },
      { id: 'cottage', area: 'cottage', title: '마지막 장 · 되찾은 마음', goal: '이야기 완료 · 목욕탕 등불 미션과 자유 탐험 계속하기',
        lines: [
          ['제니바', '여기까지 스스로 찾아왔구나. 네가 도운 일들은 사라지지 않는단다.'],
          ['내레이션', '오두막의 따뜻한 불빛 아래에서 낯선 세계의 여행이 하나의 기억으로 남는다. {choiceEcho}이(가) 오래도록 마음에 남을 것이다.'],
        ],
      },
    ],
  },
  emotion: {
    title: '흩어진 기억을 찾아서', color: '#e7a5ee',
    chapters: [
      { id: 'control', area: 'headquarters', title: '1장 · 감정 통제실의 이상 신호', goal: '장기 기억 저장소로 이동하기',
        lines: [
          ['기쁨이', '기억 구슬들이 제자리를 벗어나고 있어! 나랑 함께 정리해 줄래?'],
          ['내레이션', '커다란 조종판 위로 여러 색의 빛이 번진다. 중요한 기억들을 다시 연결해야 한다.'],
        ],
        choice: { key: 'emotion', options: [
          { id: 'joy', label: '즐거웠던 기억부터 살펴본다', reply: '따뜻한 노란빛 기억이 가장 먼저 눈에 들어온다.' },
          { id: 'sadness', label: '속상했던 기억도 소중히 살펴본다', reply: '슬픈 기억도 우리에게 의미가 있다는 생각이 든다.' },
        ] },
      },
      { id: 'archive', area: 'longterm', title: '2장 · 장기 기억 저장소', goal: '감정 통제실로 돌아가 기억 구슬 3개 이상 활성화하기',
        lines: [
          ['슬픔이', '모든 기억이 밝기만 한 건 아니야. 하지만 그 기억도 우리를 설명해 줘.'],
          ['내레이션', '빛나는 구슬들이 끝없는 선반을 따라 이어진다. 잃어버린 구슬의 흔적을 기억하자.'],
        ],
      },
      { id: 'memories', area: 'headquarters', require: 'memories3', title: '3장 · 기억의 색깔', goal: '상상의 나라로 이동해 새로운 단서를 찾아보기',
        lines: [
          ['기쁨이', '구슬들이 다시 빛나기 시작했어! 이제 상상의 나라에서 연결 고리를 찾아보자.'],
          ['내레이션', '다른 색의 감정이 만나자 통제실도 조금씩 안정된다.'],
        ],
      },
      { id: 'imagination', area: 'imagination', title: '4장 · 상상의 나라', goal: '감정 통제실로 돌아가 기쁨이와 기억 구슬 3개 정렬하기',
        lines: [
          ['내레이션', '불가능할 것 같던 풍경들이 눈앞에서 생겨나고 사라진다.'],
          ['기쁨이', '정답이 하나인 건 아니야. 지금까지 모은 기억을 가지고 함께 다시 해 보자!'],
        ],
      },
      { id: 'together', area: 'headquarters', require: 'emotionTogether', title: '마지막 장 · 모든 감정의 자리', goal: '이야기 완료 · 나머지 감정 구슬도 활성화해 보기',
        lines: [
          ['슬픔이', '힘들었던 순간을 잊지 않아도 괜찮아. 그 안에도 소중한 사람이 있으니까.'],
          ['기쁨이', '우리가 함께해서 기억을 되찾았어. 서로 다른 감정이 모여 하나의 이야기가 됐네! {choiceEcho}를 기억해 줘.'],
        ],
      },
    ],
  },
  mario: {
    title: '별빛을 되찾는 왕국', color: '#f4c866',
    chapters: [
      { id: 'square', area: 'mushroom', title: '1장 · 버섯 왕국의 부탁', goal: '피치 성 알현실로 가서 왕국의 상황 듣기',
        lines: [
          ['키노피오', '왕국의 별빛이 조금씩 약해지고 있어! 피치 공주님께 도움이 필요해.'],
          ['내레이션', '알록달록한 버섯 지붕 사이로 황금 코인이 반짝인다. 왕국의 모험이 시작된다.'],
        ],
        choice: { key: 'mario', options: [
          { id: 'jump', label: '점프 실력을 키워 문제를 해결한다', reply: '높은 발판도 포기하지 않고 오르기로 결심했다.' },
          { id: 'explore', label: '왕국 구석구석의 별 코인을 조사한다', reply: '작은 별빛 하나도 놓치지 않기로 했다.' },
        ] },
      },
      { id: 'peach', area: 'peachCastle', title: '2장 · 피치 공주의 의뢰', goal: '정글 왕국으로 이동하기',
        lines: [
          ['피치', '별 코인이 흩어져 있어요. 마리오와 함께 왕국의 길을 살펴봐 주세요.'],
          ['마리오', '좋아! 먼저 점프 연습부터 해 보자. 높이 올라가면 새로운 길이 보여.'],
        ],
      },
      { id: 'jungle', area: 'jungle', title: '3장 · 정글의 발판 도전', goal: '마리오 점프 코스에서 발판 끝까지 완주하기',
        lines: [
          ['마리오', '서두르지 말고 착지할 지점을 먼저 봐. 그다음 힘껏 뛰어!'],
          ['내레이션', '정글 위로 높이가 다른 발판이 이어진다. 직접 달리고 뛰어서 끝까지 통과해야 한다.'],
        ],
      },
      { id: 'jump', area: 'jungle', require: 'jump', title: '4장 · 새로운 길', goal: '레인보우 로드로 이동해 카트 경기에 참가하기',
        lines: [
          ['마리오', '완벽한 점프였어! 다음은 하늘 위 무지개 도로야. 카트를 타고 건너가자.'],
          ['내레이션', '발판 끝에서 멀리 반짝이는 도로가 보인다. 더 빠른 모험이 기다린다.'],
        ],
      },
      { id: 'rainbow', area: 'rainbow', title: '5장 · 무지개 도로의 속도', goal: '키노피오의 레인보우 로드 카트 경기 한 바퀴 완주하기',
        lines: [
          ['키노피오', '출발 신호를 잘 보고 코너에서는 속도를 줄여! 이 코스를 통과하면 요새로 갈 길이 열릴 거야.'],
          ['내레이션', '하늘 아래 길게 펼쳐진 레인보우 로드. 운전 실력을 보여줄 시간이다.'],
        ],
      },
      { id: 'kart', area: 'rainbow', require: 'kart', title: '6장 · 마지막 목적지', goal: '쿠파 요새가 있는 다크 랜드로 이동하기',
        lines: [
          ['피치', '정말 잘했어요! 남은 건 어두운 요새에서 별빛의 흔적을 찾는 일이에요.'],
          ['마리오', '준비됐지? 이제 마지막 장소로 가자!'],
        ],
      },
      { id: 'fortress', area: 'darklands', title: '7장 · 쿠파 요새의 그림자', goal: '왕국의 별 코인 4개를 모으고 피치 성으로 돌아가기',
        lines: [
          ['내레이션', '거대한 성벽 아래로 뜨거운 빛이 흐른다. 흩어진 별 코인을 모으면 왕국의 불빛을 지킬 수 있다.'],
          ['마리오', '우리가 돌아갈 때까지 왕국의 친구들이 기다리고 있어. 끝까지 해 보자!'],
        ],
      },
      { id: 'stars', area: 'peachCastle', require: 'coins4', title: '마지막 장 · 돌아온 별빛', goal: '이야기 완료 · 카트 기록과 별 코인 보상 확인하기',
        lines: [
          ['피치', '왕국에 별빛이 돌아왔어요! 함께 뛰고 달린 시간이 있었기에 가능한 일이었어요.'],
          ['내레이션', '피치 성 위로 따뜻한 빛이 퍼진다. 모험은 끝났지만 버섯 왕국의 길은 여전히 열려 있다. {choiceEcho}이(가) 다음 여정의 힘이 될 것이다.'],
        ],
      },
    ],
  },
  frozen: {
    title: '아렌델의 눈꽃 약속', color: '#a6eaff',
    chapters: [
      { id: 'market', area: 'market', title: '1장 · 달라진 아렌델의 바람', goal: '아렌델 성 연회장에 가서 축제 준비 살펴보기',
        lines: [
          ['안나', '오늘은 성에 손님이 많아. 그런데 바람이 점점 차가워지고 있어. 같이 안을 살펴볼래?'],
          ['내레이션', '항구에서 시작된 찬 바람이 지붕을 넘어 성으로 향한다. 시장은 여전히 분주하다.'],
        ],
        choice: { key: 'frozen', options: [
          { id: 'sisters', label: '안나와 엘사가 함께할 방법을 찾는다', reply: '두 자매가 힘을 합칠 수 있도록 돕기로 했다.' },
          { id: 'people', label: '마을 사람들이 안전한지 먼저 살핀다', reply: '모두가 따뜻하게 지낼 수 있는 길을 찾아보기로 했다.' },
        ] },
      },
      { id: 'ballroom', area: 'ballroom', title: '2장 · 차가운 연회장', goal: '눈 덮인 숲을 지나 북쪽 산으로 향하기',
        lines: [
          ['안나', '언니가 혼자 떠났어. 겁이 났던 걸지도 몰라. 나와 함께 찾아가 줄래?'],
          ['내레이션', '반짝이던 연회장의 유리창에 서리가 내린다. 성 밖의 숲을 지나야 한다.'],
        ],
      },
      { id: 'forest', area: 'forest', title: '3장 · 눈 덮인 숲', goal: '산을 넘어 얼음 궁전 눈꽃 홀에 도착하기',
        lines: [
          ['크리스토프', '산길은 미끄러워. 발밑을 잘 보고 따라와.'],
          ['올라프', '눈길을 걷다 보면 뜻밖의 친구도 만날 수 있겠지!'],
        ],
      },
      { id: 'iceHall', area: 'iceHall', title: '4장 · 얼음 궁전의 문', goal: '엘사에게 대화하거나 눈꽃 장치를 E로 사용해 3개 완성하기',
        lines: [
          ['엘사', '내 힘이 누군가에게 상처가 될까 봐 걱정돼. 이 얼음 결정들을 함께 안정시켜 줄 수 있을까?'],
          ['내레이션', '천장의 얼음 결정이 빛난다. 세 개의 눈꽃을 차례대로 완성하면 마법의 균형을 되찾을 수 있다.'],
        ],
      },
      { id: 'ice', area: 'iceHall', require: 'ice', title: '5장 · 혼자가 아닌 마법', goal: '아렌델 성 중앙 현관으로 돌아가기',
        lines: [
          ['엘사', '함께하니 훨씬 따뜻한 마법이 되었어. 이제 돌아갈 용기가 생겼어.'],
          ['안나', '우리도 기다리고 있었어. 아렌델로 돌아가자!'],
        ],
      },
      { id: 'home', area: 'foyer', title: '마지막 장 · 다시 열린 성문', goal: '이야기 완료 · 아렌델과 얼음 궁전 자유 탐험하기',
        lines: [
          ['안나', '함께 돌아와 줘서 고마워! 이제 축제를 준비할 수 있겠어.'],
          ['내레이션', '성 안에 따뜻한 빛이 돌아온다. 차가운 마법도 서로를 믿는 마음 속에서 새로운 아름다움이 된다. {choiceEcho}은(는) 아렌델의 소중한 추억이 되었다.'],
        ],
      },
    ],
  },
});

export function storyChapterIndex(world, state) {
  const max = FILM_STORIES[world]?.chapters.length ?? 0;
  const raw = state?.storyChapters?.[world] ?? 0;
  return Number.isInteger(raw) ? Math.max(0, Math.min(raw, max)) : 0;
}

export function storyRequirementMet(require, state) {
  switch (require) {
    case undefined: return true;
    case 'house': return !!state.hogwartsHouse;
    case 'quidditch': return (state.quidditchWins ?? 0) > 0;
    case 'chores': return state.spiritChores === true;
    case 'memories3': return (state.memories?.length ?? 0) >= 3;
    case 'emotionTogether': return state.emotionTogether === true;
    case 'jump': return (state.marioJumpWins ?? 0) > 0;
    case 'kart': return (state.heroKartWins ?? 0) > 0;
    case 'coins4': return (state.marioCoins?.length ?? 0) >= 4;
    case 'ice': return state.frozenTogether === true;
    default: return false;
  }
}

export function nextStoryChapter(world, area, state) {
  const story = FILM_STORIES[world];
  if (!story) return null;
  const index = storyChapterIndex(world, state);
  const chapter = story.chapters[index];
  return chapter && chapter.area === area && storyRequirementMet(chapter.require, state)
    ? { chapter, index, story } : null;
}

export function storyStatus(world, state) {
  const story = FILM_STORIES[world];
  if (!story) return null;
  const step = storyChapterIndex(world, state);
  return {
    title: story.title, color: story.color, step,
    total: story.chapters.length,
    complete: step === story.chapters.length,
    current: story.chapters[step] ?? null,
    last: story.chapters[Math.max(0, step - 1)],
  };
}
