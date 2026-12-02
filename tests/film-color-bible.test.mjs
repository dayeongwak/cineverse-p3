import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FILM_COLOR_BIBLE, filmColorFor, filmExposureFor, filmNightBlend,
} from '../web/worlds/film-color-bible.js';

const source = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

function hexRgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map(n => parseInt(value.slice(n, n + 2), 16));
}

function perceivedBrightness(hex) {
  const [r, g, b] = hexRgb(hex);
  return .2126 * r + .7152 * g + .0722 * b;
}

test('All active worlds have an explicit film palette and exposure', () => {
  for (const world of ['wizard', 'mario', 'frozen']) {
    const look = FILM_COLOR_BIBLE[world]?.default;
    assert.ok(look, `${world} has a default`);
    assert.match(look.background, /^#[0-9a-f]{6}$/i);
    assert.match(look.fogColor, /^#[0-9a-f]{6}$/i);
    assert.match(look.sunColor, /^#[0-9a-f]{6}$/i);
    assert.ok(look.exposure > .75 && look.exposure < 1.2);
    assert.ok(look.filter.brightness >= .80 && look.filter.brightness < 1.1);
  }
});

test('Mushroom Kingdom is bright poster-blue with neutral light; Peach Castle stays warm', () => {
  const sky = filmColorFor('mario', 'mushroom');
  const interior = filmColorFor('mario', 'peachCastle');
  assert.ok(perceivedBrightness(sky.background) > 175 && perceivedBrightness(sky.background) < 220);
  assert.ok(perceivedBrightness(sky.fogColor) > 190 && perceivedBrightness(sky.fogColor) < 240);
  assert.ok(sky.filter.saturation >= 1.20 && sky.filter.saturation <= 1.30);
  assert.ok(sky.filter.contrast >= 1.07 && sky.filter.contrast <= 1.12);
  assert.ok(sky.exposure >= .95 && sky.exposure <= 1.05);
  assert.ok(sky.envIntensity >= .65 && sky.envIntensity <= .76);
  assert.ok(hexRgb(interior.background)[0] > hexRgb(interior.background)[1]);
  assert.notEqual(interior.background, sky.background);
});

test('Rainbow Road and Dark Lands never inherit bright mushroom sky', () => {
  const mushroom = filmColorFor('mario', 'mushroom');
  for (const id of ['rainbow', 'darklands']) {
    const look = filmColorFor('mario', id);
    assert.ok(perceivedBrightness(look.background) < perceivedBrightness(mushroom.background) * .55);
    assert.notEqual(look.exposure, mushroom.exposure);
  }
});

test('Hogwarts keeps warm Great Hall glow separate from cool grounds', () => {
  const hall = filmColorFor('wizard', 'great');
  const grounds = filmColorFor('wizard', 'grounds');
  const [r, g, b] = hexRgb(hall.sunColor);
  assert.ok(r > b * 1.3 && g > b * 1.03);
  assert.notEqual(hall.background, grounds.background);
  assert.ok(perceivedBrightness(hall.background) < perceivedBrightness(grounds.background));
});

test('Frozen has distinct warm Arendelle / cold mountain / luminous palace', () => {
  const market = filmColorFor('frozen', 'market');
  const mountain = filmColorFor('frozen', 'mountain');
  const palace = filmColorFor('frozen', 'iceHall');
  assert.notEqual(market.sunColor, mountain.sunColor);
  assert.notEqual(mountain.background, palace.background);
  assert.notEqual(palace.fogColor, mountain.fogColor);
  assert.ok(hexRgb(palace.fogColor)[2] > hexRgb(palace.fogColor)[0]);
  assert.ok(palace.envIntensity > mountain.envIntensity);
});

test('Cinema clock retains movie colour, but nighttime is still possible', () => {
  assert.equal(filmNightBlend('mario', 'mushroom', 1, false), 0);
  assert.equal(filmNightBlend('wizard', 'grounds', 1, false), 0);
  assert.ok(filmNightBlend('mario', 'mushroom', 0, false) < filmNightBlend('wizard', 'grounds', 0, false));
  assert.ok(filmNightBlend('frozen', 'mountain', 0, false) > 0);
  assert.ok(filmNightBlend('wizard', 'great', 0, true) < .2);
  assert.ok(filmExposureFor('mario', 'mushroom') > filmExposureFor('mario', 'rainbow'));
});

test('Grade, sky/lighting, clock and per-room exposure consume the same palette', () => {
  const director = source('web/worlds/graphics-director.js');
  const lighting = source('web/worlds/film-lighting.js');
  const clock = source('web/worlds/day-night-cycle.js');
  const main = source('web/main.js');
  assert.match(director, /filmColorFor\(world, area\)/);
  assert.match(lighting, /filmColorFor\(filmWorld, area\.id\)/);
  assert.match(clock, /filmNightBlend\(world, area, light\.daylight, indoor\)/);
  assert.match(main, /FILM_EXPOSURE\(filmScope, filmArea\)/);
  assert.match(lighting, /const profile = \(dusk && room\.area\.theme !== 'marioMeadow'\) \? \{/);
});

test('Film-accurate palette does not allocate new animated objects or extra lamps', () => {
  const src = source('web/worlds/film-color-bible.js');
  assert.doesNotMatch(src, /new THREE\.|requestAnimationFrame|document\.|PointLight|SpotLight/);
  assert.equal(filmColorFor('spirit', 'bridge'), null);
});
