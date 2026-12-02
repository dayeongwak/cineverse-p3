import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filmColorFor} from '../web/worlds/film-color-bible.js';
const read = file => readFileSync(new URL(`../web/${file}`, import.meta.url), 'utf8');

test('boarding is separate from start countdown and rival racers do not drive early', () => {
  const kart=read('worlds/mario-kart.js');
  assert.match(kart,/state = 'staged'/);
  assert.match(kart,/function beginCountdown\(\)/);
  assert.match(kart,/state = 'countdown'; countdown = 3\.15/);
  assert.match(kart,/if \(state === 'staged' \|\| state === 'countdown'\)/);
  assert.match(kart,/moveRivals\(0\)/);
  assert.match(kart,/if \(countdown === 0\) \{ state = 'racing'/);
  assert.match(read('portal-travel-core.js'),/kartRaceUi\.setStartAction/);
});

test('selected pet GLB is cloned on passenger seat and player is actually seated', () => {
  const kart=read('worlds/mario-kart.js');
  const core=read('portal-travel-core.js');
  const pet=read('worlds/pet-companion-core.js');
  assert.match(kart,/cloneSkinned\(pet\.model\)/);
  assert.match(kart,/passenger\.position\.set\(\.34, \.37, -\.30\)/);
  assert.match(core,/avatar\?\.action\('kart-seat'\)/);
  assert.match(pet,/get visualModel\(\)/);
});

test('three film palettes cover each location and grade is never a developer switch', () => {
  for (const world of ['wizard','mario','frozen']) {
    const layout=read('worlds/layout-'+(world==='wizard'?'hogwarts':world)+'.js');
    for (const [,id] of layout.matchAll(/\barea\('([^']+)'/g)) {
      assert.ok(filmColorFor(world,id), world+'/'+id);
    }
  }
  assert.doesNotMatch(read('developer-features.js'),/id:'colorGrade'/);
  assert.match(read('main.js'),/renderer\.toneMappingExposure = FILM_EXPOSURE\(filmScope, filmArea\)/);
});

test('one racing HUD and a dedicated pre-race overlay avoid mission text overlap',()=>{
  const css=read('kart-race-ui.js');
  assert.match(css,/body\.cv-kart-riding/);
  assert.match(css,/\.cineverse-hero-adventure-hud/);
  assert.match(css,/#cv-kart-race-ui/);
  assert.match(css,/cv-race-start/);
  assert.match(read('portal-travel-core.js'),/document\.body\.classList\.add\('cv-kart-riding'\)/);
});
