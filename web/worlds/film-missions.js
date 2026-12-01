/**
 * The active three-film experience exposes only story-linked challenges.
 * Older optional click-to-complete quests (runes, collectible coins, generic
 * errands and three-step finale orbs) remain in saved data for compatibility,
 * but are never instantiated or presented as new film missions.
 */
export {
  learnedLevitation,
  allLanternsLit,
  selectedEmotion,
} from './film-missions-core.js';

import { guidedStep } from './guided-story-data.js';

// Kept for the room factory's stable public API. Movie-specific interactive
// scenes are installed by the story, NPC adventures and Frozen cinematic arc.
export function installFilmMissions(_room, _world, _context) {}

const done = (state, world, chapter) => guidedStep(state,world) > chapter;

export function missionStatus(world, state={}) {
  switch(world) {
    case 'wizard': return {
      name: '해리 포터 · 영화 속 장면',
      rows: [
        {name:'9와 ¾번 승강장을 찾아 호그와트로',done:done(state,'wizard',0)},
        {name:'대연회장에서 기숙사 배정',done:!!state.hogwartsHouse},
        {name:'퀴디치 경기장에서 실제 빗자루 경기',done:(state.quidditchWins??0)>0},
        {name:'지팡이 수업에서 주문 시전',done:done(state,'wizard',5)},
      ],
      note:'영화 장면을 따라 이동해. 배정 모자·퀴디치·지팡이는 직접 체험할 수 있어.',
    };
    case 'mario': return {
      name:'슈퍼 마리오 · 영화 속 대결',
      rows:[
        {name:'피치 공주에게 쿠파에 맞설 계획 듣기',done:done(state,'mario',1)},
        {name:'동키콩을 3D 결투로 이겨 동맹 맺기',done:state.marioKongAlly===true},
        {name:'레인보우 로드에서 쿠파 군단의 습격 돌파',done:done(state,'mario',3)},
        {name:'쿠파 요새까지 도착하기',done:done(state,'mario',4)},
      ],
      note:'동키콩과 직접 승부한 뒤 레인보우 로드의 쿠파 군단을 피해서 달려 봐.',
    };
    case 'frozen': return {
      name:'겨울왕국 · 두 자매의 이야기',
      rows:[
        {name:'아렌델 대관식과 자매의 갈등',done:done(state,'frozen',0)},
        {name:'북쪽 산에서 엘사의 얼음 마법 보기',done:done(state,'frozen',2)},
        {name:'엘사가 얼음궁전을 세우는 장면',done:done(state,'frozen',3)},
        {name:'올라프를 만나 얼음궁전으로 가기',done:done(state,'frozen',4)},
      ],
      note:'안나와 엘사의 이야기, 북쪽 산에서 자라나는 얼음궁전을 따라가 봐.',
    };
    default: return null;
  }
}
