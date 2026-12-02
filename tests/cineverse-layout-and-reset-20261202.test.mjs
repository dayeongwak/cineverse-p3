import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file = name => readFileSync(new URL(`../web/${name}`,import.meta.url),'utf8');

test('both ticket office and popcorn counter are on the left-hand cinema wall',()=>{
  const lobby=file('cinema-lobby.js');
  assert.match(lobby,/stand\.position\.set\(-21\.45, 0, zCenter\)/);
  assert.match(lobby,/wallCounter\(-12\.2,'BOX OFFICE'/);
  assert.match(lobby,/wallCounter\(1\.65,'POPCORN & SNACKS'/);
  assert.doesNotMatch(lobby,/counter\(15\.5, 'CONCESSIONS'/);
});
test('all three interactive movie posters are on the right wall',()=>{
  const source=file('cinema-exhibits.js');
  for(const id of ['wizard','mario','frozen']){
    assert.match(source,new RegExp("id: '"+id+"'[\\s\\S]*?x: 23\\.37, z:"));
  }
  assert.doesNotMatch(source,/x:\s*-23\.37, z:/);
});
test('throwing one render error does not invoke a forced return to cinema',()=>{
  const source=file('main.js');
  const catchPart=source.slice(source.lastIndexOf("} catch (error) {"));
  assert.doesNotMatch(catchPart,/\bportalTravel\.returnToCinema\(\)/);
  assert.doesNotMatch(catchPart,/\bresetCamera\(\)/);
});
test('moving through a doorway can transition without pressing E',()=>{
  const core=file('portal-travel-core.js');
  assert.match(core,/gateAt\(candidate, player\.pos, floor, 1\.65\)/);
  assert.match(core,/nearPeachCastleDoor\(active\.id/);
  assert.match(core,/screeningRoom\.open\(\)/);
});
test('kart uses the seated player animation and has no permanent dummy passenger',()=>{
  const avatar=file('worlds/player-avatar.js');
  const kart=file('worlds/mario-kart.js');
  assert.match(avatar,/override === 'drive' && activeTheme === 'mario' \? 'ride'/);
  assert.match(kart,/return \{ root, tyres, wheel, driverRig: null \}/);
});
