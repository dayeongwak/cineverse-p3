const SAVE_KEY = 'movie-worlds-progress-v1';
const ANIMALS = ['fox', 'rabbit', 'bear'];

function knownStrings(values) {
  return Array.isArray(values)
    ? [...new Set(values.filter(value => typeof value === 'string' && value.length <= 32))]
    : [];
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
