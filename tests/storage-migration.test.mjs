import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateProjectStorage } from '../web/storage-migration.js';
test('renaming preserves existing saves and newer settings', () => {
  const old = ['movie', 'worlds'].join('-');
  const data = new Map([[old+'-progress-v1', '{"coins":42}'], [old+'-settings-v1', 'old'], ['cineverse-settings-v1', 'new']]);
  const storage = {get length(){return data.size;}, key(i){return [...data.keys()][i];}, getItem(k){return data.get(k) ?? null;}, setItem(k,v){data.set(k,v);}};
  migrateProjectStorage(storage);
  assert.equal(data.get('cineverse-progress-v1'), '{"coins":42}');
  assert.equal(data.get('cineverse-settings-v1'), 'new');
  migrateProjectStorage(storage);
  assert.equal(data.get('cineverse-progress-v1'), '{"coins":42}');
});
