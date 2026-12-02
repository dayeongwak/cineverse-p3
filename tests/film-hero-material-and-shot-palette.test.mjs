import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filmColorFor } from '../web/worlds/film-color-bible.js';

const read = relative => readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i, i + 2), 16));

test('Cinema hero room geometry/material passes are connected but no collision or story code is modified', () => {
  const hogwarts = read('web/worlds/layout-hogwarts.js');
  const mario = read('web/worlds/layout-mario.js');
  const frozen = read('web/worlds/layout-frozen.js');
  const hero = read('web/worlds/film-hero-material-pass.js');
  assert.match(hogwarts, /addGreatHallFilmMaterialPass\(s\.group\)/);
  assert.match(mario, /addPeachThroneFilmMaterialPass\(s\.group\)/);
  assert.match(frozen, /addIceHallFilmMaterialPass\(s\.group\)/);
  for (const name of ['GreatHallFilmMaterialPass','PeachThroneFilmMaterialPass','IceHallFilmMaterialPass']) {
    assert.match(hero, new RegExp(`export function add${name}\\(`));
  }
  assert.match(hero, /InstancedMesh/);
  assert.doesNotMatch(hero, /\bs\.solid\(|\bcollision\(|\brequestAnimationFrame\(/);
});

test('Peach stained glass, Hogwarts walnut, Elsa facet materials have distinct PBR behavior', () => {
  const source = read('web/worlds/film-hero-material-pass.js');
  assert.match(source, /new THREE\.MeshPhysicalMaterial/);
  assert.match(source, /new THREE\.RingGeometry/);
  assert.match(source, /Great Hall walnut wainscot panels/);
  assert.match(source, /Peach rose window translucent colored glass/);
  assert.match(source, /Ice Hall lavender secondary edge prism/);
  assert.match(source, /depthWrite: false/);
  assert.match(source, /roughness: \.095/);
  assert.match(source, /HERO_MATERIAL_COLORS/);
});

test('Shot-specific grading covers all active movie-world areas, with distinct tones', () => {
  const wizard = ['entry','great','stairs','alley','platform','kingsCross','station','library','charms','dungeon','mirror','corridor','chess','relic','grounds','lake','forest'];
  const mario = ['mushroom','peachCastle','peachGallery','peachTraining','jungle','rainbow','darklands','bowserKeep'];
  const frozen = ['market','causeway','docks','court','foyer','chapel','gallery','bedroom','ballroom','forest','post','shop','icefield','trolls','mountain','iceHall','balcony','ravine'];
  for (const [world, shots] of [['wizard',wizard], ['mario',mario], ['frozen',frozen]]) {
    for (const room of shots) {
      const look = filmColorFor(world, room);
      assert.ok(look && look.background.startsWith('#'), `${world}.${room}`);
      assert.ok(look.exposure > .78 && look.exposure < 1.2, `${world}.${room}: exposure`);
    }
  }
  const hall = rgb(filmColorFor('wizard', 'great').sunColor);
  assert.ok(hall[0] > hall[2] * 1.25, 'Hogwarts hall is warm, not cold blue');
  const peach = rgb(filmColorFor('mario', 'peachCastle').background);
  assert.ok(peach[0] > peach[1] && peach[2] > peach[1], 'Peach hall blush and lavender backdrop');
  const ice = rgb(filmColorFor('frozen', 'iceHall').background);
  assert.ok(ice[2] > ice[0] * 1.35, 'Ice palace has deep blue background');
  assert.notEqual(filmColorFor('frozen', 'market'), filmColorFor('frozen', 'iceHall'));
});

test('Film lighting never self-references a grade during its own initializer', () => {
  const source = read('web/worlds/film-lighting.js');
  const base = source.indexOf('const baseGrade = {');
  const grade = source.indexOf('const grade = {', base);
  assert.ok(base > 0 && grade > base);
  const initializer = source.slice(grade, source.indexOf('\n  };', grade));
  assert.doesNotMatch(initializer, /grade\.reflection/);
  assert.match(initializer, /baseGrade\.reflection/);
});
