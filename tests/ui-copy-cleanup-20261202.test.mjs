import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('making-of gallery ends with the last content cards without any report instructions', () => {
  const gallery=read('web/cinema-project-gallery.js');
  assert.match(gallery, /서론 · 배경과 디자인/);
  assert.match(gallery, /본론 · 구현과 그래픽스 기법/);
  assert.match(gallery, /결론 · 결과와 남은 과제/);
  for (const unwanted of ['보고서에는', 'AI 사용 내역', '이 내용은 게임 안의 요약본이야', 'cpg-footer'])
    assert.ok(!gallery.includes(unwanted), unwanted);
});

test('help menu no longer advertises the graphics assignment or repeats gameplay instructions', () => {
  const help=read('index.html');
  assert.doesNotMatch(help, /이 프로젝트의 목적|컴퓨터그래픽스 과제야|평소 화면은 현재 목표/);
  assert.match(help, /마우스 드래그/);
  assert.match(help, /호그와트 U \/ Q/);
});

test('screening glasses scene has no narration or unnecessary lengthy status captions', () => {
  const room=read('web/cinema-screening-room.js');
  assert.match(room, /if\(guide\)guide\.textContent='';/);
  assert.doesNotMatch(room, /진짜 픽셀 스프라이트가 움직여요|3D 안경을 쓰는 전체 동작을 볼 수 있어요|빨려 들어갑니다/);
  assert.match(room, /screening-choices/);
  assert.match(room, /data-pick="mario"/);
});

test('primary menu keeps entry points but compact secondary keyboard hints',()=>{
  const menu=read('web/clean-hud.js');
  assert.doesNotMatch(menu, /원하는 기능을 선택해 주세요/);
  assert.match(menu, /checks\.push\(addAction\('🗺 지도', 'Tab'/);
  assert.match(menu, /checks\.push\(addAction\('🎒 가방', 'I'/);
});

test('README does not revert old prompt-like development caution',()=>{
  const readme=read('README.md');
  assert.doesNotMatch(readme,/Git 기록 주의|코드 초안 작성과 구현 방법 탐색/);
  assert.match(readme,/npm run dev/);
});
