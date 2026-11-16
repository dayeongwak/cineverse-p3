# MOVIE WORLDS · 7단계 점검 및 인수인계

## 기준
6단계 전체 프로젝트 ZIP의 추출본으로 작업. 다섯 세계는 Hogwarts, Spirited Away, Inside Out, Super Mario, Frozen.

## 이번 단계 변경
- `web/worlds/hero-silhouettes.js` 신규: 24명 주요 캐릭터에게 옷 실루엣·헤어·드레스·망토 레이어를 실제 Three.js 3D 메시로 생성.
- `web/worlds/people.js`, `web/worlds/mario-people.js`: 원래 관절 아래에 7단계 새 레이어 추가. NPC 일과·모션 코드는 그대로.
- `web/worlds/npc-surface-polish.js`: 고유 PBR 재질(얼음/보석/비단) 덮어쓰지 않도록 수정.
- `character-studio.html`, `web/character-studio.js`, `web/character-studio.css`: 영화별 NPC 모델의 실제 3D 비교·360도 회전·표정·동작·참고 이미지 불러오기·스크린샷 PNG 저장 UI.
- `vite.config.mjs`: 스튜디오를 별도 엔트리로 빌드하도록 추가.
- `tests/stage7-visual-review.test.mjs`: 실제 3D 메시 생성, 기존 관절과 동작, PBR 재질 보존, 스튜디오 연결 검증.

## 주요 사용법
1. Windows PowerShell의 기존 프로젝트 폴더에 7단계 패치 파일 덮어쓰기.
2. `npm.cmd run test:smoke` / `npm.cmd run build` / `npm.cmd run dev`.
3. 게임은 `http://127.0.0.1:5173/`, 모델 점검은 `http://127.0.0.1:5173/character-studio.html`.
4. 참고 영화 이미지 직접 선택 → 같은 캐릭터를 6단계/7단계로 바꿔 가며 360도 비교 → PNG 캡처.

## 미완성과 제한
- 원작의 실제 고해상도 GLB 캐릭터, 정확한 영화 얼굴/헤어/골격을 재현한 수준은 아님. 직접 만든 절차적 의상/실루엣 개선.
- 영화 장면 이미지는 프로젝트에 포함되지 않음. 사용자가 자신의 파일을 브라우저에서 직접 선택할 수 있음.
- 오브젝트 수와 실루엣 레이어가 늘어 GPU 부하가 발생할 수 있으므로 실제 사용 PC에서 FPS 확인이 필요.
- Windows의 Vite 빌드/실제 Chrome WebGL 화면의 완전한 검증이 필요. 이 환경은 브라우저 로컬 URL 접근이 관리 정책상 차단됨.
