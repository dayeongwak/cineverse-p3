import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

const lobby = read('web/cinema-lobby.js');
const exhibits = read('web/cinema-exhibits.js');
const menu = read('web/clean-hud.js');
const styles = read('web/polished-experience.css');
const html = read('index.html');

test('lobby prioritizes screening-room doors and informative posters rather than portal surfaces', () => {
  for (const id of ['wizard', 'mario', 'frozen']) assert.match(lobby, new RegExp(`id: '${id}'`));
  assert.doesNotMatch(lobby, /addFilmstripBand\(/);
  assert.doesNotMatch(lobby, /addProjectorBeam\(/);
  assert.doesNotMatch(lobby, /CINEMATIC LOBBY · NOW SHOWING/);
  assert.doesNotMatch(lobby, /const medallion =/);
  assert.match(lobby, /PointLight\(portal\.color, 1\.3, 6\)/);
  assert.match(lobby, /Screening Room Velvet Door/);
  assert.match(lobby, /surface\.visible = false/);
});

test('original cinematic posters preserve information and interaction without cluttering art', () => {
  assert.match(exhibits, /function drawPoster\(/);
  assert.match(exhibits, /new THREE\.CanvasTexture\(canvas\)/);
  assert.match(exhibits, /surface\.userData\.filmId=film\.id/);
  assert.doesNotMatch(exhibits, /PRESS E NEARBY/);
  assert.doesNotMatch(exhibits, /const curtainLeft=/);
  assert.doesNotMatch(exhibits, /const spotA=/);
  assert.match(exhibits, /제작 정보와 권리 안내/);
  assert.match(exhibits, /공식 영화 정보/);
});

test('game menu groups primary actions and optionally reveals secondary actions', () => {
  assert.match(menu, /mw-menu-section-title/);
  assert.match(menu, /const more = document\.createElement\('details'\)/);
  assert.match(menu, /moreGrid/);
  for (const hook of ['#world-inventory-button','#world-shop-button','.cinema-wardrobe-button','#help-toggle'])
    assert.ok(menu.includes(hook), `${hook} must remain reachable`);
  assert.match(menu, /KeyU/);
  assert.match(menu, /more\.open = false/);
  assert.match(menu, /focusables/);
});

test('polished experience protects gameplay readability and comfortable controls', () => {
  assert.match(html, /polished-experience\.css/);
  assert.match(styles, /\.world-dialogue-buttons button/);
  assert.match(styles, /min-height: 43px/);
  assert.match(styles, /max-height: min\(66dvh, 570px\)/);
  assert.match(styles, /@media \(max-width: 600px\)/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(html, /mw-help-more/);
  assert.match(html, /고급 조작과 세계별 단축키 보기/);
});
