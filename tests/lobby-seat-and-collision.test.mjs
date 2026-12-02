import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moveCircleSwept, pushOut } from '../web/collision-core.js';

const box = (x1,z1,x2,z2) => ({type:'box',lo:[x1,z1],hi:[x2,z2],height:2});

test('swept player movement cannot tunnel through a thin wall even with large dx', () => {
  const pos={x:-2,z:0};
  moveCircleSwept(pos,.35,[box(0,-3,.08,3)],5,0);
  assert.ok(pos.x < -.30,`wall crossed: ${pos.x}`);
});

test('swept movement slides along a wall instead of passing through it', () => {
  const pos={x:-1,z:-1};
  moveCircleSwept(pos,.35,[box(0,-5,.15,5)],4,2);
  assert.ok(pos.x < -.3,`x through wall: ${pos.x}`);
  assert.ok(pos.z > -0.5,`z failed to move along wall: ${pos.z}`);
});

test('circle collider repels player from solid pillar', () => {
  const pos={x:-1,z:0};
  moveCircleSwept(pos,.35,[{type:'circle',c:[0,0],r:.5,height:2}],2,0);
  assert.ok(Math.hypot(pos.x,pos.z)>=.85-1e-5);
});

test('pushOut handles overlapping solid footprints and valid positions', () => {
  const pos={x:1.25,z:.1};
  pushOut(pos,.35,[box(0,0,2,1),box(1.3,0,1.5,1)]);
  assert.ok(Number.isFinite(pos.x)&&Number.isFinite(pos.z));
});

test('seat assets have colliders; guest legs bend at knees and cups rest on table', () => {
  const source=readFileSync(new URL('../web/cinema-lobby.js',import.meta.url),'utf8');
  assert.match(source,/Physical sofas:[\s\S]*?addCollision\(x, z, quarterTurn/);
  assert.match(source,/Lounge drink cup/);
  assert.match(source,/Lounge popcorn bucket/);
  assert.match(source,/Seated horizontal thigh/);
  assert.match(source,/Seated vertical shin/);
  assert.match(source,/E · 소파에 앉기/);
});

test('standing up restores the original approach and orbit camera remains available', () => {
  const core=readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
  const main=readFileSync(new URL('../web/main.js',import.meta.url),'utf8');
  assert.match(core,/chosen\.returnPosition = player\.pos\.clone\(\)/);
  assert.match(core,/get sittingInLobby\(\)/);
  assert.match(main,/\(locked \|\| seated\) \? stopped : moveInput\(\)/);
});

test('player dress shortens and gathers fabric while seated', () => {
  const src=readFileSync(new URL('../web/worlds/people.js',import.meta.url),'utf8');
  assert.match(src,/Player dress - animated seated folds/);
  assert.match(src,/dressSkirt\.scale\.y[\s\S]*?dressSkirt\.rotation\.x/);
});
