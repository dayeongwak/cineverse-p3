# CINEVERSE — 영화별 색감 및 3D 재질 맞춤 작업

## 실제 적용 범위

이번 버전은 세 영화의 대표 장면에 적용되는 **(1) 3D 재질 고유색, (2) 장면별 하늘/안개/광원색, (3) 노출·채도·대비**를 함께 조정했습니다. 화면 전체를 무조건 파랗게/노랗게 칠하는 방식이 아니라, 오브젝트의 색과 조명색을 구분합니다.

| 세계 / 대표 공간 | 배경·안개 톤 | 3D 모델에 적용한 색 · 재질 | 구현 파일 |
| --- | --- | --- | --- |
| 호그와트 대연회장 | 어두운 석재·호박색 촛불 | `#6c615b` 석재, `#49352d` 호두나무, `#ffc47a` 촛불, `#a77b46` 청동 | `film-hero-material-pass.js`, `layout-hogwarts.js` |
| 피치 성 외관·알현실 | 버섯왕국 하늘색, 로열 핑크·골드 | `#f0c3d3` 분홍 건물, `#315c96` 푸른 실내, `#b92e51` 카펫, `#e975a5` 스테인드글라스 | `layout-mario.js`, `film-reference-architecture.js`, `film-hero-material-pass.js` |
| 엘사의 얼음궁전 | 청록빛 반투명 얼음·보라색 반사광 | `#60bfea` 얼음, `#9a8cda` 보라 다면체, `#c0f3ff` 테두리, `#e7fcff` 하이라이트 | `layout-frozen.js`, `elsa-ice-palace.js`, `film-surfaces.js`, `film-hero-material-pass.js` |

## 참고한 영화 이미지 / 실제 영상 출처 (이미지 파일은 ZIP에 포함하지 않음)

- **해리 포터** — Warner Bros. Studio Tour, The Great Hall: https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/sets/the-great-hall/
- **해리 포터** — 공식 Wizarding World Great Hall: https://www.harrypotter.com/fact-file/locations/the-great-hall
- **슈퍼 마리오 브라더스 무비** — 피치 성 스테인드글라스 장면: https://www.thepopverse.com/princess-peach-jumps-into-action-in-the-new-super-mario-bros-trailer
- **슈퍼 마리오 브라더스 무비** — 버섯왕국 스틸 목록: https://www.mariowiki.com/File:TSMBM_Mushroom_Kingdom.png
- **겨울왕국** — Disney D23, Let It Go / 얼음궁전 이미지: https://d23.com/a-to-z/let-it-go-2/
- **겨울왕국** — Disney Movies 공식 페이지: https://movies.disney.com/frozen/

**중요:** 위 HEX/RGB는 영화 이미지들을 시각적으로 확인하고 손으로 선정한 게임용 대표색입니다. 해당 URL의 원본 이미지 픽셀을 다운로드해 수학적으로 평균·최빈 RGB를 측정한 수치가 아닙니다. 또한 영화는 샷·조명·색보정에 따라 장면마다 값이 달라지므로 RGB 하나로 ‘영화 전체와 완전히 동일하다’고 보장할 수 없습니다. `tools/audit-film-rgb.mjs`는 실제 게임에 반영한 모든 HEX/RGB를 출력합니다.

## 게임에 반영한 색 값을 확인하기

PowerShell에서 프로젝트 루트에서:

```powershell
node tools/audit-film-rgb.mjs
node tools/audit-film-rgb.mjs --csv > film-palette.csv
```

수업 발표에서 색 공간을 설명할 때 RGB(0~255)와 HEX를 직접 보여주거나, 게임의 배경/안개/빛을 같은 팔레트로 연동한 코드를 확인할 수 있습니다.

## 실제 스크린샷과의 최종 비교 방법

1. 영화의 **같은 장소 / 비슷한 시간대**에서 정면 이미지 1장, 실행한 게임 화면 1장을 확보합니다.
2. 브라우저에서 `tools/film-rgb-checker.html`을 열어 각각의 이미지를 **직접 업로드**하고 같은 영역(하늘·돌벽·카펫·얼음)을 클릭합니다.
3. 픽셀의 RGB, 평균 RGB, 주요 색을 비교합니다. 인물 피부, 자막, UI와 과도한 하이라이트는 샘플에서 제외합니다.
4. `web/worlds/film-color-bible.js`에서 배경/안개/빛을, 각 영화 장면의 3D 재질색은 해당 `layout-*.js`/`film-hero-material-pass.js`에서 미세 조정합니다.
5. 디스플레이 색역·브라우저 색 관리·Three.js tone mapping·노출값이 다르면 같은 HEX도 다르게 보일 수 있으니 실행 화면으로 최종 확인합니다.

게임은 기존의 **단일 상영관 / 랜덤 영화 선택 / 2D 픽셀 영화 / 3D 안경 / 3D 전환 / 세계 탐험 / NPC 대화와 이동**을 유지합니다.
