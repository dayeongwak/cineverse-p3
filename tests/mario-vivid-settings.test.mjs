import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filmColorFor } from '../web/worlds/film-color-bible.js';
const read = path => readFileSync(new URL(`../web/${path}`, import.meta.url), 'utf8');

test('Mushroom Kingdom: bright sky-blue daylight with vivid primary palette', () => {
  const look = filmColorFor('mario','mushroom');
  const grade = read('worlds/graphics-director.js');
  const main = read('main.js');
  const layout = read('worlds/layout-mario.js');
  assert.ok(look.filter.saturation >= 1.2);
  assert.ok(look.filter.contrast >= 1.07);
  assert.ok(look.filter.brightness >= 1.0 && look.filter.brightness <= 1.05);
  assert.ok(look.exposure >= .97 && look.exposure <= 1.02);
  assert.ok(look.envIntensity >= .65 && look.envIntensity <= .78);
  assert.match(grade, /profile\.exposure = Math\.max\(profile\.exposure/);
  assert.match(main, /world === 'mario' && \['mushroom', 'peachTraining'\]/);
  assert.match(main, /world === 'mario' && \['mushroom'/);
  assert.match(layout, /'#e52636'/, 'vivid red mushroom roof');
  assert.match(layout, /'#2676e3'/, 'vivid blue mushroom roof');
});

test('developer switches persist, appear in existing settings, and gate runtime behavior', () => {
  const dev = read('developer-features.js');
  const settings = read('worlds/game-progression.js');
  const hud = read('clean-hud.js');
  const main = read('main.js');
  const portal = read('portal-travel-core.js');
  const cinema = read('cinema-screening-room.js');
  assert.match(dev, /localStorage\?\.setItem\(DEV_FEATURE_KEY/);
  assert.match(dev, /setAllFeatures\(false\)/);
  assert.match(settings, /mountDeveloperSettings/);
  assert.match(hud, /개발자 설정/);
  for (const key of ['shadows','pets','weather','sparkles','footprints','photo','selfie','miniGames']) {
    assert.ok(main.includes(`featureOn('${key}')`), `${key} is wired into the main game loop`);
  }
  assert.doesNotMatch(dev, /id:'colorGrade'/);
  assert.doesNotMatch(main, /featureOn\('colorGrade'\)/);
  assert.match(portal, /featureOn\('npcDialogue'\)/);
  assert.match(portal, /featureOn\('map'\)/);
  assert.match(cinema, /featureOn\('cinemaAutoEnter'\)/);
});
