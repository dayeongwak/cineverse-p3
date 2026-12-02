import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = file => readFileSync(new URL('../web/' + file, import.meta.url),'utf8');

test('gallery is on the left wall OUTSIDE the screening-room door; E opens it from lobby', () => {
  const room=source('cinema-screening-room.js');
  const core=source('portal-travel-core.js');
  const lobby=source('cinema-lobby.js');
  const gallery=source('cinema-project-gallery.js');
  assert.match(lobby,/Lobby screening-door left-wall gallery/);
  assert.match(lobby,/galleryWall\.position\.set\(x - 8\.2, 4\.05, z \+ \.24\)/);
  assert.match(lobby,/lobby\.userData\.projectGallerySpot/);
  assert.match(core,/function lobbyProjectGalleryAction\(\)/);
  assert.match(core,/projectGallery\.open\(\)/);
  assert.match(gallery,/e\.code==='KeyE'/);
  assert.doesNotMatch(room,/Left auditorium wall \/ CINEVERSE graphics gallery/);
  assert.doesNotMatch(room,/data-action="gallery"/);
});

test('gallery content uses report-style declarative Korean, without informal endings',()=>{
  const gallery=source('cinema-project-gallery.js');
  for(const word of ['서론','본론','결론','문제 정의','PBR','성능 개선']) {
    assert.ok(gallery.includes(word), word);
  }
  assert.doesNotMatch(gallery, /했어\.|예제야\.|있어\.|계획이야\.|요약본이야\.|갱신해\.|보고서에는|AI 사용 내역/);
});

test('lobby pets wear no accessories; film-world costumes remain', () => {
  const pets=source('worlds/pet-companion-core.js');
  assert.match(pets,/if \(scope === 'lobby'\) return root/);
  assert.match(pets,/scope === 'wizard'/);
  assert.match(pets,/scope === 'mario'/);
  assert.match(pets,/scope === 'frozen'/);
  assert.match(pets,/outfit = makePetCostume\(scope, petWidth, petHeight\)/);
});
