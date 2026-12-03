import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { moveCircleSwept } from '../web/collision-core.js';
import { createStage } from '../web/worlds/stage.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { KINGS_CROSS_TRACKS } from '../web/worlds/railway-set.js';
import { createTrainBoards, collectTrainRoutes, nearbyTrain } from '../web/worlds/train-boarding.js';

const PLAYER_RADIUS = 0.35;

function station(id) {
  const group = new THREE.Group();
  const s = createStage(group, []);
  // Geometry and collider tests should not need a browser canvas to render labels.
  s.label = () => new THREE.Object3D();
  const area = hogwartsLayout.byId[id];
  const ctx = { area, s, group, features: [], interactables: [], trainBodies: [] };
  area.build(ctx);
  return ctx;
}

function occupies(c, x, z) {
  return c.type === 'box' && c.lo[0] <= x && c.hi[0] >= x &&
    c.lo[1] <= z && c.hi[1] >= z;
}

test('King\'s Cross: both rendered trains have solid player collisions', () => {
  const ctx = station('kingsCross');
  const trains = ctx.s.group.getObjectsByProperty('name', 'Full station train');
  assert.equal(trains.length, 2);
  for (const trackX of KINGS_CROSS_TRACKS.slice(-2)) {
    assert.ok(ctx.s.colliders.some(c => occupies(c, trackX, 0)),
      `Missing hull on track x=${trackX}`);
    const approach = new THREE.Vector3(trackX - 3.0, 0, 0);
    moveCircleSwept(approach, PLAYER_RADIUS, ctx.s.colliders, 6.0, 0);
    assert.ok(approach.x < trackX - 1.25,
      `Player passed through train at x=${trackX}: got ${approach.x}`);
  }
});

test('King\'s Cross: the 9¾ brick passage between tracks 9 and 10 stays walkable', () => {
  const ctx = station('kingsCross');
  const gateX = 30.4;
  assert.equal(ctx.s.colliders.some(c => occupies(c, gateX, 0)), false);
  const player = new THREE.Vector3(gateX, 0, 10);
  moveCircleSwept(player, PLAYER_RADIUS, ctx.s.colliders, 0, -20);
  assert.ok(Math.abs(player.x - gateX) < .001);
  assert.ok(player.z < -9.9, `9¾ corridor obstructed at z=${player.z}`);
});

test('9¾ platform: locomotive, tender, connections and back coach block walking', () => {
  const ctx = station('platform');
  for (const x of [-11.62, -6.45, -4.385, 8.47, 11.30]) {
    assert.ok(ctx.s.colliders.some(c => occupies(c, x, -5.2)),
      `Decorative train part at x=${x} has no collider`);
  }
  const engineApproach = new THREE.Vector3(-11.62, 0, -1.5);
  moveCircleSwept(engineApproach, PLAYER_RADIUS, ctx.s.colliders, 0, -6.5);
  assert.ok(engineApproach.z > -3.6,
    `Player crossed the locomotive wall at z=${engineApproach.z}`);
});

test('9¾ platform: both E-boarding coach doors remain reachable from the deck', () => {
  const ctx = station('platform');
  const boards = createTrainBoards(ctx, 'wizard');
  assert.equal(boards.length, 2);
  assert.deepEqual(boards.map(b => b.door.x), [-.7, 5.35]);
  assert.ok(boards.every(b => b.root.getObjectByName('Train door')));
  const routes = collectTrainRoutes(boards, ctx.trainBodies);
  for (const board of boards) {
    const outside = board.door.clone().addScaledVector(board.outward, .80);
    assert.ok(!ctx.s.colliders.some(c => occupies(c, outside.x, outside.z)),
      `Boarding approach blocked: x=${outside.x}`);
    assert.ok(nearbyTrain(routes, outside, 0),
      `E boarding out of range: x=${outside.x}`);
  }
});
