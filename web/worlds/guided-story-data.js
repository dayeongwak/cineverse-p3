/**
 * Original, playable story route through each film world.
 * A chapter advances ONLY after an interaction with the named NPC.
 * Scenes summarize iconic settings; no film scripts or soundtrack are reused.
 * All area ids exist in the installed layouts.
 */
export const GUIDED_STORIES = Object.freeze({
  wizard: {
    name: '마법학교 · 첫 번째 모험', hue: '#cba6ff',
    chapters: [
      { id:'ticket', area:'kingsCross', actor:'story-wizard-staff', title:'9와 ¾번 승강장의 비밀',
        hint:'역무원은 비밀 승강장을 모른다. 몰리 위즐리에게 물어보고 9번과 10번 사이 벽으로 가 보자.',
        lines:[['나','9와 ¾번 승강장이 어디에 있나요?'],
          ['역무원','9와 ¾번이요? 9번과 10번 승강장은 있지만 그런 번호는 없습니다. 장난하시는 건가요?'],
          ['나','분명히 표에는 9와 ¾번이라고 쓰여 있는데…'],
          ['몰리 위즐리','호그와트에 처음 가니? 9번과 10번 사이 벽을 향해 망설이지 말고 걸어가면 된단다.']],
        choice:[['몰리의 설명대로 벽을 향해 간다','brave','9번과 10번 사이의 비밀 통로로 향했어.'],
          ['위즐리 가족이 통과하는 걸 살펴본다','ask','위즐리 가족이 지나간 방향을 기억했어.']],
        next:'9와 ¾번 승강장', nextArea:'platform' },
      { id:'train', area:'platform', actor:'harry-platform', title:'붉은 급행열차',
        hint:'해리와 대화한 뒤 호그와트 급행열차를 타고 이동하자.',
        lines:[['해리','호그와트행 열차에 올라타자. 론과 헤르미온느도 기차에서 만나게 될 거야.'],['나','9와 ¾번 승강장에서 출발하는 빨간 열차를 타고 학교로 가 볼게.']],
         next:'호그스미드역', nextArea:'station' },
      { id:'lake', area:'station', actor:'hagrid', title:'해그리드와 검은 호수',
        hint:'해그리드에게 물어보고 선착장과 호수를 지나 학교로 가자.',
        lines:[['해그리드','신입생은 이쪽으로! 검은 호수에서 보트를 타면 성이 보일 거다.'],['나','밤하늘 아래 성이 점점 가까워지는구나.']],
        next:'대연회장 (선착장과 호수 경유)', nextArea:'great' },
      { id:'hat', area:'great', actor:'mcgonagall', title:'기숙사 배정과 첫 주문',
        hint:'맥고나걸 교수와 대화한 뒤 실제 배정 모자에서 기숙사를 정하자.',
        lines:[['맥고나걸 교수','대연회장으로 오세요. 신입생의 기숙사 배정이 곧 시작됩니다.'],['나','기숙사를 정하고 지팡이 수업도 들어 볼게요.']],
         next:'퀴디치 경기장', nextArea:'pitch' },
      { id:'flight', area:'pitch', actor:'story-wizard-coach', title:'하늘을 나는 첫 경기',
        hint:'비행 코치와 대화하고 해리에게 E로 신청해 실제 3D 퀴디치 경기를 해 보자.',
        lines:[['비행 코치','교정에서 빗자루를 익히면 퀴디치 경기장에서 해리와 공을 던질 수 있어.'],['나','단순 타이밍 대신 직접 비행하고 골대에 퀘이플을 넣어 볼게!']],
        
        game:{type:'quidditch',title:'해리와 함께하는 3D 퀴디치 경기'},
        next:'마법 주문 교실', nextArea:'charms' },
      { id:'wand', area:'charms', actor:'flitwick', title:'해리와 함께 배우는 첫 지팡이 주문',
        hint:'플리트윅 교수 머리 위의 ! 표시를 찾아 시연을 보고 지팡이 마법을 연습하자.',
        lines:[['플리트윅 교수','오늘은 지팡이 끝에 빛을 모으고, 깃털을 띄우고, 보호막을 만들어 보겠습니다.'],
          ['해리','교수님의 동작을 먼저 보고 따라 해 봐. 지팡이는 손목을 가볍게 움직이는 게 중요하대!'],
          ['나','지팡이에서 직접 마법이 나오는 걸 볼 수 있겠구나.']],
        game:{type:'wand',title:'호그와트 지팡이 주문 수업',questions:[
          ['어두운 곳을 비추려면?', ['루모스 · 빛 밝히기','레비오사 · 물체 띄우기','프로테고 · 방어하기'],0,'lumos'],
          ['깃털을 공중으로 띄우려면?', ['프로테고 · 보호막','윙가르디움 레비오사 · 부유','루모스 · 빛'],1,'leviosa'],
          ['마법 공격을 막는 방패가 필요하다면?', ['루모스 · 조명','윙가르디움 레비오사 · 부유','프로테고 · 보호막'],2,'protego'],
        ]},next:'호그와트 자유 탐험' },
    ],
  },
  spirit: {
    name: '센과 치히로 · 돌아가는 길', hue:'#ffca91',
    chapters: [
      {id:'tunnel',area:'tunnel',actor:'story-spirit-chihiro',title:'붉은 터널과 낯선 거리',
        hint:'터널 앞 치히로에게 말을 걸어 목욕탕으로 향하자.',
        lines:[['치히로','이 터널을 지나니까 세상이 완전히 바뀌었어. 함께 돌아갈 방법을 찾아보자.'],['나','멀리 보이는 붉은 다리가 가장 눈에 띄어.']],choice:[['치히로와 함께 걷는다','together','혼자가 아닌 여행이 시작됐어.'],['등불을 먼저 살핀다','careful','낯선 길을 찬찬히 살폈어.']],next:'붉은 다리 (음식 거리 경유)',nextArea:'bridge'},
      {id:'bridge',area:'bridge',actor:'haku',title:'다리를 건너는 약속',
        hint:'하쿠와 대화해 목욕탕의 규칙을 배우자.',
        lines:[['하쿠','여기는 낯선 손님을 눈여겨봐. 숨을 고르고 사람들 사이를 지나가.'],['나','침착하게 움직이면 들키지 않고 갈 수 있겠지.']],
        game:{type:'timing',title:'다리 건너기 · 숨 고르기',target:.50,tolerance:.28,rounds:2},next:'지하 보일러실 (뒷길 경유)',nextArea:'boiler'},
      {id:'boiler',area:'boiler',actor:'kamaji',title:'가마 할아범의 일손',
        hint:'가마 할아범에게 말을 걸어 약탕 일을 돕자.',
        lines:[['가마 할아범','마법의 온천도 일하는 손이 있어야 유지되지. 석탄과 약초를 제대로 골라 보렴.']],
        game:{type:'choice',title:'보일러실 작업',questions:[
          ['불을 지필 때 필요한 것은?', ['석탄','얼음','종이비행기'],0],
          ['약탕에 넣을 재료는?', ['약초','유리 조각','모래'],0],
          ['뜨거운 물 근처에서는?', ['천천히 조심하기','뛰어다니기','장난치기'],0],
        ]},next:'2층 약탕',nextArea:'baths'},
      {id:'baths',area:'baths',actor:'chihiro',title:'목욕탕에서 찾은 용기',
        hint:'치히로와 대화해 손님을 돕는 작은 일을 해보자.',
        lines:[['치히로','처음에는 무서웠지만, 작은 일을 하나씩 해보니 조금씩 익숙해졌어.'],['나','이제 물 위를 달리는 열차를 찾아 떠나자.']],
        game:{type:'choice',title:'목욕탕 정리',questions:[
          ['젖은 수건은?', ['말리기','바닥에 방치','창문 밖으로'],0],
          ['손님에게 먼저 건넬 것은?', ['깨끗한 수건','먼지','빈 상자'],0],
          ['일을 마친 뒤에는?', ['정리하고 확인','바로 도망','아무것도 안 함'],0],
        ]},next:'물이 차오른 기차역',nextArea:'station'},
      {id:'train',area:'station',actor:'conductor',title:'물 위를 달리는 열차',
        hint:'역 안내원과 이야기하고 늪 정류장을 지나 오두막으로 가자.',
        lines:[['안내원','다음 열차는 물 위로 천천히 달립니다. 목적지를 잊지 마세요.'],['나','창밖의 불빛을 따라 오두막까지 가 볼게요.']],next:'제니바의 오두막 (늪 정류장 경유)',nextArea:'cottage'},
      {id:'home',area:'cottage',actor:'story-spirit-zeniba',title:'돌아가는 길을 기억하기',
        hint:'제니바와 대화해 마지막 단서를 얻자.',
        lines:[['제니바','다른 사람을 도우며 이곳까지 왔구나. 이제 스스로 돌아갈 길을 선택할 수 있단다.'],['나','이곳에서 배운 용기를 가지고 돌아갈게요.']],next:'자유 탐험'},
    ],
  },
  emotion: {
    name:'인사이드 아웃 · 기억 구조 작전',hue:'#edafff',
    chapters:[
      {id:'control',area:'headquarters',actor:'joy',title:'감정 통제실의 비상 신호',
        hint:'기쁨이와 대화해 감정 조종판을 안정시키자.',
        lines:[['기쁨이','기억 구슬이 제멋대로 움직이고 있어! 조종판의 색을 바로잡아 줄래?'],['나','여러 감정이 함께 있어야 통제실이 움직이겠구나.']],
        game:{type:'choice',title:'감정 신호 연결',questions:[
          ['기쁜 기억의 빛은?', ['노란빛','잿빛','검은빛'],0],
          ['속상한 친구에게 필요한 것은?', ['이야기 들어주기','무시하기','혼내기'],0],
          ['두 감정이 다를 때?', ['함께 해결하기','한쪽 지우기','도망가기'],0],
        ]},choice:[['기쁨이의 의견 듣기','joy','밝은 기억부터 살펴보기로 했어.'],['슬픔이의 의견 듣기','sad','슬픈 감정의 역할부터 알아보기로 했어.']],next:'장기 기억 저장소',nextArea:'longterm'},
      {id:'memory',area:'longterm',actor:'memoryworker',title:'장기 기억 저장소',
        hint:'기억 정리 직원과 이야기하고 구슬을 분류하자.',
        lines:[['기억 정리 직원','수많은 기억 중 소중한 조각을 분류해야 해. 색보다 기억의 의미를 생각해 봐.']],
        game:{type:'choice',title:'기억 구슬 분류',questions:[
          ['슬픈 기억이 알려주는 것은?', ['도움이 필요하다는 마음','기억이 무가치함','무조건 잊어야 함'],0],
          ['친구와의 따뜻한 추억은?', ['함께 보관','버리기','숨기기'],0],
          ['기억을 되찾는 데 중요한 것은?', ['연결과 이해','빨리 지우기','색만 보기'],0],
        ]},next:'상상의 나라',nextArea:'imagination'},
      {id:'imagine',area:'imagination',actor:'story-emotion-guide',title:'상상력의 길',
        hint:'상상의 나라에서 슬픔이에게 새로운 단서를 듣자.',
        lines:[['슬픔이','상상력은 새로운 길을 만들어 주지만, 그 길에도 마음이 필요해.'],['나','이곳의 신기한 풍경을 꿈 제작소로 가져가자.']],next:'꿈 제작소',nextArea:'dream'},
      {id:'dream',area:'dream',actor:'dreamcrew',title:'꿈 제작소의 조명',
        hint:'꿈 제작소 직원과 대화해 촬영 타이밍을 맞추자.',
        lines:[['꿈 제작소 직원','장면이 완성되려면 조명과 감정이 딱 맞아야 해!']],
        game:{type:'timing',title:'꿈 장면 촬영',target:.55,tolerance:.26,rounds:3},next:'감정 통제실',nextArea:'headquarters'},
      {id:'together',area:'headquarters',actor:'sadness',title:'서로 다른 감정이 모여',
        hint:'슬픔이와 이야기하며 서로의 역할을 이해하자.',
        lines:[['슬픔이','슬픈 감정도 마음을 지키는 역할을 한다는 걸 알게 되었어.'],['기쁨이','네 덕분에 우리 모두가 있어야 한다는 걸 기억했어!']],next:'자유 탐험'},
    ],
  },
  mario: {
    name:'슈퍼 마리오 · 쿠파에 맞선 연합',hue:'#ffe187',
    chapters:[
      {id:'mushroom',area:'mushroom',actor:'toad',title:'쿠파의 침공을 막기 위해',
        hint:'키노피오에게 쿠파의 위협을 듣고 피치 공주를 만나자.',
        lines:[['키노피오','쿠파가 버섯 왕국을 노리고 있어! 피치 공주님이 정글 왕국의 도움을 구하려고 해.'],['나','피치 성으로 가서 어떻게 쿠파를 막을 수 있는지 알아볼게.']],choice:[['피치의 훈련장도 살펴보자','training','먼저 왕국과 훈련장을 살펴보기로 했어.'],['피치 공주에게 곧장 가자','team','정글 왕국과 연합할 계획을 먼저 듣기로 했어.']],next:'피치 성 알현실',nextArea:'peachCastle'},
      {id:'peach',area:'peachCastle',actor:'peach',title:'피치 공주의 의뢰',
        hint:'피치 공주와 대화해 출발 준비를 하자.',
        lines:[['피치','쿠파를 막으려면 정글 왕국의 도움이 필요해요. 크랭키콩은 동키콩을 경기장에서 이겨야 동맹을 맺겠다고 했어요.'],
          ['나','그럼 정글 경기장에 가서 동키콩과 직접 승부할게요.']],next:'정글 왕국',nextArea:'jungle'},
      {id:'jungle',area:'jungle',actor:'dk',title:'동키콩과의 결투 · 라이벌에서 동료로',
        hint:'동키콩에게 도전! 실제 3D 경기장에서 공격을 피하고 ?블록 아이템을 활용해 승리해야 동맹이 돼.',
        lines:[['동키콩','크랭키콩의 조건을 들었지? 나를 쓰러뜨리기 전에는 정글 왕국의 도움을 받을 수 없어!'],
          ['나','마리오처럼 끝까지 포기하지 않을 거야. ?블록에서 아이템을 얻고 직접 싸우겠어!'],
          ['동키콩','주먹과 나무통을 피해 봐! 이 경기장에서 이기면 너희와 함께 쿠파에 맞서겠어.']],
        game:{type:'kongDuel',title:'콩 경기장 · 동키콩 3D 보스전'},next:'레인보우 로드',nextArea:'rainbow'},
      {id:'rainbow',area:'rainbow',actor:'pitToad',title:'레인보우 로드의 질주',
        hint:'! 표시된 카트 정비 키노피오와 대화해 영화 속 레인보우 로드의 레이스에 참가하자.',
        lines:[['카트 정비 키노피오','마리오, 피치 공주, 키노피오, 동키콩이 출발 준비 중이야! 쿠파 장군도 뒤따라온다고 해!'],
          ['카트 정비 키노피오','하늘다리와 급커브가 많아. 좌우로 떨어지면 바로 실패야. 쿠파 군단의 공격을 피해서 끝까지 완주해야 해!']],
        game:{type:'race',title:'레인보우 로드 · 쿠파 군단의 습격',podium:6},next:'쿠파 요새',nextArea:'darklands'},
      {id:'bowser',area:'darklands',actor:'bowser',title:'쿠파의 위협에 맞서기',
        hint:'쿠파의 요새에서 그가 꾸민 계획을 알아보고 피치 성으로 돌아가자.',
        lines:[['쿠파','마리오와 동키콩이 손을 잡았다고? 내 군단이 그렇게 쉽게 물러설 줄 아나!'],['나','피치와 동키콩과 힘을 합쳐 버섯 왕국을 지키겠어!']],
        next:'피치 성 알현실',nextArea:'peachCastle'},
      {id:'return',area:'peachCastle',actor:'peach',title:'버섯 왕국의 동료들',
        hint:'피치 공주에게 모험 결과를 알려 주자.',
        lines:[['피치','쿠파의 위협 앞에서도 포기하지 않았군요. 마리오, 키노피오, 동키콩과 함께해 줘서 고마워요.'],['나','함께 싸운 친구들과 버섯 왕국을 더 둘러보고 싶어.']],next:'자유 탐험'},
    ],
  },
  frozen: {
    name:'겨울왕국 · 두 자매의 약속',hue:'#a7ecff',
    chapters:[
      {id:'ballroom',area:'ballroom',actor:'anna',title:'대관식 날의 갈등',
        hint:'안나와 대화해 한스와 엘사의 갈등 장면을 시작하자.',
        frozen:'ballroom',next:'북쪽 산과 얼음궁전',nextArea:'mountain'},
      {id:'mountain',area:'mountain',actor:'elsa',title:'엘사를 찾아서',
        hint:'북쪽 산에서 엘사와 대화해 마음을 듣자.',frozen:'mountain',next:'북쪽 산',nextArea:'mountain'},
      {id:'glove',area:'mountain',actor:'elsa',title:'하늘로 날아간 장갑',
        hint:'엘사와 대화해 장갑을 던지고 첫 마법을 시작하자.',frozen:'glove',next:'북쪽 산',nextArea:'mountain'},
      {id:'castle',area:'mountain',actor:'elsa',title:'얼음 계단과 궁전의 탄생',
        hint:'엘사에게 마법을 부탁하고 성이 자라는 과정을 지켜보자.',frozen:'magic',next:'눈 덮인 숲',nextArea:'forest'},
      {id:'forest',area:'forest',actor:'olaf',title:'눈길에서 만난 올라프',
        hint:'올라프를 만나 안나의 여정을 듣고 엘사의 얼음궁전으로 가자.',
        lines:[['올라프','안나와 크리스토프가 엘사를 찾아가고 있어! 눈 덮인 산을 따라가면 얼음궁전이 나올 거야.'],['나','올라프에게 길을 듣고 엘사와 안나를 만나러 가 볼게.']],
        next:'얼음궁전 눈꽃 홀',nextArea:'iceHall'},
      {id:'hall',area:'iceHall',actor:'elsa-icehall',title:'다시 열린 얼음 궁전의 문',
        hint:'완성된 궁전에서 엘사와 대화해 마음을 나누자.',
        lines:[['엘사','이곳은 혼자 숨기 위해 만든 성이었지만, 이제는 누군가와 함께할 수 있을 것 같아.'],['나','안나도 이 아름다운 곳을 보면 기뻐할 거야.']],next:'자유 탐험'},
    ],
  },
});

export function guidedStep(state, world) {
  const count = GUIDED_STORIES[world]?.chapters.length ?? 0;
  const raw = state?.guidedStory?.[world] ?? 0;
  return Number.isSafeInteger(raw) ? Math.min(Math.max(raw, 0), count) : 0;
}

export function guidedCurrent(state, world) {
  const story = GUIDED_STORIES[world];
  if (!story) return null;
  const index = guidedStep(state, world);
  return { story, index, chapter: story.chapters[index] ?? null, complete:index === story.chapters.length };
}

export const FROZEN_MILESTONES = Object.freeze({ballroom:['mountain','glove','magic','complete'],mountain:['glove','magic','complete'],glove:['magic','complete'],magic:['complete']});
export function frozenMilestoneDone(chapterId, frozenStep) {
  return (FROZEN_MILESTONES[chapterId] ?? []).includes(frozenStep);
}
