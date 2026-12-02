import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = file => readFileSync(new URL('../web/' + file, import.meta.url),'utf8');

test('gallery appears on the auditorium left wall and supports key and mouse interaction', () => {
  const room=source('cinema-screening-room.js');
  const core=source('portal-travel-core.js');
  const lobby=source('cinema-lobby.js');
  assert.match(room,/projectShowcase\.position\.set\(-11\.12, 4\.33, 4\.55\)/);
  assert.match(room,/projectShowcase\.rotation\.y = Math\.PI \/ 2/);
  assert.match(room,/galleryRay\.intersectObject\(plaqueFace,false\)/);
  assert.match(room,/event\.code==='KeyE'/);
  assert.match(room,/data-action="gallery"/);
  assert.match(core,/screeningRoom\.setProjectGalleryOpener/);
  assert.doesNotMatch(lobby,/lobby\.userData\.projectShowcase\s*=/);
});

test('lobby pets wear no accessories; film-world costumes remain', () => {
  const pets=source('worlds/pet-companion-core.js');
  assert.match(pets,/if \(scope === 'lobby'\) return root/);
  assert.match(pets,/scope === 'wizard'/);
  assert.match(pets,/scope === 'mario'/);
  assert.match(pets,/scope === 'frozen'/);
  assert.match(pets,/outfit = makePetCostume\(scope, petWidth, petHeight\)/);
});
