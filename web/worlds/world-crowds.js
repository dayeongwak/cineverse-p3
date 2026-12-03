import * as THREE from 'three';
import { stop } from './layout-model.js';
import { pushOut } from '../physics.js';
import { CAST } from './cast.js';
import { GUIDED_STORIES } from './guided-story-data.js';

const warm=['#835d54','#6c5856','#606873','#806856','#7d6d77','#585e6a'];
const skin=['#e6bb9c','#b88869','#d3a286','#edc9a7','#946f62'];
const hair=['#513b31','#857055','#a16348','#473938','#b99975'];

const WIZARD={
  kingsCross:[['부모님','greet',6],['통학생','carry',5],['역무원','write',2]],
  platform:[['신입생','carry',9],['학부모','greet',6],['급행열차 승무원','write',2]],
  station:[['내린 학생','carry',7],['역무원','look',2]],
  launch:[['나룻배를 기다리는 신입생','greet',8]],
  lake:[['성에 도착한 학생','carry',6]],
  entry:[['기숙사 학생','book',6]],
  great:[['연회에 온 학생','eat',10]],
  stairs:[], library:[['도서관 학생','book',4]], alley:[['마법 상점 손님','trade',5]],
  grounds:[['눈 내리는 교정을 걷는 학생','look',4]],
};
const OTHER={
  mario:{
    mushroom:[['마을 주민','look',4],['버섯 마을 상인','trade',3]],
    peachCastle:[['피치 성 안내원','greet',2],['왕실 직원','carry',2]],
    jungle:[['콩 경기장 직원','carry',3],['콩 왕국 관람객','greet',3]],
  },
  spirit:{
    food:[['떠돌이 손님','trade',4]],bridge:[['목욕탕 손님','look',5]],
    lobby:[['탕 안내 직원','greet',4],['목욕탕 손님','offer',4]],
    baths:[['약탕 관리 직원','scrub',4]],quarters:[['수건을 나르는 직원','carry',3]],
    boiler:[['약재 정리 직원','carry',2]],station:[['열차를 기다리는 그림자','look',5]],
    swamp:[['기차에서 내린 그림자','look',3]],yard:[['숲의 방문객','look',2]],
  },
  emotion:{
    headquarters:[['본부 기억 운반원','memory',2]],longterm:[['기억 분류원','memory',7]],
    imagination:[['상상의 나라 관리인','carry',3]],dream:[['꿈 촬영 조명 담당','lever',3],['촬영 보조','write',3]],
    train:[['기억 운송 직원','carry',5]],islands:[['성격섬 관리인','look',3]],
  },
  frozen:{
    market:[['아렌델 상인','trade',5],['항구 주민','carry',6]],court:[['성 경비병','look',4]],
    ballroom:[['대관식 방문객','greet',9]],chapel:[['예배당 안내원','look',2]],
    docks:[['선원','carry',4]],post:[['산장 손님','trade',4]],icefield:[['얼음 채집 일꾼','scrub',5]],
    trolls:[['바위 트롤','greet',6]],
  },
};

function profile(world,area,name,index) {
  const outfit=warm[index%warm.length];
  if(world==='wizard'){
    const isChild=/학생|신입생/.test(name);
    return ['human',isChild?1.45+(index%5)*.072:1.86+(index%5)*.067,
      [isChild&&area!=='kingsCross'?'#30303c':outfit,skin[index%5],hair[index%5]],
      {coat:!isChild,cloak:isChild&&area!=='kingsCross', scarf:['#8f4140','#c49a58','#576a89','#526b5b'][index%4],
        braid:isChild&&index%4===0, beanie:isChild&&index%5===0,
        // Varied pupil colours, brow/eye shapes and glasses make the background
        // classmates look like different students rather than cloned mannequins.
        eyeColor:['#5c8068','#6b8698','#7b6147','#555769','#7c875c'][index%5],
        eyeShape:['wide','soft','almond'][index%3],
        eyebrows:index%3===0?'arched':index%3===1?'soft':'straight',
        glasses:isChild&&index%7===3,
        equipment:isChild&&['kingsCross','platform','station'].includes(area)?['owl','cat','toad','bag','bag'][index%5]:null}];
  }
  if(world==='mario'){
    const kong=area==='jungle';
    return ['human',kong?2.02+(index%3)*.14:1.26+(index%4)*.09,[],
      {mario:kong?(index%2?'kongWorker':'kongFan'):index%2?'toadGold':'toad'}];
  }
  if(world==='emotion'){
    return ['memory',1.02+(index%5)*.15,
      ['#ad9ab4',['#8da8cf','#c497a5','#9cbf9b','#d4bc78','#a994bc'][index%5],'#775e88'],{}];
  }
  if(world==='spirit'){
    if(['station','swamp'].includes(area))return ['shadow',1.2+(index%5)*.28,['#4a4058','#777084','#655972'],{}];
    if(name.includes('손님')||name.includes('방문객'))return [
      ['noface','frog','spiritMask'][index%3],1.38+(index%5)*.36,
      ['#8e5f66','#bdb286','#e5ceaa'],{}];
    return ['human',1.64+(index%4)*.12,[outfit,skin[index%5],hair[index%5]],{apron:'#d4a17f',bun:index%2===0}];
  }
  if(area==='trolls')return ['troll',1.0+(index%4)*.14,['#6c8c6b','#9baba2','#879577'],{}];
  return ['human',1.71+(index%5)*.11,[outfit,skin[index%5],hair[index%5]],{
    coat:area!=='ballroom',dress:area==='ballroom'&&index%2===0,braid:index%3===0,
    beanie:!['ballroom','chapel'].includes(area)&&index%3!==0,scarf:index%2?'#657c8a':'#966c71',
  }];
}

function pathIsClear(room,a,b, occupied,margin) {
  const area=room.area;
  for(let t=0;t<=1;t+=.2){
    const x=THREE.MathUtils.lerp(a[0],b[0],t),z=THREE.MathUtils.lerp(a[1],b[1],t);
    if(Math.abs(x)>area.width/2-1.9||Math.abs(z)>area.depth/2-1.9)return false;
    if(area.gates.some(g=>g.floor===0&&Math.hypot(x-g.x,z-g.z)<3.25))return false;
    if(occupied.some(p=>Math.hypot(x-p[0],z-p[1])<margin))return false;
    const p=new THREE.Vector3(x,0,z);
    pushOut(p,margin*.4,room.colliders.filter(c=>(c.level??0)===0));
    if(Math.hypot(p.x-x,p.z-z)>.009)return false;
  }
  return true;
}

function hagrid(area) {
  const positions={
    station:[[-3.3,6.75],[-3.3,3.12],[-11.65,3.12],[-11.65,-10.75],[-11.65,3.12],[-3.3,3.12]],
    launch:[[1.12,6.1],[1.12,.6],[1.12,-6.8],[1.12,.6]],
    lake:[[-1.12,8.75],[-1.12,1.4],[-1.12,-7.2],[-1.12,1.4]],
    hutRoom:[[1.3,1.3],[1.3,3.8]],
  }[area];
  if(!positions)return [];
  const line={
    station:'1학년은 이쪽이다! 짐을 잘 챙겼으면 역 북쪽으로 따라오너라. 검은 호수에서 배를 탈 거야.',
    launch:'한 배에 네 명씩 타면 된다. 앞에 내가 탄 배가 보일 테니 등불을 따라와!',
    lake:'다 왔다! 미끄러운 돌을 조심해서 올라오너라. 성 입구가 바로 저 앞이다.',
    hutRoom:'추웠겠다. 난롯가에 가까이 와도 돼.',
  }[area];
  return [['hagrid','루비우스 해그리드','호그와트 사냥터지기','human',['#76584a','#bc9277','#45372f'],3.17,1.55,
    positions.map(([x,z],i)=>stop(x,z,i%2===0?'greet':'look',i%2===0?0:Math.PI,4.2)),
    line,{coat:true,beard:true,longHair:true,wide:true,lantern:true}]];
}

function sceneCharacters(world,area){
  if(world==='wizard'){
    const roles=hagrid(area);
    if(area==='kingsCross') {
      // Molly, not the ordinary Muggle station guard, knows Platform 9¾.
      roles.push(['molly-kings-cross','몰리 위즐리','호그와트 신입생을 돕는 보호자','human',
        ['#496454','#E8BD9E','#985F48'],1.78,.92,
        [stop(26.2,6.3,'greet',-.25,12),stop(26.55,8.0,'look',0,9)],
        '호그와트로 가는 첫날이니? 9번과 10번 플랫폼 사이 벽으로 걸어가 보렴. 멈추지 않으면 된단다.',
        {coat:true,longHair:true,scarf:'#8D977D',equipment:'bag',appearance:'molly'}]);
    }
    if(area==='platform'){
      const passengers=[
        ['harry',-.9,4.9,2.13,'owl','헤드위그 새장이 흔들리지 않게 짐을 확인하고 있어. 빨간 열차 문이 곧 열린대.'],
        ['ron',1.46,5.95,3.52,'bag','짐을 다 챙겼어. 해리랑 같이 앞쪽 문으로 올라갈 거야.'],
        ['hermione',-3.76,3.68,1.54,'bag','책은 가방에 넣어 뒀어. 어떤 객실이 비어 있는지 보러 가려고 해.'],
      ];
      for(const [id,x,z,dest,equipment,line] of passengers){
        const [,name,role,species,colors,height,speed,,,traits]=CAST.wizard.find(row=>row[0]===id);
        roles.push([id+'-platform',name,role,species,colors,height,speed,
          [stop(x,z,'carry',0,4.6),stop(x,dest,'look',Math.PI,5.2)],
          line,{...traits,appearance:id,equipment}]);
      }
    }
    if (area === 'charms') {
      const harry = CAST.wizard.find(row => row[0] === 'harry');
      if (harry) roles.push([
        'harry-charms', '해리 포터', '마법 주문을 연습하는 학생',
        harry[3], harry[4], harry[5], harry[6],
        [stop(-2.8, -5.15, 'wand', 0, 14), stop(-2.45, -5.4, 'look', 0, 6)],
        '플리트윅 교수님이 손목을 가볍게 휘두르라고 하셨어. 깃털을 보면서 따라 해 볼래?',
        { ...(harry[9] ?? {}), appearance: 'harry' },
      ]);
    }
    if(area==='station'){
      roles.push(['neville','네빌 롱바텀','호그와트 신입생','human',['#3d3a46','#e0ba9e','#765843'],1.56,1.27,
        [stop(-1.62,8.06,'carry'),stop(-2.19,2.40,'carry'),stop(-12.63,2.40,'look'),
          stop(-12.63,-7.17,'greet'),stop(-12.63,2.40),stop(-2.19,2.40)],
        '두꺼비 트레버도 데려왔어. 해그리드가 저쪽에서 손을 흔들고 있어.',
        {cloak:true,scarf:'#875748',equipment:'toad',variant:2}]);
    }
    return roles;
  }
  if(world==='spirit'&&area==='office'){
    return [['sen-office','센','목욕탕 직원','human',['#c68174','#efc6a9','#47342f'],1.45,1.1,
      [stop(-2.02,-2.38,'carry'),stop(-2.02,.05,'look')],
      '유바바 책상에 놓을 장부를 가져왔어.',{pony:true,apron:'#e7c3a7'}]];
  }
  return [];
}

export function majorCharacters(world, area) {
  const cast=CAST[world].filter(([id])=>area.cast?.[id]);
  return [...cast,...sceneCharacters(world,area.id)].map(([id,name])=>({id,name}));
}

// Story participants are added only when the destination room is first visited.
// Each is a real animated NPC, not a static clickable icon. Existing named
// characters are reused where possible; only otherwise-empty rooms need one.
export function guidedStoryExtras(world, area) {
  const key = `${world}/${area}`;
  const positions = {
    'wizard/kingsCross': ['story-wizard-staff', '역무원', '승강장 안내', 'wizard', 'mcgonagall', 28.1, 7.8],
    'wizard/pitch': ['story-wizard-coach', '비행 코치', '퀴디치 지도 학생', 'wizard', 'harry', 0, 5],
    'spirit/tunnel': ['story-spirit-chihiro', '치히로', '터널의 동행', 'spirit', 'chihiro', 1.25, 2.4],
    'spirit/cottage': ['story-spirit-zeniba', '제니바', '늪의 오두막 주인', 'spirit', 'yubaba', 0.6, 1.7],
    'emotion/imagination': ['story-emotion-guide', '슬픔이', '상상 속의 동행', 'emotion', 'sadness', 1.2, 4.1],
  };
  const spec = positions[key];
  if (!spec) return [];
  const [id, name, role, scope, template, x, z] = spec;
  if (id === 'story-wizard-staff') {
    // The film's station guard is a Muggle, not McGonagall in disguise.
    return [[id, name, '킹스크로스 일반 역무원', 'human',
      ['#354354','#DAB69A','#463C36'], 1.88, .68,
      [stop(x,z,'write',0,11),stop(x+.25,z-.25,'look',0,9)],
      '9와 ¾번 승강장이라뇨? 그런 번호는 없습니다. 9번이나 10번을 확인해 보세요.',
      {coat:true,hat:'cap'}]];
  }
  const base = CAST[scope].find(row => row[0] === template);
  if (!base) return [];
  return [[id, name, role, base[3], base[4], base[5], .65,
    [stop(x, z, 'greet', 0, 9), stop(x + .35, z - .24, 'look', 0, 9)],
    '새로운 이야기를 함께 시작할 준비가 되었니?',
    {...(base[9] || {}), appearance:template}]];
}

/** Backup character for NPCs who move according to the day/night schedule.
 * Kept hidden whenever the original cast member is present, so the player
 * does not see duplicated film characters. This prevents story soft locks. */
export function guidedStoryStandins(world, area) {
  const chapters=GUIDED_STORIES[world]?.chapters.filter(c => c.area === area.id && !c.actor.startsWith('story-')) ?? [];
  const ids=new Set();
  const standins=[];
  for (const chapter of chapters) {
    if (ids.has(chapter.actor)) continue;
    ids.add(chapter.actor);
    const templateId=chapter.actor.replace('-platform','').replace('-icehall','');
    const template=CAST[world]?.find(row=>row[0]===templateId);
    if(!template) continue;
    const stops=area.cast?.[templateId] ?? template[7];
    const spawn=area.spawn ?? [0,Math.min(6,area.depth/2-3)];
    const home=area.cast?.[templateId] ? stops[0] : [spawn[0]+1.4,spawn[1]-2.5];
    const x=Math.max(-area.width/2+2,Math.min(area.width/2-2,home[0]+.45));
    const z=Math.max(-area.depth/2+2,Math.min(area.depth/2-2,home[1]+.65));
    standins.push([
      `story-standin-${chapter.actor}`,template[1],template[2],template[3],template[4],
      template[5],.63,[stop(x,z,'greet',0,11),stop(x+.16,z-.16,'look',0,11)],
      '중요한 이야기를 계속해 보자.',{...(template[9]??{}),appearance:templateId},
    ]);
  }
  return standins;
}

export function buildCrowd(world, room) {
  const {area}=room;
  const groups=(world==='wizard'?WIZARD:OTHER[world])?.[area.id]??[];
  const named=sceneCharacters(world,area.id);
  const occupied=[...(area.spawn?[area.spawn]:[]),...Object.values(area.cast??{}).flat(),
    ...named.flatMap(n=>n[7])];
  const result=[...named, ...guidedStoryExtras(world, area.id), ...guidedStoryStandins(world, area)];
  // Elsa must be available at the mountain for the player-triggered castle
  // performance, regardless of the indoor NPC shift schedule.
  if (world === 'frozen' && area.id === 'mountain') {
    const elsa = CAST.frozen.find(row => row[0] === 'elsa');
    if (elsa) result.unshift(elsa);
  }
  if (world === 'frozen' && area.id === 'iceHall') {
    const elsa = CAST.frozen.find(row => row[0] === 'elsa');
    if (elsa) result.unshift([
      'elsa-icehall', '엘사', '얼음 궁전의 여왕', elsa[3], elsa[4], elsa[5], elsa[6],
      [stop(-1.98,-3.19,'ice'), stop(-1.98,3.83,'look')],
      '이제 내가 직접 만든 얼음 궁전에서 숨김없이 지내 보고 싶어.',
      {...elsa[9], appearance:'elsa'},
    ]);
  }
  let seed=Array.from(area.id+world,(c,i)=>c.charCodeAt(0)*(i+13)).reduce((a,b)=>a+b,0);
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/0x100000000;};
  let index=0;
  for(const [name,action,count] of groups){
    for(let i=0;i<count;i++,index++){
      const [species,height,colors,traits]=profile(world,area.id,name,index);
      const margin=traits.equipment?1.29:1.04;
      for(let attempt=0;attempt<210;attempt++){
        const minZ=world==='wizard'&&area.id==='platform'?-1.24:-area.depth/2+1.9;
        const from=[(random()-.5)*(area.width-3.8),minZ+random()*(area.depth/2-1.9-minZ)];
        const to=[from[0]+(random()-.5)*3.7,from[1]+(random()-.5)*3.7];
        if(!pathIsClear(room,from,to,occupied,margin))continue;
        occupied.push(from,to);
        const yaw=Math.atan2(to[0]-from[0],to[1]-from[1]);
        const suffix=groups.length===1&&count===1?'':String(i+1);
        const line=world==='wizard'&&['platform','station','launch'].includes(area.id)
          ?(area.id==='platform'?'올빼미 새장이 흔들리지 않게 짐칸에 묶어 두려고 해. 곧 출발한대.'
            :area.id==='station'?'저기 해그리드의 등불이 보여. 같이 호수 쪽으로 가자.'
              :'배가 성에 가까워지면 저기 높은 탑의 창이 보인대.')
          :roomNote(world,area.id,action);
        result.push([world+'-'+area.id+'-'+index,name+(suffix?' '+suffix:''),name,species,colors,height,
          .58+random()*.38,[stop(...from,action,yaw,3+random()*4),stop(...to,action,yaw+Math.PI,3+random()*4)],
          line,{...traits,variant:index}]);
        break;
      }
    }
  }
  return result;
}

function roomNote(world,area,action){
  if(world==='spirit')return area==='station'?'다음 열차도 물이 가장 얕은 길을 따라올 거야.':'손님이 몰리기 전에 자리를 정리하고 있어.';
  if(world==='emotion')return area==='dream'?'다음 꿈 장면을 찍으려면 조명을 바꿔야 해.':'오늘 들어온 기억 구슬은 방향을 맞춰 보관해야 해.';
  if(world==='mario')return area==='jungle'?'경기장을 나와 남쪽 파이프로 가면 카트 출발대가 나와.':'길을 따라가면 피치 성과 파이프가 나와. 광장 지도를 펼쳐 봐.';
  if(world==='frozen')return action==='scrub'?'이따 썰매에 얼음을 싣고 내려갈 거야.':'벌써 부두 쪽에 사람들이 모이기 시작했어.';
  return '오늘은 성 안까지 장식하느라 다들 바빠. 따뜻한 곳에서 잠깐 쉬어 가.';
}
