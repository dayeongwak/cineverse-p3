import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBroomFlight } from '../web/worlds/broom-flight.js';

function fixture(obstacles = []) {
  const obj = new THREE.Group();
  const player = { obj, get pos(){ return obj.position; } };
  const broom = createBroomFlight(player);
  const room = { area: {width: 35, depth: 35}, colliders: obstacles };
  return {player, broom, room};
}

function fly(f, seconds = 1.6, keys = new Set(['KeyW','Space'])) {
  for (let i=0; i<Math.ceil(seconds*60); i++) {
    f.broom.update(1/60,keys);
  }
}

test('E landing is a vertical descent at the present position, not a reversed flight path', () => {
  const f = fixture();
  f.player.pos.set(-2.2,0,3.1);
  f.broom.start(f.room);
  fly(f);
  const before = f.player.pos.clone();
  assert.ok(before.y > 1.0 && before.z > 3.1);
  assert.equal(f.broom.land(), true);
  assert.equal(f.broom.land(), true, 'Repeated E must not start another action');

  let landed = false;
  for(let i=0;i<360;i++) {
    landed = f.broom.update(1/60, new Set(['KeyW'])) || landed;
    assert.ok(Math.abs(f.player.pos.x-before.x)<1e-6, 'X must never rewind to the start');
    assert.ok(Math.abs(f.player.pos.z-before.z)<1e-6, 'Z must never rewind to the start');
    if(landed) break;
  }
  assert.equal(landed,true);
  assert.equal(f.broom.active,false);
  assert.equal(f.player.pos.y,0);
  assert.ok(Math.abs(f.player.pos.z - 3.1) > 0.15, 'The player must not teleport to take-off');
});

test('Landing above a building is denied, never rerouted or teleported', () => {
  const obstacles=[{type:'box',lo:[1,-1],hi:[4,1],height:4}];
  const f = fixture(obstacles);
  f.player.pos.set(0,0,0);
  f.broom.start(f.room);
  f.player.pos.set(2,7,0);
  const before=f.player.pos.clone();
  assert.equal(f.broom.land(),false);
  assert.equal(f.broom.landingBlocked,true);
  assert.ok(f.broom.active);
  f.broom.update(1/60,new Set());
  assert.ok(f.player.pos.distanceTo(before)<.3,'Blocked landing must not launch auto travel');
  f.player.pos.set(6,7,0);
  assert.equal(f.broom.land(),true);
  assert.equal(f.broom.landingBlocked,false);
});

test('Stopping a broom for a map or room transition does not restore the old take-off position',()=>{
  const f=fixture();
  f.player.pos.set(-4,0,-3);
  f.broom.start(f.room);
  f.player.pos.set(5,3,7);
  f.broom.stop();
  assert.equal(f.broom.active,false);
  assert.equal(f.player.pos.x,5);
  assert.equal(f.player.pos.z,7);
});

test('The broom prompt promises landing here, not returning to its start point', async()=>{
  const {readFileSync}=await import('node:fs');
  const {fileURLToPath}=await import('node:url');
  const {resolve,dirname}=await import('node:path');
  const core=readFileSync(resolve(dirname(fileURLToPath(import.meta.url)),'../web/portal-travel-core.js'),'utf8');
  assert.match(core,/E 현재 위치 착륙/);
  assert.doesNotMatch(core,/E 출발점 착륙/);
});
