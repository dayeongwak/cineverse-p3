import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL(`../web/${name}`,import.meta.url),'utf8');

test('U-shaped lounge uses three inward-facing sofas and keeps aisle side open', () => {
  const lobby=read('cinema-lobby.js');
  assert.match(lobby,/const back = addLoungeSeat\(wallX, z, towardRoom, 3\.38, 3\)/);
  assert.match(lobby,/const left = addLoungeSeat\(frontX, z - 1\.88, 0, 2\.08, 2\)/);
  assert.match(lobby,/const right = addLoungeSeat\(frontX, z \+ 1\.88, Math\.PI, 2\.08, 2\)/);
  assert.doesNotMatch(lobby,/addCollision\(x, z - 0\.25, 3\.35, 2\.8/);
  assert.match(lobby,/yaw: rotationY,/);
});

test('cinema gallery is located to the left of lobby screening entrance, not in the auditorium',()=>{
  const lobby=read('cinema-lobby.js');
  const room=read('cinema-screening-room.js');
  const menu=read('clean-hud.js');
  const core=read('portal-travel-core.js');
  const gallery=read('cinema-project-gallery.js');
  assert.match(lobby,/Lobby screening-door left-wall gallery/);
  assert.match(lobby,/lobby\.userData\.projectGallerySpot/);
  assert.doesNotMatch(room,/Left auditorium wall \/ CINEVERSE graphics gallery/);
  assert.doesNotMatch(room,/data-action="gallery"/);
  assert.match(core,/function lobbyProjectGalleryAction/);
  assert.match(gallery,/cpg-cards/);
  assert.doesNotMatch(menu,/과제 목적 · 구현 포인트|제출 관점 체크|과제 포인트가 한눈에/);
  assert.doesNotMatch(menu,/🎮 3D 체험/);
  assert.match(menu,/developerButton/);
});

test('glasses camera pulls back enough to see a human hand-to-face action',()=>{
  const cinema=read('cinema-screening-room.js');
  assert.match(cinema,/faceView=new THREE\.Vector3\(-3\.90,2\.70,-1\.60\)/);
  assert.match(cinema,/beat\.phase==='wearing-glasses' \? 49/);
});

test('Mario mushroom scene has bright blue sky and film-specific exposure',()=>{
  const main=read('main.js');
  const architecture=read('worlds/architecture.js');
  const lighting=read('worlds/film-lighting.js');
  assert.match(main,/Math\.max\(\.97, base\)/);
  assert.match(architecture,/marioMeadow: palette\('#75c8f4','#42b653'/);
  assert.match(lighting,/marioMeadow: domain\('#75c6f1', '#a4dff4'/);
});

test('selfie has working grid toggle, visible arm poses, draggable panel and close X',()=>{
  const photo=read('worlds/cinematic-photo.js');
  const set=read('worlds/npc-selfie.js');
  assert.doesNotMatch(photo,/\.movie-photo-selfie \.movie-photo-grid \{display:none!important/);
  assert.match(photo,/\.movie-photo-grid\[hidden\] \{display:none!important/);
  assert.match(photo,/grid\.hidden = false;/);
  assert.match(photo,/gridButton\.click\(\)/);
  assert.match(photo,/movie-photo-panel-close/);
  assert.match(photo,/panelHeader\.addEventListener\('pointerdown'/);
  assert.match(photo,/panelHeader\.addEventListener\('pointermove'/);
  assert.match(photo,/closeX\.addEventListener\('click', closeMode\)/);
  assert.match(set,/findSelfieRig/);
  assert.match(set,/left\.rotation\.x=-1\.32/);
  assert.match(set,/right\.rotation\.z=2\.35/);
  assert.match(set,/addCheekAccent/);
});
