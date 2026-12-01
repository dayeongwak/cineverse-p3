import test from 'node:test';
import assert from 'node:assert/strict';
import { isArrivalClear, safeRoomArrival, inspectWorldRoutes } from '../web/worlds/navigation-safety.js';
import { readFileSync } from 'node:fs';

const area = {id:'lobby',width:20,depth:18,spawn:[0,3],gates:[]};
const gate = {key:5,target:'lobby',x:0,z:9,dx:0,dz:1,width:3,floor:0,floorY:0};

test('arrivals avoid furniture blocking normal 2.05 m door spawn', () => {
  const colliders=[{type:'box',lo:[-1,6.4],hi:[1,7.6],height:2}];
  const arrival=safeRoomArrival(area,colliders,gate,.35);
  assert.ok(arrival);
  assert.ok(arrival.safe);
  assert.equal(isArrivalClear(area,colliders,arrival.x,arrival.z,.35,0),true);
  assert.ok(arrival.z < 6.4 || Math.abs(arrival.x) > 1.35);
});

test('circle colliders and player radius are checked', () => {
  const tree=[{type:'circle',c:[0,0],r:1.2,height:3}];
  assert.equal(isArrivalClear(area,tree,0,.3,.35),false);
  assert.equal(isArrivalClear(area,tree,2,2,.35),true);
});

test('raised stations preserve platform walking height', () => {
  const station={...area,walkHeight:1.25};
  const arrived=safeRoomArrival(station,[],gate);
  assert.equal(arrived.floorY,1.25);
});

test('floor-specific obstacles do not block other floors', () => {
  const colliders=[{type:'box',lo:[-2,-2],hi:[2,2],level:1,height:4}];
  assert.equal(isArrivalClear(area,colliders,0,0,.35,0),true);
  assert.equal(isArrivalClear(area,colliders,0,0,.35,1),false);
});

test('graph scanner detects disconnected and missing return links', () => {
  const first={id:'a',gates:[{key:0,target:'b'}]};
  const second={id:'b',gates:[{key:1,target:'a'}]};
  const third={id:'c',gates:[]};
  const result=inspectWorldRoutes({entry:'a',byId:{a:first,b:second,c:third}});
  assert.equal(result.reachable,2);
  assert.equal(result.total,3);
  assert.ok(result.problems.some(message=>message.includes('돌아오는 문')));
  assert.ok(result.problems.some(message=>message.includes('연결되지 않은 장소: c')));
});

test('safeArrival provides a last-resort position for heavily obstructed maps', () => {
  const blocked=[{type:'box',lo:[-20,-20],hi:[20,20],height:6}];
  const arrived=safeRoomArrival(area,blocked,gate);
  assert.ok(arrived);
  assert.equal(arrived.safe,false);
});

test('all five film layout modules and all their navigation links remain present', () => {
  for (const world of ['hogwarts','spirited','emotion','mario','frozen']) {
    const code=readFileSync(new URL(`../web/worlds/layout-${world}.js`,import.meta.url),'utf8');
    assert.match(code,/export const \w+Layout\s*=\s*layout\(/);
    assert.match(code,/link\((?:gate|end)\(/);
  }
});

test('transition code handles ride failures, pipe arrivals and map recovery', () => {
  const code=readFileSync(new URL('../web/portal-travel-core.js',import.meta.url),'utf8');
  assert.match(code,/safeRoomArrival\(next\.area, next\.colliders, gate, player\.radius\)/);
  assert.match(code,/function failMapTravel\(error\)/);
  assert.match(code,/buildSafeRoom\(group, area, world, error\)/);
  assert.match(code,/const directTrain = nearbyTrain/);
  assert.match(code,/const directRide = room\.area\.gates\.find/);
});
