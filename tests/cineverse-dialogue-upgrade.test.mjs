import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conversationChoiceSlice, createConversationPanel } from '../web/worlds/conversation-panel.js';

class FakeElement {
  constructor(tag, doc) { this.tagName = tag.toUpperCase(); this.doc = doc; this.children = []; this.listeners = new Map(); this.hidden = false; this.textContent = ''; this.parent = null; this.classList = {add(){},remove(){},contains(){return false}}; }
  setAttribute(k, v) { this[k] = v; }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child); } }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  addEventListener(key, handler) { this.listeners.set(key, handler); }
  focus() { this.doc.activeElement = this; }
  get firstElementChild() { return this.children[0]; }
  get lastElementChild() { return this.children.at(-1); }
  click() { this.listeners.get('click')?.(); }
  contains(node) { for (let n = node; n; n = n.parent) if (n === this) return true; return false; }
}

test('많은 주제도 1~3 선택으로 차례로 모두 접근 가능', () => {
  const options = Array.from({length: 11}, (_, i) => [String(i), () => {}]);
  const seen = [];
  for (let index = 0; index < options.length; index += 2) {
    const section = conversationChoiceSlice(options, index);
    assert.ok(section.entries.length <= 2);
    seen.push(...section.entries.map(item => item[0]));
    assert.equal(section.next, index + 2 < options.length ? index + 2 : null);
    assert.equal(section.previous, index === 0 ? null : index - 2);
  }
  assert.deepEqual(seen, options.map(item => item[0]));
  assert.equal(conversationChoiceSlice(options.slice(0, 3)).entries.length, 3);
});

test('E로 대화를 닫지 않고 Esc로 닫으며, 숫자키·Enter·키보드 이동 가능', () => {
  const originalDocument = globalThis.document;
  const originalListener = globalThis.addEventListener;
  const events = new Map();
  const doc = {activeElement: null, createElement(tag) {return new FakeElement(tag, doc);}};
  doc.body = new FakeElement('body', doc);
  try {
    globalThis.document = doc;
    globalThis.addEventListener = (type, fn) => events.set(type, fn);
    const panel = createConversationPanel(() => Array.from({length: 4}, (_, i) => [`활동 ${i}`, () => {}]));
    let closed = 0;
    panel.open({id:'mario', name:'마리오', role:'모험가'}, () => {closed++;});
    assert.equal(panel.openNow, true);
    const card = doc.body.children.find(node => node.className.includes('cineverse-dialogue'));
    const buttons = card.children.find(node => node.className === 'world-dialogue-buttons');
    assert.equal(buttons.children.length, 3);
    assert.match(buttons.children[2].children[1].textContent, /다른 주제/);
    panel.handleKey({code:'KeyE',repeat:false});
    assert.equal(panel.openNow, true, 'E must not close the dialogue');
    panel.handleKey({code:'Digit3',repeat:false});
    assert.equal(buttons.children.length, 3);
    assert.match(buttons.children[2].children[1].textContent, /다음 주제/);
    panel.handleKey({code:'ArrowLeft',repeat:false});
    assert.match(buttons.children[2].children[1].textContent, /다른 주제/);
    panel.handleKey({code:'ArrowDown',repeat:false});
    assert.ok(card.contains(doc.activeElement));
    panel.handleKey({code:'Escape',repeat:false});
    assert.equal(panel.openNow, false);
    assert.equal(closed, 1);
  } finally {
    globalThis.document = originalDocument;
    globalThis.addEventListener = originalListener;
  }
});

test('NPC는 안내만 하고 자동으로 모달을 열지 않음 / 기존 시네마틱 우선 순위 보존', () => {
  const people = readFileSync(new URL('../web/worlds/people.js', import.meta.url), 'utf8');
  const core = readFileSync(new URL('../web/portal-travel-core.js', import.meta.url), 'utf8');
  const story = readFileSync(new URL('../web/worlds/guided-story.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../web/main.js', import.meta.url), 'utf8');
  assert.match(people, /movie-worlds-npc-invitation/);
  assert.doesNotMatch(people, /movie-worlds-proactive-npc/);
  assert.match(core, /const talkingTo = dialogue.openNow \? speaker : story.focusActor/);
  assert.match(core, /adjustCamera\(shot, focus\)/);
  assert.match(story, /cineverse-story-dialogue/);
  assert.match(main, /!portalTravel.controlsLocked && !portalTravel.bossPlaying && portalTravel.returnToCinema\(\)/);
});
