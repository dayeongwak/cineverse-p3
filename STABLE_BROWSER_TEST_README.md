# CINEVERSE 안정화 · Playwright 테스트 (2026-12-02)

## 새로고침 및 처음으로 돌아감
- 이전 `npm run dev`는 `vite --force` 개발 서버였습니다. Vite HMR 또는 파일 감시 이벤트가 발생하면 웹페이지가 다시 로드되어 현재 위치가 사라질 수 있습니다. `--force`는 매 실행 시 Vite 캐시 재구성도 수행합니다.
- 현재 `npm run dev`는 `node start-game.mjs --open`으로, **빌드 파일을 제공하는 안정형 서버**입니다. 게임 도중 파일 변경으로 자동 새로고침하지 않습니다.
- 파일을 수정하면서 HMR을 써야 하는 경우에만 `npm run dev:hot`을 사용하세요. Windows OneDrive 동기화 폴더에서 HMR은 전체 재로드를 일으킬 수 있으므로 게임 확인에는 권장하지 않습니다.
- 먼저 기존 서버를 `Ctrl+C`로 모두 종료한 뒤 새 폴더에서 `npm ci`, `npm run dev`를 실행하세요. 예전 5173 서버가 그대로 켜져 있으면 옛 버전이 열릴 수 있습니다.
- 정상적인 사용자의 R키는 로비 복귀, 명시적 초기화 버튼은 저장 초기화입니다. 자동 새로고침과 다릅니다.
- 새로고침이 안정형 실행에서도 반복된다면 브라우저 F12 > Console, Network의 최초 오류와 실행한 전체 명령을 함께 확인해야 원인을 단정할 수 있습니다.

## 로비
- 매표소/팝콘 매대는 **왼쪽(-X) 벽**, 포스터와 영화 정보는 **오른쪽(+X) 벽**입니다.
- 옛 오른쪽 매대 자리에 놓인 팝콘/음료 3D 소품의 기본 위치를 **왼쪽 팝콘 카운터 위(높이 1.235)**로 옮겼고, 이전 세이브에 기록된 옛 위치도 선택적으로 마이그레이션합니다.
- 팝콘 머신 안 커널은 받침 트레이 위에 배치합니다. 불필요한 거대 후벽 장식, 중복 간판, 3겹 금속 프레임 등은 제거했습니다.

## 실행 (PowerShell)
```powershell
npm ci
npm run dev
```
- 수정한 코드 핫리로드 개발: `npm run dev:hot` (일반 플레이용 아님)
- 빌드: `npm run build`
- Node 자동 테스트: `npm run test:smoke`
- 브라우저 테스트 로컬 설치: `npm install --no-save --package-lock=false playwright` 후 `npx playwright install chromium`, `npm run build`, `npm run test:e2e`.

## GitHub Actions
- `.github/workflows/cineverse-ci.yml`의 기존 build/tests에 Chromium Playwright `browser` job을 추가했습니다.
- GitHub에 이번 수정본을 main에 반영하면 자동으로 CI가 실행되고, 브라우저 실패 시 `cineverse-browser-debug`에 오류 로그/스크린샷이 첨부됩니다.
- 브라우저 테스트는 실제 Chromium에서 **재로드 횟수**, **로비 물체 위치**, **자동 상영관 입장**, **영화 세계 진입**, **걷기 이동**, **카트 탑승 상태**를 검사합니다.
- `?e2e=1`로 접속한 테스트 전용 진단 인터페이스는 평소 게임 URL에선 노출되지 않습니다.
- WebGL 렌더러가 지원되는 브라우저 환경에서만 검사가 통과합니다. CI의 소프트웨어 WebGL과 실제 PC 하드웨어 환경은 다를 수 있습니다.

## 현재 한계
- 코드와 Node 구문/정적 검사는 이 결과물을 생성하는 환경에서 실행합니다. 여기서는 npm registry가 일시적으로 접근되지 않아 Playwright 설치와 WebGL 브라우저 검증을 완료할 수 없으므로 GitHub Actions의 첫 실행 결과도 확인해야 합니다.
