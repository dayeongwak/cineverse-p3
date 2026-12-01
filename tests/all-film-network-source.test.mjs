import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const extra = source('../web/worlds/film-extra-places.js');
const finale = source('../web/worlds/film-finale-places.js');
// Evaluate only standalone object literals declared in our own local project files;
// no imports, browser globals, or external code are executed by these tests.
const extraLiteral = extra.match(/const specs\s*=\s*(\{[\s\S]*?\});\s*\n\s*const rows\s*=/)?.[1];
const finaleLiteral = finale.match(/const ROOMS\s*=\s*(\{[\s\S]*?\});\s*\n\s*const COLORS/)?.[1];
assert.ok(extraLiteral && finaleLiteral, 'extension route tables must stay parseable');
const extras = vm.runInNewContext('('+extraLiteral+')', Object.create(null));
const finales = vm.runInNewContext('('+finaleLiteral+')', Object.create(null));

const systems = [
  ['hogwarts','kingsCross','privet'],
  ['spirited','tunnel','tunnel'],
  ['emotion','headquarters','headquarters'],
  ['mario','mushroom','mushroom'],
  ['frozen','market','market'],
];

for (const [filename,key,start] of systems) {
  test(`${filename}: basic, extra and finale destinations all connected`, () => {
    const code=source(`../web/worlds/layout-${filename}.js`);
    const places=new Set([...code.matchAll(/\barea\('([^']+)'/g)].map(m=>m[1]));
    const pairs=[...code.matchAll(/\blink\(\s*(?:gate|end)\('([^']+)'[\s\S]{0,100}?\)\s*,\s*(?:gate|end)\('([^']+)'/g)].map(m=>[m[1],m[2]]);
    for (const [id,, , , ,origin] of extras[key]??[]) {
      places.add(id);pairs.push([origin,id]);
    }
    for (const [id,,,from] of finales[key]??[]) {
      places.add(id);pairs.push([from,id]);
    }
    const adj=new Map([...places].map(id=>[id,[]]));
    for(const [a,b] of pairs) {
      assert.ok(places.has(a),`${filename}: unknown route origin ${a}`);
      assert.ok(places.has(b),`${filename}: unknown route destination ${b}`);
      adj.get(a).push(b);adj.get(b).push(a);
    }
    const reachable=new Set([start]);
    const queue=[start];
    while(queue.length) {
      for(const id of adj.get(queue.shift())??[]) {
        if(!reachable.has(id)) { reachable.add(id);queue.push(id); }
      }
    }
    assert.deepEqual([...places].filter(id=>!reachable.has(id)),[],
      `unreachable ${filename} rooms`);
    assert.ok(places.size > 7);
  });
}
