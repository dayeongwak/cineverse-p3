/** Per-resident friendship. Separate key preserves every legacy album/save slot.
 * Meeting a resident and choosing a distinct shared activity each count once.
 * Never creates quest flags, money, or inventory rewards. */
const SAVE_KEY = 'cineverse-resident-bonds-v1';
const FILMS = new Set(['wizard','mario','frozen']);
const MAX_RESIDENTS = 180;
const MAX_HISTORY = 8;
const VALID_ID = /^[a-zA-Z0-9-]{1,90}$/;
const VALID_ACTION = /^[a-zA-Z0-9-]{1,48}$/;

function safeId(world, actorId) {
  return FILMS.has(world) && VALID_ID.test(actorId ?? '') ? `${world}/${actorId}` : null;
}
export function bondTier(score) {
  if(score >= 4) return {level:3,label:'소중한 친구',next:null};
  if(score >= 3) return {level:2,label:'친한 사이',next:4};
  if(score >= 1) return {level:1,label:'아는 사이',next:3};
  return {level:0,label:'처음 만난 사이',next:1};
}
export function normalizeResidentBonds(raw) {
  const result = {};
  const entries = raw && typeof raw==='object' && !Array.isArray(raw) ? Object.entries(raw) : [];
  for(const [key,value] of entries.slice(-MAX_RESIDENTS)) {
    const [world,...parts] = key.split('/');
    if(!safeId(world,parts.join('/')) || !value || typeof value!=='object')continue;
    const history = [...new Set((Array.isArray(value.history)?value.history:[])
      .filter(id=>typeof id==='string' && VALID_ACTION.test(id)))].slice(0,MAX_HISTORY);
    result[key] = {
      name:String(value.name??'주민').slice(0,56),
      met:Boolean(value.met),
      history,
    };
  }
  return result;
}
export function createResidentBonds({storage=globalThis.localStorage}={}) {
  let data;
  try {data=normalizeResidentBonds(JSON.parse(storage?.getItem(SAVE_KEY)??'null'));}
  catch {data={};}
  const persist = () => {try {storage?.setItem(SAVE_KEY,JSON.stringify(data));return true;}catch{return false;}};
  const get = (world,id) => {
    const key=safeId(world,id);
    const rec=key ? data[key] : null;
    const points=rec ? Number(rec.met)+rec.history.length : 0;
    return {world,id,name:rec?.name??'주민',met:!!rec?.met,
      activities:rec?.history.length??0,points,...bondTier(points)};
  };
  function award(world,id,name,activity=null) {
    const key=safeId(world,id);
    if(!key || (activity!==null&&!VALID_ACTION.test(activity)))return false;
    const rec=data[key] ?? {name:String(name??'주민').slice(0,56),met:false,history:[]};
    if(Object.keys(data).length>=MAX_RESIDENTS && !data[key])return false;
    let changed=false;
    if(!rec.met){rec.met=true;changed=true;}
    if(activity!==null && !rec.history.includes(activity)){
      rec.history.push(activity);rec.history=rec.history.slice(-MAX_HISTORY);changed=true;
    }
    if(name)rec.name=String(name).slice(0,56);
    data[key]=rec;
    if(changed)persist();
    return changed;
  }
  return {
    get, level:(world,id)=>get(world,id).level,
    meet:(world,actor)=>actor ? award(world,actor.id,actor.name) : false,
    share:(detail)=>detail ? award(detail.world,detail.actorId,detail.actorName,detail.activityId) : false,
    entries:()=>Object.keys(data).map(key=>{
      const [world,id]=key.split('/');return get(world,id);
    }).sort((a,b)=>b.points-a.points || a.name.localeCompare(b.name,'ko')),
  };
}
