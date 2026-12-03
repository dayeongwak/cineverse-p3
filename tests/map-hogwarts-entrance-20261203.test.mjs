import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const map = read('../web/worlds/world-map.js');
const css = read('../web/world-ui.css');
const hogwarts = read('../web/worlds/layout-hogwarts.js');
const layoutModel = read('../web/worlds/layout-model.js');

test('map renders clickable, readable place names as DOM text (not only canvas pixels)', () => {
  assert.match(map, /button\.textContent=area\.name/);
  assert.match(map, /setAttribute\('aria-label',area\.name\+'으로 순간이동'\)/);
  assert.match(css, /\.world-map-destination\s*\{[^}]*color:\s*#f9f4e9/s);
  assert.match(css, /\.world-map-destination\s*\{[^}]*font:\s*650 clamp\(8px/s);
});

test('DPI-backed map canvases render with logical coordinate system', () => {
  assert.match(map, /devicePixelRatio/);
  assert.match(map, /canvas\.dataset\.logicalWidth/);
  assert.match(map, /ctx\.setTransform\(dpr,0,0,dpr,0,0\)/);
  assert.match(map, /makeCanvas\(1280,560,'영화 세계의 장소 연결 지도'\)/);
});

test('Hogwarts grounds and pitch preserve unique map grid positions', () => {
  assert.match(hogwarts, /area\('grounds', '호그와트 교정', \[36, 29\], \[3, 2\]/);
  assert.match(hogwarts, /area\('pitch', '퀴디치 경기장', \[33, 31\], \[3, 1\]/);
  assert.match(layoutModel, /지도 위치 중복/);
});

test('Hogwarts courtyard castle gate leads to entry hall, pitch uses separate side route', () => {
  assert.match(hogwarts, /gate\('entry', 'W', 5\.1\), gate\('grounds', 'N', 0\)/);
  assert.match(hogwarts, /gate\('grounds', 'W', -6\), gate\('pitch', 'S'\)/);
  assert.match(hogwarts, /gate\('grounds', 'W', 4\), gate\('hut', 'E'\)/);
});

test('Hogwarts portal arch has playable doorway without solid static door obstruction', () => {
  assert.match(hogwarts, /Hogwarts main entrance arch/);
  assert.match(hogwarts, /ctx\.area\.gates\.find\(g=>g\.target==='entry'\)/);
  assert.match(hogwarts, /호그와트 정문 자동문/);
  assert.doesNotMatch(hogwarts, /s\.box\('#4b352d',0,1\.48,-14\.08/);
});
