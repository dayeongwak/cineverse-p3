# 스크린 너머의 세계들

## 실행하기

1. 이 압축 파일을 기존 `movie-worlds` 저장소 폴더에 풀어 같은 경로의 파일을 덮어씁니다. 적용 후 프로젝트 루트에 `package.json`, `README-apply.md`, `web`이 함께 보입니다.
2. 프로젝트 루트에서 `npm run dev`를 실행합니다.
3. 터미널에 표시된 주소에 `/web/?cinema=1`을 붙여 엽니다.

| 입력 | 게임에서 하는 일 |
| --- | --- |
| WASD, Shift | 이동, 달리기 |
| 마우스 드래그, 휠 | 시선 돌리기, 줌 |
| E | 포털 입장, NPC 대화, 출구 이용 |
| 마우스 또는 1–3 | 대화 선택지 고르기 |
| Esc | 대화 닫기 |
| Tab | 현재 세계의 장소, 방향과 거리 보기 |
| R | 영화관 복귀 |
| N | 목욕탕의 밤과 황혼 전환 |

## 세계별 새 장소

| 세계 | 추가한 장소 |
| --- | --- |
| 해리 포터 | 호그와트 도서관, 마법 약 교실, 호그와트 안뜰 |
| 센과 치히로의 행방불명 | 약탕, 음식점 거리, 물 위의 기차역 |
| 인사이드 아웃 | 장기 기억 저장소, 꿈 제작소, 생각의 기차역 |
| 주토피아 | 열대우림 지구, 툰드라타운, 사하라 광장 |
| 겨울왕국 | 오큰의 산장, 아렌델 항구, 얼어붙은 호수 |

`web/portal-vortex.js`에서 소용돌이의 화면 좌표를 구하고, 소용돌이가 화면을 덮을 때 3D 장면을 전환합니다. `web/worlds/districts.js`는 장소와 보행로, `web/worlds/cast.js`는 NPC의 이동 경로와 일과, `web/worlds/conversations.js`는 NPC 45명의 답변과 후속 질문을 정의합니다. `web/worlds/looks.js`에는 인물별 얼굴 비율과 의상·헤어 디테일이 있습니다. 기본 캐릭터와 배경은 영화 장면을 참고해 만든 3D 모델입니다.

## GitHub에서 새 커밋 확인하기

기존 저장소의 `main`에서 적용한 뒤 PowerShell에서 실행합니다.

```powershell
git remote -v
git status -sb
$files = @(
  'web/index.html', 'web/main.js', 'web/cinema-lobby.js', 'web/portal-travel.js',
  'web/portal-views.js', 'web/portal-vortex.js', 'web/world-ui.css', 'web/zootopia-assets.js',
  'web/worlds/stage.js', 'web/worlds/sets.js', 'web/worlds/cast.js', 'web/worlds/people.js',
  'web/worlds/districts.js', 'web/worlds/looks.js', 'web/worlds/conversations.js',
  'web/worlds/conversation-panel.js', 'README-apply.md'
)
git add -- $files
git diff --cached --stat
git commit --only -m "Expand movie worlds with portal transitions and branching dialogue" -- $files
git push origin HEAD:refs/heads/main
git log -1 --oneline
git status -sb
```

`git push`가 성공하면 웹의 `main` 커밋 번호와 `git log -1 --oneline`의 번호가 일치합니다.

## 장면 참고

- [호그와트 대연회장](https://www.harrypotter.com/fact-file/locations/the-great-hall), [마법 약 교실](https://www.harrypotter.com/fact-file/locations/the-dungeons)
- [스튜디오 지브리 센과 치히로의 행방불명 공식 스틸](https://www.ghibli.jp/works/chihiro/)
- [Pixar 인사이드 아웃 장소 소개](https://www.pixar.com/inside-out)
- [Disney Animation 주토피아 캐릭터와 도시 제작 자료](https://media.disneyanimation.com/uploads/production/publication_asset/139/asset/ZootopiaProductionPanel.pdf)
- [Disney 겨울왕국 공식 이미지](https://movies.disney.com/frozen)
