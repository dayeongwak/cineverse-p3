import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLASSES_SEQUENCE, glassesBeat } from '../web/cinema-glasses-flow.js';

const roomSource = readFileSync(new URL('../web/cinema-screening-room.js', import.meta.url), 'utf8');

test('older saved developer settings cannot silently disable cinema autoplay', async () => {
  const oldStorage = globalThis.localStorage;
  const stored = new Map([['cineverse-developer-features-v1', JSON.stringify({ cinemaAutoEnter: false, music: false })]]);
  globalThis.localStorage = { getItem(k) { return stored.get(k) ?? null; }, setItem(k,v) { stored.set(k,v); } };
  try {
    const dev = await import('../web/developer-features.js?autoplay-legacy-20261202');
    assert.equal(dev.featureOn('cinemaAutoEnter'), true, 'old settings must restore automatic glasses and entry');
    assert.equal(dev.featureOn('music'), false, 'unrelated saved preferences should survive migration');
    assert.equal(dev.DEV_FEATURE_KEY, 'cineverse-developer-features-v2');
    // A new explicit choice is still supported by developer tools.
    dev.setFeature('cinemaAutoEnter', false);
    assert.equal(dev.featureOn('cinemaAutoEnter'), false);
    assert.equal(JSON.parse(stored.get(dev.DEV_FEATURE_KEY)).cinemaAutoEnter, false);
    const again = await import('../web/developer-features.js?autoplay-new-choice-20261202');
    assert.equal(again.featureOn('cinemaAutoEnter'), false, 'explicit v2 settings persist');
    dev.setFeature('cinemaAutoEnter', true);
  } finally {
    if (oldStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = oldStorage;
  }
});

test('cinema has an automatic wearing stage followed by a complete 3D stage before entry', () => {
  const start = GLASSES_SEQUENCE.twoDSeconds;
  assert.equal(glassesBeat(start - .01, null).glassesOn, false);
  assert.equal(glassesBeat(start + GLASSES_SEQUENCE.puttingOnSeconds + .01, start).glassesOn, true);
  const atEntrance = start + GLASSES_SEQUENCE.puttingOnSeconds + GLASSES_SEQUENCE.popOutSeconds + GLASSES_SEQUENCE.minimum3DSeconds + .01;
  const beat = glassesBeat(atEntrance, start);
  assert.equal(beat.reveal, 1);
  assert.ok(beat.immersiveSeconds >= GLASSES_SEQUENCE.minimum3DSeconds);
  assert.match(roomSource, /featureOn\('cinemaAutoEnter'\)&&autoEnterArmed&&glassesAt===null&&time>=GLASSES_SEQUENCE.twoDSeconds\)\s*wear3DGlasses\(\)/);
  assert.match(roomSource, /featureOn\('cinemaAutoEnter'\)&&autoEnterArmed&&beat.immersiveSeconds>=GLASSES_SEQUENCE.minimum3DSeconds/);
  assert.match(roomSource, /\)\) enter\(\);/);
});

test('no 3D glasses button is shown as a required action during automatic playback', () => {
  assert.match(roomSource, /glassButton\.hidden=featureOn\('cinemaAutoEnter'\)\|\|glassesAt!==null/);
  assert.match(roomSource, /autoEnterArmed=featureOn\('cinemaAutoEnter'\)/);
  assert.match(roomSource, /requestedWorld=current/);
});
