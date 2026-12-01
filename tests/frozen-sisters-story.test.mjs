import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FROZEN_SISTERS_KEY, FROZEN_STEPS, FROZEN_SCRIPT, FROZEN_CASTLE_PAUSES,
  readFrozenStep, saveFrozenStep,
} from '../web/worlds/frozen-sisters-story-data.js';
const source = name => readFileSync(new URL('../web/'+name,import.meta.url), 'utf8');

test('Frozen story begins at Arendelle coronation and persists stages safely', () => {
  const map = new Map();
  const storage = {
    getItem:key=>map.get(key)??null,
    setItem:(key,value)=>map.set(key,value),
  };
  assert.equal(readFrozenStep(storage),'ballroom');
  assert.deepEqual(FROZEN_STEPS,['ballroom','mountain','glove','magic','complete']);
  for(const step of FROZEN_STEPS) {
    assert.equal(saveFrozenStep(step,storage),step);
    assert.equal(readFrozenStep(storage),step);
  }
  assert.equal(map.get(FROZEN_SISTERS_KEY),'complete');
  assert.throws(()=>saveFrozenStep('broken',storage));
  map.set(FROZEN_SISTERS_KEY,'bad');
  assert.equal(readFrozenStep(storage),'ballroom');
});

test('Original dialogue steps feature Anna, Hans and Elsa, a player choice, and Elsa leaving', () => {
  assert.equal(FROZEN_SCRIPT[0].who,'안나');
  assert.equal(FROZEN_SCRIPT[1].who,'한스');
  assert.equal(FROZEN_SCRIPT[2].who,'엘사');
  assert.equal(FROZEN_SCRIPT[4].action,'choose');
  assert.equal(FROZEN_SCRIPT.at(-1).action,'leave');
  assert.deepEqual(FROZEN_CASTLE_PAUSES,[7.7,13.4,19.7]);
});

test('Frozen characters begin in ballroom, move to mountain, and meet in finished castle', () => {
  const layout=source('worlds/layout-frozen.js');
  const cast=source('worlds/cast.js');
  const duty=source('worlds/npc-duties.js');
  const crowd=source('worlds/world-crowds.js');
  assert.match(layout,/anna:\[stop\(2\.91,2\.54/);
  assert.match(layout,/elsa:\[stop\(-2\.6,-1\.9/);
  assert.match(layout,/hans:\[stop\(3\.6,-2\.1/);
  assert.match(cast,/\['hans','한스'/);
  assert.match(duty,/duty\('ballroom',-2\.6,-1\.9/);
  assert.match(crowd,/elsa-icehall/);
  assert.match(layout,/link\(gate\('mountain','N'\),gate\('iceHall','S'\)/);
});

test('Story controller has player dialogue, glove throw, paused castle choices and entry fallback', () => {
  const arc=source('worlds/frozen-sisters-arc.js');
  const core=source('portal-travel-core.js');
  const castle=source('worlds/elsa-ice-palace.js');
  for(const part of ['startBallroom','leavePalace','mountainIntro','throwGlove','beginCastle',
    'pauseDialogue','continueMagic','finished','restart','poseCamera']) assert.ok(arc.includes(part),part);
  assert.match(arc,/gloveTime\/3\.3/);
  assert.match(arc,/castle\(\)\?\.setAccent/);
  assert.match(arc,/Tab 지도에서/);
  assert.match(core,/frozenSisters\.handleKey\(event\)/);
  assert.match(core,/frozenSisters\.onEnter\(id\)/);
  assert.match(core,/frozenSisters\.update\(dt,time\)/);
  assert.match(castle,/function resume\(\)/);
  assert.match(castle,/pausePoints/);
  assert.match(castle,/function setAccent\(color/);
});
