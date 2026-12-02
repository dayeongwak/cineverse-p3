import test from 'node:test';import assert from 'node:assert/strict';
import {clearPoint,clearSegment,detourWaypoint,placeNearby} from '../web/worlds/adventure-spatial.js';
const walls=[{type:'box',lo:[1.4,-1],hi:[3.1,1],height:3}];
test('detour avoids rectangular wall while preserving clear route',()=>{
 const start={x:0,z:0}, goal={x:4.5,z:0};
 assert.equal(clearSegment(start,goal,walls),false);
 const via=detourWaypoint(start,goal,walls);
 assert.ok(via);assert.equal(clearSegment(start,via,walls),true);
 let point=via;for(let k=0;k<5&&!clearSegment(point,goal,walls);k++){const next=detourWaypoint(point,goal,walls);assert.ok(next);point=next;}
 assert.equal(clearSegment(point,goal,walls),true);
});
test('no detour needed when route is free',()=>assert.equal(detourWaypoint({x:0,z:-3},{x:4,z:-3},walls),null));
test('activity placement respects map bounds and obstacles',()=>{
 const point=placeNearby({x:0,z:0},{x:0,z:1},[15,15],walls);
 assert.ok(Math.abs(point.x)<7.5&&Math.abs(point.z)<7.5);
 assert.ok(clearPoint(point.x,point.z,walls,1.15));
});
