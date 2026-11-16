# 7단계 패치 적용 설명

이 패치는 **6단계 코드**를 기준으로 만들었습니다. 6단계 이후 사용자 PC에서 직접 수정한 파일이 있다면, 덮어쓰기 전에 기존 파일을 백업하고 비교해 주세요.

## 덮어쓸 파일
- `web/worlds/people.js`
- `web/worlds/mario-people.js`
- `web/worlds/npc-surface-polish.js`
- `vite.config.mjs`
- `README.md`

## 새 파일
- `web/worlds/hero-silhouettes.js`
- `web/character-studio.js`
- `web/character-studio.css`
- `character-studio.html`
- `tests/stage7-visual-review.test.mjs`
- `STAGE7-REVIEW.md`
- `STAGE7-APPLY.md`

## 적용
```powershell
npm.cmd run test:smoke
npm.cmd run build
npm.cmd run dev
```
브라우저 주소: `http://127.0.0.1:5173/character-studio.html`

7단계 모델과 6단계 모델을 비교하려면 스튜디오의 전환 버튼을 누르세요. 이 버튼은 기존 NPC 본체를 파괴하거나 의상을 교체하는 것이 아니라 신규 메시 레이어의 보이기/숨기기만 변경합니다.

빌드에 문제가 있다면 명령 프롬프트 출력을 전달해 주세요. 이 패치는 GitHub에 자동 업로드되지 않습니다.
