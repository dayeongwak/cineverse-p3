import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {hogwartsLayout} from '../web/worlds/layout-hogwarts.js';
import {marioLayout} from '../web/worlds/layout-mario.js';
import {frozenLayout} from '../web/worlds/layout-frozen.js';
import {inspectWorldRoutes} from '../web/worlds/navigation-safety.js';
import {edgeSurfaceProfile, addEdgeContinuity} from '../web/worlds/edge-continuity.js';
import {joinedDoorTransform, createRoomVista} from '../web/worlds/room-vista.js';
import {isAbstractPeachCastleGate} from '../web/worlds/peach-castle-entry.js';

const worlds={wizard:hogwartsLayout,mario:marioLayout,frozen:frozenLayout};
const endpoints=(layout,key)=>{
  const row=layout.links[key];
  const source=layout.byId[row.a.areaId], target=layout.byId[row.b.areaId];
  return [source, target, source.gates.find(g=>g.key===key),target.gates.find(g=>g.key===key)];
};

test('all 69 active 3D locations are reachable, with 68 reversible connections and 136 gate endpoints',()=>{
  let totalLocations=0,totalRoutes=0,totalGates=0;
  for(const [world,layout] of Object.entries(worlds)){
    const summary=inspectWorldRoutes(layout);
    assert.deepEqual(summary.problems,[],`${world}: ${summary.problems.join('; ')}`);
    assert.equal(summary.reachable,layout.areas.length,world);
    totalLocations+=layout.areas.length;
    totalRoutes+=layout.links.length;
    for(let key=0;key<layout.links.length;key++){
      const [a,b,g,back]=endpoints(layout,key);
      assert.ok(g&&back,`${world}: ${a?.id} / ${b?.id}`);
      assert.equal(g.target,b.id);
      assert.equal(back.target,a.id);
      assert.equal(g.mode,back.mode);
      assert.equal(g.width,back.width);
      assert.equal(g.floorY>=0,true);
      assert.equal(back.floorY>=0,true);
      totalGates+=2;
      if(g.mode==='walk'){
        const T=joinedDoorTransform(g,back);
        assert.ok(T,`${world}: ${a.id} / ${b.id}: no spatial transform`);
        const c=Math.cos(T.yaw),s=Math.sin(T.yaw);
        const x=c*back.x+s*back.z+T.x;
        const z=-s*back.x+c*back.z+T.z;
        assert.ok(Math.hypot(x-g.x,z-g.z)<1e-6,`${world}: ${a.id} / ${b.id}: seam gap`);
      }
    }
  }
  assert.equal(totalLocations,69);
  assert.equal(totalRoutes,68);
  assert.equal(totalGates,136);
});

test('all road, ice, bridge and pier edges have identical bidirectional surface profiles',()=>{
  for(const [world,layout] of Object.entries(worlds)){
    for(let key=0;key<layout.links.length;key++){
      const [a,b,g,back]=endpoints(layout,key);
      const p=edgeSurfaceProfile(world,a,g), q=edgeSurfaceProfile(world,b,back);
      assert.equal(p?.kind,q?.kind,`${world}: ${a.id} / ${b.id} kind`);
      assert.equal(p?.road,q?.road,`${world}: ${a.id} / ${b.id} surface colour`);
      assert.equal(p?.width,q?.width,`${world}: ${a.id} / ${b.id} walkway width`);
      assert.equal(p?.trim,q?.trim,`${world}: ${a.id} / ${b.id} trim colour`);
    }
  }
  const ravine=frozenLayout.byId.ravine;
  const gate=ravine.gates.find(g=>g.target==='ahtohallan');
  assert.equal(edgeSurfaceProfile('frozen',ravine,gate)?.kind,'ice');
});

test('Arendelle bridge and timber landing have exact shared deck widths with no overlapping inside-room fallback',()=>{
  for(const [a,b,width] of [['market','causeway',6.2],['causeway','court',6.2],['court','docks',4.82]]){
    const source=frozenLayout.byId[a],target=frozenLayout.byId[b];
    const gates=[source.gates.find(g=>g.target===b),target.gates.find(g=>g.target===a)];
    for(const [area,gate] of [[source,gates[0]],[target,gates[1]]]){
      const group=new THREE.Group();
      const aprons=addEdgeContinuity({area,s:{group}},'frozen');
      const deck=aprons.get(gate.key)?.getObjectByName('Continuous linked route deck');
      assert.ok(deck,`${area.id}: missing approach`);
      assert.ok(Math.abs(deck.geometry.parameters.width-width)<1e-6,
        `${area.id}: apron width ${deck.geometry.parameters.width} vs ${width}`);
      // .115m outside the boundary: should not paint a second deck 3m
      // INSIDE the existing bridge and cause shimmering Z-fighting.
      const relativeStart=deck.position.z-deck.geometry.parameters.depth/2;
      assert.ok(relativeStart > .10,`${area.id}: duplicate deck inside room`);
    }
  }
});

test('preview temporarily hides the neighbour sky and its signs, then restores all states',()=>{
  const sourceGroup=new THREE.Group();
  const targetGroup=new THREE.Group();
  targetGroup.visible=false;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(108),new THREE.MeshBasicMaterial());
  sky.name='Film sky';
  const sign=new THREE.Group();sign.name='Entrance label';
  const sun=new THREE.DirectionalLight();
  targetGroup.add(sky,sign,sun);
  const outbound=frozenLayout.byId.market.gates.find(g=>g.target==='causeway');
  const inbound=frozenLayout.byId.causeway.gates.find(g=>g.target==='market');
  const src={area:frozenLayout.byId.market,group:sourceGroup};
  const dst={area:frozenLayout.byId.causeway,group:targetGroup};
  const vista=createRoomVista({loadRoom:(_world,id)=>id==='causeway'?dst:null});
  vista.update({id:'frozen'},src,{x:0,z:8.7},0);
  assert.equal(vista.activeCount,1);
  assert.equal(targetGroup.visible,true);
  assert.equal(sky.visible,false);
  assert.equal(sign.visible,false);
  assert.equal(sun.visible,false);
  vista.clear();
  assert.equal(targetGroup.visible,false);
  assert.equal(sky.visible,true);
  assert.equal(sign.visible,true);
  assert.equal(sun.visible,true);
  assert.equal(targetGroup.position.length(),0);
  assert.equal(targetGroup.rotation.y,0);
  assert.equal(inbound.key,outbound.key);
});

test('Hogwarts owlery sits to the west of its forest entrance on both the map and in 3D',()=>{
  const forest=hogwartsLayout.byId.forest;
  const owlery=hogwartsLayout.byId.owlery;
  const forward=forest.gates.find(g=>g.target==='owlery');
  const back=owlery.gates.find(g=>g.target==='forest');
  assert.equal(owlery.map[0],forest.map[0]-1);
  assert.equal(owlery.map[1],forest.map[1]);
  assert.equal(forward.side,'W');
  assert.equal(back.side,'E');
});

test('Peach Castle logical edge is not a second visible entrance behind the modelled palace',()=>{
  const from=marioLayout.byId.mushroom.gates.find(g=>g.target==='peachCastle');
  const reverse=marioLayout.byId.peachCastle.gates.find(g=>g.target==='mushroom');
  assert.ok(isAbstractPeachCastleGate('mario','mushroom',from));
  assert.ok(!isAbstractPeachCastleGate('mario','peachCastle',reverse));
  assert.equal(edgeSurfaceProfile('mario',marioLayout.byId.mushroom,from),null);
  assert.equal(edgeSurfaceProfile('mario',marioLayout.byId.peachCastle,reverse),null);
});
