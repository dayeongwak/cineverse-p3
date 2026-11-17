
import { readWardrobe } from './avatar-style.js';

const SAVE_KEY = 'movie-worlds-progress-v1';

function knownStrings(values) {
  return Array.isArray(values)
    ? [...new Set(values.filter(value => typeof value === 'string' && value.length <= 32))]
    : [];
}

function readFixtures(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([key, state]) => /^[a-z0-9-]{3,40}$/.test(key) && typeof state === 'boolean')
    .slice(0, 128));
}

function readItems(value) {
  if (!value || typeof value !== 'object') return {};
  const entries = [];
  for (const [key, item] of Object.entries(value)) {
    if (!/^[a-z-]{2,24}$/.test(key) || !item || typeof item !== 'object') continue;
    if (item.place === 'held' || item.place === 'used' || item.place === 'bag') entries.push([key, { place: item.place }]);
    if (item.place === 'ground' && /^[a-zA-Z]{2,24}$/.test(item.area)
      && [item.x, item.y, item.z].every(n => Number.isFinite(n) && Math.abs(n) <= 60)) {
      entries.push([key, { place: 'ground', area: item.area, x: item.x, y: item.y, z: item.z }]);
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
    fixtures: readFixtures(saved?.fixtures),
    runes: knownStrings(saved?.runes),
    lanterns: knownStrings(saved?.lanterns),
    memories: knownStrings(saved?.memories),
    marioCoins: knownStrings(saved?.marioCoins),
    marioSpent: Number.isSafeInteger(saved?.marioSpent) && saved.marioSpent >= 0 && saved.marioSpent <= 4 ? saved.marioSpent : 0,
    bestKartLap: Number.isFinite(saved?.bestKartLap) && saved.bestKartLap > 0 ? saved.bestKartLap : null,
    hogwartsHouse: ['gryffindor','ravenclaw','hufflepuff','slytherin'].includes(saved?.hogwartsHouse) ? saved.hogwartsHouse : null,
    quidditchBest: Number.isFinite(saved?.quidditchBest) && saved.quidditchBest > 0 ? saved.quidditchBest : null,
    quidditchWins: Number.isSafeInteger(saved?.quidditchWins) && saved.quidditchWins >= 0 ? Math.min(999,saved.quidditchWins) : 0,
    marioJumpBest: Number.isFinite(saved?.marioJumpBest) && saved.marioJumpBest > 0 ? saved.marioJumpBest : null,
    marioJumpWins: Number.isSafeInteger(saved?.marioJumpWins) && saved.marioJumpWins >= 0 ? Math.min(999,saved.marioJumpWins) : 0,
    heroKartWins: Number.isSafeInteger(saved?.heroKartWins) && saved.heroKartWins >= 0 ? Math.min(999,saved.heroKartWins) : 0,
    spiritChores: saved?.spiritChores === true,
    emotionTogether: saved?.emotionTogether === true,
    frozenTogether: saved?.frozenTogether === true,
    // Narrative progress is optional and is separate from free-roam activities.
    storyChapters: Object.fromEntries(['wizard','spirit','emotion','mario','frozen']
      .map(world => [world, Number.isSafeInteger(saved?.storyChapters?.[world])
        ? Math.min(16, Math.max(0,saved.storyChapters[world])) : 0])),
    storyChoices: Object.fromEntries(Object.entries(saved?.storyChoices &&
      typeof saved.storyChoices === 'object' && !Array.isArray(saved.storyChoices)
      ? saved.storyChoices : {}).filter(([world, choice]) =>
        ['wizard','spirit','emotion','mario','frozen'].includes(world)
        && typeof choice === 'string' && /^[a-z]{2,16}$/.test(choice))),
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
