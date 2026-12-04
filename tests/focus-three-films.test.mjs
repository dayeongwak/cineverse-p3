import test from 'node:test';
import {CINEMA_FILMS} from '../web/cinema-exhibits.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {FEATURED_NPC_PROFILES, MARIO_PROFILE, adjustFeaturedHuman, adjustFeaturedMario} from '../web/worlds/focused-cast-proportions.js';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(base, path), 'utf8');

test('focused cinema activates exactly the three requested films', () => {
  const src=read('web/cinema-lobby.js');
  const block=src.match(/export const CINEMA_PORTALS = Object\.freeze\(\[([\s\S]*?)\]\);/);
  assert.ok(block,'focused portal declaration');
  assert.deepEqual([...block[1].matchAll(/id:\s*'([^']+)'/g)].map(m=>m[1]),['wizard','mario','frozen']);
  assert.match(read('web/portal-travel-core.js'), /CINEMA_PORTALS\.map\(/);
  assert.doesNotMatch(read('web/portal-travel-core.js'), /import \{ spiritedLayout \}|import \{ emotionLayout \}/);
});

test('only three film posters and saved legacy material is preserved', () => {
  const src=read('web/cinema-exhibits.js');
  assert.deepEqual(CINEMA_FILMS.map(f=>f.id),['wizard','mario','frozen']);
  assert.ok(CINEMA_FILMS.every(f=>f.official.startsWith('https://')&&f.rights&&f.title));
  const save=read('web/worlds/world-save.js');
  assert.match(save,/spirit/);
  assert.match(save,/emotion/);
});

test('3D sign sizes stay bounded and labels remain readable at close range', () => {
  const src=read('web/worlds/stage.js');
  assert.match(src,/Math\.min\(2\.65, Math\.max\(1\.25, width \* \.44\)\)/);
  assert.match(src,/depthWrite: false, depthTest: false, transparent: true, opacity: 1/);
  assert.match(src,/sprite\.renderOrder = 900/);
});

test('temporary location name is short-lived and no full-sized chapter overlay', () => {
  const notice=read('web/location-visuals.js');
  const css=read('web/world-ui.css');
  assert.match(notice,/recovered \? 1800 : 1200/);
  assert.match(css, /#movie-location-chapter \.movie-chapter-title \{ font-size: 12px/);
  assert.match(css, /#movie-location-chapter \.movie-chapter-hint \{ display: none/);
});

test('multiple old visual effects and duplicate costume layers are not added', () => {
  const design=read('web/worlds/film-design.js');
  const architecture=read('web/worlds/architecture.js');
  const human=read('web/worlds/people.js');
  const mario=read('web/worlds/mario-people.js');
  assert.doesNotMatch(design,/decorateBeautyPass\(/);
  assert.doesNotMatch(design,/addCinematicAtmosphere\(/);
  assert.doesNotMatch(architecture, /\sdecorateCinematicDetails\(ctx,world\);/);
  assert.doesNotMatch(human,/^\s*addHeroSilhouette\(/m);
  assert.doesNotMatch(mario,/^\s*addHeroSilhouette\(/m);
});

test('important cast proportions preserve original rig pivots', () => {
  for(const id of ['harry','hermione','ron','elsa','anna','kristoff']) assert.ok(FEATURED_NPC_PROFILES[id]);
  const head={scale:{x:1.1,y:1.1,z:1.1}};
  assert.equal(adjustFeaturedHuman('harry',head),true);
  assert.ok(head.scale.x<1.1);
  assert.equal(adjustFeaturedHuman('unknown',head),false);
  const root={scale:{x:1,y:1,z:1}};
  const peach={scale:{set(x,y,z){this.x=x;this.y=y;this.z=z;}}};
  assert.ok(MARIO_PROFILE.peach);
  assert.equal(adjustFeaturedMario('peach',root,peach),true);
  assert.ok(root.scale.x<1);
  assert.equal(peach.scale.y,1.04);
});
