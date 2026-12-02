import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const lobby = readFileSync(new URL('../web/cinema-lobby.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../web/main.js', import.meta.url), 'utf8');

test('lobby controller exposes its group and userData for main startup', () => {
  assert.match(lobby, /return\s*\{\s*group:\s*lobby,\s*userData:\s*lobby\.userData,\s*update\s*\(/);
  assert.match(lobby, /lobby\.userData\.loungeGuests\s*=\s*loungeGuests/);
  assert.match(lobby, /lobby\.userData\.cinemaStaff\s*=\s*cinemaStaff/);
});

test('startup reads optional lobby guest/staff lists safely', () => {
  assert.match(main, /cinema\?\.userData\?\.loungeGuests\s*\?\?\s*\[\]/);
  assert.match(main, /cinema\?\.userData\?\.cinemaStaff\s*\?\?\s*\[\]/);
});

test('controller still supports existing update contract', () => {
  assert.match(lobby, /update\(time\)\s*\{/);
  assert.match(main, /cinema\.update\(/);
});
