# 실행에 사용하는 에셋

| 에셋 | 게임에서 쓰는 곳 | 출처 및 라이선스 |
|---|---|---|
| `character-female-b.glb`와 컬러맵 | 영화관 기본 플레이어와 애니메이션 | Kenney Mini Characters, CC0. [원본 키트](https://kenney.nl/assets/mini-characters) |
| `animal-dog.glb`와 컬러맵 | 로비 강아지 AI 및 선택 가능한 동행 펫 | Kenney Cube Pets, CC0. [원본 키트](https://kenney.nl/assets/cube-pets) |
| `animal-cat.glb`, `animal-bunny.glb`, `animal-fox.glb`, `animal-penguin.glb` | 선택 가능한 동행 펫 모델과 행동 애니메이션 | Kenney Cube Pets, CC0. [원본 키트](https://kenney.nl/assets/cube-pets) |
| `assets/sky.hdr` (original: `kloofendal_48d_partly_cloudy_puresky_1k.hdr`) | Three.js 환경광과 반사 | Poly Haven, CC0. [HDRI 원본](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) |
| `step_grass_*.wav`, `bounce_*.wav`, `wall_*.wav` | 발걸음, 공이 지면과 벽에 부딪히는 소리 | Starter Pack에서 편집한 Kenney Impact Sounds, CC0. [원본 키트](https://kenney.nl/assets/impact-sounds) |
| `move_0.wav`, `select_0.wav` | 클릭 이동과 강아지 선택 | Kenney Interface Sounds, CC0. [원본 키트](https://kenney.nl/assets/interface-sounds) |
| `bark_*.wav` | 강아지 짖는 소리 | Starter Pack에서 편집한 HaelDB의 dog barking mono, CC0. [녹음 원본](https://opengameart.org/content/dog-barking-mono) |
| `throw_*.wav` | 공 던지는 소리 | Starter Pack에서 earshot 0.4.1의 swish/cane·swish/stick을 렌더링했다. [earshot 코드와 MIT 라이선스](https://github.com/Leonxlnx/earshot) |

영화 속 건축물, 캐릭터 의상, 소품과 도로는 Three.js 지오메트리와 Canvas 텍스처로 만들었다. 영화 속 장소 구성과 채색을 참고해 탐험 가능한 크기와 동선을 정했다. [해리 포터 공식 승강장 자료](https://www.harrypotter.com/fact-file/locations/platform-nine-and-three-quarters) · [지브리 공식 작품 스틸](https://www.ghibli.jp/works/chihiro/) · [Pixar 인사이드 아웃](https://www.pixar.com/inside-out) · [Illumination 슈퍼 마리오 브라더스](https://www.illumination.com/movie/super-mario-movie/) · [Disney 아렌델 미술 자료](https://d23.com/inspiration-for-frozen-disney-animation/)

## 자체 제작 3D 메시

`hero-character-art.js`와 `hero-landmarks.js`의 머리카락 곡선 메시, 장신구, 의상 장식, 금속 배관, 왕실 아치, 얼음 결정 등은 이 프로젝트에서 Three.js 기하 연산으로 직접 생성한다. 영화 제작 원본 모델이나 공식 에셋 파일을 포함하지 않는다.

## 로비 영화 포스터 및 영화 정보

- 로비 벽면의 영화 포스터 다섯 장은 `web/cinema-exhibits.js`의 Canvas 2D 드로잉 코드로 직접 제작했다. **공식 영화 포스터 이미지, 예고편 프레임, 로고 이미지 파일을 내려받거나 배포 ZIP에 포함하지 않았다.**
- 포스터를 클릭하거나 `E`로 열면 영화 원제, 개봉 연도, 감독, 제작사, 간단한 이야기, 공식 웹페이지, 저작권/상표 안내가 표시된다. 영화·캐릭터 관련 지식재산권은 각 권리자에게 있으며, 저작권 출처를 표시하는 것이 이용 허가를 의미하지는 않는다.
- 영화 정보 출처: [해리 포터 공식 영화 안내](https://www.harrypotter.com/discover/films/harry-potter-and-the-philosophers-stone), [스튜디오 지브리 공식 작품 안내](https://www.ghibli.jp/works/chihiro/), [Disney Inside Out](https://movies.disney.com/inside-out), [Illumination Mario](https://www.illumination.com/movie/super-mario-movie/), [Disney Frozen](https://movies.disney.com/frozen).

## 2026-11-29 직접 제작한 영화 캐릭터용 모듈형 3D 모델

- **파일:** `assets/models/original-cast/{harry,hermione,ron,mario,luigi,peach,elsa,anna}.glb`
- **제작 방식:** 이 프로젝트의 `tools/generate_original_cast.py`에서 NumPy와 Trimesh로 옷의 회전체/곡면, 머리카락 튜브 곡선, 캡, 의상 솔기 등을 **직접 제작**하여 GLB로 내보냄. 에셋 제작 소스와 게임 적용 JS(`web/worlds/original-cast-models.js`)를 모두 포함.
- **권리:** 영화 제작사 원본 메시/텍스처, 무단 다운로드한 3D 모델, 영화 스틸 이미지/로고 이미지를 포함하지 않음. 저작권이 있는 영화 캐릭터의 이름·외형을 참고한 교육용 팬 프로젝트로서, 원작 IP에 대한 사용 허가를 의미하지 않음. 외부 배포 또는 상업적 이용 시 권리 확인이 필요.
- **생성 도구:** [trimesh](https://trimesh.org/) (MIT 라이선스), [NumPy](https://numpy.org/) (BSD-3-Clause). 각 도구의 라이선스는 도구 자체에 적용되며, 직접 제작한 출력 GLB에 외부 영화 자산이 들어 있다는 뜻은 아님.
- **기존 원본 팩:** Kenney Mini Characters와 Cube Pets, Poly Haven HDRI 등은 위 항목에 출처와 CC0 라이선스 명시.

## 2026-11-30 대화·표정·모션 반응 추가

이번 업데이트는 신규 다운로드 에셋이 **없음**. 기존 학생 제작 GLB 모델과 Three.js의 관절 변환, 자체 작성한 대사 감정 분류 모듈을 활용함. 새 얼굴 표현은 런타임 Canvas/DataTexture로 직접 그림. 새 외부 자산 또는 영화 이미지/오디오는 포함하지 않음.

## 2026-11-30 로비 포스터 디자인 정리
- `web/cinema-exhibits.js`의 포스터 그래픽은 외부 영화 포스터 이미지를 내려받아 사용하는 방식이 아니라, 직접 작성한 Canvas 2D 그리기 코드로 생성됩니다.
- 각 영화의 상징적 분위기만 참고한 비공식 학습용 창작 이미지이며, 제작사 원본 영화 포스터·캐릭터 모델 사용을 의미하지 않습니다.
- 기존 영화 제목·공식 정보 링크·권리 안내와 게임 내 인터랙션은 유지됩니다.
