import test from 'node:test';
import assert from 'node:assert/strict';
import { DEV_FEATURES, featureOn, featureSnapshot, setFeature, setAllFeatures, resetFeatures } from '../web/developer-features.js';

test('developer settings have named controls without duplicates', () => {
  const keys = DEV_FEATURES.map(item => item.id);
  assert.ok(keys.length >= 20);
  assert.equal(new Set(keys).size, keys.length);
  for (const item of DEV_FEATURES) {
    assert.ok(item.label && item.detail && item.group);
    assert.equal(featureOn(item.id), item.id !== 'optionalChallenges');
  }
});

test('turning a feature OFF / ON affects the actual shared switch state', () => {
  assert.equal(setFeature('photo', false), true);
  assert.equal(featureOn('photo'), false);
  assert.equal(featureOn('selfie'), true, 'independent controls stay enabled');
  assert.equal(setFeature('photo', true), true);
  assert.equal(featureOn('photo'), true);
  assert.equal(setFeature('__unknown__', false), false);
  assert.equal(featureSnapshot().__unknown__, undefined);
});

test('turn all OFF then restore; core travel and save are not switchable', () => {
  setAllFeatures(false);
  assert.equal(DEV_FEATURES.every(item => !featureOn(item.id)), true);
  assert.equal(featureOn('coreTravel'), true);
  assert.equal(featureOn('saveProgress'), true);
  resetFeatures();
  assert.equal(DEV_FEATURES.every(item => featureOn(item.id)), true);
});
