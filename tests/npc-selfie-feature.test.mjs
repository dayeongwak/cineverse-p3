import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const file = async path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('NPC selfie uses a dedicated shortcut; the existing pet P key is preserved', async () => {
  const main=await file('web/main.js');
  const hud=await file('web/clean-hud.js');
  const photo=await file('web/worlds/cinematic-photo.js');
  assert.match(main, /e\.code === 'KeyO' && e\.shiftKey/);
  assert.match(main, /photoMode\.openSelfie\(cam\)/);
  assert.match(hud, /'🐾 펫':'pets'/);
  assert.match(main, /KeyP/);
  assert.match(hud, /'🤳 NPC 셀카', 'Shift\+O'/);
  assert.match(photo, /case 'KeyO': if \(event\.shiftKey\)/);
});

test('the film and lobby use original existing NPC meshes without changing their positions', async () => {
  const portal=await file('web/portal-travel-core.js');
  const selfie=await file('web/worlds/npc-selfie.js');
  assert.match(portal, /get selfieGuests\(\)/);
  assert.match(portal, /userData\.cinemaStaff/);
  assert.match(portal, /room\.cast\?\.actors/);
  assert.match(selfie, /cloneSkinned\(root\)/);
  assert.match(selfie, /sourceModel\.visible = false/);
  assert.match(selfie, /entry\.object\.visible = entry\.visible/);
  assert.match(selfie, /SELFIE_INVITE_DISTANCE = 9/);
  assert.match(selfie, /MAX_SELFIE_GUESTS = 3/);
});

test('selfie takes portrait PNG, includes themed decorations and writes to existing photo album', async () => {
  const photo=await file('web/worlds/cinematic-photo.js');
  const selfie=await file('web/worlds/npc-selfie.js');
  assert.match(photo, /shape = 'portrait'/);
  assert.match(photo, /drawSelfieDecoration\(ctx/);
  assert.match(photo, /'CINEVERSE_Selfie'/);
  assert.match(photo, /cineverse-photo-saved/);
  assert.match(photo, /new Set\(selfieGuests\.slice\(0, 2\)/);
  assert.match(selfie, /'Selfie floating pink heart'/);
  assert.match(selfie, /export const SELFIE_POSES/);
});
