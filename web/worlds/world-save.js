import { readWardrobe } from './avatar-style.js';

const SAVE_KEY = 'movie-worlds-progress-v1';
const ANIMALS = ['fox', 'rabbit', 'bear'];

function knownStrings(values) {
  return Array.isArray(values)
    ? [...new Set(values.filter(value => typeof value === 'string' && value.length <= 32))]
    : [];
}

function readItems(value) {
  if(!value||typeof value!=='object')return {};
  const entries=[];
  for(const [key,item] of Object.entries(value)){
    if(!/^[a-z-]{2,24}$/.test(key)||!item||typeof item!=='object')continue;
    if(item.place==='held'||item.place==='used')entries.push([key,{place:item.place}]);
    if(item.place==='ground'&&/^[a-zA-Z]{2,24}$/.test(item.area)
      && [item.x,item.y,item.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=60)){
      entries.push([key,{place:'ground',area:item.area,x:item.x,y:item.y,z:item.z}]);
    }
  }
  return Object.fromEntries(entries);
}

export function createWorldSave(storage) {
  let saved;
  try {
    storage ??= globalThis.localStorage;
    saved = JSON.parse(storage?.getItem(SAVE_KEY) ?? 'null');
  } catch {
    saved = null;
  }

  const state = {
    ...readWardrobe(saved),
    items: readItems(saved?.items),
    animal: ANIMALS.includes(saved?.animal) ? saved.animal : 'fox',
    runes: knownStrings(saved?.runes),
    lanterns: knownStrings(saved?.lanterns),
    memories: knownStrings(saved?.memories),
    deliveries: knownStrings(saved?.deliveries),
    parcel: typeof saved?.parcel === 'string' ? saved.parcel : null,
    emotion: typeof saved?.emotion === 'string' ? saved.emotion : null,
    dusk: saved?.dusk === true,
    levitationUses: Number.isSafeInteger(saved?.levitationUses) && saved.levitationUses > 0
      ? saved.levitationUses : 0,
  };
  const save = () => {
    try { storage?.setItem(SAVE_KEY, JSON.stringify(state)); }
    catch { /* The current session still progresses when storage is unavailable. */ }
  };
  return { state, save };
}
