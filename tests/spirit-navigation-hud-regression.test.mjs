import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nearbyWalkGate, selectMapDestination } from '../web/worlds/map-navigation.js';
const source = readFileSync(new URL('../web/worlds/layout-spirited.js', import.meta.url), 'utf8');
const hud = readFileSync(new URL('../web/hud-layout.js', import.meta.url), 'utf8');
const travel = readFileSync(new URL('../web/portal-travel-core.js', import.meta.url), 'utf8');

test('all original spirited connections still appear in the layout', () => {
  for (const pair of [['tunnel','food'],['food','bridge'],['bridge','lobby'],['lobby','baths'],
    ['baths','quarters'],['quarters','office'],['bridge','station'],['station','swamp'],
    ['swamp','yard'],['yard','cottage']]) {
    assert.match(source, new RegExp(`link\\(gate\\('${pair[0]}'[^\\n]*gate\\('${pair[1]}'`), pair.join(' -> '));
  }
});

test('reachable walking gate can be selected with E before crossing the boundary', () => {
  const gate = { mode:'walk', floor:0, target:'food', x:0, z:-10, dx:0, dz:-1, width:3.7 };
  const area = { gates:[gate] };
  assert.equal(nearbyWalkGate(area,{x:0,z:-8.5},0),gate);
  assert.equal(nearbyWalkGate(area,{x:0,z:6.1},0),null);
  assert.equal(nearbyWalkGate(area,{x:4,z:-8.5},0),null);
});

test('stairs/rail rides cannot accidentally trigger the E walking fallback', () => {
  const gate = {mode:'ride',floor:0,target:'station', x:0,z:-10,dx:0,dz:-1,width:3};
  assert.equal(nearbyWalkGate({gates:[gate]},{x:0,z:-9},0),null);
  gate.mode='walk'; gate.floor=1;
  assert.equal(nearbyWalkGate({gates:[gate]},{x:0,z:-9},0),null);
});

test('map destinations allow nonadjacent rooms and still target valid gates', () => {
  const layout={byId:{tunnel:{id:'tunnel',gates:[]},bridge:{id:'bridge',gates:[{key:8,floor:0,target:'tunnel'}]}}};
  assert.deepEqual(selectMapDestination(layout,'bridge','tunnel'),{target:'bridge',key:8,effect:'map'});
  assert.equal(selectMapDestination(layout,'unlisted','tunnel'),null);
});

test('the navigation E fallback calls the original passage system', () => {
  assert.match(travel,/nearbyWalkGate\(room\.area, player\.pos, floor\)/);
  assert.match(travel,/run: \(\) => startPassage\(walkGate\)/);
});

test('world location prompt belongs to the collision-aware HUD lane', () => {
  assert.match(hud,/const locationPrompt = select\('\.world-location-prompt'\)/);
  assert.match(hud,/bottom: 'auto', transform: 'none'/);
});
