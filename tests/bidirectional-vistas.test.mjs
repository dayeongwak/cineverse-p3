import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { marioLayout } from '../web/worlds/layout-mario.js';
import { frozenLayout } from '../web/worlds/layout-frozen.js';
import { joinedDoorTransform, doorwayVistaDistance,
  doorVistaCandidates, createRoomVista } from '../web/worlds/room-vista.js';
import { physicalDoorView, continuousDoorArrival,
  transformViewHeading, transformDoorPoint } from '../web/worlds/doorway-view-pose.js';

const layouts={wizard:hogwartsLayout,mario:marioLayout,frozen:frozenLayout};
const approx=(a,b, label='point') => assert.ok(Math.abs(a-b)<1e-5,`${label} ${a} ≈ ${b}`);

function pairs() {
  const all=[];
  for(const [world,layout] of Object.entries(layouts)) {
    for(const link of layout.links) {
      const source=layout.byId[link.a.areaId];
      const destination=layout.byId[link.b.areaId];
      const from=source.gates.find(g=>g.target===destination.id);
      const to=destination.gates.find(g=>g.key===from?.key && g.target===source.id);
      all.push({world,source,destination,from,to});
    }
  }
  return all;
}

test('each physical connection is the same 3D view from BOTH sides',()=>{
  let checked=0;
  for(const {world,source,destination,from,to} of pairs()) {
    const lengthA=doorwayVistaDistance(world,source.id,from);
    const lengthB=doorwayVistaDistance(world,destination.id,to);
    assert.equal(lengthA,lengthB,`${world}/${source.id}<->${destination.id} symmetric visibility`);
    const f=physicalDoorView(world,source.id,from,destination.id,to);
    const r=physicalDoorView(world,destination.id,to,source.id,from);
    if (!lengthA) {assert.equal(f,null);assert.equal(r,null);continue;}
    checked++;
    assert.ok(f && r,`${world}/${source.id}/${destination.id} bidirectional transforms`);
    // Compare identical positions seen through the two doorframes.
    for(const offset of [-.34,0,.34]) {
      const point={x:from.x-from.dx*1.28+from.dz*offset,
        z:from.z-from.dz*1.28-from.dx*offset};
      const crossed=transformDoorPoint(point,f);
      const returned=transformDoorPoint(crossed,r);
      approx(returned.x,point.x,'return X');
      approx(returned.z,point.z,'return Z');
    }
    const yaw=.43;
    const back=transformViewHeading(transformViewHeading(yaw,f),r);
    approx(Math.sin(back),Math.sin(yaw),'view direction');
    approx(Math.cos(back),Math.cos(yaw),'view direction');
  }
  assert.ok(checked>=45,`expected >=45 true walk-through vistas, found ${checked}`);
});

test('all walk-through gates show the previous/next room near BOTH entrances',()=>{
  let checked=0;
  for(const {world,source,destination,from,to} of pairs()) {
    if(!doorwayVistaDistance(world,source.id,from))continue;
    for(const [a,door,b] of [[source,from,destination],[destination,to,source]]) {
      const player={x:door.x-door.dx*1.3,z:door.z-door.dz*1.3};
      const candidates=doorVistaCandidates(world,{area:a},player,door.floor,2);
      assert.ok(candidates.some(row=>row.gate.key===door.key),
        `${world}/${a.id}: looking toward ${b.id} must show it`);
      checked++;
    }
  }
  assert.ok(checked>=90);
});

test('arrival preserves the side of the path and camera heading in both directions',()=>{
  let checked=0;
  for(const {world,source,destination,from,to} of pairs()) {
    const transform=physicalDoorView(world,source.id,from,destination.id,to);
    if(!transform || from.floor!==to.floor)continue;
    for(const side of [-.35,.35]) {
      const position={x:from.x-from.dx*.31+from.dz*side,
        z:from.z-from.dz*.31-from.dx*side};
      const result=continuousDoorArrival({world,source,destination,from,to,
        position,colliders:[],radius:.35});
      assert.ok(result?.safe,`${world}/${source.id}->${destination.id}`);
      const pos=transformDoorPoint(position,transform);
      const expectedSide=(pos.x-to.x)*to.dz-(pos.z-to.z)*to.dx;
      const arrivalSide=(result.x-to.x)*to.dz-(result.z-to.z)*to.dx;
      approx(arrivalSide,expectedSide,'lane coordinate');
      approx(result.heading,transform.yaw,'heading transform');
    }
    checked++;
  }
  assert.ok(checked>=45);
});

test('a rendered destination can become the active room and show the source back',()=>{
  const world={id:'frozen'};
  const a={area:frozenLayout.byId.market,group:new THREE.Group()};
  const b={area:frozenLayout.byId.causeway,group:new THREE.Group()};
  a.group.visible=true;
  b.group.visible=false;
  const from=a.area.gates.find(g=>g.target==='causeway');
  const to=b.area.gates.find(g=>g.target==='market');
  const vistas=createRoomVista({loadRoom:(_,id)=>id==='market'?a:id==='causeway'?b:null});
  vistas.update(world,a,{x:0,z:-a.area.depth/2+1.3},0);
  assert.equal(vistas.activeCount,1);
  assert.equal(b.group.visible,true);
  vistas.clear();
  a.group.visible=false;
  b.group.visible=true;
  vistas.update(world,b,{x:0,z:b.area.depth/2-1.3},0);
  assert.equal(vistas.activeCount,1);
  assert.equal(a.group.visible,true);
  const transform=joinedDoorTransform(to,from);
  approx(a.group.position.x,transform.x);
  approx(a.group.position.z,transform.z);
  vistas.clear();
  assert.equal(a.group.visible,false);
  assert.equal(b.group.visible,true);
});

test('unique Mario Peach gate remains cinematic, not a phantom doorway',()=>{
  const gate=marioLayout.byId.mushroom.gates.find(g=>g.target==='peachCastle');
  const reverse=marioLayout.byId.peachCastle.gates.find(g=>g.target==='mushroom');
  assert.equal(physicalDoorView('mario','mushroom',gate,'peachCastle',reverse),null);
});
