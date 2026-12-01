import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const menu = read('web/clean-hud.js');
const hud = read('web/hud-layout.js');
const main = read('web/main.js');
const economy = read('web/worlds/world-economy.js');
const progress = read('web/worlds/game-progression.js');

test('gameplay shows minimap objective and E prompt, hiding secondary panels', () => {
  for (const selector of ['#movie-clock','#movie-progress-hud','.movie-pet-hud','#world-tools-dock','.cinema-wardrobe-button','#hud','#hw-spell-hud'])
    assert.ok(menu.includes(selector), `${selector} is not folded`);
  assert.ok(!menu.includes('body.mw-clean-ui #world-map-small { display:none'), 'minimap must remain available');
  assert.match(main, /import '\.\/clean-hud\.js';/);
  assert.match(hud, /const cleanMenu = select\('#mw-menu-trigger'\)/);
  assert.match(hud, /if \(visible\(cleanMenu\)\)/);
});

test('one menu opens existing inventory shop wardrobe pet map spellbook settings and help', () => {
  for (const selector of ['#world-inventory-button','#world-shop-button','.cinema-wardrobe-button','#mw-settings-open','#help-toggle'])
    assert.ok(menu.includes(selector), `missing original hook ${selector}`);
  for (const code of ['KeyP','KeyU','Tab','KeyL','KeyO']) assert.ok(menu.includes(code), `missing ${code}`);
  assert.match(menu, /aria-modal','true'/);
  assert.match(menu, /focusables/);
});

test('progress and clock editing use existing save system, not duplicate state', () => {
  assert.match(menu, /#mw-level-claim/);
  assert.match(menu, /byId\('movie-clock-manual'\)/);
  assert.match(menu, /byId\('movie-clock-speed'\)/);
  assert.match(menu, /dispatchEvent\(new Event\('change'/);
  assert.match(progress, /mw-menu-trigger/);
  assert.match(economy, /mw-menu-trigger/);
});

test('world tools polling less frequently and runtime context menu receives map events', () => {
  assert.doesNotMatch(economy, /positionDock,\s*350/);
  assert.match(economy, /positionDock,\s*1500/);
  assert.match(menu, /movie-worlds-location/);
});
