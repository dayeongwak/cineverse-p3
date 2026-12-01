import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HOGWARTS_SPELLS, HOGWARTS_SPELL_IDS, validWizardSpells,
  learnWizardSpell, teacherSpells,
} from '../web/worlds/hogwarts-spellbook-data.js';

const base = new URL('../web/', import.meta.url);
const source = path => readFileSync(new URL(path, base),'utf8');

test('five spells have distinct lessons in several existing Hogwarts locations',()=>{
  assert.equal(HOGWARTS_SPELLS.length,5);
  assert.equal(new Set(HOGWARTS_SPELL_IDS).size,5);
  assert.equal(new Set(HOGWARTS_SPELLS.map(s=>s.area)).size,4);
  const layout=source('worlds/layout-hogwarts.js');
  for(const s of HOGWARTS_SPELLS){
    assert.match(layout,new RegExp(`area\\('${s.area}'`));
    assert.match(layout,new RegExp(`${s.teacher}:`));
    assert.ok(s.duration>=3.5 && s.duration<=10);
  }
});

test('teachers offer only local spells within the right world',()=>{
  assert.deepEqual(teacherSpells('wizard','charms','flitwick').map(s=>s.id),['lumos','leviosa']);
  assert.deepEqual(teacherSpells('wizard','library','hermione').map(s=>s.id),['reparo']);
  assert.deepEqual(teacherSpells('wizard','great','mcgonagall').map(s=>s.id),['protego']);
  assert.deepEqual(teacherSpells('wizard','dungeon','snape').map(s=>s.id),['expelliarmus']);
  assert.deepEqual(teacherSpells('mario','charms','flitwick'),[]);
});

test('progress accepts only supported spells and never duplicates learning',()=>{
  assert.deepEqual(validWizardSpells(['lumos','lumos','fake',7,'reparo']),['lumos','reparo']);
  assert.deepEqual(learnWizardSpell(['lumos'],'leviosa'),['lumos','leviosa']);
  assert.deepEqual(learnWizardSpell(['lumos'],'lumos'),['lumos']);
  assert.deepEqual(learnWizardSpell(['lumos'],'unknown'),['lumos']);
});

test('spellbook stays connected to the existing progress save and portal runtime',()=>{
  const save=source('worlds/world-save.js');
  const core=source('portal-travel-core.js');
  assert.match(save,/wizardSpells:\s*knownStrings\(saved\?\.wizardSpells\)/);
  assert.match(core,/spellbook\.enter\(active\?\.id, room\)/);
  assert.match(core,/spellbook\.leave\(\)/);
  assert.match(core,/spellbook\.teacherOptions\(actor\)/);
  assert.match(core,/spellbook\.update\(dt, time\)/);
  assert.match(core,/spellbook\.unlock\(options\.spell\)/);
});

test('cast UI and effects are portable and do not instantiate distant rooms',()=>{
  const spells=source('worlds/hogwarts-spellbook.js');
  assert.match(spells,/KeyU/);
  assert.match(spells,/KeyQ/);
  assert.match(spells,/room\.group\.add\(root\)/);
  assert.match(spells,/if\(!inWizard\(\) \|\| !casting\)return/);
  assert.match(spells,/caster|teacher|lesson/);
  assert.doesNotMatch(spells,/\.solid\(|\.collider\(/);
});
