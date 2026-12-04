import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { makeModel } from '../web/worlds/people.js';
import { defaultLook } from '../web/worlds/avatar-style.js';

const stage = createStage(new THREE.Group(), []);
const names = root => {
  const result = [];
  root.traverse(node => { if (node.name) result.push(node.name); });
  return result;
};
const build = (scope, hair, outfit = 'classic') => {
  const style = { ...defaultLook(scope), hair, outfit };
  return makeModel(stage, `player-${scope}`, 'human',
    [style.outfitColor, style.skin, style.hairColor], 1.77,
    { style, playerAvatar: true, cuteAvatar: true,
      cloak: scope === 'wizard', scarf: scope === 'frozen' ? '#c6a5d5' : null });
};

test('player is a smooth, connected silhouette with rounded shoes and correct hand sockets', () => {
  const model = build('lobby', 'twin');
  const all = names(model.root);
  assert.ok(all.includes('Tailored costume contour'));
  assert.equal(all.filter(x => x === 'Seamless tapered sleeve').length, 2);
  assert.equal(all.filter(x => x === 'Continuous tapered trouser').length, 2);
  assert.equal(all.filter(x => x === 'Rounded player shoe').length, 2);
  assert.equal(all.filter(x => x === 'Soft pearl button').length, 3);
  assert.ok(all.includes('Unified smooth face'));
  assert.ok(model.handSocket.parent);
  for (const action of ['idle', 'walk', 'greet', 'talk', 'reach', 'celebrate']) {
    assert.doesNotThrow(() => model.pose(.016, action, 1.4, .9, false, 'happy'));
  }
  const invalid = [];
  model.root.traverse(obj => {
    if (!obj.isMesh) return;
    const arr = obj.geometry.attributes.position?.array;
    if (arr && [...arr].some(v => !Number.isFinite(v))) invalid.push(obj.name);
  });
  assert.deepEqual(invalid, []);
});

test('hair choices remain distinct and never replace the single expressive face', () => {
  const cuts = ['short', 'bob', 'braid', 'bun', 'twin'];
  const signature = new Set();
  for (const hair of cuts) {
    const model = build('lobby', hair);
    const all = names(model.root);
    assert.equal(all.filter(x => x === 'Unified smooth face').length, 1);
    assert.ok(all.includes('Continuous hairline'));
    assert.ok(all.includes('Silky connected face-framing lock'));
    assert.ok(all.includes('Soft feathered front fringe'));
    if (hair === 'twin') assert.equal(all.filter(x => x === 'Twin rounded hair bun').length, 2);
    if (hair === 'braid') assert.equal(all.filter(x => x === 'Woven continuous braid').length, 2);
    if (hair === 'bun') assert.ok(all.includes('Elegant low hair bun'));
    if (hair === 'bob') assert.ok(all.includes('Soft bob curled end'));
    const ids = ['Twin rounded hair bun','Woven continuous braid','Elegant low hair bun','Soft bob curled end'];
    signature.add(ids.map(n=>all.filter(x=>x===n).length).join('/'));
  }
  assert.equal(signature.size, 5);
});

test('per-film costumes keep custom appearance without changing NPC model surfaces', () => {
  for (const scope of ['lobby', 'wizard', 'mario', 'frozen']) {
    const model = build(scope, 'bob', 'casual');
    const all = names(model.root);
    assert.ok(all.includes('Tailored neckline'));
    assert.ok(all.includes('Cardigan curved hem'));
    assert.equal(all.filter(n=>n==='Seamless tapered sleeve').length, 2);
    assert.doesNotThrow(() => model.pose(.016, 'walk', 2.0, 2.2, false, 'excited'));
  }
  const npc = makeModel(stage,'some-other-cast-human','human',
    ['#324050','#efc0a0','#40352e'],1.77,{});
  const original = names(npc.root);
  assert.ok(!original.includes('Seamless tapered sleeve'));
  assert.ok(!original.includes('Tailored neckline'));
});
