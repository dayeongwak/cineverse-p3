export function migrateProjectStorage(storage) {
  if (!storage) return;
  const previousPrefix = ['movie', 'worlds'].join('-') + '-';
  const entries = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(previousPrefix)) entries.push([key, storage.getItem(key)]);
  }
  for (const [key, value] of entries) {
    const next = 'cineverse-' + key.slice(previousPrefix.length);
    if (storage.getItem(next) === null && value !== null) storage.setItem(next, value);
  }
}
try { migrateProjectStorage(globalThis.localStorage); } catch { /* Browser storage may be disabled. */ }
