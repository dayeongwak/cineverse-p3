import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const get = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const hud = get('web/hud-layout.js');
const spell = get('web/worlds/hogwarts-spellbook.js');
const core = get('web/portal-travel-core.js');
const dialogue = get('web/worlds/conversation-panel.js');
const css = get('web/world-ui.css');
const html = get('index.html');

test('wand HUD participates in shared layout and does not overlap progress lane', () => {
  assert.match(hud, /const spellHud = select\('#hw-spell-hud'\)/);
  assert.match(hud, /\[progress, spellHud, pet, held\]/);
  assert.match(hud, /story, guidedTracker/);
  assert.match(hud, /#guided-story-tracker/);
});
test('spellbook foreground is a keyboard-accessible modal with close and focus restoration', () => {
  assert.match(spell, /hw-spellbook-backdrop/);
  assert.match(spell, /book\.setAttribute\('aria-modal','true'\)/);
  assert.match(spell, /function closeBook\(restoreFocus=true\)/);
  assert.match(spell, /focusBeforeBook\?\.focus/);
  assert.match(spell, /if\(event\.code==='Tab'\)/);
  assert.match(spell, /ui\.backdrop\.addEventListener\('click'/);
});
test('NPC conversation keys cannot open inventory, journal or wardrobe behind dialog', () => {
  assert.match(core, /if \(dialogue\.openNow\) return true;/);
  assert.match(dialogue, /code === 'Enter' \|\| code === 'Space'/);
  assert.match(dialogue, /target\?\.click\(\)/);
});
test('guided quest tracker remains visible while the legacy duplicate objective is hidden', () => {
  assert.match(css, /\.story-objective:not\(#guided-story-tracker\)/);
  assert.doesNotMatch(css, /body:has\(#guided-story-tracker:not\(\[hidden\]\)\) \.story-objective \{/);
});
test('help lists current three worlds and the actual magic/item keyboard keys', () => {
  assert.match(html, /해리 포터·슈퍼 마리오·겨울왕국/);
  assert.match(html, /호그와트 U \/ Q/);
  assert.match(html, /마리오 카트 Q \/ F/);
  assert.doesNotMatch(html, /목욕탕의 밤·황혼 전환/);
});
