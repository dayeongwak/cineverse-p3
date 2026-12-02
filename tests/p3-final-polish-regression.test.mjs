import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLASSES_SEQUENCE} from '../web/cinema-glasses-flow.js';
import {DEV_FEATURES,featureOn,setAllFeatures,resetFeatures} from '../web/developer-features.js';
const src=path=>readFileSync(new URL(`../web/${path}`,import.meta.url),'utf8');

test('Gallery is outside the screening room and includes report outline',()=>{
  const gallery=src('cinema-project-gallery.js');
  const lobby=src('cinema-lobby.js');
  const room=src('cinema-screening-room.js');
  const core=src('portal-travel-core.js');
  assert.match(lobby,/Lobby screening-door left-wall gallery/);
  assert.match(lobby,/lobby\.userData\.projectGallerySpot/);
  assert.doesNotMatch(room,/projectShowcase\.position/);
  assert.doesNotMatch(room,/data-action="gallery"/);
  assert.match(core,/function lobbyProjectGalleryAction/);
  assert.doesNotMatch(gallery, /보고서에는|AI 사용 내역|cpg-footer/);
  for (const term of ['서론','본론','결론','문제 정의','디자인 과정','PBR','성능 개선','아쉬운 점','향후 계획','Starter Pack'])
    assert.ok(gallery.includes(term),`${term} not found`);
});

test('Theatre quickly goes from 2D to a wider visible glasses shot',()=>{
  assert.ok(GLASSES_SEQUENCE.twoDSeconds<=3.5);
  assert.ok(GLASSES_SEQUENCE.puttingOnSeconds>=1.5);
  const room=src('cinema-screening-room.js');
  assert.match(room,/const faceView=new THREE.Vector3\(-3\.90/);
  assert.match(room,/const desiredFov=beat\.phase==='wearing-glasses' \? 49/);
});

test('Appearance is synced to personal identity immediately in any film',()=>{
  const core=src('portal-travel-core.js');
  assert.match(core,/if \(appearance && look && key !== 'lobby'\)/);
  assert.match(core,/applyAvatar\(\);/);
  assert.match(core,/progress\.save\(\);/);
});

test('Developer settings can grant test items without breaking core saving',()=>{
  const dev=src('developer-features.js');
  const progress=src('worlds/game-progression.js');
  for (const option of ['전체 상점 아이템 획득','모든 3D 소품 가방에 넣기','모든 수집품 30개','코인 · XP 추가','영화 세트 해금'])
    assert.ok(dev.includes(option),option);
  assert.match(progress,/mountDeveloperSettings\(overlay\.querySelector\('section'\), \{state,save\}\)/);
  assert.ok(DEV_FEATURES.length>=20);
  assert.equal(featureOn('optionalChallenges'),false);
  setAllFeatures(true); assert.equal(featureOn('optionalChallenges'),true);
  resetFeatures();
});

test('Unrelated coin challenge is gone, relic helper is brief, pet label uncluttered',()=>{
  const mini=src('worlds/cineverse-activities.js');
  assert.doesNotMatch(mini,/코인 수집 챌린지/);
  assert.match(mini,/featureOn\('optionalChallenges'\)/);
  assert.match(src('worlds/film-relic-exploration.js'),/elapsed>hintUntil/);
  assert.doesNotMatch(src('worlds/pet-companion-core.js'),/공통 성장/);
});

test('Peach Castle exits face the Mushroom Kingdom and HUD title avoids interaction',()=>{
  const core=src('portal-travel-core.js');
  const style=src('presentation-finish.css');
  const hud=src('hud-layout.js');
  assert.match(core,/cameraYaw = fromPeachCastleDoor\s*\? Math\.PI/);
  assert.match(core,/player\.obj\.rotation\.y = fromPeachCastleDoor\s*\? 0/);
  assert.match(style,/#cineverse-place-name:not\(\[hidden\]\)/);
  assert.match(hud,/#cineverse-place-name:not\(\[hidden\]\)/);
  assert.match(style,/\.wardrobe-world-tabs,.wardrobe-character-options\{gap:11px/);
});
