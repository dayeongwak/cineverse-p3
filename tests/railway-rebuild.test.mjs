import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { THEMES, roomBoundary } from '../web/worlds/architecture.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { createTrainBoards } from '../web/worlds/train-boarding.js';
import { buildKingsCrossRailway, STATION_RAIL_OPENINGS,
  KINGS_CROSS_TRACKS, PLATFORM_NINE_SIGN_X, PLATFORM_TEN_SIGN_X, NINE_THREE_QUARTERS } from '../web/worlds/railway-set.js';

const previousDocument=globalThis.document;
const context=new Proxy({}, {get:(_,key)=>{
  if(key==='getImageData')return (x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(180)});
  if(key==='createLinearGradient'||key==='createRadialGradient')return ()=>({addColorStop(){}});
  if(key==='measureText')return ()=>({width:20});
  return ()=>{};
}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
test.after(()=>{globalThis.document=previousDocument;});

function room(id, actualBoundary = false) {
  const original = hogwartsLayout.byId[id];
  const area = actualBoundary ? { ...original, indoor: false } : original;
  const group = new THREE.Group();
  const s = createStage(group, []);
  const labels = [];
  s.label = text => { labels.push(text); return new THREE.Object3D(); };
  const ctx = { area, theme: THEMES[area.theme], s, labels,
    features: [], interactables: [], trainBodies: [] };
  return ctx;
}
function count(group, name) {
  let total = 0;
  group.traverse(obj => { if (obj.name === name) total++; });
  return total;
}

test('킹스크로스는 10개 실제 선로, 11개 승강장 바닥, 기관차부터 후미까지 연결된 열차 두 편', () => {
  const ctx = room('kingsCross');
  const gates = JSON.stringify(ctx.area.gates);
  ctx.area.build(ctx);
  assert.equal(count(ctx.s.group, 'Railway track · recessed ballast sleepers and rails'), 10);
  assert.equal(count(ctx.s.group, 'Raised station platform'), 11);
  assert.equal(count(ctx.s.group, 'Full station train'), 2);
  assert.equal(count(ctx.s.group, 'Detailed steam locomotive'), 2);
  assert.equal(count(ctx.s.group, 'Train tender · coal wagon'), 2);
  assert.equal(count(ctx.s.group, 'Train carriage · passenger coach'), 8);
  assert.ok(count(ctx.s.group, 'Articulated bellows connection') >= 8);
  assert.equal(count(ctx.s.group, 'Unmarked brick barrier between platforms 9 and 10'), 1);
  assert.equal(count(ctx.s.group, 'Platform 9¾ pass-through brick pillar'), 0);
  assert.equal(JSON.stringify(ctx.area.gates), gates);
});

test('킹스크로스의 비밀 통로는 9번과 10번 사이 무표지 벽돌 기둥이며 9¾ 표시가 없음', () => {
  const ctx = room('kingsCross');
  ctx.area.build(ctx);
  for (let i = 1; i <= 10; i++) {
    assert.equal(count(ctx.s.group, `Platform pillar ${i}`), 1, String(i));
  }
  const nine = ctx.s.group.getObjectByName('Platform pillar 9');
  const ten = ctx.s.group.getObjectByName('Platform pillar 10');
  const portal = ctx.s.group.getObjectByName('Unmarked brick barrier between platforms 9 and 10');
  assert.ok(nine && ten && portal);
  assert.ok(nine.children.some(obj => obj.isMesh && obj.position.z > -14.1));
  assert.ok(nine.children.some(obj => obj.position.x === PLATFORM_NINE_SIGN_X));
  assert.ok(ten.children.some(obj => obj.position.x === PLATFORM_TEN_SIGN_X));
  assert.equal(ctx.area.gates.find(g => g.target === 'platform').x, NINE_THREE_QUARTERS.x);
  assert.equal(ctx.labels.includes('9¾'), false);
  assert.ok(!ctx.features.some(f => String(f.label).includes('9¾')));
  const x9 = nine.children.find(child => child.isMesh)?.position.x;
  const x10 = ten.children.find(child => child.isMesh)?.position.x;
  const xBarrier = portal.children.find(child => child.isMesh)?.position.x;
  assert.ok(x9 < xBarrier && xBarrier < x10, 'ordinary barrier must lie between platforms 9 and 10');
  assert.ok(Math.abs(xBarrier - NINE_THREE_QUARTERS.x) < 0.001);
});

test('트랙이 양끝 벽을 실제로 통과할 수 있도록 벽/충돌체의 구멍이 남아 있음', () => {
  const ctx = room('kingsCross', true);
  roomBoundary(ctx);
  assert.equal(STATION_RAIL_OPENINGS.length, 10);
  assert.deepEqual(STATION_RAIL_OPENINGS.map(s => s.offset), KINGS_CROSS_TRACKS);
  const north = -ctx.area.depth / 2;
  const south = ctx.area.depth / 2;
  for (const x of KINGS_CROSS_TRACKS) {
    for (const z of [north, south]) {
      const blocked = ctx.s.colliders.some(c => c.type === 'box' &&
        c.lo[0] <= x && c.hi[0] >= x && c.lo[1] <= z && c.hi[1] >= z);
      assert.equal(blocked, false, `${x},${z}: rail opening must be clear`);
    }
  }
  assert.equal(count(ctx.s.group, '3D 철도 승강장 벽'), 0);
});

test('9¾ 별도 승강장에서 원래 객차 문 2개·탑승·역 이동이 보존됨', () => {
  const ctx = room('platform');
  ctx.area.build(ctx);
  assert.equal(count(ctx.s.group, 'Detailed steam locomotive'), 1);
  assert.equal(count(ctx.s.group, 'Railway track · recessed ballast sleepers and rails'), 1);
  assert.equal(count(ctx.s.group, 'Platform 9¾ pass-through brick pillar'), 1);
  assert.equal(ctx.area.trainDoors.length, 2);
  const boards = createTrainBoards(ctx, 'wizard');
  assert.equal(boards.length, 2);
  assert.ok(boards.every(board => board.root.getObjectByName('Train door')));
  assert.ok(ctx.area.gates.some(g => g.effect === 'train' && g.mode === 'ride'));
  assert.equal(count(ctx.s.group, 'Open hinged entrance to kingsCross'), 0);
});

test('같은 철도 장식을 두 번 생성하지 않음', () => {
  const ctx = room('kingsCross');
  ctx.area.build(ctx);
  const before = count(ctx.s.group, 'Full station train');
  buildKingsCrossRailway(ctx);
  assert.equal(count(ctx.s.group, 'Full station train'), before);
});

test('9¾의 호그와트 급행열차 선로도 승강장 동쪽/서쪽 벽에 실제 개구부가 있음', () => {
  const ctx = room('platform', true);
  roomBoundary(ctx);
  const half = ctx.area.width / 2;
  for (const x of [-half, half]) {
    const z = -5.2;
    assert.equal(ctx.s.colliders.some(c => c.type === 'box' &&
      c.lo[0] <= x && c.hi[0] >= x && c.lo[1] <= z && c.hi[1] >= z), false);
  }
});
