# MOVIE WORLDS — 9단계 / 성능·대표 공간·펫 탐색

## 작업 기준
`MOVIE_WORLDS_지도이동_오류수정_전체프로젝트.zip`에 포함된 8단계 지도 안정화 버전을 그대로 유지하고 추가 작업.

## 1. 성능 안정화 (게임 로직 및 미션 보존)
- `web/worlds/render-budget.js` 신규: 첫 로딩 시 DPR 상한 1.5(저메모리 기기 상한 1.05/1.25), FPS가 2초 이상 36 미만일 때 단계적으로 감소, 높은 FPS가 지속되면 천천히 복귀. 매 프레임 DPR 변경하지 않도록 쿨다운.
- `web/main.js`: 새 렌더 예산 적용, FPS 오른쪽에 현재 화면 배율 표시. 기존 WebGL 오류 복구·스크린샷 기능 보존. 펫 컨텍스트 읽기 중복 제거.
- `web/portal-views.js`: 포털 미리보기 해상도 384×576→320×480; 플레이어가 멀 때 저빈도, 가까울 때 더 자주 갱신. 포털 자체는 매 프레임 셰이더 애니메이션 유지.
- `web/portal-travel.js`: 영화관에서 보이지 않는 다섯 세계 NPC·장식 업데이트를 약 8 FPS로 제한(미리보기 유지), 기존 지도 이동 롤백·이동 실패 시 복구 코드 보존. 지도 이동 시 다음 장소 이름 표시.

## 2. 대표 공간 모델과 재질
- `web/worlds/film-setpieces.js` 신규 / `architecture.js` 연결.
- 호그와트 대연회장: 포인트 아치와 석조 리브 구조 / 금속 장식.
- 목욕탕 보일러실: 움직이는 구리 기어와 상부 금속 배관 / 인스턴싱 된 기어 톱니.
- 감정 본부: 회전 유리·빛나는 기억 구슬 천장 구조.
- 피치 성: 왕좌 위 곡선형 아치와 금속 문장.
- 얼음 궁전: 수정 천장 구조와 약한 파동 광륜.
- 보행 충돌체, 미션, NPC 경로에는 손대지 않음. 원작 제작사가 제공한 고해상도 모델은 포함하지 않음.

## 3. 캐릭터와 펫
- `web/worlds/hero-model-refinement.js` 신규, `people.js`·`mario-people.js` 연결: 대표 캐릭터 12명의 머리·얼굴 기본 대형 구면만 고해상도 공유 지오메트리와 피부·머리카락 PBR 표현으로 대체. 기존 관절, 표정 및 애니메이션 유지.
- `web/worlds/pet-abilities.js` 신규, `pet-companion.js` 연결: 펫 5종의 기존 선호 탐색 대상(소품·NPC·장소)을 별도 단위 테스트 가능한 모듈로 분리. 가까운 탐색 대상 감지 시 힌트, 세계별 작은 반짝임 표시. H키 탐색 / P키 펫 변경 / 기존 6종 의상·저장 유지.
- 새 펫 행동은 기존 장소·NPC·소품 위치 안내이며 숨겨진 별도 퀘스트 보상이나 물건 자동 획득은 아님.

## 검증
- `node --test tests/*.test.mjs` : 31/31 통과.
- `node _full_room_scan.mjs` : 5개 세계 전체 74/74 장소 생성 통과.
- `node --check` : 모든 `web/**/*.js` 구문 검사 통과.
- 이 컨테이너의 `node_modules`에는 Windows 네이티브 Rolldown 바이너리만 포함되어 Linux에서 Vite 빌드는 불가 (`@rolldown/binding-linux-x64-gnu` 없음). Windows에서 `npm.cmd run build` 재검증 필수.
- 실제 WebGL 브라우저 게임플레이, 렌더링 FPS 향상 폭, 고화질 화면의 시각적 품질은 검증하지 못함. 지도 무한 로딩 현상의 간헐적 GPU 드라이버/브라우저 탭 종료 원인은 확정되지 않았음.

## 적용
프로젝트에 Stage 8 지도 오류 수정본이 적용돼 있어야 함. 9단계 패치 ZIP의 `web`·`tests` 경로를 동일 경로에 덮어쓰기.
```
npm.cmd run test:smoke
npm.cmd run build
npm.cmd run dev
```
테스트: 로비에서 각 포털 미리보기 → 캐릭터/펫 변경(P) → 다섯 세계 주요 공간 이동(Tab) → NPC 대화 → 펫 탐색(H) → R 로비 복귀를 반복. `FPS` 오른쪽 화면 배율이 게임 부하에 따라 변할 수 있음.

## GitHub
확인 완료 후 `git add -A`, `git diff --cached --check`, `git commit -m "Stage 9: Improve film landmarks, pets and graphics performance"`, `git push origin main`.
