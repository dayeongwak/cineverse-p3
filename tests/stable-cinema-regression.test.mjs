import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = async name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('normal game launcher uses static built server, not auto-reload/HMR', async () => {
  const pkg=JSON.parse(await source('package.json'));
  assert.match(pkg.scripts.dev,/start-game\.mjs/);
  assert.doesNotMatch(pkg.scripts.dev,/vite|--force/);
  assert.match(pkg.scripts['dev:hot'],/vite/);
});
test('left wall contains ticket and popcorn counters; right poster wall is separate', async () => {
  const lobby=await source('web/cinema-lobby.js');
  const exhibit=await source('web/cinema-exhibits.js');
  assert.match(lobby,/stand\.position\.set\(-21\.45/);
  assert.match(lobby,/wallCounter\(-12\.2,'BOX OFFICE'/);
  assert.match(lobby,/wallCounter\(1\.65,'POPCORN & SNACKS'/);
  assert.match(exhibit,/side: 'right'/);
  assert.doesNotMatch(lobby,/box\('Rear theatre accent'/);
  assert.doesNotMatch(lobby,/rounded\('Main Title'/);
});
test('popcorn and juice rest on left snack counter, not old right-wall ghost counter',async()=>{
  const sourceText=await source('web/worlds/item-models.js');
  for(const id of ['popcorn','juice']){
    const line=sourceText.split('\n').find(s=>s.includes(`id: '${id}'`));
    assert.ok(line,`${id} missing`);
    const x=Number(line.match(/x: (-?\d+\.?\d*)/)?.[1]);
    const y=Number(line.match(/y: (-?\d+\.?\d*)/)?.[1]);
    const z=Number(line.match(/z: (-?\d+\.?\d*)/)?.[1]);
    assert.ok(x< -19 && x > -22,`${id} x=${x}`);
    assert.ok(z>-1 && z<5,`${id} z=${z}`);
    assert.ok(y>=1.22 && y<=1.26,`${id} y=${y}`);
  }
});
test('old saved snack spawn positions are migrated rather than floating',async()=>{
  const save=await source('web/worlds/world-save.js');
  assert.match(save,/legacySnack/);
  assert.match(save,/fromOldCounter/);
  assert.match(save,/1\.235/);
});
