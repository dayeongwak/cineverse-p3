import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const milestoneLabel = /(?:\bSTAGE\s*\d+\b|\b\d+\s*단계)/i;

test('게임 안내와 개발 문서에 번호형 업데이트 이름이 나타나지 않음', () => {
  // Development history is intentionally excluded from the submission ZIP.
  for (const file of ['README.md', 'ASSETS.md', 'index.html', 'character-studio.html']) {
    const contents = readFileSync(join(root, file), 'utf8');
    assert.doesNotMatch(contents, milestoneLabel, file);
  }
});

test('프로젝트 문서와 테스트 파일명이 기능 중심으로 정리되어 있음', () => {
  for (const dir of ['', 'tests']) {
    const path = join(root, dir);
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      if (!(entry.name.endsWith('.md') || entry.name.endsWith('.test.mjs'))) continue;
      assert.doesNotMatch(entry.name, /(?:stage\d+|\d+단계)/i);
    }
  }
});
