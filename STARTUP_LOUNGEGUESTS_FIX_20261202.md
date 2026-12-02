# CINEVERSE 시작 오류 수정 (2026-12-02)

## 발생 오류
`Uncaught TypeError: Cannot read properties of undefined (reading 'loungeGuests')`

## 원인
`web/main.js`는 `createCinemaLobby()`의 반환 객체에서 `cinema.userData.loungeGuests`와 `cinema.userData.cinemaStaff`를 사용했습니다. 하지만 `web/cinema-lobby.js`의 반환 객체에는 `update(time)`만 있고, 내부 3D 그룹의 `userData`가 노출되지 않았습니다. 따라서 게임 초기화 중 로비 손님 표시 설정이 처음 적용될 때 오류가 발생했습니다.

## 수정 내용
1. `web/cinema-lobby.js`: 로비 controller가 `group: lobby`와 `userData: lobby.userData`를 반환하게 수정했습니다.
2. `web/main.js`: 로비 손님 및 직원 목록을 안전하게 조회하도록 optional chaining을 적용했습니다.
3. `tests/lobby-controller-startup-contract.test.mjs`: 로비 controller의 데이터 접근 계약을 검사하는 회귀 테스트 3개를 추가했습니다.

## 검증
- `web` 폴더의 JavaScript 문법 검사: 통과
- 로비 초기화, 개발자 설정, UI/UX, 셀카 등 관련 테스트: 16개 통과
- 실제 브라우저의 WebGL 화면은 이 실행 환경에서 재생 검증하지 못했습니다.

## 설치 및 실행
압축을 해제한 `movie-worlds` 폴더에서 다음 명령을 실행하세요.

```powershell
npm ci
npm run dev
```

코드 수정 뒤에는 변경된 소스를 반드시 새로 빌드해야 합니다. `npm run dev` 실행기는 빌드를 자동 수행합니다.
