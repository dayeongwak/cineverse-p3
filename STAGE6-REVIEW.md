# MOVIE WORLDS — 6단계 캐릭터·공간 디테일

## 작업 기준
5단계 그래픽·펫 전체 소스(`MOVIE_WORLDS_5단계_그래픽_펫_전체.zip`)를 그대로 기반으로 추가 작업. 다섯 세계는 해리 포터·센과 치히로·인사이드 아웃·슈퍼 마리오·겨울왕국을 유지. 기존 5종 펫/세계별 복장/길안내, NPC 대화·선물, 저장, 포털과 미션 로직 변경 없음.

## 직접 구현한 수정
- 신규 `web/worlds/hero-character-art.js`: 영화별 대표 인물 25개 ID에 대해 삼차원 머리카락 곡선(TubeGeometry), 브로치, 보석, 의상 문양, 두꺼운 안경 프레임, 모자·망토 디테일 등 고유 3D 메시를 기존 캐릭터 조인트에 부착.
- `web/worlds/people.js`: 사람·감정 NPC 및 캐릭터에 위 디테일 연결. 기존에는 사용자 커스텀 캐릭터 위주로 입 모양이 변했으나, NPC도 일과/대화/기분에 따라 눈·눈썹·입 움직임을 보간하도록 개선. `npcMoodFor`을 추가해 인물의 기본 성격/행동에 맞는 감정을 반영.
- `web/worlds/mario-people.js`: 기존 마리오 3D 캐릭터 제작/애니메이션을 유지하면서 전용 의상 장식을 추가.
- 신규 `web/worlds/hero-landmarks.js`: 호그와트 대연회장 대형 조명/현수막, 센과 치히로 보일러실 배관, 감정 본부 빛나는 기억 장치, 피치 성 왕실 아치, 얼음궁전 천장 결정을 추가.
- `web/worlds/architecture.js`: 기존 장소 제작 후 신규 디테일 모듈 실행.
- 테스트 `tests/hero-characters.test.mjs`, `tests/hero-landmarks.test.mjs` 2개 신규.

## 자체 검사
- `node --check` 전체 web JavaScript 및 start-game.mjs: 통과.
- `node --test tests/*.test.mjs`: 14/14 테스트 통과(기존 9개 포함).
- `portal-travel.js`, `architecture.js`, `people.js` ES Module 의존성 import: 성공.
- `npm run build`: 이 실행 환경에 vite 실행 파일이 설치되어 있지 않아 수행 불가(`sh: vite: not found`).
- headless Chromium에서 로컬 테스트 서버 접근 차단(`ERR_BLOCKED_BY_ADMINISTRATOR`)으로 실제 화면 캡처/사용자 입력 검증 불가.

## 중요한 제한
이 작업은 원작의 고해상도 영화 제작 모델을 도입한 것이 아니며, **기존 프로시저럴 Three.js 캐릭터의 세부 3D 모델링**과 표정·의상·랜드마크를 개선한 단계임. 원작과 동일한 얼굴·헤어 텍스처·스켈레탈 리깅, NPC 손의 IK, 실제 브라우저 프레임레이트까지 검증한 것은 아님. 화면에 보이는 모습은 사용자의 Windows PC에서 직접 확인 필요.

## Windows 검증
```
npm.cmd run test:smoke
npm.cmd run build
npm.cmd run dev
```
실행 후 다섯 영화 입장, NPC 대화·이동, 펫(P/H), 카트, 기차/보트, 빗자루, R 영화관 복귀를 확인할 것.

## 다음 우선순위
실제 영화 레퍼런스에 맞춘 GLB 얼굴/의상 에셋 교체 및 리깅, 영화별 대표 건축물의 실내외 형상과 동선 교정, 원작 레퍼런스와 게임 캡처 비교, 최종 성능 최적화.
