import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  shouldCastStageShadow, shouldCastInstancedShadow, shouldApplyScreenGrade,
} from '../web/worlds/visual-performance-policy.js';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('thin floor tiles and broad paving slabs do not cast sun shadows', () => {
  assert.equal(shouldCastStageShadow(2, .03, 2, true), false);
  assert.equal(shouldCastStageShadow(20, .12, 10, true), false);
  assert.equal(shouldCastStageShadow(5, 2.7, .12, true), true); // door/wall
  assert.equal(shouldCastStageShadow(1.1, .21, 1.1, true), true); // raised step
  assert.equal(shouldCastStageShadow(.08, .08, .08, false), false);
});

test('instanced floor paving does not produce redundant shadow atlas draw calls', () => {
  assert.equal(shouldCastInstancedShadow([.953, .031, .896]), false);
  assert.equal(shouldCastInstancedShadow([2.5, .035, 3.5]), false);
  assert.equal(shouldCastInstancedShadow([1.2, 2.4, .4]), true);
  assert.equal(shouldCastInstancedShadow([1.2, 2.4, .4], true), false);
});

test('performance mode disables full-screen browser grade while preserving lighting', () => {
  assert.equal(shouldApplyScreenGrade('performance'), false);
  assert.equal(shouldApplyScreenGrade('auto'), true);
  assert.equal(shouldApplyScreenGrade('quality'), true);
  const stage = source('../web/worlds/stage.js');
  const director = source('../web/worlds/graphics-director.js');
  assert.match(stage, /shouldCastStageShadow\(w, h, d, geometry === boxGeometry\)/);
  assert.match(stage, /shouldCastInstancedShadow\(dimensions, vary\)/);
  assert.match(director, /overlay\.wrap\.style\.display = shouldGrade/);
  assert.match(director, /renderer\.domElement\.style\.filter = 'none'/);
});
