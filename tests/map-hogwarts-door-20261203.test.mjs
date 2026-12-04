import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path=>readFileSync(new URL(path,import.meta.url),'utf8');
const map = read('../web/worlds/world-map.js');
const css = read('../web/world-ui.css');
const appearance = read('../web/polished-experience.css');
const hog = read('../web/worlds/layout-hogwarts.js');
test('All map destinations have actual readable DOM labels with a clickable target',()=>{
  assert.match(map,/next\.textContent=area\.name/);
  assert.match(map,/button\.textContent=area\.name/);
  assert.match(css,/\.world-map-destination\s*\{[^}]*color:\s*#f9f4e9/s);
  assert.match(map,/world-map-place-list/);
  assert.match(appearance,/world-map-dialog[\s\S]*backdrop-filter:none !important/);
});
test('Map canvas remains responsive even with high-DPI backing resolution',()=>{
  assert.match(map,/devicePixelRatio/);
  assert.match(map,/setTransform\(dpr,0,0,dpr,0,0\)/);
  assert.doesNotMatch(map,/canvas\.style\.width\s*=/);
  assert.doesNotMatch(map,/canvas\.style\.height\s*=/);
});
test('Hogwarts main door actually leads to entrance hall while Quidditch pitch uses separate east side',()=>{
  assert.match(hog,/link\(gate\('entry', 'W', 5\.1\), gate\('grounds', 'N', 0\)/);
  assert.match(hog,/link\(gate\('grounds', 'W', -6\), gate\('pitch', 'S'\)/);
  assert.match(hog,/entranceArch\.name='Hogwarts main entrance arch'/);
  assert.doesNotMatch(hog,/castle\.children\[castle\.children\.length-1\]/);
  assert.doesNotMatch(hog,/Hogwarts main door leaf/);
});
test('Hogwarts grounds and Quidditch coordinates are not occupied by neighboring locations',()=>{
  const coords=new Map();
  for (const [_,id,x,z] of hog.matchAll(/area\('([^']+)',\s*'[^']*',\s*\[[^\]]+\],\s*\[(\d+),\s*(\d+)\]/g)) {
    const key=`${x},${z}`;
    assert.ok(!coords.has(key),`duplicate ${key}: ${coords.get(key)} and ${id}`);
    coords.set(key,id);
  }
  assert.equal(coords.get('3,2'),'grounds');
  assert.equal(coords.get('3,1'),'pitch');
  assert.equal(coords.get('2,2'),'hut');
  assert.equal(coords.get('4,1'),'stairs');
});
