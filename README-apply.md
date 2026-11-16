# 열차 탑승과 영화별 미술 업데이트 적용

이 업데이트는 기존 `movie-worlds` 프로젝트에 덮어쓰는 파일 묶음이다. `package.json`과 `web` 폴더가 있는 위치에서 적용한다.

## 1. PowerShell에서 압축을 풀고 실행

`movie-worlds-film-design.zip`을 다운로드한다. 서버가 이미 실행 중이면 같은 터미널에서 Ctrl+C로 멈춘다. 프로젝트 폴더 PowerShell에서 아래를 실행한다.

```powershell
& {
    if (!(Test-Path -LiteralPath '.\package.json') -or !(Test-Path -LiteralPath '.\web\main.js')) {
        throw 'movie-worlds 프로젝트 폴더에서 실행해 주세요.'
    }

    $zip = Get-ChildItem -LiteralPath "$env:USERPROFILE\Downloads" -Filter 'movie-worlds-film-design*.zip' -File |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1

    if (!$zip) { throw '다운로드 폴더에서 movie-worlds-film-design ZIP을 찾지 못했습니다.' }
    Expand-Archive -LiteralPath $zip.FullName -DestinationPath . -Force -ErrorAction Stop
    Test-Path -LiteralPath '.\web\worlds\film-lighting.js'
    npm run dev
}
```

`Test-Path`에 `True`가 나오면 새 조명 모듈이 제 위치에 있다. [영화관 입구](http://127.0.0.1:5173/web/?cinema=1)를 열고 거울 앞에서 E를 누른다. Vite가 다른 포트를 출력하면 주소의 포트를 맞춘다. 의존성을 처음 설치하는 프로젝트에서는 `npm ci`를 먼저 실행한다.

## 2. 조작

| 입력 | 동작 |
|---|---|
| WASD 또는 방향키 | 이동. 왼쪽과 오른쪽 방향키는 시선도 함께 회전 |
| Shift | 달리기 |
| 마우스 드래그와 휠 | 시선 회전과 줌 |
| 문과 열린 통로 | 직접 걸어서 통과 |
| E | 영화 입장, 가까운 인물과 대화, 열차·배·승강기 탑승, 계단 이동 |
| 통제실 콘솔 주변의 E | 라일리의 시야를 저녁 식탁, 교실, 하키 링크 순으로 전환 |
| 화면 오른쪽 위 지도 또는 Tab | 현재 층 평면도와 세계 전체 동선 확대 |
| 지도에서 금색 점 보기 | 평면도는 주요 인물이 움직이는 현재 위치, 전체 동선은 만날 수 있는 구역을 표시 |
| 주요 NPC 위치 목록 누르기 | 그 인물이 있는 구역으로 순간이동 |
| 정차한 열차의 차체 가까이에서 E | 화면 아래에 탑승 안내가 뜬다. 캐릭터가 출입문으로 걸어가고, 문이 열리면 발판을 밟고 객차에 들어간다. |
| 확대 지도에서 장소 원이나 이름 클릭 | 해당 장소의 기본 층 출입구로 순간이동 |
| 탑승 중 숫자 0, 1, 2, 3 또는 상단 버튼 | 자동 시점, 객실·탑승 위치, 창밖·전방, 바깥 시점 |
| 탑승 중 지도 열기 | 이동 장면을 잠시 멈춤. 장소를 선택하면 즉시 그쪽으로 이동 |
| 지도 밖, × 또는 Esc | 작은 지도로 접기 |
| R | 영화관 복귀 |

호그와트에서 9번과 10번 사이의 벽은 E를 누르지 않아도 앞으로 걸으면 통과한다. 대계단은 층마다 출입구와 계단의 시작점이 다르다. 계단 앞에서 하단 안내에 표시된 층을 확인한 뒤 E를 누른다.

## 영화별 탑승 위치

| 세계 | 처음 따라가 볼 동선 |
|---|---|
| 해리 포터 | 킹스크로스의 9번과 10번 사이 벽을 걸어 통과한다. 9¾번 승강장의 빨간 열차 옆으로 걸어간다. 기관차와 맨 뒤 객차 옆에서도 탑승 안내가 뜬다. E를 누르면 출입문을 찾아 걸어가고 문이 열린 뒤 실제 발판을 밟고 들어간다. 호그스미드역에서 내리면 등불을 든 해그리드를 따라 북쪽 출입구에서 검은 호수 선착장으로 간다. 선착장 끝에서 E를 눌러 다른 신입생들과 배를 타고 성으로 건너간다. |
| 센과 치히로의 행방불명 | 목욕탕 앞 붉은 다리에서 물이 차오른 기차역으로 간다. 정차한 열차 가까이에서 E를 누르면 센과 가오나시, 그림자 승객들과 함께 물 위를 건넌다. 늪 정류장에서 내려 제니바의 오두막까지 걸어간다. |
| 인사이드 아웃 | 꿈 제작소 뒤 통로를 따라 생각의 기차 승강장으로 간다. E로 열차에 타면 새로 만들어지는 철로 위를 지나 감정 통제실에 도착한다. |
| 주토피아 | 버니버로에서 가족과 배웅 나온 주민들을 만난다. 시내행 열차를 타고 사바나 센트럴에 도착하면 다른 구역행 열차로 갈아탈 수 있다. 열대우림에서 절벽 진료소로 갈 때는 케이블카를 탄다. |
| 겨울왕국 | 항구에서 피오르를 건너는 배를 탈 수 있다. 오큰의 산장 앞이나 얼음 채집 호수에서는 E를 눌러 스벤의 썰매를 타고 북쪽 산으로 간다. |

호그와트만 크리스마스로 설정했다. 신입생 도착 장면을 눈 내리는 계절로 옮기고, 대연회장에 장식한 전나무와 선물을 배치했다. 겨울왕국의 눈은 작품 속 풍경에 맞췄다.

## 3. GitHub 저장소에 올리기

게임이 뜨는 것을 확인한 다음 Ctrl+C를 누르고 프로젝트 폴더 PowerShell에서 실행한다. 아래 파일 목록은 이 ZIP의 경로와 일치한다.

```powershell
git status -sb
$files = @(
  'README.md', 'README-apply.md',
  'web/index.html', 'web/main.js', 'web/actors.js', 'web/physics.js',
  'web/cinema-lobby.js', 'web/portal-travel.js', 'web/portal-views.js',
  'web/portal-vortex.js', 'web/world-ui.css', 'web/zootopia-assets.js',
  'web/worlds/stage.js', 'web/worlds/cast.js', 'web/worlds/people.js',
  'web/worlds/looks.js', 'web/worlds/conversations.js',
  'web/worlds/conversation-panel.js', 'web/worlds/architecture.js',
  'web/worlds/layout-model.js', 'web/worlds/layout-hogwarts.js',
  'web/worlds/layout-spirited.js', 'web/worlds/layout-emotion.js',
  'web/worlds/layout-zootopia.js', 'web/worlds/layout-frozen.js',
  'web/worlds/riley-view.js', 'web/worlds/world-map.js',
  'web/worlds/world-crowds.js', 'web/worlds/hogwarts-christmas.js',
  'web/worlds/journey-motion.js', 'web/worlds/journey-landscapes.js',
  'web/worlds/journey-vehicles.js', 'web/worlds/journey-props.js',
  'web/worlds/train-boarding.js', 'web/worlds/film-design.js',
  'web/worlds/film-lighting.js', 'web/worlds/film-surfaces.js', 'web/worlds/film-props.js',
  'web/worlds/art-hogwarts.js', 'web/worlds/art-spirited.js', 'web/worlds/art-emotion.js',
  'web/worlds/art-zootopia.js', 'web/worlds/art-frozen.js'
)
git add -- $files
if ($LASTEXITCODE -ne 0) { throw '파일 목록과 압축을 푼 위치를 확인해 주세요.' }
git --no-pager diff --cached --stat -- $files
git commit --only -m "Polish movie world scenery and board trains from the platform" -- $files
if ($LASTEXITCODE -ne 0) { throw '커밋 결과를 확인해 주세요.' }
git push origin HEAD:refs/heads/main
git --no-pager log -1 --oneline
```

과제 안내대로 Starter Pack 원본 커밋을 첫 커밋으로 두고 이 변경을 이어 붙인다. GitHub의 `main`에서 새 커밋 제목을 확인할 수 있다. 수업 안내에 나온 제출본에는 실행 방법이 적힌 README와 `.git`이 포함된 코드 폴더가 들어간다.

## 배치와 색감 참고 자료

| 세계 | 찾아가는 길과 미술 기준 | 자료 |
|---|---|---|
| 해리 포터와 마법사의 돌 | 런던의 일반 승강장 벽에서 마법 승강장으로 들어간다. 급행열차, 호그스미드역, 호수의 두 선착장, 성 입구 홀로 이어진다. 성 내부는 입구 홀에서 대연회장과 대계단, 지하 교실로 갈라진다. 9¾번 승강장은 철골 아치, 천창과 붉은 객차를 살렸다. 대연회장은 석재, 테이블 네 줄, 공중 촛불과 크리스마스 전나무를 배치했다. | [9¾ 승강장](https://www.harrypotter.com/fact-file/locations/platform-nine-and-three-quarters), [대연회장 세트](https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/sets/the-great-hall/), [성 미니어처](https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/art-department/), [호그와트 영화 지도](https://www.hp-lexicon.org/place/atlas-wizarding-world/atlas-of-hogwarts/hogwarts-in-the-movies/), [층별 팬 도면](https://www.hp-lexicon.org/place/atlas-wizarding-world/atlas-of-hogwarts/hogwarts-castle-floor-floor-introduction/) |
| 센과 치히로의 행방불명 | 터널, 가판대 거리, 붉은 다리, 아부라야로 걸어간다. 지하 가마솥과 약재 서랍, 층별 로비와 약탕, 숙소, 유바바 집무실을 나눴다. 운행하는 열차를 타고 물이 찬 철길을 지나 제니바의 오두막으로 갈 수 있다. 붉은 난간, 푸른 기와, 주황빛 등롱, 목재와 종이문으로 밤의 목욕탕 색감을 잡았다. | [지브리 공식 작품 스틸](https://www.ghibli.jp/works/chihiro/), [목욕탕의 층별 배치 분석](https://i2ads.up.pt/wp-content/uploads/2018/09/confia_2017_proceedings.pdf) |
| 인사이드 아웃 | 통제실 창은 라일리 눈높이의 3D 카메라 화면을 보여준다. 성격섬은 떠 있는 섬과 연결 다리로 구성했다. 기억 저장소에서 추상적 사고의 방과 상상의 나라, 꿈 제작소, 생각의 기차로 이어진다. 통제실은 연보라색 곡선 벽과 다섯 가지 색의 기억 구슬, 꿈 제작소는 전구 간판과 벨벳 막을 그렸다. | [Pixar 공식 세계관과 이미지](https://www.pixar.com/inside-out) |
| 주토피아 | 사바나 센트럴역을 교통 중심지로 삼았다. 광장에서는 경찰서와 시청, 카페 등으로 걸어가고, 열차를 타고 열대우림·툰드라타운·사하라 광장으로 간다. 역의 유리 아치와 경찰서 원형 접수대, 사하라 광장의 야자수와 열대우림의 폭포를 구역마다 다른 색으로 만들었다. | [아트 디렉터의 제작도](https://www.matthiaslechner.com/zootopia.html), [작중 교통 지도](https://transitmap.net/zootopia/) |
| 겨울왕국 | 항구에서 피오르를 가로지르는 다리를 건너 아렌델 성 안뜰과 대관식 공간으로 들어간다. 산길에서 오큰의 가게와 얼음 호수, 트롤 골짜기를 거쳐 북쪽 산의 얼음궁전을 찾아갈 수 있다. 아렌델 항구는 박공지붕의 기와 결, 상점의 줄무늬 차양을 살렸다. 성의 꽃무늬 장식과 얼음궁전의 푸른 계단, 자홍빛에 가까운 보라 조명과 결정 샹들리에가 대비된다. | [Disney의 얼음궁전 장면](https://video.disney.com/watch/extended-scene-frozen-4f4d50d270a7653a0f322f1a), [Disney의 아렌델 미술 자료](https://d23.com/inspiration-for-frozen-disney-animation/) |

공개된 장면과 자료의 배치 관계를 바탕으로 게임 공간을 만들었다. 화면에 드러나지 않는 복도 위치, 문 간격, 층고와 이동 시간은 플레이에 맞춰 정했다. 영화 배경과 내부는 Three.js 지오메트리, 재질, 조명과 Canvas 텍스처로 재구성했다. 영화 원본과 형태, 배치와 채색에 차이가 있다. Starter Pack 에셋은 기존 [ASSETS.md](ASSETS.md)를 참고한다.

이동 장면의 자료도 함께 사용했다. [워너 브라더스의 9¾번 승강장과 급행열차](https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/sets/platform-9-%C2%BE/), [해그리드와 신입생의 호수 이동](https://www.harrypotter.com/features/everything-a-first-year-should-know-about-hogwarts), [크리스마스 대연회장](https://www.wbstudiotour.co.uk/the-experience/whats-on/hogwarts-in-the-snow/), [픽사의 생각의 기차](https://www.pixar.com/inside-out), [주토피아의 구역별 설계](https://media.disneyanimation.com/uploads/production/publication_asset/139/asset/ZootopiaProductionPanel.pdf)를 참고했다.

## 코드에서 한 작업

- 조명은 실내외에 맞춰 주광, 반사광과 안개 색을 조정한다. 바닥과 벽의 석재, 목재, 옻칠, 얼음은 Canvas로 반복 무늬를 그리고 재질의 표면 굴곡에 연결했다.
- 다섯 세계의 주요 장면에 처마, 장식, 등불과 생활 소품을 더했다. 열차 객실의 천 시트와 창 조명, 이동 장면의 물결도 손봤다.

- 신입생에게 가방과 짐 수레를 붙였다. 9¾ 승강장에서는 해리, 론, 헤르미온느의 위치도 지도에서 볼 수 있다.
- 승차 안내는 연결된 열차 차체 전체의 외곽을 기준으로 표시한다. 장애물을 확인해 출입문까지 걸어갈 경로를 구한다. 캐릭터가 승강장에서 발판과 문을 지나 객차 안에 들어간 뒤 이동 장면이 시작된다.
- 주요 인물의 모델 위치를 평면도 좌표로 계속 변환해 표시한다. 전체 지도에서는 다른 구역에 있는 인물도 찾아갈 수 있다.
- 영화관 거울의 월드 미리보기와 소용돌이 진입을 유지했다. 영화 세계 5곳에 87개 구역과 양방향 연결 87개가 있다.
- 회전하는 호그와트 계단에 플레이어를 태웠다. 계단의 회전 변환을 이동 경로에도 적용하고, 층에 도착하면 현재 바닥 높이와 충돌 목록을 교체한다.
- 통제실 창은 별도의 Three.js Scene을 라일리 눈높이의 카메라로 렌더하고, RenderTarget을 창의 재질에 연결한다.
- 작은 미니맵은 현재 구역의 충돌 윤곽과 출입구, 플레이어 방향을 그린다. 확대 지도는 월드 구역과 실제 연결 관계를 같이 보여준다.
- 기존 45명 외에 학생, 학부모, 상인, 역무원, 승객 등의 생활 경로 277개를 주요 구역에 추가했다. 해그리드와 유바바의 체격, 주디와 대형 동물의 키 차이를 눈에 띄게 조정했다.
- 탑승 중에는 Catmull–Rom 곡선으로 차량의 위치와 방향을 계산한다. 주변에 고정된 3D 배경이 먼저 보이고 시점을 바꾸면 다른 각도에서 같은 이동을 본다.
- 지도에서 출발지와 도착지를 연결하는 점을 누르면 해당 구역의 입구로 이동한다. 자동으로 현재 층의 충돌과 카메라 기준을 바꾼다.
