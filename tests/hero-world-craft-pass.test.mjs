import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = name => readFileSync(new URL(`../web/worlds/${name}`, import.meta.url), 'utf8');
const craft = source('film-hero-craft-pass.js');

test('Three upgraded hero rooms call their distinct visual craft passes', () => {
  for (const [world, fn] of [
    ['layout-hogwarts.js', 'addGreatHallCraftPass'],
    ['layout-mario.js', 'addPeachCastleCraftPass'],
    ['layout-frozen.js', 'addIceHallCraftPass'],
  ]) {
    const content = source(world);
    assert.match(content, new RegExp(`import \\{ ${fn} \\} from './film-hero-craft-pass.js'`));
    assert.match(content, new RegExp(`${fn}\\(s\\.group\\);`));
    assert.match(craft, new RegExp(`export function ${fn}\\(group\\)`));
  }
});

test('Real PBR surface details use repeatable procedural albedo, roughness and normal maps', () => {
  for (const token of [
    'new THREE.DataTexture', 'THREE.SRGBColorSpace',
    'roughnessMap: textures.roughness', 'normalMap: textures.normal',
    'normalScale: new THREE.Vector2', 'THREE.RepeatWrapping',
    'THREE.LinearMipmapLinearFilter',
  ]) assert.ok(craft.includes(token), token);
  assert.match(craft, /const maps = new Map\(\)/);
  assert.match(craft, /const materials = new Map\(\)/);
  assert.ok(/kind === 'wood'/.test(craft));
  assert.ok(/kind === 'ice'/.test(craft));
});

test('Gothic vault, soft curtain folds and faceted ice are 3D geometry, not flat images', () => {
  for (const token of [
    'new THREE.TubeGeometry', 'new THREE.CatmullRomCurve3',
    'new THREE.PlaneGeometry', 'Math.cos(u * Math.PI * 9)',
    'new THREE.BufferGeometry', 'geometry.toNonIndexed()', 'faceted.computeVertexNormals()',
    'new THREE.InstancedMesh',
  ]) assert.ok(craft.includes(token), token);
});

test('Craft pass is decorative only, retaining existing movement and story behavior', () => {
  assert.doesNotMatch(craft, /\bs\.solid\(|\.addCollider\(|collision\.add\(|requestAnimationFrame\s*\(|new THREE\.(?:PointLight|SpotLight)\(/);
  assert.equal((craft.match(/root\.userData\.pureDecoration = true/g) ?? []).length, 3);
  assert.deepEqual(['greatHall', 'peachCastle', 'iceHall'].map(name => craft.includes(`${name}: Object.freeze`)), [true, true, true]);
});

test('Craft geometry stays on perimeter and above head height', () => {
  assert.match(craft, /side \* 12\.80/); // peach room side wall
  assert.match(craft, /side \* 10\.95/); // frozen room side wall
  assert.match(craft, /archGeometry\(9\.45, 7\.45, 2\.16/); // Hogwarts upper vault
  assert.match(craft, /archGeometry\(11\.8, 8\.25, 1\.72/); // Peach ceiling
  assert.match(craft, /archGeometry\(10\.65, 8\.76, 1\.46/); // ice ceiling
});
