# 실행에 사용하는 에셋

| 에셋 | 게임에서 쓰는 곳 | 출처 및 라이선스 |
|---|---|---|
| `character-female-b.glb`와 컬러맵 | 영화관 기본 플레이어와 애니메이션 | Kenney Mini Characters, CC0. [원본 키트](https://kenney.nl/assets/mini-characters) |
| `animal-dog.glb`와 컬러맵 | 로비 강아지 AI 및 선택 가능한 동행 펫 | Kenney Cube Pets, CC0. [원본 키트](https://kenney.nl/assets/cube-pets) |
| `animal-cat.glb`, `animal-bunny.glb`, `animal-fox.glb`, `animal-penguin.glb` | 선택 가능한 동행 펫 모델과 행동 애니메이션 | Kenney Cube Pets, CC0. [원본 키트](https://kenney.nl/assets/cube-pets) |
| `kloofendal_48d_partly_cloudy_puresky_1k.hdr` | Three.js 환경광과 반사 | Poly Haven, CC0. [HDRI 원본](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) |
| `step_grass_*.wav`, `bounce_*.wav`, `wall_*.wav` | 발걸음, 공이 지면과 벽에 부딪히는 소리 | Starter Pack에서 편집한 Kenney Impact Sounds, CC0. [원본 키트](https://kenney.nl/assets/impact-sounds) |
| `move_0.wav`, `select_0.wav` | 클릭 이동과 강아지 선택 | Kenney Interface Sounds, CC0. [원본 키트](https://kenney.nl/assets/interface-sounds) |
| `bark_*.wav` | 강아지 짖는 소리 | Starter Pack에서 편집한 HaelDB의 dog barking mono, CC0. [녹음 원본](https://opengameart.org/content/dog-barking-mono) |
| `throw_*.wav` | 공 던지는 소리 | Starter Pack에서 earshot 0.4.1의 swish/cane·swish/stick을 렌더링했다. [earshot 코드와 MIT 라이선스](https://github.com/Leonxlnx/earshot) |

영화 속 건축물, 캐릭터 의상, 소품과 도로는 Three.js 지오메트리와 Canvas 텍스처로 만들었다. 영화 속 장소 구성과 채색을 참고해 탐험 가능한 크기와 동선을 정했다. [해리 포터 공식 승강장 자료](https://www.harrypotter.com/fact-file/locations/platform-nine-and-three-quarters) · [지브리 공식 작품 스틸](https://www.ghibli.jp/works/chihiro/) · [Pixar 인사이드 아웃](https://www.pixar.com/inside-out) · [Illumination 슈퍼 마리오 브라더스](https://www.illumination.com/movie/super-mario-movie/) · [Disney 아렌델 미술 자료](https://d23.com/inspiration-for-frozen-disney-animation/)

## 6단계 자체 제작 3D 메시

`hero-character-art.js`와 `hero-landmarks.js`의 머리카락 곡선 메시, 장신구, 의상 장식, 금속 배관, 왕실 아치, 얼음 결정 등은 이 프로젝트에서 Three.js 기하 연산으로 직접 생성한다. 영화 제작 원본 모델이나 공식 에셋 파일을 포함하지 않는다.
