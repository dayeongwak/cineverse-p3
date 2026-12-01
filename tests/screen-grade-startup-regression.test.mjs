import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const directorSrc = readFileSync(new URL('../web/worlds/graphics-director.js', import.meta.url), 'utf8');
const policySrc = readFileSync(new URL('../web/worlds/visual-performance-policy.js', import.meta.url), 'utf8');

// This regression test intentionally has no Three.js/npm dependency, allowing
// it to catch a fatal missing import before any WebGL startup is attempted.
test('graphics director explicitly imports the policy function it calls each frame', () => {
  assert.match(directorSrc, /import\s*\{\s*shouldApplyScreenGrade\s*\}\s*from\s*['"]\.\/visual-performance-policy\.js['"]/);
  assert.match(policySrc, /export\s+function\s+shouldApplyScreenGrade\s*\(/);
});

test('graphics director update runs in quality and performance modes without a ReferenceError', () => {
  class Color {
    constructor(value = '#ffffff') { this.value = value; }
    clone() { return new Color(this.value); }
    set(v) { this.value = v; return this; }
    copy(v) { this.value = v.value; return this; }
    lerp(v) { this.value = v.value; return this; }
  }
  function createElement() {
    return { style: {}, append() {}, appendChild() {}, id: '' };
  }
  const document = { body: { dataset: { graphicsMode: 'quality' }, appendChild() {} }, createElement };
  const ctx = {
    document,
    filmColorFor: () => null,
    shouldApplyScreenGrade: mode => mode !== 'performance',
    THREE: {
      Color,
      MathUtils: {
        damp: (current, target) => target,
        lerp: (a, b, t) => a + (b - a) * t,
      },
    },
  };
  // Evaluate the exact game code with import names injected as stubs. This
  // executes the same update method that raised the user's startup error.
  const executable = directorSrc
    .replace(/^import\s+[^\n]+;\s*$/gm, '')
    .replace(/^export\s+/gm, '');
  runInNewContext(executable + '\nthis.createGraphicsDirector = createGraphicsDirector;', ctx);
  const renderer = { domElement: { style: {} }, toneMappingExposure: 1 };
  const scene = { background: new Color('#999999'), fog: { color: new Color('#999999'), density: 0.01 }, environmentIntensity: 0.6 };
  const sun = { color: new Color('#ffffff'), intensity: 1 };
  const graphics = ctx.createGraphicsDirector({ renderer, scene, sun });
  assert.doesNotThrow(() => graphics.update('lobby', 'cinema', 1 / 60));
  assert.match(renderer.domElement.style.filter, /saturate/);
  document.body.dataset.graphicsMode = 'performance';
  assert.doesNotThrow(() => graphics.update('lobby', 'cinema', 1 / 60));
  assert.equal(renderer.domElement.style.filter, 'none');
  document.body.dataset.graphicsMode = 'quality';
  assert.doesNotThrow(() => graphics.update('mario', 'mushroom', 1 / 60));
  assert.match(renderer.domElement.style.filter, /saturate/);
});
