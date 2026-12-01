import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rainbowWidthAt } from '../web/worlds/rainbow-race-rules.js';
import {
  hasRainbowGuard, RAINBOW_GUARD_SPANS, rainbowSafeLateral,
  resolveRainbowEdge,
} from '../web/worlds/rainbow-guard-rules.js';

const source = readFileSync(new URL('../web/worlds/mario-kart.js', import.meta.url), 'utf8');

// Physical guard and the visible rail use the same guard spans and track width.
test('visible guards protect broad spans and expose the four intentionally narrow bends', () => {
  for (const u of [.06, .25, .5, .75, .91]) assert.equal(hasRainbowGuard(u), true, `protected ${u}`);
  for (const u of [.17, .435, .68, .83]) assert.equal(hasRainbowGuard(u), false, `unguarded ${u}`);
  assert.equal(hasRainbowGuard(Number.NaN), false);
  assert.equal(hasRainbowGuard(1.06), hasRainbowGuard(.06));
  assert.ok(RAINBOW_GUARD_SPANS.length >= 4);
});

test('normal driving stays clear while contact with the guard pushes the kart back', () => {
  const u = .26;
  assert.equal(resolveRainbowEdge(0, u).kind, 'clear');
  const limit = rainbowSafeLateral(u);
  assert.equal(resolveRainbowEdge(limit, u).kind, 'clear');
  const hit = resolveRainbowEdge(limit + .31, u);
  assert.equal(hit.kind, 'guard');
  assert.equal(hit.lateral, limit);
  assert.ok(hit.amount > 0);
  const leftHit = resolveRainbowEdge(-limit - .31, u);
  assert.equal(leftHit.kind, 'guard');
  assert.equal(leftHit.lateral, -limit);
  assert.ok(limit < rainbowWidthAt(u) / 2 - .6, 'wheels stay within the edge');
});

test('missing a gap falls; invalid coordinates cannot keep a kart on the road', () => {
  for (const u of [.17, .435, .68, .83]) {
    const limit = rainbowSafeLateral(u);
    assert.equal(resolveRainbowEdge(limit + .05, u).kind, 'fall');
    assert.equal(resolveRainbowEdge(-limit - .05, u).kind, 'fall');
    assert.equal(resolveRainbowEdge(0, u).kind, 'clear');
  }
  assert.equal(resolveRainbowEdge(Infinity, .4).kind, 'fall');
  assert.equal(resolveRainbowEdge(0, Infinity).kind, 'fall');
});

test('rail surface, collision decision and camera all share sampled road frames', () => {
  assert.match(source, /function guardPanelGeometry\(/);
  assert.match(source, /hasRainbowGuard\(\(i - \.5\) \/ SEGMENTS\)/);
  assert.match(source, /const edge = resolveRainbowEdge\(lateral, Math\.min\(\.999999, distance \/ TRACK_LENGTH\)\)/);
  assert.match(source, /const midEdge = resolveRainbowEdge\(/);
  assert.match(source, /function updateTrackCamera\(/);
  assert.match(source, /roadFrame\(behind \/ TRACK_LENGTH, cameraBack/);
  assert.match(source, /roadFrame\(ahead \/ TRACK_LENGTH, cameraAhead/);
  assert.match(source, /function beginFall\(/);
  assert.match(source, /fallVelocity\.y -= 21 \* dt/);
  assert.match(source, /buildRainbowGuards\(s\);/);
});
