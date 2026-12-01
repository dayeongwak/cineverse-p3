import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = fileURLToPath(new URL('../web/worlds/cinematic-atmosphere.js', import.meta.url));
const source = readFileSync(path, 'utf8');

class Object3D {
  constructor() { this.children = []; this.userData = {}; this.visible = true; }
  add(child) { this.children.push(child); }
}
class Group extends Object3D {}
class BufferGeometry {
  constructor() { this.attributes = {}; }
  setAttribute(key, value) { this.attributes[key] = value; }
}
class BufferAttribute {
  constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; }
}
class Color { constructor(value) { this.value = value; } }
class ShaderMaterial { constructor(data) { Object.assign(this, data); } }
class Points extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class Mesh extends Points {}
const THREE = {
  Group, BufferGeometry, BufferAttribute, Float32BufferAttribute: BufferAttribute,
  Color, ShaderMaterial, Points, Mesh,
  AdditiveBlending: 2, DoubleSide: 2,
};
const factory = new Function('THREE', source
  .replace("import * as THREE from 'three';", '')
  .replace("import { addCinematicFocal } from './cinematic-focal-details.js';", 'const addCinematicFocal = () => null;')
  .replace("import { addCinematicFloorLight } from './cinematic-floor-light.js';", 'const addCinematicFloorLight = () => null;')
  .replaceAll('export const ', 'const ')
  .replaceAll('export function ', 'function ')
  + '\nreturn {ATMOSPHERE_PROFILES, hash32, atmosphericBounds, shouldAddShafts, addCinematicAtmosphere, setCinematicAtmosphereEnabled};');
const fx = factory(THREE);
function context(area = {id:'great', width:24, depth:26, indoor:true, ceiling:9}) {
  return {area, s: {group:new Group(), effects:[]}};
}

test('all film worlds have restrained visual profiles', () => {
  assert.deepEqual(Object.keys(fx.ATMOSPHERE_PROFILES), ['wizard','spirit','emotion','mario','frozen']);
  for (const profile of Object.values(fx.ATMOSPHERE_PROFILES)) {
    assert.ok(profile.count <= 80);
    assert.ok(profile.beamCount <= 5);
    assert.ok(profile.strength < .6);
  }
});

test('procedural hash values and area bounds stay finite and reproducible', () => {
  for (let i=-20;i<100;i++) {
    assert.equal(fx.hash32(i), fx.hash32(i));
    assert.ok(fx.hash32(i) >= 0 && fx.hash32(i) < 1);
  }
  assert.deepEqual(fx.atmosphericBounds({width:24, depth:26, ceiling:8}), {
    width:24,depth:26,top:7.68,bottom:.6,
  });
});

test('one particle cloud and one perimeter light-shaft mesh per indoor room', () => {
  for (const family of Object.keys(fx.ATMOSPHERE_PROFILES)) {
    const ctx = context();
    const group = fx.addCinematicAtmosphere(ctx, family);
    assert.equal(ctx.s.group.children.length,1);
    assert.equal(group.children.length,2, family);
    assert.equal(ctx.s.effects.length,1, family);
    assert.ok(group.children[0] instanceof Points);
    assert.ok(group.children[1] instanceof Mesh);
    assert.equal(group.children[0].geometry.attributes.position.array.length,
      fx.ATMOSPHERE_PROFILES[family].count * 3);
    for (const value of group.children[0].geometry.attributes.position.array) assert.ok(Number.isFinite(value));
    assert.ok(group.children[1].geometry.attributes.position.array.every(Number.isFinite));
    ctx.s.effects[0](12.5);
    assert.equal(group.children[0].material.uniforms.uTime.value,12.5);
    assert.equal(group.children[1].material.uniforms.uTime.value,12.5);
    assert.equal(fx.addCinematicAtmosphere(ctx,family),null, 'no double installation');
  }
});

test('outdoor spaces and Rainbow Road have no view-obstructing light shafts', () => {
  for (const area of [
    {id:'bridge',width:32,depth:24,indoor:false},
    {id:'rainbow',width:240,depth:190,indoor:true,ceiling:12},
    {id:'mountain',width:35,depth:29,indoor:false},
  ]) {
    assert.equal(fx.shouldAddShafts(area, area.id==='rainbow'?'mario':'frozen'),false);
    const ctx=context(area);
    const group=fx.addCinematicAtmosphere(ctx,'mario');
    assert.equal(group.children.length,1);
  }
});

test('performance setting hides only optional atmosphere, including new rooms', () => {
  const first=context();
  const groupA=fx.addCinematicAtmosphere(first,'wizard');
  fx.setCinematicAtmosphereEnabled(false);
  assert.equal(groupA.visible,false);
  const second=context();
  const groupB=fx.addCinematicAtmosphere(second,'spirit');
  assert.equal(groupB.visible,false);
  fx.setCinematicAtmosphereEnabled(true);
  assert.equal(groupA.visible,true);
  assert.equal(groupB.visible,true);
});

test('shader animations use uniforms and never mutate geometry per frame', () => {
  assert.match(source, /gl_PointCoord/);
  assert.match(source, /uTime/);
  assert.match(source, /AdditiveBlending/);
  assert.doesNotMatch(source, /instanceMatrix\.needsUpdate|position\.needsUpdate|\.setXYZ\(/);
});
