import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { canInviteForWalk, walkStep, createNpcCompanionWalk } from '../web/worlds/npc-companion-walk.js';
import { chooseWorkplaceActor, createNpcWorkplaceLife } from '../web/worlds/npc-workplace-life.js';
import { createStage } from '../web/worlds/stage.js';
import fs from 'node:fs';

function actor(id, x = 0, z = 0) {
  const model = new THREE.Group();
  model.position.set(x, .025, z);
  model.visible = true;
  const root = new THREE.Group(); root.add(model);
  return { id, name: '마을 주민', model, floor: 0, height: 1.6, wait: 4,
    action: 'book', stride: 0, phase: 0, pose() {} };
}
function room(actors = []) {
  return { area: { id: 'mushroom', width: 60, depth: 60 }, colliders: [],
    cast: { actors } };
}

test('only room-local background actors can join, not story cast or leads', () => {
  const r = room();
  assert.equal(canInviteForWalk(actor('mario-mushroom-1'), r, 'mario'), true);
  assert.equal(canInviteForWalk(actor('peach'), r, 'mario'), false);
  assert.equal(canInviteForWalk(actor('story-standin-peach'), r, 'mario'), false);
  assert.equal(canInviteForWalk(actor('mario-jungle-1'), r, 'mario'), false);
});

test('following speed is bounded by timestep and never overshoots', () => {
  assert.deepEqual(walkStep({ x:0, z:0 }, { x:10, z:0 }, .1, 2),
    { x:.2, z:0, distance:.2 });
  assert.equal(walkStep({ x:0, z:0 }, { x:.3, z:0 }, 1, 2).x, .3);
  assert.equal(walkStep({ x:0, z:0 }, { x:2, z:0 }, -.1).distance, 0);
});

test('companion follows, pauses for modal UI, and returns to ordinary patrol', () => {
  const a = actor('mario-mushroom-2');
  const m = createNpcCompanionWalk(room([a]), 'mario');
  assert.equal(m.start(a), true);
  assert.equal(a.followingPlayer, true);
  assert.equal(m.options(a)[0][0].includes('마치기'), true);
  m.update(.08, 1, {x:3,z:0}, { playerYaw:0 });
  assert.ok(a.model.position.x > 0);
  const x = a.model.position.x;
  m.update(.08, 1.1, {x:3,z:0}, { busy:true });
  assert.equal(a.model.position.x, x);
  assert.equal(m.stop(), true);
  assert.equal(a.followingPlayer, false);
  assert.equal(m.current, null);
});

test('far away companion stops rather than teleporting', () => {
  const a = actor('mario-mushroom-2');
  const m = createNpcCompanionWalk(room([a]), 'mario');
  m.start(a);
  m.update(.016, 10, { x:23, z:0 });
  assert.equal(m.current, null);
  assert.equal(a.model.position.x, 0);
});

test('workplace vignette chooses waiting task-capable background actor only', () => {
  const a = actor('mario-mushroom-1', 1, 1);
  const b = actor('mario-mushroom-2', 3, 1);
  const lead = actor('peach', 0, 0);
  b.action = 'walk';
  assert.equal(chooseWorkplaceActor([a,b,lead], 'mario', 'mushroom', {x:0,z:0}), a);
  assert.equal(chooseWorkplaceActor([a,b,lead], 'mario', 'mushroom', {x:0,z:0}, [a]), null);
  a.followingPlayer = true;
  assert.equal(chooseWorkplaceActor([a], 'mario', 'mushroom', {x:0,z:0}), null);
});

test('room transitions, stories, dialogue and vehicle states are integrated', () => {
  const core = fs.readFileSync(new URL('../web/portal-travel-core.js', import.meta.url), 'utf8');
  const people = fs.readFileSync(new URL('../web/worlds/people.js', import.meta.url), 'utf8');
  assert.match(core, /room\.companionWalk = createNpcCompanionWalk/);
  assert.match(core, /room\.workplaceLife = createNpcWorkplaceLife/);
  assert.match(core, /oldRoom\.companionWalk\?\.stop\(\)/);
  assert.match(core, /current\.workplaceLife\?\.update/);
  assert.match(core, /current\.companionWalk\?\.update/);
  assert.match(core, /Boolean\(story\.busy\)/);
  assert.match(core, /room\?\.companionWalk\?\.options\(/);
  assert.match(people, /actor\.followingPlayer && actor !== conversation/);
});


test('animated workstation only appears while worker is idle and UI is unblocked', () => {
  const a = actor('mario-mushroom-3', 1, 1);
  a.action = 'book';
  const r = room([a]);
  r.group = new THREE.Group();
  r.s = createStage(r.group, []);
  const manager = createNpcWorkplaceLife(r, 'mario');
  const previous = a.model.position.clone();
  manager.update(.016, 5, {x:0,z:0});
  assert.equal(manager.current, a);
  const workstation = r.group.getObjectByName(`NPC-workstation-${a.id}-book`);
  assert.ok(workstation);
  assert.equal(workstation.visible, true);
  assert.equal(previous.distanceTo(a.model.position), 0);
  manager.update(.016, 5.1, {x:0,z:0}, {busy:true});
  assert.equal(manager.current, null);
  assert.equal(workstation.visible, false);
});
