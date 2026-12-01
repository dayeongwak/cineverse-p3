import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../web/worlds/', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');

test('active films retain authored scenery without detached beauty overlays', () => {
  const base = read('film-design.js');
  const beauty = read('beauty-pass.js');
  const art = read('world-art-details.js');
  assert.match(base, /wizard:\s*wizardArt, frozen:\s*frozenArt/);
  assert.match(base, /createSnowfall\(ctx\.s\.group/);
  assert.doesNotMatch(base, /decorateBeautyPass\(ctx, world\)/);
  assert.match(beauty, /addWorldArtDetails\(ctx, family, root\)/);
  for (const world of ['wizard', 'spirit', 'emotion', 'mario', 'frozen']) {
    assert.match(art, new RegExp(`function ${world}\\(ctx, root\\)`));
  }
  assert.ok(existsSync(new URL('world-art-details.js', root)));
});

test('additional set dressing does not add colliders or override movement gates', () => {
  const art = read('world-art-details.js');
  for (const forbidden of ['s.solid(', 'colliders.push(', 's.wall(', 'ctx.features.push(', 'ctx.interactables.push(']) {
    assert.equal(art.includes(forbidden), false, forbidden);
  }
  assert.match(art, /InstancedMesh/);
  assert.match(art, /area\.id === 'rainbow'/);
  assert.match(art, /\['snow', 'ice'\]\.includes\(area\.theme\)/);
});

test('old decoration lights are capped and the Mario racetrack is not covered by floor bands', () => {
  const beauty = read('beauty-pass.js');
  assert.match(beauty, /if \(i !== 0\) continue/);
  const pointLightCalls = beauty.match(/s\.cylinderLight\(/g) ?? [];
  assert.equal(pointLightCalls.length, 1, 'only ribbon center has 2 lamps, not 10+ candles');
  assert.match(beauty, /area\.id === 'rainbow' \? 0 : bands\.length/);
});
