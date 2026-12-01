import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  colliderBounds, aabbOverlapXZ, buildColliderBVH,
  queryColliderBVH, colliderBVHNodesAtLevel, colliderBVHDepth,
} from '../web/worlds/collider-bvh.js';
import { isArrivalClear, safeRoomArrival } from '../web/worlds/navigation-safety.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const text = path => readFileSync(resolve(root, path), 'utf8');
const A = (x, z, w, d, level = 0) => ({type:'box',lo:[x,z],hi:[x+w,z+d],level,height:3});

test('W10L1: AABB overlap checks both horizontal axes (including boundaries)', () => {
  assert.equal(aabbOverlapXZ([0,0,2,2],[2,1,3,4]), true);
  assert.equal(aabbOverlapXZ([0,0,2,2],[2.1,1,3,4]), false);
  assert.equal(aabbOverlapXZ([0,0,2,2],[1,2.1,3,4]), false);
  assert.deepEqual(colliderBounds({type:'circle',c:[2,3],r:1}),[1,2,3,4]);
});

test('W10L1 lab: BVH longest-axis split, levels, forced balanced split', () => {
  const colliders = Array.from({length:24},(_,i)=>A(i*2,-1,.5,1));
  const tree = buildColliderBVH(colliders,{leafSize:1});
  assert.equal(tree.count,24);
  assert.equal(tree.left.count+tree.right.count,24);
  assert.ok(colliderBVHDepth(tree)>=4);
  assert.equal(colliderBVHNodesAtLevel(tree,0).length,1);
  assert.equal(colliderBVHNodesAtLevel(tree,1).length,2);
  const coincident = buildColliderBVH(Array.from({length:19},()=>A(0,0,1,1)),{leafSize:1});
  assert.equal(queryColliderBVH(coincident,[0,0,1,1]).length,19);
  assert.equal(colliderBVHNodesAtLevel(coincident,4).length,16);
});

test('W10L1: BVH broadphase never misses AABBs from linear search', () => {
  const colliders=[];
  for(let i=0;i<36;i++)for(let j=0;j<16;j++){
    colliders.push((i+j)%7===0 ? {type:'circle',c:[i*.85,j*.91],r:.24,level:0} : A(i*.85,j*.91,.40,.45));
  }
  const bvh=buildColliderBVH(colliders);
  for(let i=0;i<80;i++){
    const x=(i*13.19)%33-.5, z=(i*9.7)%15-.5;
    const q=[x-.33,z-.33,x+.33,z+.33];
    const expected=colliders.filter(c=>aabbOverlapXZ(colliderBounds(c),q));
    const actual=queryColliderBVH(bvh,q);
    assert.deepEqual(actual,expected);
  }
  const stats={};
  const candidate=queryColliderBVH(bvh,[3,3,4,4],stats);
  assert.ok(candidate.length<colliders.length/3,'BVH actually prunes a small query');
  assert.ok(stats.nodes>0);
});

test('BVH-filtered arrival check matches exact linear check on every point and floor', () => {
  const colliders=Array.from({length:60},(_,i)=>A((i%10)*1.7-8,Math.floor(i/10)*1.9-5,.5,.6,i%5===0?1:0));
  colliders.push({type:'circle',c:[.7,1.2],r:.8,level:0});
  const tree=buildColliderBVH(colliders);
  const area={width:48,depth:48,spawn:[0,0]};
  for(let i=0;i<75;i++){
    const x=(i*1.141)%19-9.5, z=(i*1.719)%15-7.5;
    for(const floor of [0,1]){
      assert.equal(isArrivalClear(area,colliders,x,z,.35,floor,tree),
        isArrivalClear(area,colliders,x,z,.35,floor),`arrival ${x}, ${z}, floor ${floor}`);
    }
  }
  const arrival=safeRoomArrival(area,colliders,{x:-8,z:5,dx:0,dz:1,floor:0},.35);
  assert.ok(arrival && Number.isFinite(arrival.x));
});

test('W09/W10 integration: frustum-cull particles with conservative dynamic bounds', () => {
  const stage=text('web/worlds/stage.js');
  assert.match(stage,/geometry\.boundingSphere\s*=\s*new THREE\.Sphere/);
  assert.match(stage,/points\.frustumCulled\s*=\s*true/);
  assert.match(stage,/\+ \.52/); // max sideways drift in generated particles
});

test('W08/W09/W10 debug: F9 BVH level, world-to-NDC projection, depth-tested wire boxes', () => {
  const inspector=text('web/cg-lecture-inspector.js');
  assert.match(inspector,/colliderBVHNodesAtLevel/);
  assert.match(inspector,/\.project\(camera\)/);
  assert.match(inspector,/material\.depthTest\s*=\s*true/);
  assert.match(text('web/main.js'),/cgInspector\.handleKey\(e\)/);
});
