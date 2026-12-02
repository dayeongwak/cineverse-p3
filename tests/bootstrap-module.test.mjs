import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

test('Vite uses a static main.js module entry to avoid fragile startup dynamic imports', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<script\s+type="module"\s+src="\.\/web\/main\.js"/);
  assert.doesNotMatch(html, /import\(['"]\.\/web\/main\.js['"]\)/);
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.scripts.dev, /start-game\.mjs/);
  assert.doesNotMatch(pkg.scripts.dev, /vite|--force/);
  assert.match(pkg.scripts['dev:hot'], /--strictPort/);
});

test('all relative JS module imports exist in the shipped source tree', async () => {
  const rootPath = fileURLToPath(new URL('../web/', import.meta.url));
  async function allModules(dir) {
    const result = [];
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) result.push(...await allModules(p));
      else if (p.endsWith('.js')) result.push(p);
    }
    return result;
  }
  let count = 0;
  for (const source of await allModules(rootPath)) {
    const text = await readFile(source, 'utf8');
    for (const m of text.matchAll(/(?:from\s*|import\s*\(|import\s*)['"](\.[^'"]+)['"]/g)) {
      count++;
      assert.ok(existsSync(resolve(dirname(source), m[1])), `Missing import: ${source} => ${m[1]}`);
    }
  }
  assert.ok(count > 100);
});
