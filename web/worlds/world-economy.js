
import { ITEMS } from './item-models.js';

// 다섯 영화 공통 진행도.
// 이미 지급한 보상 ID는 다시 지급하지 않는다.
export const SHOP = Object.freeze({
    canvas: {
        name: '기본 캔버스 가방',
        price: 0,
        kind: 'bag',
    },
    leather: {
        name: '빈티지 가죽 가방',
        price: 90,
        kind: 'bag',
    },
    star: {
        name: '별빛 탐험 가방',
        price: 220,
        kind: 'bag',
    },
    crystal: {
        name: '크리스털 왕실 가방',
        price: 450,
        kind: 'bag',
    },
    broom: { name: '마법 빗자루 이용권', price: 350, kind: 'gear',
      description: '실외에서 B를 눌러 탑승하는 실제 이동 장비' },
    petUpgrade: { name: '펫 공통 탐색 업그레이드', price: 90, kind: 'upgrade',
      description: '펫 종류와 상관없이 탐색 거리·추적 속도·발견 보상이 증가' },
    explorerCompass: { name: '탐험 나침반', price: 155, kind: 'gear',
      description: '장착 시 펫의 탐지 거리가 35% 증가' },
    luckyCharm: { name: '행운의 영화 배지', price: 240, kind: 'gear',
      description: '장착 시 새 장소와 첫 발견 코인 보상이 40% 증가' },
    petLantern: { name: '반딧불 랜턴', price: 195, kind: 'gear',
      description: '장착 시 펫 주변에 부드러운 실시간 조명' },
    petTreat: { name: '펫 응원 간식', price: 35, kind: 'consumable',
      description: '사용 시 다음 탐색 3회 동안 탐지 거리 60% 증가' },
    treasureLens: { name: '비밀 탐색 렌즈', price: 180, kind: 'gear',
      description: '장착 후 Y로 3D 숨은 유물 발견 · N 펫 탐색 시 희귀 발견 확률 증가' },
    coinMagnet: { name: '코인 자석', price: 175, kind: 'gear',
      description: '마리오 코인 체험에서 코인 획득 범위를 확대' },
    craftKit: { name: '디오라마 제작 도구', price: 210, kind: 'gear',
      description: '영화별 수집품으로 실제 3D 전시물을 제작할 수 있어' },
    petHarness: { name: '펫 운반 하네스', price: 145, kind: 'gear',
      description: '펫이 발견품을 가져올 때 수량이 증가할 수 있어' },
    magicCamera: { name: '시네 카메라 렌즈', price: 190, kind: 'gear',
      description: '장착하면 3D 영화 세트 제작비 20% 할인' },
    curatorLamp: { name: '전시관 무드 조명', price: 160, kind: 'gear',
      description: '완성한 3D 디오라마의 조명을 따뜻한 색 또는 차가운 색으로 바꿀 수 있어' },
    luckyFilm: { name: '행운의 필름', price: 55, kind: 'consumable',
      description: '사용 시 다음 신규 발견 보상 3회에 코인 50% 추가' },
});

// 세 영화 공통의 실제 수집품. 아이템은 NPC나 3D 장소를 찾고 펫이
// 회수한 뒤 가방에 들어온다. 종별 능력 차이는 두지 않는다.
export const COLLECTIBLES = Object.freeze({
  wizard: Object.freeze([
    {id:'wizard-parchment',name:'오래된 양피지',icon:'📜',price:22},
    {id:'wizard-stone',name:'성의 룬석',icon:'🪨',price:30},
    {id:'wizard-candle',name:'마법 촛대 부품',icon:'🕯️',price:42},
    {id:'wizard-crystal',name:'별빛 수정',icon:'🔮',price:85,rare:true},
  ]),
  mario: Object.freeze([
    {id:'mario-brick',name:'왕국 벽돌 조각',icon:'🧱',price:20},
    {id:'mario-gear',name:'카트 톱니바퀴',icon:'⚙️',price:33},
    {id:'mario-coin',name:'황금 코인 조각',icon:'🪙',price:45},
    {id:'mario-star',name:'별빛 파편',icon:'⭐',price:88,rare:true},
  ]),
  frozen: Object.freeze([
    {id:'frozen-snow',name:'눈꽃 결정',icon:'❄️',price:23},
    {id:'frozen-glass',name:'서리 유리 조각',icon:'🧊',price:34},
    {id:'frozen-ribbon',name:'왕실 비단 리본',icon:'🎀',price:42},
    {id:'frozen-gem',name:'빛나는 얼음 보석',icon:'💎',price:90,rare:true},
  ]),
});
export const DIORAMA_RECIPES = Object.freeze({
  wizard: Object.freeze({name:'호그와트 별빛 홀',icon:'🏰',materials:{'wizard-parchment':2,'wizard-stone':2,'wizard-crystal':1},coins:120}),
  mario: Object.freeze({name:'버섯왕국 미니 성',icon:'🍄',materials:{'mario-brick':2,'mario-gear':2,'mario-star':1},coins:120}),
  frozen: Object.freeze({name:'아렌델 얼음궁전',icon:'❄️',materials:{'frozen-snow':2,'frozen-glass':2,'frozen-gem':1},coins:120}),
});
export const PET_SKILL_INFO = Object.freeze({
  carry:{name:'운반 훈련',icon:'🎒',max:3,prices:[0,75,165,320],desc:'펫이 물건을 회수할 때 추가 수집 기회'},
  luck:{name:'희귀 발견 훈련',icon:'✨',max:3,prices:[0,95,220,430],desc:'숨겨진 희귀 수집품 발견 기회 증가'},
  speed:{name:'달리기 훈련',icon:'🐾',max:3,prices:[0,70,160,310],desc:'펫이 물건을 찾으러 갈 때 이동 속도 증가'},
});
export function hasGear(state,id) {
  return state.equippedGear === id || (Array.isArray(state.equippedTools) && state.equippedTools.includes(id));
}
export function lootCapacity(state){return ({canvas:12,leather:20,star:32,crystal:50})[state.bagStyle]??12;}
export function lootCount(state){return Object.values(state.collectibles||{}).reduce((n,v)=>n+Math.max(0,v||0),0);}
export function collectibleById(id){return Object.values(COLLECTIBLES).flat().find(x=>x.id===id)||null;}
function hashString(input){let h=2166136261;for(const c of String(input)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function petSkillLevel(state,id){return Math.max(0,Math.min(3,Math.floor(state.petSkills?.[id]||0)));}
export function buyPetSkill(state,id){
  const spec=PET_SKILL_INFO[id];if(!spec)return {ok:false,reason:'없는 펫 훈련이야.'};
  const next=petSkillLevel(state,id)+1;
  if(next>spec.max)return {ok:false,reason:'이미 최고 단계야.'};
  const price=spec.prices[next];
  if((state.coins||0)<price)return {ok:false,reason:`${price-(state.coins||0)}코인이 더 필요해.`};
  state.coins-=price;state.petSkills??={};state.petSkills[id]=next;
  return {ok:true,reason:`${spec.name} Lv.${next} 달성! 모든 펫에 똑같이 적용돼.`};
}
export function normalizeAdventure(saved,state){
  const src=saved||{};
  state.equippedTools=Array.isArray(src.equippedTools)
    ? [...new Set(src.equippedTools.filter(id=>SHOP[id]?.kind==='gear' && id!=='broom' && state.shopOwned.includes(id)))].slice(0,4)
    : state.equippedGear?[state.equippedGear]:[];
  state.petSkills=Object.fromEntries(Object.entries(PET_SKILL_INFO).map(([id])=>[id,
    Number.isSafeInteger(src.petSkills?.[id])?Math.max(0,Math.min(3,src.petSkills[id])):0]));
  state.collectibles=Object.fromEntries(Object.values(COLLECTIBLES).flat().map(spec=>[spec.id,
    Number.isSafeInteger(src.collectibles?.[spec.id])?Math.max(0,Math.min(99,src.collectibles[spec.id])):0]));
  state.dioramas=Object.fromEntries(Object.keys(DIORAMA_RECIPES).map(world=>[world,src.dioramas?.[world]===true]));
  state.dioramaDecor=Object.fromEntries(Object.keys(DIORAMA_RECIPES).map(world=>[world,
    state.dioramas[world] && Number.isSafeInteger(src.dioramaDecor?.[world])
      ? Math.max(0,Math.min(3,src.dioramaDecor[world])):0]));
  state.dioramaLight=Object.fromEntries(Object.keys(DIORAMA_RECIPES).map(world=>[world,
    ['classic','warm','frost'].includes(src.dioramaLight?.[world])?src.dioramaLight[world]:'classic']));
  state.filmRelics=Array.isArray(src.filmRelics)?[...new Set(src.filmRelics.filter(key=>
    /^(wizard|mario|frozen):[a-zA-Z0-9-]{1,36}$/.test(key)))].slice(-200):[];
  state.miniMedals=Object.fromEntries(Object.keys(DIORAMA_RECIPES).map(world=>[world,
    Number.isSafeInteger(src.miniMedals?.[world])?Math.max(0,Math.min(3,src.miniMedals[world])):0]));
  state.miniRecords=Object.fromEntries(Object.keys(DIORAMA_RECIPES).map(world=>[world,{
    plays:Number.isSafeInteger(src.miniRecords?.[world]?.plays)?Math.min(9999,Math.max(0,src.miniRecords[world].plays)):0,
    best:Number.isFinite(src.miniRecords?.[world]?.best)?Math.min(100,Math.max(0,src.miniRecords[world].best)):0,
  }]));
  state.adventureClaims=Array.isArray(src.adventureClaims)
    ? [...new Set(src.adventureClaims.filter(v=>typeof v==='string'&&v.length<110))].slice(-350) : [];
  state.secretCaches=Array.isArray(src.secretCaches)
    ? [...new Set(src.secretCaches.filter(v=>/^(wizard|mario|frozen):[a-zA-Z0-9-]{1,36}$/.test(v)))].slice(-200) : [];
  state.photoPrints=Object.fromEntries(Object.entries(src.photoPrints||{})
    .filter(([key,entry])=>/^(wizard|mario|frozen):[a-zA-Z0-9-]{1,36}:.{1,40}$/.test(key)
      && entry && typeof entry==='object')
    .slice(0,32).map(([key,entry])=>[key,{
      name:String(entry.name||'영화 사진').slice(0,60),world:String(entry.world||'wizard'),
      price:Number.isSafeInteger(entry.price)?Math.max(10,Math.min(200,entry.price)):55,
    }]));
  state.photoClaims=Array.isArray(src.photoClaims)
    ? [...new Set(src.photoClaims.filter(v=>typeof v==='string'&&v.length<100))].slice(-100) : [];
  state.adventureStats={
    collected:Number.isSafeInteger(src.adventureStats?.collected)?Math.max(0,src.adventureStats.collected):0,
    sold:Number.isSafeInteger(src.adventureStats?.sold)?Math.max(0,src.adventureStats.sold):0,
  };
  return state;
}
export function collectWorldLoot(state, world, identifier, kind='pet'){
  const pool=COLLECTIBLES[world];if(!pool)return null;
  const key=`loot:${world}:${String(identifier).slice(0,95)}`;
  state.adventureClaims??=[];
  if(state.adventureClaims.includes(key))return null;
  state.adventureClaims.push(key);
  if(state.adventureClaims.length>350)state.adventureClaims.shift();
  const seed=hashString(key);
  const rare=kind==='pet' && (seed%100)<(13+petSkillLevel(state,'luck')*12+(hasGear(state,'treasureLens')?10:0));
  const item=rare?pool[3]:pool[seed%3];
  const count=1+((kind==='pet' && (seed>>>8)%100 < 15+petSkillLevel(state,'carry')*17+(hasGear(state,'petHarness')?15:0))?1:0);
  state.collectibles??={};
  if(lootCount(state)+count>lootCapacity(state)){
    const coins=Math.round(item.price*.65*count);
    state.coins=Math.min(1e7,(state.coins||0)+coins);
    return {overflow:true,item,coins,count};
  }
  state.collectibles[item.id]=(state.collectibles[item.id]||0)+count;
  state.adventureStats??={collected:0,sold:0};state.adventureStats.collected+=count;
  return {item,count,overflow:false,coins:0};
}
export function openSecretCache(state,world,area){
  if(!COLLECTIBLES[world]||typeof area!=='string'||!/^[a-zA-Z0-9-]{1,36}$/.test(area))return null;
  const key=`${world}:${area}`;
  state.secretCaches??=[];
  if(state.secretCaches.includes(key))return null;
  state.secretCaches.push(key);
  const coins=48+(hasGear(state,'luckyCharm')?20:0);
  state.coins=(state.coins||0)+coins;
  state.xp=(state.xp||0)+35;
  const rare=COLLECTIBLES[world][3];
  const item=lootCount(state)<lootCapacity(state)?rare:null;
  if(item){state.collectibles??={};state.collectibles[item.id]=(state.collectibles[item.id]||0)+1;}
  return {coins,xp:35,item};
}
export function sellCollectible(state,id,count=1){
  const item=collectibleById(id);
  if(!item||!Number.isSafeInteger(count)||count<1)return {ok:false,reason:'판매할 수 없는 물건이야.'};
  if((state.collectibles?.[id]||0)<count)return {ok:false,reason:'수집품 수량이 부족해.'};
  const coins=item.price*count;
  state.collectibles[id]-=count;state.coins=(state.coins||0)+coins;
  state.adventureStats??={collected:0,sold:0};state.adventureStats.sold+=count;
  return {ok:true,coins,reason:`${item.name} ${count}개 판매 · +${coins}코인`};
}
export function craftDiorama(state,world){
  const recipe=DIORAMA_RECIPES[world];
  if(!recipe)return {ok:false,reason:'존재하지 않는 세계야.'};
  if(state.dioramas?.[world])return {ok:false,reason:'이미 완성한 전시물이야.'};
  if(!state.shopOwned?.includes('craftKit'))return {ok:false,reason:'상점에서 디오라마 제작 도구를 먼저 구매해.'};
  const fee=hasGear(state,'magicCamera')?Math.round(recipe.coins*.8):recipe.coins;
  if((state.coins||0)<fee)return {ok:false,reason:`제작비 ${fee}코인이 필요해.`};
  for(const [id,n] of Object.entries(recipe.materials))if((state.collectibles?.[id]||0)<n)
    return {ok:false,reason:`${collectibleById(id)?.name??id} ${n}개가 필요해.`};
  for(const [id,n] of Object.entries(recipe.materials))state.collectibles[id]-=n;
  state.coins-=fee;state.dioramas??={};state.dioramas[world]=true;
  state.xp=Math.min(1e7,(state.xp||0)+200);
  return {ok:true,reason:`${recipe.icon} ${recipe.name} 완성! 로비에서 3D 전시물을 볼 수 있어. +200XP`};
}
/** One secret 3D relic per world/room, revealed with purchased lens. */
export function discoverFilmRelic(state,world,area){
  if(!COLLECTIBLES[world] || typeof area!=='string' || !/^[a-zA-Z0-9-]{1,36}$/.test(area))return null;
  if(!hasGear(state,'treasureLens'))return null;
  const key=`${world}:${area}`;
  state.filmRelics??=[];
  if(state.filmRelics.includes(key))return null;
  state.filmRelics.push(key);
  const material=COLLECTIBLES[world][1];
  state.collectibles??={};
  let item=null;
  if(lootCount(state)<lootCapacity(state)){
    state.collectibles[material.id]=(state.collectibles[material.id]||0)+1;item=material;
  }
  const coins=35+(hasGear(state,'luckyCharm')?14:0),xp=35;
  state.coins=Math.min(1e7,(state.coins||0)+coins);
  state.xp=Math.min(1e7,(state.xp||0)+xp);
  return {coins,xp,item,key};
}
/** Upgrade already-built 3D sets instead of crafting an entirely new set. */
export function expandDiorama(state,world){
  if(!DIORAMA_RECIPES[world]||!state.dioramas?.[world])return {ok:false,reason:'먼저 기본 영화 세트를 제작해야 해.'};
  const level=Math.max(0,Math.min(3,state.dioramaDecor?.[world]||0));
  if(level>=3)return {ok:false,reason:'전시 세트가 이미 최대 단계야.'};
  const cost=90+(level*90), material=COLLECTIBLES[world][level%3], needed=level+1;
  if((state.coins||0)<cost)return {ok:false,reason:`확장 비용 ${cost}코인이 필요해.`};
  if((state.collectibles?.[material.id]||0)<needed)
    return {ok:false,reason:`${material.name} ${needed}개가 필요해.`};
  state.coins-=cost;state.collectibles[material.id]-=needed;
  state.dioramaDecor??={};state.dioramaDecor[world]=level+1;
  state.xp=(state.xp||0)+45;
  return {ok:true,level:level+1,reason:`전시 세트 ${level+1}/3단계 확장! 실제 3D 장식과 애니메이션이 추가돼. +45XP`};
}
export function changeDioramaLight(state,world,mode){
  if(!state.dioramas?.[world]||!hasGear(state,'curatorLamp')||!['classic','warm','frost'].includes(mode))
    return {ok:false,reason:'완성된 세트와 무드 조명 장비가 필요해.'};
  state.dioramaLight??={};state.dioramaLight[world]=mode;
  return {ok:true,reason:'전시관 조명을 바꿨어.'};
}
export function developFilmPhoto(state,{world,area,subject}={}){
  if(!DIORAMA_RECIPES[world]||!hasGear(state,'magicCamera'))return null;
  if(typeof area!=='string'||!(/^[a-zA-Z0-9-]{1,36}$/).test(area))return null;
  if(typeof subject!=='string'||subject.length>40||!subject.trim())return null;
  const key=`${world}:${area}:${subject}`;
  state.photoClaims??=[];state.photoPrints??={};
  if(state.photoClaims.includes(key)||state.photoPrints[key])return null;
  if(Object.keys(state.photoPrints).length>=12)return null;
  state.photoClaims.push(key);
  const price=55+(subject.length>6?15:0);
  state.photoPrints[key]={name:subject,world,price};
  return {key,price};
}
export function sellFilmPhoto(state,key){
  const entry=state.photoPrints?.[key];
  if(!entry)return {ok:false,reason:'판매 가능한 사진이 없어.'};
  delete state.photoPrints[key];state.coins=(state.coins||0)+entry.price;
  return {ok:true,coins:entry.price,reason:`📷 ${entry.name} 사진 판매 · +${entry.price}코인`};
}
export function grantMiniGameReward(state,world,score,session){
  if(!DIORAMA_RECIPES[world]||!Number.isFinite(score)||score<0||score>100
    ||typeof session!=='string'||!/^[a-zA-Z0-9-]{5,80}$/.test(session))return null;
  const key=`mini:${session}`;
  state.adventureClaims??=[];
  if(state.adventureClaims.includes(key))return null;
  state.adventureClaims.push(key);
  if(state.adventureClaims.length>350)state.adventureClaims.shift();
  state.miniRecords??={};
  const entry=state.miniRecords[world]??{plays:0,best:0};
  const scoreInt=Math.floor(score),previousBest=entry.best;
  // Better accuracy and first-time medals beat grinding the same activity.
  const newRecord=scoreInt>previousBest;
  const oldMedal=state.miniMedals?.[world]||0;
  const medal=scoreInt>=95?3:scoreInt>=75?2:scoreInt>=50?1:0;
  const newMedal=Math.max(0,medal-oldMedal);
  const coins=Math.max(5,Math.round((12+scoreInt*.52)*(entry.plays<5?1:.75)))
    +(newRecord?18:0)+newMedal*24;
  const xp=Math.round(8+scoreInt*.32)+(newRecord?14:0)+newMedal*20;
  state.coins=Math.min(1e7,(state.coins||0)+coins);
  state.xp=Math.min(1e7,(state.xp||0)+xp);
  entry.plays++;entry.best=Math.max(entry.best,scoreInt);
  state.miniMedals??={};state.miniMedals[world]=Math.max(oldMedal,medal);
  const pool=COLLECTIBLES[world];
  if(lootCount(state)<lootCapacity(state)){
    const artifact=medal>=3?pool[3]:entry.plays%3===0?pool[3]:pool[(entry.plays-1)%3];
    state.collectibles??={};state.collectibles[artifact.id]=(state.collectibles[artifact.id]||0)+1;
    state.adventureStats??={collected:0,sold:0};state.adventureStats.collected++;
  }
  state.miniRecords??={};state.miniRecords[world]=entry;
  return {coins,xp,score:scoreInt,world,newRecord,newMedal};
}

const WORLDS = ['wizard','mario','frozen'];
// Purchased tiers are shared by every pet species, including old save files.
export const PET_UPGRADE_PRICES = Object.freeze([0, 90, 210, 420, 720]);
export const PET_MAX_LEVEL = PET_UPGRADE_PRICES.length - 1;
const SUPPLY_CAPACITY = Object.freeze({canvas: 2, leather: 4, star: 7, crystal: 12});
export function suppliesCapacity(state) { return SUPPLY_CAPACITY[state.bagStyle] ?? 2; }
export function suppliesCount(state) {
    return Object.values(state.supplies ?? {}).reduce((sum, n) => sum + Math.max(0, n), 0);
}
export function nextPetUpgrade(state) {
    const level = Math.max(0, Math.min(PET_MAX_LEVEL, state.petUpgradeLevel || 0));
    return level >= PET_MAX_LEVEL ? null : {level: level+1, price: PET_UPGRADE_PRICES[level+1]};
}
export function applyDiscoveryReward(state, kind, world, area, identifier='') {
    if (!WORLDS.includes(world) || typeof area !== 'string' || !/^[a-zA-Z0-9-]{1,36}$/.test(area)) return null;
    const key = kind === 'pet' ? `pet-find:${world}:${area}:${String(identifier).slice(0,70)}`
       : `first-visit:${world}:${area}`;
    if (state.rewarded?.includes(key)) return null;
    state.rewarded ??= [];
    state.rewarded.push(key);
    const base = kind === 'pet' ? 14 + (state.petUpgradeLevel ?? 0)*5 : 28;
    const charm = hasGear(state,'luckyCharm') ? 1.4 : 1;
    const bonus = (state.coinBonusUses ?? 0) > 0 ? 1.5 : 1;
    if (bonus > 1) state.coinBonusUses--;
    const coins = Math.round(base * charm * bonus);
    const xp = kind === 'pet' ? 22 : 32;
    state.coins = Math.min(1e7, (state.coins || 0) + coins);
    state.xp = Math.min(1e7, (state.xp || 0) + xp);
    return {coins,xp,key};
}
export function consumePetScanCharge(state) {
    if ((state.petBoostUses ?? 0) < 1) return false;
    state.petBoostUses--;
    return true;
}

const MILESTONES = [
    ['house', s => !!s.hogwartsHouse, 80, 65],
    ['quidditch', s => s.quidditchWins > 0, 125, 110],
    ['frozenCastle', s => (s.guidedStory?.frozen ?? 0) >= 4, 110, 85],
    ['kartWin', s => s.heroKartWins > 0, 115, 100],
    ['kartLap', s => s.bestKartLap !== null, 60, 55],
    ['kongAlly', s => s.marioKongAlly === true, 160, 120],
];

// No reward is newly granted for unrelated collectibles on legacy saves.
const COLLECTIONS = [];

export function levelForXP(xp) {
    let level = 1;

    while (
        level < 100 &&
        xp >= 100 * level * (level + 1) / 2
    ) {
        level++;
    }

    return level;
}

export function normalizeEconomy(saved, state) {
    state.xp = Number.isSafeInteger(saved?.xp)
        ? Math.max(0, Math.min(1e7, saved.xp))
        : 0;

    state.coins = Number.isSafeInteger(saved?.coins)
        ? Math.max(0, Math.min(1e7, saved.coins))
        : 0;

    state.rewarded = Array.isArray(saved?.rewarded)
        ? [
            ...new Set(
                saved.rewarded.filter(
                    x => typeof x === 'string' && x.length < 60
                )
            ),
        ].slice(0, 500)
        : [];

    state.shopOwned = [
        'canvas',
        ...new Set(
            (
                Array.isArray(saved?.shopOwned)
                    ? saved.shopOwned
                    : []
            ).filter(
                x => Object.hasOwn(SHOP, x) && x !== 'canvas'
            )
        ),
    ];

    state.petUpgradeLevel = Number.isSafeInteger(saved?.petUpgradeLevel)
        ? Math.max(0, Math.min(PET_MAX_LEVEL, saved.petUpgradeLevel)) : 0;
    state.equippedGear = ['explorerCompass', 'luckyCharm', 'petLantern'].includes(saved?.equippedGear)
        && state.shopOwned.includes(saved.equippedGear) ? saved.equippedGear : null;
    state.supplies = Object.fromEntries(['petTreat','luckyFilm'].map(id => [id,
        Number.isSafeInteger(saved?.supplies?.[id]) ? Math.max(0, Math.min(12, saved.supplies[id])) : 0]));
    state.petBoostUses = Number.isSafeInteger(saved?.petBoostUses)
        ? Math.max(0, Math.min(24,saved.petBoostUses)) : 0;
    state.coinBonusUses = Number.isSafeInteger(saved?.coinBonusUses)
        ? Math.max(0, Math.min(24,saved.coinBonusUses)) : 0;
    state.bagStyle =
        state.shopOwned.includes(saved?.bagStyle) &&
            SHOP[saved.bagStyle]?.kind === 'bag'
            ? saved.bagStyle
            : 'canvas';

    normalizeAdventure(saved,state);
    return state;
}

export function awardCompletedMissions(state) {
    const unlocked = new Set(state.rewarded);
    const newRewards = [];

    function grant(id, xp, coins) {
        if (unlocked.has(id)) {
            return;
        }

        unlocked.add(id);

        state.xp += xp;
        state.coins += coins;

        newRewards.push({
            id,
            xp,
            coins,
        });
    }

    // 기존 영화 활동 보상
    for (
        const [id, condition, xp, coins] of
        MILESTONES
    ) {
        if (condition(state)) {
            grant(`mission:${id}`, xp, coins);
        }
    }

    // 기존 수집품 보상
    for (
        const [world, field, xp, coins] of
        COLLECTIONS
    ) {
        for (const item of state[field] ?? []) {
            if (typeof item === 'string') {
                grant(
                    `collection:${world}:${item}`,
                    xp,
                    coins
                );
            }
        }
    }

    // 기존 영화 스토리 보상
    for (const world of WORLDS) {
        for (
            let i = 1;
            i <= Math.min(
                16,
                state.storyChapters?.[world] ?? 0
            );
            i++
        ) {
            grant(
                `story:${world}:${i}`,
                55,
                45
            );
        }
    }

    state.rewarded = [...unlocked];

    return newRewards;
}

export function buyProduct(state, id) {
    const entry = SHOP[id];

    if (!entry) {
        return {
            ok: false,
            reason: '알 수 없는 상품이야.',
        };
    }

    if (entry.kind === 'upgrade') {
        const next = nextPetUpgrade(state);
        if (!next) return {ok:false,reason:'펫이 이미 최고 레벨이야!'};
        if (state.coins < next.price) return {ok:false,reason:`${next.price-state.coins}코인이 더 필요해.`};
        state.coins -= next.price;
        state.petUpgradeLevel = next.level;
        return {ok:true,reason:`🐾 펫 탐색 Lv.${next.level} 달성! 모든 펫에 적용돼.`};
    }
    if (entry.kind === 'consumable') {
        if (suppliesCount(state) >= suppliesCapacity(state))
            return {ok:false,reason:'소모품 주머니가 가득 찼어. 가방을 업그레이드하거나 소모품을 사용해 봐.'};
        if (state.coins < entry.price) return {ok:false,reason:`${entry.price-state.coins}코인이 더 필요해.`};
        state.coins -= entry.price;
        state.supplies ??= {};
        state.supplies[id] = (state.supplies[id] || 0) + 1;
        return {ok:true,reason:`${entry.name} 1개 구매! 🎒 가방에서 사용할 수 있어.`};
    }
    if (state.shopOwned.includes(id)) {
        if (entry.kind === 'bag') {
            state.bagStyle = id;
        }

        return {
            ok: true,
            reason: '이미 가지고 있어. 가방은 착용했어.',
        };
    }

    if (state.coins < entry.price) {
        return {
            ok: false,
            reason: `${entry.price - state.coins}코인이 더 필요해.`,
        };
    }

    state.coins -= entry.price;
    state.shopOwned.push(id);

    if (entry.kind === 'bag') {
        state.bagStyle = id;
    }

    return {
        ok: true,
        reason: `${entry.name} 구매 완료!`,
    };
}

// 구매한 장비와 보관 중인 영화 소품을 하나의 인벤토리로 표시.
// 기존 소품의 3D 사용 동작은 player-items.js가 담당한다.
export function inventoryEntries(state) {
    const owned = new Set(state.shopOwned ?? ['canvas']);
    owned.add('canvas');

    const loot = Object.entries(state.collectibles||{}).filter(([,n])=>n>0)
      .map(([id,quantity])=>({id,name:collectibleById(id)?.name||id,kind:'loot',
        icon:collectibleById(id)?.icon||'💠',quantity,unitValue:collectibleById(id)?.price||0}));
    const prints=Object.entries(state.photoPrints||{}).map(([id,entry])=>({
      id,name:`${entry.name} 촬영본`,kind:'photo',icon:'📸',unitValue:entry.price}));
    const exhibits = Object.entries(state.dioramas||{}).filter(([,v])=>v)
      .map(([id])=>({id,name:DIORAMA_RECIPES[id]?.name||id,kind:'exhibit',icon:'🏛️'}));
    const equipment = Object.entries(SHOP)
        .filter(([id,item]) => item.kind !== 'consumable' && item.kind !== 'upgrade' && owned.has(id))
        .map(([id, item]) => ({
            id,
            name: item.name,
            kind: item.kind,
            icon: id === 'broom' ? '🧹' : ({
                canvas: '🎒',
                leather: '👜',
                star: '🌟',
                crystal: '💎', explorerCompass:'🧭',luckyCharm:'🍀',
                petLantern:'🏮',treasureLens:'🔎',coinMagnet:'🧲',curatorLamp:'💡',
                craftKit:'🛠️',petHarness:'🦺',magicCamera:'📷',
            }[id] ?? '🎒'),
            equipped: item.kind === 'bag' ? state.bagStyle === id
                : item.kind === 'gear' && hasGear(state,id),
        }));

    const props = ITEMS
        .filter(spec =>
            ['bag', 'held'].includes(
                state.items?.[spec.id]?.place
            )
        )
        .map(spec => ({
            id: spec.id,
            name: spec.name,
            kind: 'prop',
            icon: ({
                wizard: '🪄',
                mario: '🍄',
                frozen: '❄️',
                lobby: '🍿',
            }[spec.world] ?? '🎁'),
            world: spec.world,
            place: state.items[spec.id].place,
        }));

    const supplies = Object.entries(state.supplies ?? {}).filter(([,n]) => n>0)
      .map(([id,quantity])=>({id,name:SHOP[id]?.name ?? id,kind:'consumable',
        quantity,icon:id==='petTreat'?'🦴':'🎞️'}));
    const petInfo = [{id:'petUpgrade',name:`펫 탐색 Lv.${state.petUpgradeLevel||0}/${PET_MAX_LEVEL}`,
        kind:'upgrade',icon:'🐾',equipped:true}];
    return [...petInfo,...equipment,...supplies,...loot,...prints,...exhibits,...props];
}

export function installEconomyUI(state, save) {
    if (
        typeof document === 'undefined' ||
        typeof document.createElement !== 'function' ||
        typeof document.getElementById !== 'function'
    ) {
        return null;
    }

    // 저장 시스템에서 한 번만 생성한다.
    if (document.getElementById('world-tools-dock')) {
        return null;
    }

    const style = document.createElement('style');
    style.id = 'world-tools-styles';

    style.textContent = `
      #world-tools-dock {
        position: fixed;
        z-index: 37;
        top: 72px;
        right: max(14px, env(safe-area-inset-right));
        display: flex;
        gap: 7px;
        align-items: stretch;
        justify-content: flex-end;
        width: max-content;
        max-width: calc(100vw - 26px);
        pointer-events: auto;
      }

      #world-tools-dock button {
        min-width: 86px;
        min-height: 38px;
        padding: 8px 11px;
        border: 1px solid #e9cda2;
        border-radius: 11px;
        background: #24283ce8;
        color: #fff2de;
        box-shadow: 0 5px 18px #0a10216b;
        font: 750 12px/1.25 system-ui,
          'Malgun Gothic', sans-serif;
        cursor: pointer;
        backdrop-filter: blur(7px);
      }

      #world-tools-dock button:hover,
      #world-tools-dock button:focus-visible {
        background: #47415b;
        outline: 2px solid #ffdfa8;
        outline-offset: 2px;
      }

      #world-tools-dock button[aria-expanded='true'] {
        background: #e6cc9e;
        color: #222638;
      }

      #world-tools-overlay[hidden] {
        display: none !important;
      }

      #world-tools-overlay {
        position: fixed;
        inset: 0;
        z-index: 114;
        padding: 16px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: #0a0e1cc4;
        backdrop-filter: blur(4px);
      }

      #world-tools-panel {
        width: min(750px, 100%);
        max-height: min(90vh, 90dvh);
        overflow: auto;
        box-sizing: border-box;
        background: linear-gradient(
          155deg,
          #323049,
          #202c38 70%,
          #1a2633
        );
        border: 1px solid #ecd2a4;
        border-radius: 20px;
        padding: clamp(15px, 3vw, 24px);
        box-shadow: 0 25px 70px #0408149a;
        color: #fff1df;
        font: 13px/1.5 system-ui,
          'Malgun Gothic', sans-serif;
      }

      #world-tools-panel button {
        border: 1px solid #a7b9bd8c;
        background: #364351;
        color: #fff0df;
        border-radius: 9px;
        min-height: 34px;
        padding: 7px 10px;
        font: 650 12px/1.3 system-ui, sans-serif;
        cursor: pointer;
      }

      #world-tools-panel button:hover {
        background: #4c5b6c;
      }

      #world-tools-panel button:disabled {
        opacity: .55;
        cursor: default;
      }

      #world-tools-panel button:focus-visible,
      #world-tools-dock button:focus-visible {
        outline: 2px solid #ffdda8;
        outline-offset: 2px;
      }

      .world-tools-head {
        display: flex;
        gap: 12px;
        justify-content: space-between;
        align-items: flex-start;
      }

      .world-tools-head h2 {
        margin: 0;
        font-size: 20px;
        color: #fff1d6;
      }

      .world-tools-head p {
        margin: 4px 0 0;
        color: #d6c9ba;
        font-size: 12px;
      }

      #world-tools-panel .world-tools-close {
        font-size: 18px;
        min-width: 37px;
      }

      .world-tools-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 17px 0;
      }

      .world-tools-stats span {
        padding: 7px 10px;
        background: #111a2b8a;
        border: 1px solid #d5b98b40;
        border-radius: 10px;
      }

      .world-tools-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 0 0 15px;
      }

      #world-tools-panel
      .world-tools-tabs button[aria-pressed='true'] {
        background: #e8cea3;
        border-color: #ffe5bd;
        color: #273040;
      }

      .world-inventory-filter {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }

      #world-tools-panel
      .world-inventory-filter button {
        min-height: 30px;
        padding: 5px 10px;
      }

      #world-tools-panel
      .world-inventory-filter button[aria-pressed='true'] {
        border-color: #eecf93;
        color: #ffe0a7;
        background: #50435e;
      }

      .world-inventory-grid {
        display: grid;
        grid-template-columns:
          repeat(4, minmax(0, 1fr));
        gap: 10px;
      }

      .world-inventory-slot {
        min-width: 0;
        min-height: 142px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        padding: 13px 8px 10px;
        border: 1px solid #a5b4be5c;
        border-radius: 13px;
        background: #172336a8;
        text-align: center;
        box-sizing: border-box;
      }

      .world-inventory-slot.is-equipped {
        border-color: #f0d39d;
        background: #4a3d4b85;
      }

      .world-inventory-icon {
        font-size: 30px;
        height: 44px;
        display: grid;
        place-content: center;
      }

      .world-inventory-slot strong {
        min-height: 37px;
        font-size: 12px;
        overflow-wrap: anywhere;
      }

      .world-inventory-slot small {
        color: #c5d5d8;
        margin-bottom: 8px;
      }

      #world-tools-panel
      .world-inventory-slot button {
        min-height: 29px;
        margin-top: auto;
        width: 100%;
      }

      .world-inventory-empty {
        padding: 23px;
        border: 1px dashed #9caeb086;
        border-radius: 12px;
        text-align: center;
        color: #d1d5d4;
      }

      .world-shop-grid {
        display: grid;
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
        gap: 10px;
      }

      .world-shop-item {
        display: flex;
        gap: 12px;
        align-items: center;
        padding: 12px;
        min-width: 0;
        background: #162136bf;
        border: 1px solid #9eabbd64;
        border-radius: 13px;
      }

      .world-shop-icon {
        font-size: 29px;
        flex: 0 0 38px;
        text-align: center;
      }

      .world-shop-info {
        display: grid;
        gap: 3px;
        flex: 1;
        min-width: 0;
      }

      .world-shop-info strong {
        overflow-wrap: anywhere;
      }

      .world-shop-info small {
        color: #cbd0db;
      }

      #world-tools-panel .world-shop-item button {
        flex-shrink: 0;
      }

      .world-tools-note {
        color: #c2d0d7;
        font-size: 12px;
        margin: 14px 0 0;
      }

      .world-tools-status {
        min-height: 19px;
        margin: 11px 0 0;
        color: #ffe09f;
        font-size: 12px;
      }

      /*
       * 영화 세계 탐험 중에는 왼쪽 아래 HUD를 작게 접어
       * 다른 게임 안내가 가려지지 않도록 한다.
       */
      body.movie-world-exploring #hud {
        width: auto;
        max-width: max-content;
        padding: 5px;
        bottom: max(12px,
          env(safe-area-inset-bottom));
        left: max(12px,
          env(safe-area-inset-left));
        border-radius: 10px;
      }

      body.movie-world-exploring #hud .hud-title,
      body.movie-world-exploring #hud .hud-hint,
      body.movie-world-exploring #hud #fps,
      body.movie-world-exploring #hud .quality-line,
      body.movie-world-exploring #hud #graphics-note {
        display: none !important;
      }

      body.movie-world-exploring
      #hud #help-toggle {
        white-space: nowrap;
      }

      body.movie-photo-active #world-tools-dock {
        display: none !important;
      }

      @media(max-width: 620px) {
        #world-tools-dock {
          gap: 5px;
        }

        #world-tools-dock button {
          min-width: 73px;
          min-height: 34px;
          padding: 7px 8px;
          font-size: 11px;
        }

        .world-inventory-grid {
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
        }

        .world-shop-grid {
          grid-template-columns: 1fr;
        }
      }
    `;

    document.head.append(style);

    function make(tag, className = '', text = '') {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text) {
            element.textContent = text;
        }

        return element;
    }

    function button(label, action) {
        const element = make('button', '', label);
        element.type = 'button';
        element.addEventListener('click', action);

        return element;
    }

    // 미니맵 아래에 가방·상점 버튼을 나란히 배치
    const dock = make('nav');
    dock.id = 'world-tools-dock';
    dock.setAttribute('aria-label', '가방과 상점');

    const inventoryButton = button(
        '🎒 가방 I',
        () => toggle('inventory')
    );

    const shopButton = button(
        '🛍️ 상점',
        () => toggle('shop')
    );

    inventoryButton.id = 'world-inventory-button';
    shopButton.id = 'world-shop-button';

    inventoryButton.setAttribute(
        'aria-haspopup',
        'dialog'
    );

    shopButton.setAttribute(
        'aria-haspopup',
        'dialog'
    );

    inventoryButton.setAttribute(
        'aria-expanded',
        'false'
    );

    shopButton.setAttribute(
        'aria-expanded',
        'false'
    );

    dock.append(inventoryButton, shopButton);

    const overlay = make('div');
    overlay.id = 'world-tools-overlay';
    overlay.hidden = true;

    const panel = make('section');
    panel.id = 'world-tools-panel';

    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute(
        'aria-label',
        '가방 인벤토리와 상점'
    );

    overlay.append(panel);
    document.body.append(dock, overlay);

    let mode = null;
    let filter = 'all';
    let returnFocus = inventoryButton;
    let statusMessage = '';

    // 미니맵의 실제 높이를 기준으로 버튼 위치 조정
    function positionDock() {
        const mini = document.getElementById(
            'world-map-small'
        );

        const inWorld = Boolean(
            mini &&
            !mini.hidden &&
            mini.getBoundingClientRect().height > 0
        );

        document.body.classList.toggle(
            'movie-world-exploring',
            inWorld
        );

        const bottomOfMap = inWorld
            ? mini.getBoundingClientRect().bottom + 10
            : 71;

        const space =
            (globalThis.innerHeight ?? 800) -
            dock.offsetHeight -
            12;

        dock.style.top =
            `${Math.round(
                Math.max(
                    12,
                    Math.min(bottomOfMap, space)
                )
            )}px`;

        dock.style.right = inWorld
            ? `${Math.max(
                8,
                Math.round(
                    (globalThis.innerWidth ?? 1024) -
                    mini.getBoundingClientRect().right
                )
            )}px`
            : 'max(14px, env(safe-area-inset-right))';
    }

    // 지도가 나중에 생성되어도 자동으로 위치 갱신
    positionDock();

    // World changes and resizing update immediately. A slow fallback also
    // catches mini-map activation without 350 ms DOM/layout polling.
    globalThis.setInterval?.(
        positionDock,
        1500
    );
    globalThis.addEventListener?.(
        'movie-worlds-location', positionDock
    );

    globalThis.addEventListener?.(
        'resize',
        positionDock
    );

    function close() {
        if (overlay.hidden) return;

        overlay.hidden = true;
        mode = null;

        inventoryButton.setAttribute(
            'aria-expanded',
            'false'
        );

        shopButton.setAttribute(
            'aria-expanded',
            'false'
        );

        (document.body.classList.contains('mw-clean-ui')
            ? document.getElementById('mw-menu-trigger') : returnFocus)?.focus?.();
    }

    function open(next) {
        // 지도 전체 화면이 열려 있으면 먼저 닫는다.
        const largeMap = document.getElementById(
            'world-map-overlay'
        );

        if (largeMap && !largeMap.hidden) {
            document.getElementById(
                'world-map-close'
            )?.click();
        }

        returnFocus = next === 'inventory'
            ? inventoryButton
            : shopButton;

        mode = next;
        statusMessage = '';
        overlay.hidden = false;

        inventoryButton.setAttribute(
            'aria-expanded',
            String(mode === 'inventory')
        );

        shopButton.setAttribute(
            'aria-expanded',
            String(mode === 'shop')
        );

        // 게임 이동 키가 눌린 상태로 남지 않도록
        globalThis.dispatchEvent?.(
            new Event('blur')
        );

        draw();

        panel.querySelector(
            '.world-tools-close'
        )?.focus();
    }

    function toggle(next) {
        if (!overlay.hidden && mode === next) {
            close();
        } else {
            open(next);
        }
    }

    overlay.addEventListener(
        'click',
        event => {
            if (event.target === overlay) {
                close();
            }
        }
    );

    // 기존 I키 인벤토리와 새 인벤토리 중복 실행 방지
    globalThis.addEventListener?.(
        'keydown',
        event => {
            if (
                overlay.hidden &&
                event.code === 'KeyI' &&
                !event.repeat
            ) {
                const tag = event.target?.tagName;

                if (
                    [
                        'INPUT',
                        'TEXTAREA',
                        'SELECT',
                    ].includes(tag) ||
                    event.target?.isContentEditable ||
                    document.body.classList.contains(
                        'movie-photo-active'
                    ) ||
                    document.getElementById(
                        'help-panel'
                    )?.hidden === false ||
                    document.querySelector(
                        '.wardrobe-backdrop'
                    )?.hidden === false
                ) {
                    return;
                }

                event.preventDefault();
                event.stopImmediatePropagation();

                open('inventory');
                return;
            }

            if (overlay.hidden) return;

            if (
                event.code === 'Escape' ||
                (
                    event.code === 'KeyI' &&
                    mode === 'inventory'
                )
            ) {
                event.preventDefault();
                event.stopImmediatePropagation();
                close();
            } else if (
                ![
                    'Tab',
                    'ShiftLeft',
                    'ShiftRight',
                ].includes(event.code)
            ) {
                // 인벤토리나 상점이 열려 있는 동안
                // 캐릭터 이동 입력 방지
                event.stopImmediatePropagation();
            }
        },
        true
    );

    // Quick-use slots have no effect in the cinema, menus, dialogues or photo mode.
    globalThis.addEventListener?.('keydown',event=>{
      if(event.repeat || !['Digit4','Digit5'].includes(event.code))return;
      if(!overlay.hidden || !document.body.classList.contains('movie-world-exploring')
        ||document.body.classList.contains('guided-story-active')
        ||document.body.classList.contains('cine-activity-playing')
        ||document.body.classList.contains('movie-photo-active')
        ||document.querySelector('.world-dialogue:not([hidden])'))return;
      const id=event.code==='Digit4'?'petTreat':'luckyFilm';
      if(!(state.supplies?.[id]>0))return;
      event.preventDefault();event.stopImmediatePropagation();
      state.supplies[id]--;
      if(id==='petTreat')state.petBoostUses=Math.min(24,(state.petBoostUses||0)+3);
      else state.coinBonusUses=Math.min(24,(state.coinBonusUses||0)+3);
      save();
      const popup=document.createElement('div');popup.textContent=id==='petTreat'
        ?'🦴 펫 간식 사용 · 다음 탐색 3회 강화':'🎞️ 행운 필름 사용 · 다음 신규 발견 3회 보너스';
      popup.style.cssText='position:fixed;z-index:111;left:50%;top:110px;transform:translateX(-50%);border:1px solid #f3cf9c;border-radius:12px;padding:10px 15px;background:#273349ef;color:#ffe9be;font:700 13px system-ui;pointer-events:none';
      document.body.append(popup);globalThis.setTimeout?.(()=>popup.remove(),2500);
    },true);

    globalThis.addEventListener?.('movie-worlds-open-tools',event=>{
      const next=event.detail?.mode;
      if(['inventory','shop','pet','exhibits'].includes(next))open(next);
    });
    globalThis.addEventListener?.(
        'movie-worlds-toggle-inventory',
        () => toggle('inventory')
    );

    globalThis.addEventListener?.(
        'movie-worlds-inventory-result',
        event => {
            statusMessage =
                event.detail?.message ?? '';

            if (
                !overlay.hidden &&
                mode === 'inventory'
            ) {
                draw();
            }
        }
    );

    function notify(text) {
        statusMessage = text;
        draw();
    }

    function stats() {
        const row = make(
            'div',
            'world-tools-stats'
        );

        const level = levelForXP(
            state.xp ?? 0
        );

        row.append(
            make(
                'span',
                '',
                `⭐ 레벨 ${level}`
            ),

            make(
                'span',
                '',
                `✨ ${state.xp ?? 0} XP`
            ),

            make(
                'span',
                '',
                `🪙 ${state.coins ?? 0} 코인`
            ),make('span','',`🐾 펫 Lv.${state.petUpgradeLevel ?? 0} · 소모품 ${suppliesCount(state)}/${suppliesCapacity(state)}`)
        );

        return row;
    }

    function itemTile(item) {
        const tile = make(
            'div',
            'world-inventory-slot'
        );

        if (item.equipped) {
            tile.classList.add('is-equipped');
        }

        tile.append(
            make(
                'span',
                'world-inventory-icon',
                item.icon
            ),

            make(
                'strong',
                '',
                item.name
            )
        );

        if (item.kind === 'bag') {
            tile.append(
                make(
                    'small',
                    '',
                    item.equipped
                        ? '장착 중'
                        : '가방 디자인'
                )
            );

            const equip = button(
                item.equipped
                    ? '착용 중'
                    : '착용하기',
                () => {
                    state.bagStyle = item.id;

                    save();

                    globalThis.dispatchEvent?.(
                        new Event(
                            'movie-worlds-bag-change'
                        )
                    );

                    notify(
                        `${item.name}을(를) 착용했어.`
                    );
                }
            );

            equip.disabled = item.equipped;
            tile.append(equip);

        } else if (item.kind === 'upgrade') {
            tile.append(make('small','','펫 종류와 무관한 공통 능력 · 상점에서 강화 가능'));
        } else if (item.kind === 'consumable') {
            tile.append(make('small','',`보유 ${item.quantity}개 · 소모품 슬롯 ${suppliesCount(state)}/${suppliesCapacity(state)}`));
            tile.append(button('사용하기',()=>{
                if (!(state.supplies?.[item.id] > 0)) return notify('보유한 아이템이 없어.');
                state.supplies[item.id]--;
                if(item.id==='petTreat') state.petBoostUses=Math.min(24,(state.petBoostUses||0)+3);
                if(item.id==='luckyFilm') state.coinBonusUses=Math.min(24,(state.coinBonusUses||0)+3);
                save(); notify(item.id==='petTreat'?'다음 펫 탐색 3회 동안 범위가 확대돼!':'다음 신규 발견 3회 코인 보상이 증가해!');
            }));
        } else if (item.kind === 'loot') {
            tile.append(make('small','',`보유 ${item.quantity}개 · 판매 ${item.unitValue}코인`));
            tile.append(button('1개 판매',()=>{
                const r=sellCollectible(state,item.id); if(r.ok)save();notify(r.reason);
            }));
            if(item.quantity>1)tile.append(button('전부 판매',()=>{
                const r=sellCollectible(state,item.id,item.quantity);if(r.ok)save();notify(r.reason);
            }));
        } else if(item.kind==='photo'){
            tile.append(make('small','',`사진 판매 ${item.unitValue}코인`));
            tile.append(button('사진 판매',()=>{const r=sellFilmPhoto(state,item.id);if(r.ok)save();notify(r.reason);}));
        } else if (item.kind === 'exhibit') {
            tile.append(make('small','',`영화관 로비에 전시 · 확장 Lv.${state.dioramaDecor?.[item.id]||0}/3`));
        } else if (item.kind === 'gear') {
            tile.append(
                make(
                    'small',
                    '',
                    '모든 세계 공통 장비'
                )
            );

            if(item.id === 'broom') {
                tile.append(button('조작법',()=>notify('🧹 실외에서 B · Space 상승 · Q 하강 · E 착륙')));
            } else {
                tile.append(button(item.equipped?'해제하기':'장착하기',()=>{
                    state.equippedTools ??= [];
                    if(item.equipped){state.equippedTools=state.equippedTools.filter(v=>v!==item.id);if(state.equippedGear===item.id)state.equippedGear=null;}
                    else if(state.equippedTools.length>=4)return notify('동시에 장착할 수 있는 도구는 최대 4개야.');
                    else state.equippedTools.push(item.id);
                    save(); notify(item.equipped?'장비를 해제했어.':`${item.name} 장착! 효과가 즉시 적용돼.`);
                }));
            }

        } else {
            tile.append(
                make(
                    'small',
                    '',
                    item.place === 'held'
                        ? '손에 들고 있음'
                        : '인벤토리에 보관 중'
                )
            );

            const action = button(
                item.place === 'held'
                    ? '사용: F'
                    : '손에 들기',
                () => {
                    if (item.place === 'held') {
                        notify(
                            '게임 화면으로 돌아가 F키를 누르면 사용할 수 있어.'
                        );

                        return;
                    }

                    // 실제 3D 소품을 손에 장착하도록 요청
                    globalThis.dispatchEvent?.(
                        new CustomEvent(
                            'movie-worlds-equip-souvenir',
                            {
                                detail: {
                                    id: item.id,
                                },
                            }
                        )
                    );
                }
            );

            tile.append(action);
        }

        return tile;
    }

    function drawInventory(container) {
        const tabs = make(
            'div',
            'world-inventory-filter'
        );

        for (
            const [id, label] of [
                ['all', '전체'],
                ['bag', '가방'],
                ['gear', '장비'],
                ['upgrade', '펫 성장'],
                ['consumable', '소모품'],
                ['prop', '소품'],
                ['loot', '수집품'],['photo','사진'],['exhibit','전시품'],
            ]
        ) {
            const tab = button(
                label,
                () => {
                    filter = id;
                    draw();
                }
            );

            tab.setAttribute(
                'aria-pressed',
                String(filter === id)
            );

            tabs.append(tab);
        }

        container.append(tabs);

        const list = inventoryEntries(state).filter(
            item =>
                filter === 'all' ||
                item.kind === filter
        );

        if (list.length === 0) {
            container.append(
                make(
                    'p',
                    'world-inventory-empty',
                    '아직 이 종류의 아이템이 없어. 영화 세계의 미션을 완료하거나 상점에서 구매해 봐.'
                )
            );
        } else {
            const grid = make(
                'div',
                'world-inventory-grid'
            );

            grid.append(
                ...list.map(itemTile)
            );

            container.append(grid);
        }

        container.append(
            make(
                'p',
                'world-tools-note',
                '가방 속 소모품 단축키: 4 펫 간식, 5 행운 필름. 수집품은 판매하거나 3D 전시 제작에 사용해.'
            )
        );
    }

    function drawShop(container) {
        const grid = make(
            'div',
            'world-shop-grid'
        );

        for (
            const [id, item] of
            Object.entries(SHOP)
        ) {
            const owned =
                state.shopOwned?.includes(id);

            const row = make(
                'div',
                'world-shop-item'
            );

            const upgrade = item.kind === 'upgrade' ? nextPetUpgrade(state) : null;
            const isOwned = item.kind === 'upgrade' ? !upgrade : item.kind === 'consumable' ? false : owned;
            const cost = upgrade ? upgrade.price : item.price;
            row.append(
                make(
                    'span',
                    'world-shop-icon',
                    ({broom:'🧹',petUpgrade:'🐾',explorerCompass:'🧭',luckyCharm:'🍀',petLantern:'🏮',petTreat:'🦴',luckyFilm:'🎞️',treasureLens:'🔎',coinMagnet:'🧲',craftKit:'🛠️',petHarness:'🦺',magicCamera:'📷',curatorLamp:'💡'}[id])
                        ?? ({
                            canvas: '🎒',
                            leather: '👜',
                            star: '🌟',
                            crystal: '💎',
                        }[id] ?? '🎁')
                )
            );

            const info = make(
                'div',
                'world-shop-info'
            );

            info.append(
                make(
                    'strong',
                    '',
                    item.name
                ),

                make('small','',item.description ?? (item.kind==='bag' ? '실제 가방 수납 공간 증가' : '모든 세계에서 활용 가능')),
                make('small','',isOwned ? (item.kind === 'upgrade' ? '최고 레벨!' : '보유 중 · 가방에서 장착')
                    : `${cost}코인${item.kind === 'upgrade' ? ` · 다음 Lv.${upgrade.level}` : ''}`)
            );

            const action = button(
                isOwned ? '보유 중' : '구매',
                () => {
                    const response = buyProduct(
                        state,
                        id
                    );

                    if (response.ok) {
                        save();
                    }

                    notify(
                        response.reason
                    );
                }
            );

            action.disabled = Boolean(isOwned);

            row.append(info, action);
            grid.append(row);
        }

        container.append(grid);

        container.append(make('p','world-tools-note',
          '🎮 미니게임 · N 펫 탐색 · K 보물상자 · Y 탐험 렌즈. 기록·메달·유물과 전시 확장으로 장비를 활용해 봐.' ));
        const best=make('p','world-tools-note','미니게임 기록 · '+Object.entries(state.miniRecords||{}).map(([w,r])=>
          `${{wizard:'마법',mario:'코인',frozen:'얼음'}[w]||w}: ${r.best||0}점 · 메달 ${state.miniMedals?.[w]||0}/3 (${r.plays||0}회)` ).join(' · '));
        container.append(best);
    }

    function drawPetSkills(container){
      container.append(make('p','world-tools-note','강아지·고양이·토끼·여우·펭귄 모두 동일한 업그레이드를 사용해.'));
      const grid=make('div','world-shop-grid');
      for(const [id,spec] of Object.entries(PET_SKILL_INFO)){
        const level=petSkillLevel(state,id);
        const cost=spec.prices[level+1];
        const row=make('div','world-shop-item');
        row.append(make('span','world-shop-icon',spec.icon));
        const info=make('div','world-shop-info');
        info.append(make('strong','',`${spec.name} ${level}/${spec.max}`),
          make('small','',spec.desc),make('small','',cost?`다음 강화 ${cost}코인`:'최고 레벨'));
        const action=button(cost?'강화':'완료',()=>{const r=buyPetSkill(state,id);if(r.ok)save();notify(r.reason);});
        action.disabled=!cost;row.append(info,action);grid.append(row);
      }
      container.append(grid);
    }

    function drawExhibits(container){
      container.append(make('p','world-tools-note','펫이 가져온 재료를 팔거나 모아 나만의 3D 영화 세트를 완성해 봐. 제작 도구는 상점에서 구매해.'));
      const grid=make('div','world-shop-grid');
      for(const [world,recipe] of Object.entries(DIORAMA_RECIPES)){
        const row=make('div','world-shop-item');
        row.append(make('span','world-shop-icon',recipe.icon));
        const info=make('div','world-shop-info');
        info.append(make('strong','',recipe.name));
        for(const [id,n] of Object.entries(recipe.materials))info.append(make('small','',
          `${collectibleById(id)?.name||id}: ${state.collectibles?.[id]||0}/${n}`));
        info.append(make('small','',`제작 ${recipe.coins}코인 · 로비에서 실제 3D 전시`));
        const done=Boolean(state.dioramas?.[world]);
        const action=button(done?'제작 완료':'제작',()=>{const r=craftDiorama(state,world);
          if(r.ok)save();notify(r.reason);});action.disabled=done;
        row.append(info,action);
        if(done){
          const current=state.dioramaDecor?.[world]||0;
          const material=COLLECTIBLES[world][current%3];
          const price=90+current*90;
          info.append(make('small','',current<3
            ? `확장 ${current}/3 · 다음 ${price}코인 + ${material.name} ${current+1}개`
            : '3단계 확장 완료 · 모든 조형물 활성화'));
          const upgrade=button(current>=3?'최고 단계':'세트 확장',()=>{
            const r=expandDiorama(state,world);if(r.ok)save();notify(r.reason);
          });upgrade.disabled=current>=3;row.append(upgrade);
          if(hasGear(state,'curatorLamp'))for(const [mode,label] of [['classic','기본광'],['warm','따뜻한 빛'],['frost','차가운 빛']]){
            const change=button(label,()=>{const r=changeDioramaLight(state,world,mode);
              if(r.ok)save();notify(r.reason);});
            change.disabled=state.dioramaLight?.[world]===mode;row.append(change);
          }
        }
        grid.append(row);
      }
      container.append(grid);
    }

    function draw() {
        if (overlay.hidden) return;

        inventoryButton.setAttribute(
            'aria-expanded',
            String(mode === 'inventory')
        );

        shopButton.setAttribute(
            'aria-expanded',
            String(mode === 'shop')
        );

        panel.replaceChildren();

        const header = make(
            'div',
            'world-tools-head'
        );

        const headings = make('div');

        headings.append(
            make(
                'h2',
                '',
                mode === 'inventory'?'🎒 여행 가방':mode==='shop'?'🛍️ 영화 세계 상점':mode==='pet'?'🐾 펫 성장 훈련소':'🏛️ 나의 3D 영화 세트'
            ),

            make(
                'p',
                '',
                mode === 'inventory'?'모든 세계의 도구와 수집품을 관리해.':'코인과 탐험 재료를 실제 플레이에 사용해.'
            )
        );

        const closeButton = button(
            '×',
            close
        );

        closeButton.className =
            'world-tools-close';

        closeButton.setAttribute(
            'aria-label',
            '닫기'
        );

        header.append(
            headings,
            closeButton
        );

        panel.append(
            header,
            stats()
        );

        const tabs = make(
            'div',
            'world-tools-tabs'
        );

        for (
            const [id, text] of [
                ['inventory', '🎒 가방'],
                ['shop', '🛍️ 상점'],
                ['pet', '🐾 펫 강화'],
                ['exhibits','🏛️ 전시 제작'],
            ]
        ) {
            const tab = button(
                text,
                () => {
                    mode = id;
                    filter = 'all';
                    statusMessage = '';
                    draw();
                }
            );

            tab.setAttribute(
                'aria-pressed',
                String(mode === id)
            );

            tabs.append(tab);
        }

        panel.append(tabs);

        if(mode==='inventory')drawInventory(panel);
        else if(mode==='shop')drawShop(panel);
        else if(mode==='pet')drawPetSkills(panel);
        else drawExhibits(panel);

        const status = make(
            'p',
            'world-tools-status',
            statusMessage
        );

        status.setAttribute(
            'role',
            'status'
        );

        panel.append(status);
    }

    return {
        open,
        close,
        draw,

        inventoryEntries: () =>
            inventoryEntries(state),
    };
}
