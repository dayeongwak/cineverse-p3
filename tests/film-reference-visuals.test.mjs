import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = relative => readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
const architecture = read('web/worlds/film-reference-architecture.js');

test('three hero-world exteriors use the authored film-reference silhouette pass', () => {
  assert.match(architecture, /export function addPeachFilmArchitecture/);
  assert.match(architecture, /export function addHogwartsFilmArchitecture/);
  assert.match(architecture, /export function addArendelleFilmArchitecture/);
  assert.match(read('web/worlds/layout-mario.js'), /addPeachFilmArchitecture\(root\)/);
  assert.match(read('web/worlds/layout-hogwarts.js'), /addHogwartsFilmArchitecture\(castle\)/);
  assert.match(read('web/worlds/layout-frozen.js'), /addArendelleFilmArchitecture\(s\.group\)/);
});

test('architectural movie details do not add colliders or animation overhead', () => {
  assert.doesNotMatch(architecture, /\.solid\(|\.effects\.push\(|new THREE\.PointLight\(|requestAnimationFrame/);
  assert.match(architecture, /pureDecoration\s*=\s*true/);
  assert.match(architecture, /castShadow\s*=\s*false/);
});

test('great hall uses instanced floating candles instead of many lights', () => {
  assert.match(architecture, /export function addGreatHallFilmArchitecture/);
  assert.match(architecture, /InstancedMesh/);
  assert.match(read('web/worlds/layout-hogwarts.js'), /addGreatHallFilmArchitecture\(s\.group\)/);
});

test('Elsa crystalline facade grows as part of the original castle timeline', () => {
  const source = read('web/worlds/elsa-ice-palace.js');
  assert.match(source, /const icePrism = new THREE\.CylinderGeometry/);
  assert.match(source, /reveal\(icePrism/);
  assert.match(source, /casterHandSockets/);
  assert.match(source, /ELSA_CASTLE_DURATION/);
});

test('Peach castle entrance geometry and world links are preserved', () => {
  const source = read('web/worlds/layout-mario.js');
  assert.match(source, /Peach castle oak door/);
  assert.match(source, /PEACH_CASTLE\.rootZ/);
  assert.match(source, /peachCastle/);
});


test('Mario and Peach faces use character-specific sculpting and eye colour', () => {
  const faces = read('web/worlds/smooth-face.js');
  const mario = read('web/worlds/mario-people.js');
  assert.match(faces, /id === 'mario' \? \.067/);
  assert.match(faces, /id === 'luigi' \? \.047/);
  assert.match(mario, /peach \? '#61a2d5'/);
});

test('repeated film detailing uses instancing instead of hundreds of draw calls', () => {
  assert.match(architecture, /function batchStaticMeshes/);
  assert.match(architecture, /new THREE\.InstancedMesh/);
  assert.match(architecture, /batchStaticMeshes\(root\)/);
});
