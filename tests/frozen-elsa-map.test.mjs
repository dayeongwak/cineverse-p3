import test from 'node:test';
import assert from 'node:assert/strict';
import { mapResidents } from '../web/worlds/world-map.js';
import { elsaLocationForStep } from '../web/worlds/frozen-sisters-story-data.js';

const npc = (id,name) => ({id,name});
const world={id:'frozen',majorByArea:new Map([
  ['ballroom',[npc('elsa','엘사'),npc('anna','안나'),npc('hans','한스')]],
  ['court',[npc('hans','한스')]],
  ['mountain',[npc('elsa','엘사')]],
  ['iceHall',[npc('elsa','엘사'),npc('elsa-icehall','엘사')]],
])};

for (const [step, expected] of Object.entries({
  ballroom:'ballroom', mountain:'mountain', glove:'mountain',
  magic:'mountain', complete:'iceHall',
})) {
  test(`Frozen map places Elsa exactly once during ${step}`, () => {
    const areas=['ballroom','court','mountain','iceHall'];
    const spots=areas.flatMap(id => mapResidents(world,id,step)
      .filter(actor => actor.id==='elsa'||actor.id==='elsa-icehall')
      .map(actor => ({area:id,id:actor.id})));
    assert.equal(elsaLocationForStep(step),expected);
    assert.deepEqual(spots,[{area:expected,id:expected==='iceHall'?'elsa-icehall':'elsa'}]);
    const local=mapResidents(world,'ballroom',step);
    assert.ok(local.some(actor=>actor.id==='anna'));
  });
}

test('Other film-world NPC maps retain their original cast',()=>{
  const wizard={id:'wizard',majorByArea:new Map([['great',[npc('harry','해리')]]])};
  assert.deepEqual(mapResidents(wizard,'great'),[npc('harry','해리')]);
});
