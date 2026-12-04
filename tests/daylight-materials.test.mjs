import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { sunlightAt, formatClock, DEFAULT_DAY_SECONDS, advanceGameHour,
  parseClockTime, initialClockState } from '../web/worlds/day-night-cycle.js';
import { SURFACE_PRESETS, inferSurfaceKind, worldMaterial } from '../web/worlds/material-library.js';
import { createStage } from '../web/worlds/stage.js';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);

test('태양의 위치가 아침 → 낮 → 노을 → 밤 흐름과 일치', () => {
  assert.equal(formatClock(9.5), '09:30');
  assert.equal(formatClock(24.25), '00:15');
  assert.ok(sunlightAt(12).vector.y > .9);
  assert.ok(sunlightAt(12).daylight > .98);
  assert.ok(sunlightAt(0).vector.y < 0);
  assert.ok(sunlightAt(0).daylight < .02);
  assert.ok(sunlightAt(18).twilight > .8);
  assert.ok(sunlightAt(6).twilight > .8);
  assert.ok(sunlightAt(7).vector.x < 0);
  assert.ok(sunlightAt(17).vector.x > 0);
  assert.equal(DEFAULT_DAY_SECONDS, 720);
});

test('돌·벽돌·나무·금속·천·유리·얼음·눈에 각각 다른 PBR 설정 적용', () => {
  for (const kind of ['stone','brick','wood','metal','fabric','glass','ice','snow']) {
    const m = worldMaterial('#a9a7a1', kind);
    assert.ok(m.isMeshStandardMaterial, kind);
    assert.equal(m.name, `Surface / ${kind}`);
  }
  assert.ok(SURFACE_PRESETS.stone.roughness > SURFACE_PRESETS.metal.roughness);
  assert.ok(SURFACE_PRESETS.fabric.roughness > SURFACE_PRESETS.paint.roughness);
  assert.ok(SURFACE_PRESETS.metal.metalness > SURFACE_PRESETS.wood.metalness);
  assert.equal(worldMaterial('#a9a7a1','glass').transparent, true);
  assert.equal(worldMaterial('#a9a7a1','metal'), worldMaterial('#a9a7a1','metal'));
  assert.ok(worldMaterial('#a9a7a1','stone').normalMap);
});

test('기존 방의 팔레트와 기차 선로에 질감별 재질 매핑', () => {
  const palette = { wall:'#988475', wood:'#70513c', ground:'#897465', sheet:'brick' };
  const stage = createStage(new THREE.Group(), [], palette);
  assert.equal(inferSurfaceKind(palette.wall,palette), 'brick');
  assert.equal(stage.paint(palette.wood).name, 'Surface / wood');
  assert.equal(stage.paint('#aeb8ba').name, 'Surface / metal');
  assert.equal(stage.paint('#806450').name, 'Surface / wood');
  const metallic = stage.box('#aeb8ba', 0, 1, 0, 2, 1, 1);
  assert.equal(metallic.material.metalness, SURFACE_PRESETS.metal.metalness);
  assert.equal(stage.paint('#ffffff',true).emissiveIntensity > 0,true);
});

test('고정 영화별 조명이 실제 게임 업데이트·그림자에 연결됨', () => {
  const main = readFileSync(new URL('../web/main.js', import.meta.url), 'utf8');
  const rooms = readFileSync(new URL('../web/worlds/architecture.js', import.meta.url), 'utf8');
  assert.match(main, /createFixedFilmLighting\(\{ scene, sun \}\)/);
  assert.match(main, /dayNight\.update\(dt, filmScope, filmArea, player\.pos, portalTravel\.indoor\)/);
  assert.match(main, /addScaledVector\(dayNight\.direction, 60\)/);
  assert.match(rooms, /group\.userData\.filmLighting=lighting/);
});


test('게임 실행과 동시에 시계가 자동 진행하고 자정 이후 다음 날로 넘어감', () => {
  const start = initialClockState(null);
  assert.equal(start.hour, 9);
  assert.equal(start.speed, 1);
  assert.equal(formatClock(advanceGameHour(start.hour, 30, start.speed)), '10:00');
  assert.equal(formatClock(advanceGameHour(23.5, 30, 1)), '00:30');
  assert.equal(advanceGameHour(9, 30, 0), 9);
  assert.equal(formatClock(advanceGameHour(9, 30, 4)), '13:00');
});

test('저장된 정지 상태에서도 다음 실행 시 자동 진행, 이전 시각은 유지', () => {
  const restored = initialClockState({ hour: 17.5, speed: 0, lastSpeed: 4 });
  assert.deepEqual(restored, { hour: 17.5, speed: 4, lastSpeed: 4 });
  assert.equal(initialClockState({ hour: 20.5, speed: 0 }).speed, 1);
  assert.equal(initialClockState({ hour: -2, speed: 12 }).hour, 9);
});

test('사용자가 직접 24시간 형식으로 시각을 지정할 수 있음', () => {
  assert.equal(parseClockTime('18:45'), 18.75);
  assert.equal(parseClockTime('00:00'), 0);
  assert.equal(parseClockTime('23:59'), 23 + 59 / 60);
  for (const invalid of ['24:00', '12:60', '7:30', 'not a time', ''])
    assert.equal(parseClockTime(invalid), null);
  const source = readFileSync(new URL('../web/worlds/day-night-cycle.js', import.meta.url), 'utf8');
  assert.match(source, /manual\.type = 'time'/);
  assert.match(source, /slider\.addEventListener\('input'/);
  assert.match(source, /manual\.addEventListener\('change'/);
});
