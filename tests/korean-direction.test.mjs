import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  directionParticle,
  destinationWithParticle,
  movingToMessage,
} from '../web/worlds/korean-direction.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';
import { emotionLayout } from '../web/worlds/layout-emotion.js';
import { marioLayout } from '../web/worlds/layout-mario.js';
import { frozenLayout } from '../web/worlds/layout-frozen.js';

test('받침 없음/ㄹ 받침은 로, 그 밖의 받침은 으로', () => {
  const examples = [
    ['대연회장', '대연회장으로 이동 중…'],
    ['금지된 숲', '금지된 숲으로 이동 중…'],
    ['킹스크로스', '킹스크로스로 이동 중…'],
    ['호그와트 입구 홀', '호그와트 입구 홀로 이동 중…'],
    ['다이애건 앨리', '다이애건 앨리로 이동 중…'],
    ['그린고트 은행', '그린고트 은행으로 이동 중…'],
    ['플랫폼 1', '플랫폼 1로 이동 중…'],
    ['플랫폼 3', '플랫폼 3으로 이동 중…'],
  ];
  for (const [name, expected] of examples) {
    assert.equal(movingToMessage(name), expected, name);
  }
  assert.equal(movingToMessage(null), '다음 장소로 이동 중…');
  assert.equal(directionParticle('건물'), '로');
  assert.equal(directionParticle('집'), '으로');
  assert.equal(destinationWithParticle('거울'), '거울로');
});

test('102개 전체 영화 장소 이름에서 어색한 이동 안내가 생기지 않음', () => {
  const layouts = [hogwartsLayout, spiritedLayout, emotionLayout, marioLayout, frozenLayout];
  let count = 0;
  for (const layout of layouts) {
    for (const area of layout.areas) {
      const name = area.name;
      const last = Array.from(name.trim()).at(-1);
      assert.match(last, /[가-힣]/u, `한국어 장소 이름: ${name}`);
      const ending = (last.codePointAt(0) - 0xac00) % 28;
      const particle = ending === 0 || ending === 8 ? '로' : '으로';
      assert.equal(movingToMessage(name), `${name}${particle} 이동 중…`);
      count++;
    }
  }
  assert.equal(count, 102);
});

test('실제 지도 이동과 NPC 이동 UI가 공통 조사 처리 함수를 사용함', () => {
  const travel = readFileSync(new URL('../web/portal-travel-core.js', import.meta.url), 'utf8');
  const npc = readFileSync(new URL('../web/worlds/npc-routines.js', import.meta.url), 'utf8');
  assert.match(travel, /movingToMessage\(active\.layout\.byId\[gate\.target\]\?\.name\)/u);
  assert.doesNotMatch(travel, /\?\.name\s*\?\?\s*'다음 장소'\}\s*로 이동 중/u);
  assert.match(npc, /destinationWithParticle\(record\.layout\.byId\[step\.target\]\.name\)/u);
});
