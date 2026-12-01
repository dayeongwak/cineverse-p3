import { albumAreaLabel } from './album-location-labels.js';
import { resolveCompanionChoice } from './npc-companion-activities.js';
/** CINEVERSE travel journal: lightweight local metadata, not full-sized images. */
const SAVE_KEY = 'cineverse-journey-album-v1';
export const WORLD_TITLES = Object.freeze({
  wizard: '해리 포터', mario: '슈퍼 마리오', frozen: '겨울왕국',
});
const MAX_PHOTOS = 24;
const MAX_VISITS = 240;
const MAX_PEOPLE = 72;
const MAX_ACTIVITIES = 27;

export function normalizeJourneyAlbum(value) {
  const available = Object.keys(WORLD_TITLES);
  const visits = Array.isArray(value?.visits) ? value.visits.filter(item =>
    item && available.includes(item.world) &&
    typeof item.area === 'string' && /^[a-zA-Z0-9-]{1,48}$/.test(item.area)
  ).slice(-MAX_VISITS).map(item=>({world:item.world, area:item.area,
    date:typeof item.date==='string'?item.date.slice(0,30):''})) : [];
  const seen=new Set();
  const unique=[];
  for (const visit of visits) {
    const key=`${visit.world}/${visit.area}`;
    if (seen.has(key)) continue;
    seen.add(key);unique.push(visit);
  }
  const photos=Array.isArray(value?.photos)?value.photos.filter(item=>
    item && (available.includes(item.world) || item.world==='lobby') &&
    typeof item.area==='string' && item.area.length<=48 &&
    typeof item.image==='string' && item.image.length<80000 &&
    (/^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(item.image) || item.image==='')
  ).slice(-MAX_PHOTOS).map(item=>({world:item.world,area:item.area,
    name:typeof item.name==='string'?item.name.slice(0,48):'영화 속 장면',
    image:item.image,date:typeof item.date==='string'?item.date.slice(0,30):''})) : [];
  const people = Array.isArray(value?.people) ? value.people.filter(item=>
    item && available.includes(item.world) && typeof item.id==='string' &&
    item.id.length<=70 && typeof item.name==='string' && item.name.length<=70
  ).slice(-MAX_PEOPLE).map(item=>({world:item.world,id:item.id,name:item.name,
    date:typeof item.date==='string'?item.date.slice(0,30):''})) : [];
  const activities=Array.isArray(value?.activities)?value.activities.filter(item=>
    item && available.includes(item.world) && typeof item.area==='string' &&
    /^[a-zA-Z0-9-]{1,48}$/.test(item.area) &&
    !!resolveCompanionChoice(item.world,item.id) &&
    typeof item.actor==='string' && item.actor.length<=70
  ).slice(-MAX_ACTIVITIES).map(item=>({
    world:item.world,area:item.area,id:item.id,actor:item.actor,
    date:typeof item.date==='string'?item.date.slice(0,30):'',
  })) : [];
  const uniqueActivities=new Map();
  for(const item of activities)uniqueActivities.set(`${item.world}/${item.id}`,item);
  return {visits:unique,photos,people,activities:[...uniqueActivities.values()]};
}
function el(tag, className='', text='') {
  const element=document.createElement(tag);
  if(className) element.className=className;
  element.textContent=text;
  return element;
}
function safeStorage(storage) {
  try { return normalizeJourneyAlbum(JSON.parse(storage?.getItem(SAVE_KEY)??'null')); }
  catch {return normalizeJourneyAlbum(null);}
}
function day(date) {
  const d = new Date(date);
  return Number.isNaN(d.valueOf()) ? '' : d.toLocaleDateString('ko-KR',{year:'numeric',month:'short',day:'numeric'});
}
export function createJourneyAlbum({storage=globalThis.localStorage,bonds=null}={}) {
  let data=safeStorage(storage);
  let open=false;
  let lastLocation='';
  const style=el('style');
  style.textContent=`
    #cv-album-overlay[hidden]{display:none!important}
    #cv-album-overlay{position:fixed;inset:0;z-index:145;display:grid;place-items:center;
      box-sizing:border-box;padding:16px;background:#080c17c9;backdrop-filter:blur(4px)}
    #cv-album-dialog{width:min(790px,100%);max-height:min(86vh,850px);overflow:auto;box-sizing:border-box;
      border:1px solid #decab488;border-radius:20px;background:linear-gradient(155deg,#292836,#171d2c 70%);
      box-shadow:0 28px 90px #02030dcc;color:#fff2df;font:14px/1.5 system-ui,'Malgun Gothic',sans-serif;padding:clamp(16px,4vw,28px)}
    .cv-album-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
    .cv-album-head h2{font-size:clamp(24px,4vw,33px);letter-spacing:.075em;margin:0}
    .cv-album-kicker{font-size:11px;color:#f1d2aa;letter-spacing:.18em;margin:0 0 4px}
    .cv-album-sub{color:#c6c7d5;font-size:12px;margin:5px 0 22px}
    #cv-album-dialog button{cursor:pointer;color:#fff5e8;background:#40465b;border:1px solid #a1a0ad70;border-radius:9px;padding:8px 11px;font:600 12px system-ui}
    #cv-album-dialog button:focus-visible{outline:2px solid #ffe0aa;outline-offset:2px}
    .cv-album-worlds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    .cv-album-world{padding:14px;border-radius:13px;border:1px solid #aaa1a34a;background:#ffffff09}
    .cv-album-world strong{display:block;font-size:15px;margin-bottom:6px}
    .cv-album-world span{font-size:12px;color:#d8c3ba}
    .cv-album-places{display:flex;gap:5px;flex-wrap:wrap;margin-top:10px}
    .cv-album-places span{padding:3px 7px;border-radius:6px;background:#fff4df12;font-size:11px}
    #cv-album-dialog h3{font-size:15px;margin:22px 0 8px;color:#ffe1bc}
    .cv-album-photos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    .cv-album-shot{margin:0;background:#0e1526;border:1px solid #8a839057;border-radius:12px;overflow:hidden}
    .cv-album-shot img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
    .cv-album-shot figcaption{padding:9px 10px;font-size:12px;color:#eadbcb}
    .cv-album-shot small{display:block;color:#aeb6c7;margin-top:2px}
    .cv-album-empty{color:#c9c2cd;background:#171e31;padding:18px;border-radius:10px;grid-column:1/-1}
    .cv-album-foot{font-size:11px;color:#c0c4cd;margin:19px 0 0}
    @media(max-width:650px){.cv-album-worlds{grid-template-columns:1fr}.cv-album-photos{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(prefers-reduced-transparency:reduce){#cv-album-overlay{backdrop-filter:none}}
  `;
  document.head.append(style);
  const overlay=el('div');overlay.id='cv-album-overlay';overlay.hidden=true;
  const dialog=el('section');dialog.id='cv-album-dialog';dialog.tabIndex=-1;
  dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-labelledby','cv-album-title');
  const head=el('div','cv-album-head');
  const intro=el('div');
  intro.append(el('p','cv-album-kicker','YOUR JOURNEY THROUGH FILM'));
  const title=el('h2','','CINEVERSE ARCHIVE');title.id='cv-album-title';intro.append(title);
  intro.append(el('p','cv-album-sub','걸었던 장소와 직접 찍은 영화의 순간을 모아 봐.'));
  const close=el('button','','닫기 ×');close.type='button';
  close.addEventListener('click',()=>hide());
  head.append(intro,close);
  const worlds=el('div','cv-album-worlds');
  const peopleTitle=el('h3','','만났던 캐릭터');
  const peopleList=el('div','cv-album-places');
  const activityTitle=el('h3','','함께 만든 영화 추억');
  const activityList=el('div','cv-album-places');
  const friendTitle=el('h3','','함께 친해진 주민');
  const friendList=el('div','cv-album-places');
  const sectionTitle=el('h3','','나의 영화 장면');
  const photos=el('div','cv-album-photos');
  dialog.append(head,worlds,peopleTitle,peopleList,friendTitle,friendList,activityTitle,activityList,sectionTitle,photos,
    el('p','cv-album-foot','J: 앨범 열기 · 사진 모드(O)에서 촬영하면 이곳에 작은 미리보기가 남아. 원본 PNG는 컴퓨터에 별도로 저장돼.'));
  overlay.append(dialog);document.body.append(overlay);
  let previousFocus=null;
  function persist() {
    try {storage?.setItem(SAVE_KEY,JSON.stringify(data));return true;}
    catch {return false;}
  }
  function addVisit(world,area) {
    if(!WORLD_TITLES[world]||!area)return false;
    const key=`${world}/${area}`;
    if(key===lastLocation)return false;
    lastLocation=key;
    if(data.visits.some(item=>`${item.world}/${item.area}`===key))return false;
    data.visits.push({world,area,date:new Date().toISOString()});
    data.visits=data.visits.slice(-MAX_VISITS);
    persist();if(open)render();return true;
  }
  function addPhoto(detail) {
    if(!detail || typeof detail.area!=='string')return false;
    const world=detail.world??'lobby';
    if(world!=='lobby'&&!WORLD_TITLES[world])return false;
    const item={world,area:detail.area.slice(0,48),
      name:String(detail.subject??'영화 속 장면').slice(0,48),
      image:typeof detail.thumbnail==='string'&&detail.thumbnail.length<80000?detail.thumbnail:'',
      date:new Date().toISOString()};
    data.photos.push(item);data.photos=data.photos.slice(-MAX_PHOTOS);
    persist();if(open)render();return true;
  }
  function recordEncounter(world,actor) {
    if(!WORLD_TITLES[world]||!actor || typeof actor.id!=='string' || !actor.name)return false;
    if(data.people.some(person=>person.world===world&&person.id===actor.id))return false;
    data.people.push({world,id:actor.id.slice(0,70),name:String(actor.name).slice(0,70),date:new Date().toISOString()});
    data.people=data.people.slice(-MAX_PEOPLE);
    persist();if(open)render();return true;
  }
  function recordActivity(detail) {
    if(!detail || !WORLD_TITLES[detail.world] ||
       !/^[a-zA-Z0-9-]{1,48}$/.test(detail.area??'') ||
       !resolveCompanionChoice(detail.world,detail.activityId))return false;
    if(data.activities.some(item=>item.world===detail.world&&item.id===detail.activityId))return false;
    data.activities.push({world:detail.world,area:detail.area,
      id:detail.activityId,actor:String(detail.actorName??'주민').slice(0,70),
      date:new Date().toISOString()});
    data.activities=data.activities.slice(-MAX_ACTIVITIES);
    persist();if(open)render();return true;
  }
  function render() {
    worlds.replaceChildren();photos.replaceChildren();peopleList.replaceChildren();
    activityList.replaceChildren();friendList.replaceChildren();
    const friends=bonds?.entries?.()??[];
    if(!friends.length)friendList.append(el('p','cv-album-empty','NPC와 만나거나 함께 활동하면 친밀도가 쌓여.'));
    for(const f of friends.slice(0,24))friendList.append(el('span','',
      `${WORLD_TITLES[f.world]??''} · ${f.name} · ${f.label} · ${f.points}점`));
    for(const [world,name] of Object.entries(WORLD_TITLES)) {
      const amount=data.visits.filter(v=>v.world===world).length;
      const card=el('div','cv-album-world');
      const activityCount=data.activities.filter(item=>item.world===world).length;
      card.append(el('strong','',name),el('span','',`방문한 장소 ${amount}곳 · 추억 ${activityCount}/4`));
      const latest=data.visits.filter(v=>v.world===world).at(-1);
      if(latest)card.append(el('p','cv-album-foot',`최근 방문 · ${albumAreaLabel(world,latest.area)}`));
      const places=el('div','cv-album-places');
      for(const visit of data.visits.filter(v=>v.world===world).slice(-5))
        places.append(el('span','',albumAreaLabel(world,visit.area)));
      card.append(places);
      worlds.append(card);
    }
    if(!data.people.length) peopleList.append(el('p','cv-album-empty','아직 이야기를 나눈 캐릭터가 없어. 가까이 가서 E를 눌러 대화해 봐.'));
    for(const person of [...data.people].reverse().slice(0,20))
      peopleList.append(el('span','',`${WORLD_TITLES[person.world]} · ${person.name}`));
    if(!data.activities.length)activityList.append(el('p','cv-album-empty',
      '주민과 장소에 도착해 공동 활동을 선택하면 추억이 기록돼.'));
    for(const item of [...data.activities].reverse()){
      const activity=resolveCompanionChoice(item.world,item.id);
      activityList.append(el('span','',
        `${WORLD_TITLES[item.world]} · ${activity?.memory??'함께한 추억'} · ${item.actor}`));
    }
    if(!data.photos.length) {
      photos.append(el('p','cv-album-empty','아직 촬영한 사진이 없어. O키로 사진 모드를 열고 Space를 눌러 첫 장면을 남겨 봐.'));
    }
    for(const item of [...data.photos].reverse()){
      const fig=el('figure','cv-album-shot');
      if(item.image){const img=el('img');img.src=item.image;img.alt=`${item.name} 미리보기`;img.loading='lazy';fig.append(img);}
      const label=el('figcaption','',`${WORLD_TITLES[item.world]??'영화관'} · ${item.name}`);
      label.append(el('small','',`${albumAreaLabel(item.world,item.area)} · ${day(item.date)}`));
      fig.append(label);photos.append(fig);
    }
  }
  function show() {if(open)return;previousFocus=document.activeElement;open=true;render();overlay.hidden=false;
    globalThis.dispatchEvent?.(new Event('blur'));close.focus({preventScroll:true});}
  function hide() {if(!open)return;open=false;overlay.hidden=true;previousFocus?.focus?.({preventScroll:true});}
  overlay.addEventListener('click',ev=>{if(ev.target===overlay)hide();});
  globalThis.addEventListener?.('cineverse-open-album',show);
  globalThis.addEventListener?.('cineverse-photo-saved',ev=>addPhoto(ev.detail));
  function handleKey(event) {
    if(!open)return false;
    if(event.code==='Escape'||event.code==='KeyJ'){hide();return true;}
    if(event.code==='Tab'){
      event.preventDefault();
      close.focus({preventScroll:true});
      return true;
    }
    return true; // Do not move the player while reading the album.
  }
  return {recordVisit:addVisit,recordEncounter,recordActivity,addPhoto,open:show,close:hide,handleKey,
    get openNow(){return open;},get data(){return normalizeJourneyAlbum(data);}};
}
