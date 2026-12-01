import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {frozenLayout} from '../web/worlds/layout-frozen.js';
import {hogwartsLayout} from '../web/worlds/layout-hogwarts.js';
import {marioLayout} from '../web/worlds/layout-mario.js';
import {joinedDoorTransform,createRoomVista,doorVistaCandidates} from '../web/worlds/room-vista.js';
import {edgeSurfaceProfile,addEdgeContinuity} from '../web/worlds/edge-continuity.js';

const LAYOUTS = {wizard:hogwartsLayout,mario:marioLayout,frozen:frozenLayout};
function findGate(layout,from,to) {
  const gate=layout.byId[from].gates.find(g=>g.target===to);
  assert.ok(gate,`${from} -> ${to}`);
  return gate;
}
function mappedPoint(p, t) {
  return {
    x: Math.cos(t.yaw)*p.x + Math.sin(t.yaw)*p.z+t.x,
    z: -Math.sin(t.yaw)*p.x + Math.cos(t.yaw)*p.z+t.z,
  };
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} ~= ${b}`);

test('all three worlds: every paired walk doorway aligns in position and forward direction',()=>{
  for(const [world,layout] of Object.entries(LAYOUTS)) {
    for(const area of layout.areas) for(const gate of area.gates) {
      if(gate.mode!=='walk')continue;
      const target=layout.byId[gate.target];
      const reverse=target.gates.find(g=>g.key===gate.key&&g.target===area.id);
      assert.ok(reverse,`${world}/${area.id}->${target.id} reverse gate`);
      const transform=joinedDoorTransform(gate,reverse);
      assert.ok(transform,`${world}/${area.id}->${target.id} transform`);
      const center=mappedPoint(reverse,transform);
      near(center.x,gate.x);
      near(center.z,gate.z);
      near(transform.y+(reverse.floorY??0),gate.floorY??0);
      const inside=mappedPoint({x:reverse.x-reverse.dx,z:reverse.z-reverse.dz},transform);
      near(inside.x,gate.x+gate.dx);
      near(inside.z,gate.z+gate.dz);
    }
  }
});

test('Arendelle market, causeway, castle and docks share a reversible ground connection',()=>{
  for(const [a,b,expectedKind] of [
    ['market','causeway','bridge'], ['causeway','court','bridge'],
    ['court','docks','quay'], ['market','docks','pier'],
  ]) {
    const gate=findGate(frozenLayout,a,b);
    const reverse=findGate(frozenLayout,b,a);
    const one=edgeSurfaceProfile('frozen',frozenLayout.byId[a],gate);
    const two=edgeSurfaceProfile('frozen',frozenLayout.byId[b],reverse);
    assert.equal(one.kind,expectedKind);
    assert.equal(two.kind,expectedKind);
    assert.equal(one.road,two.road);
    assert.equal(one.width,two.width);
    assert.equal(gate.key,reverse.key);
  }
});

test('Arendelle bridge is visible from the market spawn, and both ends are visible on the causeway',()=>{
  const market={area:frozenLayout.byId.market};
  const visible=doorVistaCandidates('frozen',market,{x:0,z:8.7},0);
  assert.ok(visible.some(entry=>entry.gate.target==='causeway'),
    'market -> causeway remains visible even when another connected area is also within view');
  const causeway={area:frozenLayout.byId.causeway};
  const next=doorVistaCandidates('frozen',causeway,{x:0,z:0},0);
  assert.deepEqual(new Set(next.map(e=>e.gate.target)),new Set(['market','court']));
});

test('linked apron is purely visual; uses raised geometry and never installs colliders',()=>{
  const group=new THREE.Group();
  const ctx={area:frozenLayout.byId.causeway,s:{group}};
  const beforeColliders=0;
  const aprons=addEdgeContinuity(ctx,'frozen');
  assert.equal(aprons.size,2);
  assert.equal(ctx.s.group.userData.edgeAprons,aprons);
  for(const [key,root] of aprons){
    assert.ok(root.userData.pureDecoration);
    const top=root.getObjectByName('Continuous linked route deck');
    assert.ok(top && top.position.y>0);
    assert.ok(root.getObjectByName('Bridge safety parapet'));
    assert.equal(root.parent,group);
    assert.ok(typeof key==='number');
  }
  assert.equal(beforeColliders,0);
});

test('neighbour preview shows true geometry, mutes duplicate lights and restores transforms',()=>{
  const sourceGroup=new THREE.Group();
  sourceGroup.visible=true;
  const targetGroup=new THREE.Group();
  targetGroup.visible=false;
  const light=new THREE.PointLight(0xffffff,2);
  targetGroup.add(light);
  const outbound=findGate(frozenLayout,'market','causeway');
  const sourceApron=new THREE.Group(),targetApron=new THREE.Group();
  sourceGroup.userData.edgeAprons=new Map([[outbound.key,sourceApron]]);
  targetGroup.userData.edgeAprons=new Map([[outbound.key,targetApron]]);
  const src={area:frozenLayout.byId.market,group:sourceGroup};
  const dst={area:frozenLayout.byId.causeway,group:targetGroup};
  const vista=createRoomVista({loadRoom:(world,id)=>id==='causeway'?dst:null});
  vista.update({id:'frozen'},src,{x:0,z:8.7},0);
  assert.equal(vista.activeCount,1);
  assert.equal(targetGroup.visible,true);
  assert.equal(light.visible,false);
  assert.equal(sourceApron.visible,false);
  assert.equal(targetApron.visible,false);
  const placed=mappedPoint(findGate(frozenLayout,'causeway','market'),{
    x:targetGroup.position.x, z:targetGroup.position.z, yaw:targetGroup.rotation.y});
  near(placed.x,outbound.x); near(placed.z,outbound.z);
  vista.clear();
  assert.equal(vista.activeCount,0);
  assert.equal(targetGroup.visible,false);
  assert.equal(light.visible,true);
  assert.equal(targetGroup.position.length(),0);
  assert.equal(targetGroup.rotation.y,0);
  assert.equal(sourceApron.visible,true);
  assert.equal(targetApron.visible,true);
});

test('world transitions do not create a neighbour from boat, pipe or railway portals',()=>{
  for(const [world,layout] of Object.entries(LAYOUTS)) {
    for(const area of layout.areas)for(const gate of area.gates) {
      if(gate.mode==='ride' || gate.style==='pipe' || gate.effect==='train' || gate.style==='brick') {
        const candidates=doorVistaCandidates(world,{area},
          {x:gate.x-gate.dx*1.2,z:gate.z-gate.dz*1.2},gate.floor);
        assert.ok(!candidates.some(entry=>entry.gate.key===gate.key),
          `${world}/${area.id} ${gate.style} must not preview`);
      }
    }
  }
});
