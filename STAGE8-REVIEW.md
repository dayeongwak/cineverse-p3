# MOVIE WORLDS · 8단계 변경 및 검증 기록

## 기준
7단계 캐릭터 비교 스튜디오 전체 소스(`/mnt/data/p3_stage7`) 기반. 5개 세계(Harry Potter / Spirited Away / Inside Out / Super Mario / Frozen) 유지.

## 이번 구현
- `web/worlds/hero-face-sculpt.js` 신규: 핵심 캐릭터 12명(harry, hermione, ron, chihiro, haku, joy, sadness, mario, luigi, peach, elsa, anna)의 3D 얼굴 보강. 눈꺼풀/눈 밑 윤곽/볼/입술 곡선/특징적인 머리카락/일부 얼굴 특징, 5종 감정 상태용 실물 3D 메시. 성격/행동에 따라 미소·우울·분노·놀람·평온 전환, 대화 중 미세한 입 움직임.
- `web/worlds/people.js`, `web/worlds/mario-people.js`: 기존 NPC 머리 관절에 얼굴 모듈 부착, 기존 관절/이동/표정 업데이트에서 표정 모듈 연동. 슈퍼 마리오 기존 전용 메시 유지.
- `character-studio.html`, `web/character-studio.js`, `web/character-studio.css`: 6단계/7단계/8단계 전환 및 얼굴 확대 체크박스 추가. 기존 영화별·캐릭터별 선택, 조명, 감정, 동작, 이미지 참고, PNG 캡처 기능 유지.
- `tests/stage8-face-sculpt.test.mjs`: 12명 캐릭터 메시, PBR 재질, 머리 관절 연결, 표정 전환, 기존 행동 유지, 비교 스튜디오 UI 검사.

## 실제 확인 결과
- `npm run test:smoke`: 총 20개 테스트 모두 통과 (기존 18개 + 8단계 2개)
- 수정/추가한 JS 문법 검사 통과
- 전체 Vite 빌드: **미검증**. 이 Linux 환경의 기존 패키지는 Windows용 Rolldown 네이티브 바인딩만 가지고 있어 빌드가 중단됨. 추가 모듈 설치도 완료되지 않아 Windows에서 빌드 재확인 필요.
- 실제 Chrome WebGL 화면: **미검증**. 이 환경의 브라우저는 로컬 HTTP 접속이 정책상 차단(`ERR_BLOCKED_BY_ADMINISTRATOR`).
- 따라서 원작과 일치도/표정의 실제 렌더링 품질을 완료했다고 주장하지 않음.

## Windows에서 적용
7단계까지 정상 실행된 기존 프로젝트 폴더의 파일에 8단계 패치를 같은 경로로 덮어쓴 뒤 아래 순서로 실행:
```
npm.cmd run test:smoke
npm.cmd run build
npm.cmd run dev
```
- 게임: `http://127.0.0.1:5173/`
- 캐릭터 비교: `http://127.0.0.1:5173/character-studio.html`
- 주요 12명에서 얼굴 확대, 감정별 입/눈 변화, 6/7/8단계 비교.
- 다른 세계·NPC·미션·펫·인벤토리·카트·마법·포털 복귀의 회귀 테스트도 Windows 브라우저에서 수행할 것.

## 미완성 / 다음 개선
- 이번 작업은 추가한 **절차적 얼굴 기하와 표정 메시**이며 영화 원본 캐릭터의 정교한 고해상도 스킨/리깅/원본 얼굴 GLB로 교체한 단계가 아님.
- 캐릭터별 표정은 미리 만든 3D 메시에 기반한 상태 전환으로, Morph Target 블렌딩과 정밀 손·얼굴 IK 리깅은 미구현.
- 가까이서 봤을 때 얼굴 모델이 실제로 원작과 얼마나 닮았는지는 브라우저 캡처 대조가 필요함.
- 브라우저 성능/FPS, 접촉·관통/장식 겹침 여부는 사용자 Windows PC에서 실측 필요.
