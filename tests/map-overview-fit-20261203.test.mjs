import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js=readFileSync(new URL('../web/worlds/world-map.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../web/world-ui.css',import.meta.url),'utf8');
test('full overview size belongs to responsive CSS, never inline fixed pixels',()=>{
  assert.doesNotMatch(js,/canvas\.style\.width\s*=/);
  assert.doesNotMatch(js,/canvas\.style\.height\s*=/);
  assert.match(css,/\.world-map-route-scroll\s*\{[^}]*overflow:\s*hidden/s);
  assert.match(css,/\.world-map-route-layer\s*\{[^}]*min-width:\s*0/s);
  assert.match(css,/\.world-map-route-layer canvas\s*\{[^}]*width:\s*100%/s);
});
test('destination labels are legible, compact, clickable HTML buttons',()=>{
  assert.match(js,/button\.textContent=area\.name/);
  assert.match(js,/button\.style\.width=width\+'%'/);
  assert.match(css,/\.world-map-destination\s*\{[^}]*max-height:\s*34px/s);
  assert.match(css,/font:\s*650 clamp\(8px/);
});
test('overview margins keep the last row of location labels inside the map',()=>{
  assert.match(js,/const pos=a=>\[78\+a\.map\[0\]\*\(w-156\)/);
  assert.match(js,/45\+a\.map\[1\]\*\(h-150\)/);
});
