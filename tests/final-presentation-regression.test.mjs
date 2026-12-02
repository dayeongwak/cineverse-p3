import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldBuildAutomaticDoor, automaticDoorTarget } from '../web/worlds/automatic-door-policy.js';
import { filmColorFor } from '../web/worlds/film-color-bible.js';
const file=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');

test('only framed walk-through doors animate automatically',()=>{
  assert.equal(shouldBuildAutomaticDoor({mode:'walk',style:'gate'},{indoor:false}),true);
  assert.equal(shouldBuildAutomaticDoor({mode:'walk',style:'ice'},{indoor:true}),true);
  assert.equal(shouldBuildAutomaticDoor({mode:'walk',style:'open'},{indoor:true}),false);
  assert.equal(shouldBuildAutomaticDoor({mode:'ride',style:'gate'},{indoor:true}),false);
  assert.equal(shouldBuildAutomaticDoor({mode:'walk',style:'pipe'},{indoor:false}),false);
  assert.equal(shouldBuildAutomaticDoor({mode:'walk',style:'brick'},{indoor:true}),false);
});
test('door opens near only same floor and is closed far away',()=>{
  const gate={x:0,z:0,floor:0};
  assert.equal(automaticDoorTarget(gate,{x:5,z:0},0),0);
  assert.equal(automaticDoorTarget(gate,{x:2,z:0},0),1);
  assert.equal(automaticDoorTarget(gate,{x:1,z:0},1),0);
});
test('three-world skyscape added only to outdoors; winter has snow caps',()=>{
 const sky=file('web/worlds/film-sky-details.js');
 const room=file('web/worlds/architecture.js');
 const frozen=file('web/worlds/layout-frozen.js');
 assert.match(sky,/ctx\.area\.indoor && !ctx\.area\.openRoof/);
 assert.match(sky,/Distant moon/);assert.match(sky,/Soft movie-cloud/);
 assert.match(sky,/Snow accumulated at ground edges/);
 assert.match(frozen,/7\.37/);
 assert.match(room,/addFilmSkyDetails\(ctx,world\)/);
});
test('Mario poster look has cool blue clear daylight',()=>{
 const look=filmColorFor('mario','mushroom');
 assert.equal(look.filter.sepia,0);
 assert.ok(look.exposure>=.95 && look.envIntensity>=.65);
 assert.ok(parseInt(look.background.slice(5,7),16)>parseInt(look.background.slice(1,3),16));
});
test('intro is lean and scene descriptions are removed',()=>{
 const intro=file('index.html'),screen=file('web/cinema-screening-room.js'),css=file('web/presentation-finish.css');
 assert.doesNotMatch(intro,/startup-goal"><strong/);
 assert.doesNotMatch(screen,/data-choice-guide>원하는 영화를 고르세요/);
 assert.doesNotMatch(screen,/data-glasses-cue hidden/);
 assert.match(css,/screening-chooser h2/);
 assert.match(css,/mission-notice/);
});
