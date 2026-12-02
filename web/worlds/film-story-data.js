// original, interactive story scenes for the three active film settings.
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
          ['내레이션', '역무원은 9와 ¾번을 모른다고 한다. 몰리 위즐리와 가족들이 9번과 10번 사이 벽으로 향하는 걸 따라가 보자.'],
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
  mario: {
    title: '버섯 왕국과 쿠파의 위협', color: '#f4c866',
    chapters: [
      { id: 'square', area: 'mushroom', title: '1장 · 쿠파의 위협',
        goal: '피치 성 알현실에 가서 공주의 계획 듣기',
        lines: [['키노피오','쿠파가 버섯 왕국을 위협하고 있어. 피치 공주를 만나자!'], ['내레이션','마리오와 친구들이 힘을 모을 길을 찾는다.']],
        choice: { key: 'mario', options: [
          { id: 'training', label: '피치의 훈련장을 알아본다', reply: '장비를 확인하고 준비했다.' },
          { id: 'team', label: '피치 공주에게 먼저 간다', reply: '연합할 친구를 먼저 찾기로 했다.' },
        ] },
      },
      { id: 'peach', area: 'peachCastle', title: '2장 · 피치의 계획',
        goal: '정글 왕국 동키콩 경기장으로 가기',
        lines: [['피치','정글 왕국의 지원을 받으려면 동키콩에게 승리해야 해요.'], ['내레이션','피치 공주는 정글 왕국의 동맹을 구하기 위해 출발한다.']],
      },
      { id: 'training', area: 'peachTraining', title: '3장 · 피치의 훈련장',
        goal: '정글 왕국에서 동키콩 만나기',
        lines: [['피치','연습은 끝났어요. 이제 정글 왕국으로 떠나요.'], ['내레이션','장애물과 힘겨운 연습을 마치고 다음 목적지를 확인한다.']],
      },
      { id: 'jungle', area: 'jungle', title: '4장 · 동키콩과의 3D 결투',
        goal: '동키콩에게 승리해 정글 왕국 동맹을 맺기',
        lines: [['동키콩','나와 직접 승부해 봐!'], ['내레이션','슈퍼 벨과 아이템을 활용해 실제 경기장에서 싸우게 된다.']],
      },
      { id: 'ally', area: 'jungle', require: 'kongAlly', title: '5장 · 라이벌에서 동료로',
        goal: '동키콩과 레인보우 로드로 출발하기',
        lines: [['마리오','동키콩이 이제 우리 편이야. 함께 쿠파를 막자!'], ['내레이션','처음에는 라이벌이었지만 이제 함께 레인보우 로드를 향한다.']],
      },
      { id: 'rainbow', area: 'rainbow', title: '6장 · 레인보우 로드의 습격',
        goal: '카트를 타고 쿠파 군단의 공격을 피하기',
        lines: [['키노피오','쿠파 군단이 길을 막았어. 떨어지지 말고 전진해!'], ['내레이션','위험한 레인보우 로드의 추격전을 뚫고 나아가자.']],
      },
      { id: 'fortress', area: 'darklands', title: '7장 · 쿠파 성의 그림자',
        goal: '쿠파의 위협을 확인하고 왕국으로 돌아가기',
        lines: [['마리오','정글 왕국과 힘을 합치면 버틸 수 있어.'], ['내레이션','쿠파의 위협에 맞설 친구들과 다시 모인다.']],
      },
      { id: 'return', area: 'peachCastle', title: '마지막 장 · 다시 만난 동료들',
        goal: '이야기 완료 · 영화관이나 다른 장소를 자유롭게 탐험하기',
        lines: [['피치','마리오, 동키콩, 친구들과 힘을 합쳐 줘서 고마워요.'], ['내레이션','모두가 동맹이 되어 새로운 전투에 대비한다.']],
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
    case 'memories3': return (state.memories?.length ?? 0) >= 3;
    case 'kongAlly': return state.marioKongAlly === true;
    case 'kart': return (state.heroKartWins ?? 0) > 0;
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
