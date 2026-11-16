# 영화관 복귀와 영화별 활동 업데이트

이 버전에는 다섯 세계 87개 구역의 미술 개선, 열차 가까이에서 시작하는 문 탑승, 로비 복귀 안정화와 영화별 선택형 활동이 들어 있다.

## 새 작업 폴더에서 적용하기

`movie-worlds-stability.zip`을 다운로드한다. `package.json`과 `.git`이 있는 기존 영화 프로젝트 폴더의 PowerShell에서 실행한다. Git 번들은 기존 프로젝트의 `15cc284` 이후 커밋을 담았다. 아래 명령은 기존 폴더 옆에 검토용 작업 폴더와 브랜치를 만든다.

```powershell
& {
    if (!(Test-Path -LiteralPath '.\package.json')) { throw 'movie-worlds 폴더에서 실행해 주세요.' }

    $zip = Get-ChildItem -LiteralPath "$env:USERPROFILE\Downloads" -Filter 'movie-worlds-stability*.zip' -File |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (!$zip) { throw '다운로드 폴더에 movie-worlds-stability ZIP을 저장해 주세요.' }

    $temp = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
    Expand-Archive -LiteralPath $zip.FullName -DestinationPath $temp -ErrorAction Stop
    $bundle = Join-Path $temp 'movie-worlds-stability.bundle'

    git bundle verify $bundle
    if ($LASTEXITCODE -ne 0) { throw '15cc284가 포함된 기존 movie-worlds Git 폴더인지 확인해 주세요.' }

    git fetch $bundle 'refs/heads/work/movie-worlds-stability'
    if ($LASTEXITCODE -ne 0) { throw '업데이트 커밋을 가져오지 못했어요.' }

    $review = Join-Path (Split-Path -Parent $PWD.Path) 'movie-worlds-stability-check'
    git worktree add -b work/movie-worlds-stability $review FETCH_HEAD
    if ($LASTEXITCODE -ne 0) { throw '같은 이름의 검토 폴더나 브랜치가 있는지 확인해 주세요.' }

    Set-Location $review
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'npm 설치 결과를 확인해 주세요.' }
    npm run dev
}
```

[영화관 입구](http://127.0.0.1:5173/web/?cinema=1)를 연다. Vite가 다른 포트를 출력하면 주소의 포트를 맞춘다.

## 조작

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
| R | 영화관 로비 복귀. 지도, 대화, 탑승이나 포털 연출 중에도 돌아갈 수 있음 |
| C | 현재 공간의 카메라 기준 시점과 줌으로 초기화 |
| Q | 주토피아에서 여우, 토끼, 곰 외형 전환. 마지막 모습은 저장됨 |
| J | 선택형 활동 창 숨기기 또는 다시 표시 |
| N | 센과 치히로 세계에서 밤과 황혼 전환 |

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

## GitHub에 검토 브랜치 올리기

게임 확인을 끝냈으면 Ctrl+C로 개발 서버를 종료한 뒤, 새 `movie-worlds-stability-check` 폴더의 PowerShell에서 실행한다.

```powershell
git status -sb
git --no-pager log -3 --oneline
git push -u origin HEAD:refs/heads/work/movie-worlds-stability
```

GitHub의 브랜치 선택 목록에서 `work/movie-worlds-stability`를 열면 된다. 기존 `main`이나 작업 폴더에 있는 별도 수정은 이후 브랜치 비교 화면에서 함께 검토한다. Starter Pack 최초 커밋의 해시는 `6830b75`다.

## 선택형 활동

| 세계 | 체험 방법 |
|---|---|
| 해리 포터 | 입구 홀, 도서관, 지하 마법 약 교실에서 각각 수정을 켠다. 세 번째 수정에서 부유 마법을 배운다. |
| 센과 치히로의 행방불명 | 음식 거리, 붉은 다리, 2층 약탕, 보일러실에서 등불을 켠다. 등불 네 개를 켜면 주변 안개가 옅어진다. |
| 인사이드 아웃 | 통제실의 기억 구슬을 켜면 공간 조명과 바닥 파동이 바뀐다. 기쁨·슬픔·분노·불안의 구슬을 켜면 호기심 구슬을 사용할 수 있다. 불안 구슬에는 2편 표시가 있다. |
| 주토피아 | 사바나 센트럴역에서 동물 크기에 맞는 짐을 받는다. 토끼는 리틀 로덴시아, 여우는 사바나 센트럴 광장, 곰은 툰드라타운의 배송대로 가져간다. |
| 겨울왕국 | 호그와트에서 부유 마법을 배운 뒤 얼음 채집 호수의 얼음 조각에 사용한다. 실제 얼음 조각이 올라갔다가 내려온다. |

활동을 열려면 화면 왼쪽 위의 제목을 클릭한다. 민트색 활동 표시를 보려면 지도에서 해당 장소의 평면도를 확인한다. 활동 진행, 부유 마법, 주토피아 외형과 운반 중인 짐은 브라우저에 저장된다.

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

## 확인 결과와 다음 작업

- `npm run build`가 Vite 8.3.8에서 완료됐다. 배포용 HTML과 자산을 Chromium WebGL 2에서 열었다.
- Chromium에서 다섯 세계 입장·복귀, 자동문, 기관차 옆에서 시작하는 문 탑승, 이동 중 복귀, 지도 열린 상태의 복귀, 등불과 황혼, 감정 파동, 주토피아 변신과 배송, 새로고침 후 상태 복원을 확인했다. ZIP의 `browser-check.jpg`에 해당 플레이 화면을 넣었다.
- 별도의 장면·입력 검사에서 87개 구역의 양방향 이동 174건과 지도 순간이동 82건, 오브젝트 위치 43곳에서의 탑승 계획, 17번의 실제 탑승 흐름, 세 체형의 상하좌우 이동 방향, 모든 활동의 완료 및 얼음 조각의 상승과 착지를 확인했다.
- 기존 포털 미리보기, 움직이는 계단, 주요 NPC 지도, 선택지 대화, 라일리 화면과 탑승 시점 전환도 검사했다.
- 카메라 충돌은 `web/camera-collision.js`, 세계 전환은 `web/portal-travel.js`, 동물 변신은 `web/worlds/animal-player.js`가 담당한다. 영화별 활동과 저장은 `web/worlds/film-missions.js`, `web/worlds/world-save.js`에 있다. `web/worlds/world-effects.js`에서 정점 셰이더로 물결과 감정 파동 높이를 바꾼다.

다음 개발 단위는 공통 캐릭터 꾸미기, 세계별 외형 프리셋과 저장, 손에 장착하는 소품의 사용이다. 고정 세트와 절차형 캐릭터의 일부는 제작용 모델로 교체해야 한다. 주요 인물의 지역 간 일정과 친밀도, 일반 소품의 집기와 놓기, 직접 조작하는 탈것, 원작과 동일 구도의 비교와 실기기 프레임 측정이 남아 있다.

## 과제 제출

수업의 Project 3 안내 PDF 기준 마감은 2026년 12월 4일 23:59이고 제출처는 PLATO다. `{학번}_{이름}_P3.zip`에 실행 방법을 적은 `README.md`와 Git 기록을 포함한 `code/`, 소리가 포함된 1~2분 시연 MP4, 보고서 PDF를 담는다. 보고서에 문제 정의, 디자인 과정, 그래픽스 기법과 결과, 에셋 출처와 AI 사용 내역을 정리한다. 최초 커밋의 파일을 Starter Pack ZIP과 대조했다. 1,204개 경로와 내용이 일치했고, 그중 텍스트 28개는 줄바꿈을 정규화한 뒤 일치했다.
