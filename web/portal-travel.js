
import * as THREE from 'three';
import { CINEMA_PORTALS } from './cinema-lobby.js';

// ============================================================
// MOVIE WORLDS - WORLD TRAVEL
//
// 마법 학교: 수정 수집과 부유 마법
// 영혼의 목욕탕: 등불, 물결, 안개, 밤/황혼
// 감정의 세계: 감정별 정점 변형과 색상 변화
// 동물 도시: 자유 탐험
// 음식 날씨 마을: 중력과 부유 마법
//
// E : 상호작용
// R : 영화관 복귀
// N : 목욕탕 밤/황혼 변경
// ============================================================

const STYLES = {
  wizard: {
    sky: '#303653',
    floor: '#747995',
    accent: '#c1b1ea'
  },
  spirit: {
    sky: '#241d30',
    floor: '#705761',
    accent: '#c78076'
  },
  emotion: {
    sky: '#413555',
    floor: '#80718f',
    accent: '#c6b7e8'
  },
  animal: {
    sky: '#8dbfca',
    floor: '#afc3b3',
    accent: '#80c3ac'
  },
  food: {
    sky: '#a1cdec',
    floor: '#bad29d',
    accent: '#edb978'
  }
};

// 감정별 시각 효과 설정
const EMOTIONS = [
  {
    id: 'joy',
    label: '기쁨',
    x: -9,
    z: -3,
    color: '#ffe082',
    sky: '#9c79a4',
    amplitude: 0.19,
    frequency: 1.8,
    speed: 1.6,
    fog: 0.006
  },
  {
    id: 'sadness',
    label: '슬픔',
    x: -4,
    z: -6,
    color: '#77bcfa',
    sky: '#334e7c',
    amplitude: 0.11,
    frequency: 1.25,
    speed: 0.65,
    fog: 0.015
  },
  {
    id: 'anger',
    label: '분노',
    x: 4,
    z: -6,
    color: '#ff7774',
    sky: '#803d59',
    amplitude: 0.46,
    frequency: 3.6,
    speed: 3.2,
    fog: 0.009
  },
  {
    id: 'anxiety',
    label: '불안',
    x: 9,
    z: -3,
    color: '#ffbb78',
    sky: '#826276',
    amplitude: 0.32,
    frequency: 5.2,
    speed: 4.1,
    fog: 0.018
  },
  {
    id: 'curiosity',
    label: '호기심',
    x: 0,
    z: -11,
    color: '#84e4d6',
    sky: '#496a83',
    amplitude: 0.27,
    frequency: 2.9,
    speed: 2.1,
    fog: 0.007,
    initiallyLocked: true
  }
];

export function createPortalTravel({
  scene,
  player,
  dog,
  ballMesh,
  colliders,
  ground
}) {
  const lobby = scene.getObjectByName('CinemaLobby');

  if (!lobby) {
    throw new Error('CinemaLobby를 찾을 수 없습니다.');
  }

  // 영화관 자동문과 플레이어 위치 연결
  lobby.userData.player = player;

  const cinemaColliders = colliders.slice();
  const cinemaBackground = scene.background;
  const cinemaFog = scene.fog;
  const cinemaGroundVisible = ground.visible;
  const cinemaGroundColor = ground.material.color.clone();

  const dogVisible = dog.obj.visible;
  const ballVisible = ballMesh.visible;

  const globalSun = scene.children.find(
    (obj) => obj.isDirectionalLight
  );

  const originalSunIntensity = globalSun
    ? globalSun.intensity
    : 1;

  let activeWorld = null;
  let previousTime = null;

  const progress = {
    runes: 0,
    levitationUnlocked: false,
    levitationUses: 0,
    lanterns: 0,
    spiritCompleted: false,
    emotionsVisited: 0,
    emotionCompleted: false
  };

  // ==========================================================
  // 1. 안내 UI
  // ==========================================================

  function overlay(css) {
    const element = document.createElement('div');

    element.style.cssText = `
      position:fixed;
      left:50%;
      transform:translateX(-50%);
      z-index:40;
      max-width:calc(100vw - 28px);
      text-align:center;
      pointer-events:none;
      font-family:system-ui,sans-serif;
      ${css}
    `;

    document.body.appendChild(element);
    return element;
  }

  const prompt = overlay(`
    bottom:34px;
    padding:13px 21px;
    background:rgba(25,22,38,0.92);
    color:#fff8ec;
    border:1px solid rgba(243,218,180,0.7);
    border-radius:14px;
    font-size:15px;
    font-weight:600;
    display:none;
  `);

  const notice = overlay(`
    top:74px;
    padding:13px 22px;
    background:rgba(37,30,55,0.94);
    color:#ffe9b9;
    border-radius:14px;
    font-size:17px;
    font-weight:700;
    display:none;
  `);

  let noticeRemaining = 0;

  function showNotice(message, seconds = 3) {
    notice.textContent = message;
    noticeRemaining = seconds;
    notice.style.display = 'block';
  }

  // ==========================================================
  // 2. 세계 만들기
  // ==========================================================

  function makeWorld(portal) {
    const style = STYLES[portal.id];

    const group = new THREE.Group();
    group.name = `World-${portal.id}`;
    group.visible = false;
    scene.add(group);

    const worldColliders = [];
    const animated = [];
    const runes = [];
    const foodObjects = [];

    let spirit = null;
    let emotion = null;

    function mat(color, glowing = false) {
      return new THREE.MeshStandardMaterial({
        color,
        roughness: glowing ? 0.32 : 0.68,
        metalness: glowing ? 0.2 : 0.04,
        emissive: glowing ? color : '#000000',
        emissiveIntensity: glowing ? 0.4 : 0
      });
    }

    function addBox(
      name, x, y, z, w, h, d, color, solid = false
    ) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        mat(color)
      );

      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      if (solid) {
        worldColliders.push({
          type: 'box',
          lo: [x - w / 2, z - d / 2],
          hi: [x + w / 2, z + d / 2],
          height: y + h / 2
        });
      }

      return mesh;
    }

    function addSphere(
      name, x, y, z, radius, color, glowing = false
    ) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 20, 16),
        mat(color, glowing)
      );

      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      group.add(mesh);
      return mesh;
    }

    function addCylinder(
      name, x, y, z,
      top, bottom, height, color, solid = false
    ) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(
          top, bottom, height, 24
        ),
        mat(color)
      );

      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      if (solid) {
        const r = Math.max(top, bottom);

        worldColliders.push({
          type: 'box',
          lo: [x - r, z - r],
          hi: [x + r, z + r],
          height: y + height / 2
        });
      }

      return mesh;
    }

    function addRoof(x, y, z, radius, color) {
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(radius, 2.3, 8),
        mat(color)
      );

      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      group.add(mesh);
    }

    function addWorldLabel(
      text, x, y, z, width = 3
    ) {
      const canvas = document.createElement('canvas');

      canvas.width = 640;
      canvas.height = 160;

      const ctx = canvas.getContext('2d');

      ctx.fillStyle = 'rgba(30,25,44,0.88)';
      ctx.fillRect(0, 0, 640, 160);

      ctx.strokeStyle = '#ead7b8';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 624, 144);

      ctx.fillStyle = '#fff3dd';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 49px "Malgun Gothic", sans-serif';
      ctx.fillText(text, 320, 80, 605);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;

      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(width, width * 0.25),
        new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );

      label.position.set(x, y, z);
      group.add(label);

      return label;
    }

    // ========================================================
    // 공통 바닥과 조명
    // ========================================================

    const ambient = new THREE.HemisphereLight(
      '#fff8f0',
      style.floor,
      portal.id === 'spirit' ? 0.85 : 1.7
    );
    group.add(ambient);

    const worldSun = new THREE.DirectionalLight(
      '#fff5e7',
      portal.id === 'spirit' ? 0.45 : 1.45
    );

    worldSun.position.set(6, 12, 7);
    group.add(worldSun);

    addBox(
      'World Floor',
      0, -0.12, -3,
      42, 0.24, 42,
      style.floor
    );

    if (
      portal.id !== 'spirit' &&
      portal.id !== 'emotion'
    ) {
      addBox(
        'Main Path',
        0, 0.025, 0,
        3, 0.05, 22,
        style.accent
      );
    }

    // 외곽 경계
    worldColliders.push(
      {
        type: 'box',
        lo: [-21, -24],
        hi: [21, -23.4],
        height: 10
      },
      {
        type: 'box',
        lo: [-21, 17.4],
        hi: [21, 18],
        height: 10
      },
      {
        type: 'box',
        lo: [-21, -24],
        hi: [-20.4, 18],
        height: 10
      },
      {
        type: 'box',
        lo: [20.4, -24],
        hi: [21, 18],
        height: 10
      }
    );

    // ========================================================
    // 3. 마법 학교
    // ========================================================

    if (portal.id === 'wizard') {
      addBox(
        'Magic Castle',
        0, 3, -15,
        7, 6, 4,
        '#969bbd',
        true
      );

      for (const x of [-5, 5]) {
        addBox(
          'Castle Tower',
          x, 4, -15,
          2.8, 8, 3,
          '#8085ac',
          true
        );

        addRoof(
          x, 9.1, -15,
          2.2,
          '#524a7e'
        );
      }

      addCylinder(
        'Magic Altar',
        0, 0.28, -8,
        2.3, 2.5, 0.55,
        '#58517c'
      );

      const altarRing = new THREE.Mesh(
        new THREE.TorusGeometry(
          2, 0.085, 12, 60
        ),
        mat('#d9c3ff', true)
      );

      altarRing.position.set(0, 0.6, -8);
      altarRing.rotation.x = Math.PI / 2;
      group.add(altarRing);

      animated.push({
        type: 'altar',
        obj: altarRing
      });

      const locations = [
        [-7, -1],
        [0, -3],
        [7, -1]
      ];

      const colors = [
        '#a8d7ff',
        '#eebcff',
        '#fff0a3'
      ];

      locations.forEach(([x, z], index) => {
        addCylinder(
          `Rune Pedestal ${index + 1}`,
          x, 0.38, z,
          0.8, 0.95, 0.75,
          '#665e83',
          true
        );

        const rune = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.62),
          mat(colors[index], true)
        );

        rune.position.set(x, 1.65, z);
        rune.castShadow = true;
        group.add(rune);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(
            0.95, 0.05, 8, 40
          ),
          mat(colors[index], true)
        );

        ring.position.set(x, 1.65, z);
        ring.rotation.x = 0.4;
        group.add(ring);

        runes.push({
          obj: rune,
          ring,
          x,
          z,
          home: new THREE.Vector3(x, 1.65, z),
          destination: new THREE.Vector3(
            (index - 1) * 1.15,
            2.5 + index * 0.16,
            -8
          ),
          activated: false,
          activationTime: 0,
          index
        });
      });

      const reward = addSphere(
        'Levitation Reward',
        0, 3.4, -8,
        0.75,
        '#f5ddff',
        true
      );

      reward.visible = false;
      group.userData.reward = reward;
    }

    // ========================================================
    // 4. 영혼의 목욕탕
    // ========================================================

    else if (portal.id === 'spirit') {
      addBox(
        'Bathhouse Main',
        0, 3.1, -16,
        11.8, 6.2, 4.8,
        '#9f4e5d',
        true
      );

      addBox(
        'Bathhouse Lower Roof',
        0, 6.45, -16,
        13.6, 0.65, 6.2,
        '#493044'
      );

      addBox(
        'Bathhouse Upper Floor',
        0, 7.8, -16,
        8.4, 2.3, 4.2,
        '#d2a085',
        true
      );

      addBox(
        'Bathhouse Upper Roof',
        0, 9.12, -16,
        10.1, 0.55, 5.3,
        '#493044'
      );

      addBox(
        'Bathhouse Roof Ridge',
        0, 9.58, -16,
        8.8, 0.25, 0.35,
        '#b98265'
      );

      for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) {
        addBox(
          'Wooden Column',
          x, 2.8, -13.45,
          0.28, 5.6, 0.28,
          '#5c2d3d'
        );
      }

      const windowMat = new THREE.MeshStandardMaterial({
        color: '#f4cc91',
        emissive: '#f8ad65',
        emissiveIntensity: 0.75,
        roughness: 0.5
      });

      for (const x of [-3.5, -1.1, 1.1, 3.5]) {
        const windowMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 1.65, 0.08),
          windowMat
        );

        windowMesh.position.set(x, 3.55, -13.49);
        group.add(windowMesh);
      }

      // 움직이는 수면 셰이더
      const waterMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeep: {
            value: new THREE.Color('#253b56')
          },
          uShallow: {
            value: new THREE.Color('#6a7990')
          }
        },

        vertexShader: `
          varying vec2 vUv;

          void main() {
            vUv = uv;

            gl_Position =
              projectionMatrix *
              modelViewMatrix *
              vec4(position, 1.0);
          }
        `,

        fragmentShader: `
          uniform float uTime;
          uniform vec3 uDeep;
          uniform vec3 uShallow;

          varying vec2 vUv;

          void main() {
            float a = sin(
              vUv.x * 33.0 +
              vUv.y * 12.0 +
              uTime * 1.5
            );

            float b = sin(
              vUv.y * 29.0 -
              vUv.x * 7.0 -
              uTime * 1.1
            );

            float ripple = 0.5 + a * 0.13 + b * 0.12;

            vec3 color = mix(
              uDeep,
              uShallow,
              clamp(ripple, 0.0, 1.0)
            );

            float light =
              pow(max(a, 0.0), 12.0) * 0.18;

            color += vec3(
              light,
              light * 0.75,
              light * 0.6
            );

            gl_FragColor = vec4(color, 0.88);
          }
        `,

        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      for (const x of [-9, 9]) {
        const water = new THREE.Mesh(
          new THREE.PlaneGeometry(7, 13),
          waterMaterial
        );

        water.rotation.x = -Math.PI / 2;
        water.position.set(x, 0.055, -7.5);
        group.add(water);

        addBox(
          'Pond Edge',
          x < 0 ? -5.4 : 5.4,
          0.13, -7.5,
          0.18, 0.26, 13.3,
          '#83717a'
        );
      }

      addBox(
        'Bridge Deck',
        0, 0.12, -7.5,
        4.2, 0.24, 12,
        '#a85d59'
      );

      for (const x of [-2.25, 2.25]) {
        addBox(
          'Bridge Rail',
          x, 1.02, -7.5,
          0.13, 0.17, 12,
          '#9e3848'
        );

        addBox(
          'Bridge Lower Rail',
          x, 0.5, -7.5,
          0.11, 0.11, 12,
          '#9e3848'
        );

        for (const z of [-12.8, -10, -7.2, -4.4, -1.6]) {
          addBox(
            'Bridge Post',
            x, 0.68, z,
            0.19, 1.3, 0.2,
            '#6f3443'
          );
        }
      }

      const lanterns = [];

      const lanternLocations = [
        [-5, -3],
        [5, -3],
        [-5, -9],
        [5, -9]
      ];

      lanternLocations.forEach(([x, z], index) => {
        addCylinder(
          'Lantern Pole',
          x, 1.15, z,
          0.095, 0.13, 2.3,
          '#5c3545'
        );

        const lampMaterial = new THREE.MeshStandardMaterial({
          color: '#82626a',
          emissive: '#ffc17a',
          emissiveIntensity: 0.015
        });

        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.75, 0.65),
          lampMaterial
        );

        lamp.position.set(x, 2.76, z);
        group.add(lamp);

        addBox(
          'Lantern Roof',
          x, 3.22, z,
          0.86, 0.16, 0.86,
          '#552d3d'
        );

        const light = new THREE.PointLight(
          '#ffc17a',
          0.12,
          10,
          1.6
        );

        light.position.set(x, 2.75, z);
        group.add(light);

        const halo = addSphere(
          'Lantern Glow',
          x, 2.75, z,
          0.82,
          '#ffd29b'
        );

        halo.material = new THREE.MeshBasicMaterial({
          color: '#ffd29b',
          transparent: true,
          opacity: 0,
          depthWrite: false
        });

        halo.visible = false;

        lanterns.push({
          x,
          z,
          lamp,
          light,
          halo,
          lit: false,
          index
        });
      });

      // 수증기 입자
      const steamCount = 65;
      const positions = new Float32Array(steamCount * 3);
      const steamData = [];

      for (let i = 0; i < steamCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (6.3 + Math.random() * 5.1);
        const z = -12.5 + Math.random() * 11;
        const y = 0.4 + Math.random() * 2.5;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        steamData.push({
          x,
          y,
          z,
          speed: 0.13 + Math.random() * 0.33,
          phase: Math.random() * Math.PI * 2
        });
      }

      const steamGeometry = new THREE.BufferGeometry();

      steamGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3)
      );

      const steam = new THREE.Points(
        steamGeometry,
        new THREE.PointsMaterial({
          color: '#e4deeb',
          size: 0.34,
          transparent: true,
          opacity: 0.22,
          depthWrite: false
        })
      );

      group.add(steam);

      spirit = {
        night: true,
        transition: 1,
        lanterns,
        litCount: 0,
        waterMaterial,
        steamGeometry,
        steamData,
        nightSky: new THREE.Color('#221b30'),
        duskSky: new THREE.Color('#9a6a72'),
        skyColor: new THREE.Color('#221b30'),
        worldSun
      };
    }

    // ========================================================
    // 5. 감정의 세계 - 새 콘텐츠
    // ========================================================

    else if (portal.id === 'emotion') {
      // 감정들이 반응하는 중앙 바닥
      // 정점 셰이더가 메시의 높이를 변화시킨다.
      const emotionMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: {
            value: new THREE.Color('#b6a0d8')
          },
          uAmplitude: { value: 0.06 },
          uFrequency: { value: 2 },
          uSpeed: { value: 1 }
        },

        vertexShader: `
          uniform float uTime;
          uniform float uAmplitude;
          uniform float uFrequency;
          uniform float uSpeed;

          varying vec2 vUv;
          varying float vWave;

          void main() {
            vUv = uv;

            vec3 p = position;

            // 중심에서 퍼지는 원형 파동
            float distanceFromCenter =
              length(p.xy);

            float wave = sin(
              distanceFromCenter * uFrequency -
              uTime * uSpeed
            );

            // 두 번째 파동을 섞어 패턴을 변화시킨다.
            float wave2 = sin(
              p.x * 0.7 +
              p.y * 0.45 +
              uTime * uSpeed * 0.65
            );

            float combined =
              wave * 0.7 +
              wave2 * 0.3;

            // 원래 평면의 z좌표를 변화
            // 평면이 회전되어 있으므로
            // 실제 공간에서는 높이 변화가 된다.
            p.z +=
              (combined * 0.5 + 0.5) *
              uAmplitude;

            vWave = combined;

            gl_Position =
              projectionMatrix *
              modelViewMatrix *
              vec4(p, 1.0);
          }
        `,

        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;

          varying vec2 vUv;
          varying float vWave;

          void main() {
            float brightness =
              0.43 + vWave * 0.16;

            vec3 darkColor =
              vec3(0.13, 0.12, 0.23);

            vec3 color = mix(
              darkColor,
              uColor,
              clamp(brightness, 0.0, 1.0)
            );

            // 빛나는 물결선
            float line = pow(
              max(vWave, 0.0),
              8.0
            );

            color +=
              uColor * line * 0.14;

            gl_FragColor = vec4(color, 1.0);
          }
        `,

        side: THREE.DoubleSide,
        depthWrite: true
      });

      const waveFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(
          27, 24,
          100, 90
        ),
        emotionMaterial
      );

      waveFloor.name = 'Emotion Vertex Wave Floor';
      waveFloor.rotation.x = -Math.PI / 2;
      waveFloor.position.set(0, 0.12, -6);
      group.add(waveFloor);

      // 감정 제어 본부
      addBox(
        'Emotion Control Center',
        0, 2.35, -17.5,
        11.5, 4.7, 3.8,
        '#66547f',
        true
      );

      addBox(
        'Emotion Console',
        0, 0.85, -13.8,
        5.5, 1.7, 1.8,
        '#d4c6ed',
        true
      );

      addBox(
        'Control Screen',
        0, 2.25, -15.4,
        4.3, 1.3, 0.14,
        '#a9c7e5'
      );

      // 제어 본부 위 빛나는 장식
      for (let i = 0; i < 7; i++) {
        const color = EMOTIONS[i % EMOTIONS.length].color;

        addSphere(
          'Emotion Control Light',
          -4.2 + i * 1.4,
          4.6,
          -15.25,
          0.24,
          color,
          true
        );
      }

      // 공간 반응을 시각화하는 3D 조각
      const reactiveShapes = [];

      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI * 2 / 12;

        const mesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(
            0.43 + (i % 3) * 0.12,
            1
          ),
          mat('#cab2e7', true)
        );

        mesh.position.set(
          Math.cos(angle) * 6.8,
          2.1 + (i % 3) * 0.32,
          -11 + Math.sin(angle) * 4.3
        );

        group.add(mesh);

        reactiveShapes.push({
          mesh,
          baseY: mesh.position.y,
          phase: i * 0.5
        });
      }

      // 감정별 기억 구슬
      const memories = [];

      EMOTIONS.forEach((info, index) => {
        addCylinder(
          `Memory Pedestal ${index + 1}`,
          info.x, 0.42, info.z,
          0.74, 0.88, 0.84,
          '#51455e',
          true
        );

        const locked = !!info.initiallyLocked;
        const initialColor = locked
          ? '#55515f'
          : info.color;

        const orb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.69, 2),
          mat(initialColor, true)
        );

        orb.name = `Emotion Memory ${info.label}`;
        orb.position.set(info.x, 1.82, info.z);
        group.add(orb);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(
            1.0, 0.06, 10, 48
          ),
          mat(initialColor, true)
        );

        ring.position.copy(orb.position);
        ring.rotation.x = 0.35;
        group.add(ring);

        addWorldLabel(
          info.label,
          info.x,
          3.05,
          info.z,
          2.6
        );

        memories.push({
          ...info,
          orb,
          ring,
          index,
          locked,
          visited: false,
          baseY: 1.82
        });
      });

      const emotionLight = new THREE.PointLight(
        '#b6a0d8',
        12,
        20
      );

      emotionLight.position.set(0, 5.5, -7);
      group.add(emotionLight);

      // 다섯 감정을 찾으면 나타나는 보상
      const reward = addSphere(
        'Curiosity Reward',
        0, 4, -14,
        0.85,
        '#9df9e4',
        true
      );

      reward.visible = false;

      emotion = {
        material: emotionMaterial,
        memories,
        reactiveShapes,
        emotionLight,
        reward,
        active: null,
        visitedCount: 0,
        color: new THREE.Color('#b6a0d8'),
        defaultSky: new THREE.Color(style.sky),
        completed: false
      };
    }

    // ========================================================
    // 6. 동물 도시
    // ========================================================

    else if (portal.id === 'animal') {
      const colors = [
        '#e5b2ad',
        '#f3dfb2',
        '#9bcabc'
      ];

      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 4.8;
        const h = 3.6 + (i % 3) * 2.15;

        addBox(
          `City Building ${i + 1}`,
          x, h / 2, -14,
          3.3, h, 4,
          colors[i % 3],
          true
        );

        addBox(
          'Building Roof',
          x, h + 0.3, -14,
          3.8, 0.6, 4.4,
          '#f5eee6'
        );

        for (
          let row = 0;
          row < Math.floor(h / 1.6);
          row++
        ) {
          addBox(
            'Building Window',
            x,
            1.5 + row * 1.5,
            -11.95,
            1.05, 0.68, 0.08,
            '#fff1bb'
          );
        }
      }
    }

    // ========================================================
    // 7. 음식 날씨 마을
    // ========================================================

    else if (portal.id === 'food') {
      for (const x of [-9, -3, 4, 10]) {
        addSphere(
          'Cloud',
          x, 9, -13,
          1.9,
          '#ffffff'
        );

        addSphere(
          'Cloud',
          x + 1.6, 9.1, -13.2,
          1.5,
          '#ffffff'
        );
      }

      const colors = [
        '#eab18e',
        '#f2c1d6',
        '#f1db9a',
        '#d6b4ee'
      ];

      for (let i = 0; i < 10; i++) {
        const x = -9 + i * 2;
        const z = -5 - (i % 4) * 2.5;

        const food = new THREE.Mesh(
          new THREE.TorusGeometry(
            0.62, 0.22, 12, 28
          ),
          mat(colors[i % 4])
        );

        food.position.set(x, 5 + i * 0.6, z);
        food.rotation.x = Math.PI / 2;
        group.add(food);

        foodObjects.push({
          obj: food,
          x,
          z,
          velocityY: 0,
          restTime: 0,
          levitateUntil: 0,
          levitateStart: 0,
          levitateStartY: 0,
          number: i
        });
      }
    }

    // ========================================================
    // 8. 공통 출구 포털
    // ========================================================

    const exitRing = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.25, 0.15, 12, 48
      ),
      mat('#ffe2ac', true)
    );

    exitRing.name = 'Return To Cinema';
    exitRing.position.set(-9, 2, 4);
    group.add(exitRing);

    // 이제 링 위에 역할을 표시한다.
    addWorldLabel(
      '영화관 로비로 돌아가기',
      -9,
      4.0,
      4,
      4.1
    );

    const exitLight = new THREE.PointLight(
      '#ffe1ae',
      6,
      6
    );

    exitLight.position.set(-9, 2, 4);
    group.add(exitLight);

    return {
      ...portal,
      ...style,
      group,
      colliders: worldColliders,
      animated,
      runes,
      foodObjects,
      spirit,
      emotion,
      exitRing
    };
  }

  // 다섯 세계를 미리 생성하고 숨겨 둔다.
  const worlds = CINEMA_PORTALS.map(makeWorld);

  // ============================================================
  // 9. 영화 세계 입장
  // ============================================================

  function enter(world) {
    if (activeWorld) return false;

    lobby.visible = false;
    world.group.visible = true;
    activeWorld = world;

    colliders.splice(
      0,
      colliders.length,
      ...world.colliders
    );

    scene.background = new THREE.Color(world.sky);
    scene.fog = new THREE.FogExp2(world.sky, 0.011);

    ground.visible = false;

    player.pos.set(0, 0, 8);
    player.obj.rotation.y = Math.PI;

    dog.obj.visible = false;
    ballMesh.visible = false;

    if (globalSun) {
      globalSun.intensity = originalSunIntensity;
    }

    if (world.id === 'wizard') {
      showNotice(
        progress.levitationUnlocked
          ? '부유 마법 획득 완료!'
          : '마법 수정 3개를 E키로 활성화하세요.',
        4
      );
    }

    if (world.id === 'spirit') {
      showNotice(
        progress.spiritCompleted
          ? '등불을 모두 밝혔어요! N키로 밤과 황혼을 비교하세요.'
          : '꺼진 등불 4개를 찾아 E키로 밝혀 주세요.',
        4
      );
    }

    if (world.id === 'emotion') {
      showNotice(
        progress.emotionCompleted
          ? '다섯 감정 중 하나를 선택해 공간 변화를 관찰하세요.'
          : '기쁨·슬픔·분노·불안을 경험하면 호기심이 열려요.',
        5
      );
    }

    if (world.id === 'food') {
      showNotice(
        progress.levitationUnlocked
          ? '음식 근처에서 E키로 부유 마법을 사용하세요.'
          : '마법 학교에서 부유 마법을 먼저 획득하세요.',
        4
      );
    }

    return true;
  }

  // ============================================================
  // 10. 영화관 복귀
  // ============================================================

  function returnToCinema() {
    if (!activeWorld) return false;

    activeWorld.group.visible = false;
    activeWorld = null;

    lobby.visible = true;

    colliders.splice(
      0,
      colliders.length,
      ...cinemaColliders
    );

    scene.background = cinemaBackground;
    scene.fog = cinemaFog;

    ground.visible = cinemaGroundVisible;
    ground.material.color.copy(cinemaGroundColor);

    player.pos.set(0, 0, 6);
    player.obj.rotation.y = Math.PI;

    dog.obj.visible = dogVisible;
    ballMesh.visible = ballVisible;

    if (globalSun) {
      globalSun.intensity = originalSunIntensity;
    }

    noticeRemaining = 0;
    notice.style.display = 'none';

    return true;
  }

  // ============================================================
  // 11. 가까운 상호작용 대상
  // ============================================================

  function distanceTo(x, z) {
    return Math.hypot(
      player.pos.x - x,
      player.pos.z - z
    );
  }

  function findNearest(items, maxDistance, skip = null) {
    let result = null;
    let best = Infinity;

    for (const item of items) {
      if (skip && skip(item)) continue;

      const d = distanceTo(item.x, item.z);

      if (d < best) {
        best = d;
        result = item;
      }
    }

    return best < maxDistance ? result : null;
  }

  function nearestPortal() {
    return findNearest(worlds, 3);
  }

  function nearestRune() {
    if (activeWorld?.id !== 'wizard') return null;

    return findNearest(
      activeWorld.runes,
      2.6,
      (item) => item.activated
    );
  }

  function nearestLantern() {
    if (activeWorld?.id !== 'spirit') return null;

    return findNearest(
      activeWorld.spirit.lanterns,
      2.7,
      (item) => item.lit
    );
  }

  function nearestMemory() {
    if (activeWorld?.id !== 'emotion') return null;

    return findNearest(
      activeWorld.emotion.memories,
      2.75
    );
  }

  function nearestFood() {
    if (activeWorld?.id !== 'food') return null;

    return findNearest(
      activeWorld.foodObjects,
      2.7
    );
  }

  // ============================================================
  // 12. 마법 수정 미션
  // ============================================================

  function activateRune(rune) {
    if (!rune || rune.activated) return false;

    rune.activated = true;
    rune.activationTime = 0;
    progress.runes++;

    if (progress.runes >= 3) {
      progress.levitationUnlocked = true;
      activeWorld.group.userData.reward.visible = true;

      showNotice(
        '미션 완료! 부유 마법 획득 · 음식 세계에서 사용 가능',
        5
      );
    } else {
      showNotice(
        `마법 수정 활성화 ${progress.runes}/3`,
        2.5
      );
    }

    return true;
  }

  function updateRunes(world, time, dt) {
    for (const rune of world.runes) {
      rune.obj.rotation.y += dt * 1.2;
      rune.obj.rotation.z += dt * 0.35;

      if (!rune.activated) {
        rune.obj.position.y =
          rune.home.y +
          Math.sin(time * 2 + rune.index) * 0.18;

        rune.ring.position.copy(rune.obj.position);
        rune.ring.rotation.y += dt;
        continue;
      }

      rune.activationTime += dt;

      const t = THREE.MathUtils.clamp(
        rune.activationTime / 2,
        0,
        1
      );

      const smooth = t * t * (3 - 2 * t);

      rune.obj.position.lerpVectors(
        rune.home,
        rune.destination,
        smooth
      );

      rune.obj.position.y +=
        Math.sin(Math.PI * t) * 1.5;

      rune.obj.scale.setScalar(
        1 + Math.sin(Math.PI * t) * 0.35
      );

      rune.ring.position.copy(rune.obj.position);
      rune.ring.rotation.x += dt * 1.4;
      rune.ring.rotation.y += dt * 1.8;
    }
  }

  // ============================================================
  // 13. 목욕탕 등불 미션
  // ============================================================

  function lightLantern(lantern) {
    if (!lantern || lantern.lit) return false;

    lantern.lit = true;
    lantern.halo.visible = true;

    activeWorld.spirit.litCount++;
    progress.lanterns = activeWorld.spirit.litCount;

    if (progress.lanterns >= 4) {
      progress.spiritCompleted = true;

      showNotice(
        '목욕탕 미션 완료! 모든 등불이 켜지고 안개가 걷혔어요.',
        5
      );
    } else {
      showNotice(
        `등불 ${progress.lanterns}/4 · 주변 조명을 확인해 보세요.`,
        3
      );
    }

    return true;
  }

  function updateSpirit(world, time, dt) {
    const s = world.spirit;
    if (!s) return;

    s.transition = THREE.MathUtils.damp(
      s.transition,
      s.night ? 1 : 0,
      1.8,
      dt
    );

    s.skyColor.lerpColors(
      s.duskSky,
      s.nightSky,
      s.transition
    );

    scene.background.copy(s.skyColor);

    const nightFog = THREE.MathUtils.lerp(
      0.022,
      0.009,
      s.litCount / 4
    );

    scene.fog.color.copy(s.skyColor);

    scene.fog.density = THREE.MathUtils.lerp(
      0.006,
      nightFog,
      s.transition
    );

    s.worldSun.intensity = THREE.MathUtils.lerp(
      2,
      0.3,
      s.transition
    );

    if (globalSun) {
      globalSun.intensity = THREE.MathUtils.lerp(
        originalSunIntensity,
        0.18,
        s.transition
      );
    }

    for (const lantern of s.lanterns) {
      const targetLight = lantern.lit
        ? 22
        : 0.12;

      lantern.light.intensity = THREE.MathUtils.damp(
        lantern.light.intensity,
        targetLight,
        3.2,
        dt
      );

      lantern.lamp.material.emissiveIntensity =
        THREE.MathUtils.damp(
          lantern.lamp.material.emissiveIntensity,
          lantern.lit ? 2 : 0.015,
          3.1,
          dt
        );

      if (lantern.lit) {
        lantern.halo.material.opacity =
          0.09 +
          Math.sin(time * 2.4 + lantern.index) * 0.025;
      }
    }

    s.waterMaterial.uniforms.uTime.value = time;

    const attribute = s.steamGeometry.getAttribute(
      'position'
    );

    for (let i = 0; i < s.steamData.length; i++) {
      const p = s.steamData[i];

      attribute.setXYZ(
        i,
        p.x + Math.sin(time * 0.55 + p.phase) * 0.3,
        (p.y + time * p.speed) % 3.7 + 0.25,
        p.z + Math.cos(time * 0.4 + p.phase) * 0.18
      );
    }

    attribute.needsUpdate = true;
  }

  // ============================================================
  // 14. 감정의 세계 미션
  // ============================================================

  function activateMemory(memory) {
    if (!memory || !activeWorld?.emotion) {
      return false;
    }

    const e = activeWorld.emotion;

    // 호기심은 처음 네 가지 감정을 경험한 뒤 해금
    if (memory.locked) {
      showNotice(
        '기쁨·슬픔·분노·불안을 먼저 경험해 보세요.',
        3
      );
      return true;
    }

    // 선택한 감정으로 공간 전체를 전환
    e.active = memory;

    if (!memory.visited) {
      memory.visited = true;
      e.visitedCount++;
      progress.emotionsVisited = e.visitedCount;
    }

    // 기본 감정 네 가지를 경험하면 호기심 활성화
    if (e.visitedCount >= 4) {
      const curiosity = e.memories.find(
        (item) => item.id === 'curiosity'
      );

      if (curiosity?.locked) {
        curiosity.locked = false;

        curiosity.orb.material.color.set(curiosity.color);
        curiosity.orb.material.emissive.set(curiosity.color);
        curiosity.ring.material.color.set(curiosity.color);
        curiosity.ring.material.emissive.set(curiosity.color);

        showNotice(
          '새로운 감정 「호기심」이 열렸어요! 중앙의 민트색 구슬을 찾아보세요.',
          5
        );

        return true;
      }
    }

    // 다섯 감정을 모두 경험하면 완료
    if (
      e.visitedCount === 5 &&
      !e.completed
    ) {
      e.completed = true;
      e.reward.visible = true;
      progress.emotionCompleted = true;

      showNotice(
        '감정의 세계 미션 완료! 모든 감정이 조화를 이루었어요.',
        5
      );

      return true;
    }

    showNotice(
      `${memory.label} 활성화! 공간의 색과 바닥 움직임을 관찰하세요. (${e.visitedCount}/5)`,
      3
    );

    return true;
  }

  function updateEmotion(world, time, dt) {
    const e = world.emotion;
    if (!e) return;

    const active = e.active;

    // 감정별 목표 색상과 파동 파라미터
    const targetColor = new THREE.Color(
      active ? active.color : '#b6a0d8'
    );

    const targetSky = new THREE.Color(
      active ? active.sky : world.sky
    );

    const targetAmplitude = active
      ? active.amplitude
      : 0.06;

    const targetFrequency = active
      ? active.frequency
      : 2;

    const targetSpeed = active
      ? active.speed
      : 1;

    const targetFog = active
      ? active.fog
      : 0.011;

    const k = 1 - Math.exp(-2.1 * dt);

    // 배경색이 서서히 바뀐다.
    scene.background.lerp(targetSky, k);
    scene.fog.color.copy(scene.background);

    scene.fog.density = THREE.MathUtils.damp(
      scene.fog.density,
      targetFog,
      2.1,
      dt
    );

    // 광원 색상 전환
    e.color.lerp(targetColor, k);

    e.emotionLight.color.copy(e.color);

    // GLSL 유니폼 변경
    // CPU가 목표값을 전달하고 GPU가 정점을 계산한다.
    const u = e.material.uniforms;

    u.uTime.value = time;
    u.uColor.value.copy(e.color);

    u.uAmplitude.value = THREE.MathUtils.damp(
      u.uAmplitude.value,
      targetAmplitude,
      2.1,
      dt
    );

    u.uFrequency.value = THREE.MathUtils.damp(
      u.uFrequency.value,
      targetFrequency,
      2.1,
      dt
    );

    u.uSpeed.value = THREE.MathUtils.damp(
      u.uSpeed.value,
      targetSpeed,
      2.1,
      dt
    );

    // 기억 구슬 애니메이션
    for (const memory of e.memories) {
      memory.orb.position.y =
        memory.baseY +
        Math.sin(time * 1.6 + memory.index) * 0.14;

      memory.orb.rotation.y += dt * 0.7;
      memory.orb.rotation.z += dt * 0.18;

      memory.ring.position.copy(memory.orb.position);
      memory.ring.rotation.y += dt * 0.8;

      const selected = active?.id === memory.id;

      const targetScale = selected
        ? 1.25
        : 1;

      const s = THREE.MathUtils.damp(
        memory.orb.scale.x,
        targetScale,
        4,
        dt
      );

      memory.orb.scale.setScalar(s);
    }

    // 감정에 반응하는 3D 조각들
    const movement = active
      ? active.amplitude
      : 0.06;

    for (const item of e.reactiveShapes) {
      item.mesh.position.y =
        item.baseY +
        Math.sin(
          time * (active ? active.speed : 1) +
          item.phase
        ) * (0.12 + movement * 0.7);

      item.mesh.rotation.x += dt * 0.2;
      item.mesh.rotation.y += dt * 0.5;

      item.mesh.material.color.lerp(e.color, k);
      item.mesh.material.emissive.copy(
        item.mesh.material.color
      );
    }

    if (e.completed) {
      e.reward.rotation.y += dt;
      e.reward.position.y =
        4 + Math.sin(time * 1.8) * 0.2;
    }
  }

  // ============================================================
  // 15. 음식 세계 - 중력과 부유 마법
  // ============================================================

  function levitateFood(food) {
    if (!food) return false;

    if (!progress.levitationUnlocked) {
      showNotice(
        '먼저 마법 학교에서 부유 마법을 획득하세요.',
        3
      );
      return true;
    }

    food.levitateStart = 0;
    food.levitateUntil = 3;
    food.levitateStartY = food.obj.position.y;
    food.velocityY = 0;
    food.restTime = 0;

    progress.levitationUses++;

    showNotice(
      `부유 마법 성공! 사용 횟수: ${progress.levitationUses}`,
      2.6
    );

    return true;
  }

  function updateFood(world, time, dt) {
    for (const food of world.foodObjects) {
      const obj = food.obj;

      if (food.levitateUntil > 0) {
        if (food.levitateStart === 0) {
          food.levitateStart = time;
        }

        const elapsed = time - food.levitateStart;

        const t = THREE.MathUtils.clamp(
          elapsed / 0.8,
          0,
          1
        );

        const smooth = t * t * (3 - 2 * t);

        obj.position.y = THREE.MathUtils.lerp(
          food.levitateStartY,
          3.8,
          smooth
        );

        obj.position.y +=
          Math.sin(elapsed * 4) * 0.12;

        obj.rotation.y += dt * 2;

        if (elapsed >= food.levitateUntil) {
          food.levitateUntil = 0;
          food.levitateStart = 0;
          food.velocityY = 0;
          food.restTime = 0;
        }

        continue;
      }

      food.velocityY -= 9.8 * dt;
      obj.position.y += food.velocityY * dt;

      if (obj.position.y <= 0.65) {
        obj.position.y = 0.65;

        food.velocityY =
          Math.abs(food.velocityY) * 0.36;

        if (food.velocityY < 0.55) {
          food.velocityY = 0;
          food.restTime += dt;
        }

        if (food.restTime > 3.5) {
          obj.position.y =
            6 + (food.number % 4) * 1.2;

          food.velocityY = 0;
          food.restTime = 0;
        }
      } else {
        food.restTime = 0;
      }

      obj.rotation.z += dt * 0.45;
    }
  }

  // ============================================================
  // 16. E키 상호작용
  // ============================================================

  function interact() {
    // 로비에서는 영화 세계 입장
    if (!activeWorld) {
      const portal = nearestPortal();
      return portal ? enter(portal) : false;
    }

    // 마법 학교
    if (activeWorld.id === 'wizard') {
      const rune = nearestRune();
      if (rune) return activateRune(rune);
    }

    // 목욕탕
    if (activeWorld.id === 'spirit') {
      const lantern = nearestLantern();
      if (lantern) return lightLantern(lantern);
    }

    // 감정의 세계
    if (activeWorld.id === 'emotion') {
      const memory = nearestMemory();
      if (memory) return activateMemory(memory);
    }

    // 음식 세계
    if (activeWorld.id === 'food') {
      const food = nearestFood();
      if (food) return levitateFood(food);
    }

    // 동그란 링 가까이에 있으면 로비 복귀
    if (distanceTo(-9, 4) < 2.6) {
      return returnToCinema();
    }

    return false;
  }

  // ============================================================
  // 17. N키 - 목욕탕 밤/황혼 전환
  // ============================================================

  window.addEventListener('keydown', (event) => {
    if (
      event.code !== 'KeyN' ||
      event.repeat ||
      activeWorld?.id !== 'spirit'
    ) {
      return;
    }

    activeWorld.spirit.night =
      !activeWorld.spirit.night;

    showNotice(
      activeWorld.spirit.night
        ? '밤 모드 · 등불과 안개를 확인해 보세요.'
        : '황혼 모드 · 자연광과 수면을 확인해 보세요.',
      3
    );
  });

  // ============================================================
  // 18. 게임 업데이트
  // ============================================================

  function update(time) {
    const dt = previousTime === null
      ? 1 / 60
      : THREE.MathUtils.clamp(
          time - previousTime,
          0,
          0.05
        );

    previousTime = time;

    if (noticeRemaining > 0) {
      noticeRemaining -= dt;

      if (noticeRemaining <= 0) {
        notice.style.display = 'none';
      }
    }

    // 로비에서 포털 선택 안내
    if (!activeWorld) {
      const near = nearestPortal();

      prompt.style.display = near
        ? 'block'
        : 'none';

      if (near) {
        prompt.textContent =
          `${near.label} · E: 입장`;
      }

      return;
    }

    const world = activeWorld;
    prompt.style.display = 'block';

    world.exitRing.rotation.z += dt * 0.4;

    for (const item of world.animated) {
      if (item.type === 'float') {
        item.obj.position.y =
          item.baseY +
          Math.sin(time * 1.3 + item.phase) * 0.2;

        item.obj.rotation.y += dt * 0.3;
      } else if (item.type === 'altar') {
        item.obj.rotation.z += dt * 0.25;
      }
    }

    // --------------------------------------------------------
    // 마법 학교
    // --------------------------------------------------------

    if (world.id === 'wizard') {
      updateRunes(world, time, dt);

      const rune = nearestRune();

      if (rune) {
        prompt.textContent =
          `마법 수정 ${progress.runes}/3 · E: 활성화 · R: 영화관`;
      } else if (progress.levitationUnlocked) {
        prompt.textContent =
          '부유 마법 획득 완료! · R: 영화관';
      } else {
        prompt.textContent =
          `마법 수정 ${progress.runes}/3 · 수정에 가까이 가세요 · R: 영화관`;
      }
    }

    // --------------------------------------------------------
    // 영혼의 목욕탕
    // --------------------------------------------------------

    else if (world.id === 'spirit') {
      updateSpirit(world, time, dt);

      const lantern = nearestLantern();

      if (lantern) {
        prompt.textContent =
          `등불 ${progress.lanterns}/4 · E: 등불 켜기 · N: 밤/황혼 · R: 영화관`;
      } else if (progress.spiritCompleted) {
        prompt.textContent =
          '등불 미션 완료! · N: 밤/황혼 · R: 영화관';
      } else {
        prompt.textContent =
          `등불 ${progress.lanterns}/4 · 등불을 찾아보세요 · N: 밤/황혼 · R: 영화관`;
      }
    }

    // --------------------------------------------------------
    // 감정의 세계
    // --------------------------------------------------------

    else if (world.id === 'emotion') {
      updateEmotion(world, time, dt);

      const memory = nearestMemory();

      if (memory) {
        prompt.textContent = memory.locked
          ? '호기심은 아직 잠겨 있어요. 다른 감정 4개를 먼저 경험하세요.'
          : `${memory.label} · E: 감정 활성화 · ${progress.emotionsVisited}/5 · R: 영화관`;
      } else if (progress.emotionCompleted) {
        prompt.textContent =
          '감정의 조화 완료! 감정을 다시 선택해 색과 파동을 비교하세요. · R: 영화관';
      } else {
        prompt.textContent =
          `기억 구슬에 다가가세요 · ${progress.emotionsVisited}/5 · R: 영화관`;
      }
    }

    // --------------------------------------------------------
    // 음식 날씨 마을
    // --------------------------------------------------------

    else if (world.id === 'food') {
      updateFood(world, time, dt);

      const food = nearestFood();

      if (food) {
        prompt.textContent = progress.levitationUnlocked
          ? 'E: 부유 마법 사용 · R: 영화관'
          : '마법 학교에서 부유 마법을 획득하세요. · R: 영화관';
      } else {
        prompt.textContent =
          '떨어지는 음식을 관찰하세요. · R: 영화관';
      }
    }

    // --------------------------------------------------------
    // 동물 도시
    // --------------------------------------------------------

    else {
      prompt.textContent =
        `${world.label} · 자유 탐험 · R: 영화관`;
    }

    // 출구 링 가까이에 있을 때
    if (distanceTo(-9, 4) < 2.6) {
      prompt.textContent =
        '영화관 로비로 돌아가기 · E 또는 R';
    }
  }

  // ============================================================
  // 19. main.js에 제공하는 기능
  // ============================================================

  return {
    get inWorld() {
      return activeWorld !== null;
    },

    get progress() {
      return { ...progress };
    },

    interact,
    returnToCinema,
    update
  };
}
