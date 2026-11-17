# 실행 오류 복구 — 9단계 부팅 안정화

사용자 보고: `Failed to fetch dynamically imported module: http://127.0.0.1:5174/web/main.js?t=...`

- `index.html`: 앱 엔트리 `import('./web/main.js')`를 Vite 표준 `<script type="module" src="./web/main.js">`로 변경. 오류 발생 시 콘솔에 리소스 주소를 기록하고 시작 화면에 간단한 진단 메시지를 표시. 기존 지도 이동 안전 복구, 펫, NPC, 5개 세계에는 변경 없음.
- `package.json`: 개발 서버를 `--port 5173 --strictPort`로 설정. 5173 포트가 이미 사용 중이면 자동으로 5174로 넘어가는 대신 오류를 명확히 출력. 하나의 개발 서버를 실행하도록 유도.
- `tests/bootstrap-module.test.mjs`: 부팅 진입점·포트 설정·내부 모듈 참조 검사를 추가.

## Windows PowerShell 적용 후
1. 열려 있는 Vite/npm 게임 서버 터미널을 `Ctrl+C`로 모두 종료.
2. 패치 ZIP 파일을 프로젝트 폴더의 동일한 경로로 덮어쓰기.
3. `npm.cmd run test:smoke`
4. `npm.cmd run build`
5. `npm.cmd run dev -- --force`
6. 개발 서버가 출력하는 주소로 접속하고 브라우저에서 `Ctrl+Shift+R`.

5173이 이미 사용 중이라고 나오면 기존 Node 서버를 종료해야 함. 다른 프로젝트가 사용하는 포트를 무단으로 종료하지 말 것.

## 검증 범위
기존 테스트 31개와 추가 부팅 테스트 2개를 포함해 33개 통과. Node의 ES 모듈 로더로 내부 모듈 export 연결 성공(브라우저 전용 WebGL 실행 단계에서 중단), 상대 경로 누락 없음. Linux 환경의 Vite 8 네이티브 Rolldown 바이너리가 없어 전체 Vite 빌드·실제 Windows 브라우저 실행은 미검증. 따라서 모든 재현 원인이 수정됐다고 단정할 수 없음. 재발 시 PowerShell Vite 오류와 브라우저 Network에서 `/web/main.js` 응답 상태 및 본문을 확인해야 함.
