
import * as THREE from 'three';

// ============================================================
// MOVIE WORLDS - ZOOTOPIA CITY
//
// 수정 사항
// 1. 이동 벡터 기반으로 동물 시선 수정
// 2. 접을 수 있는 미션 UI
// 3. 밝고 다채로운 동물 대도시
// 4. 주요 영화 캐릭터 스타일 NPC와 대화
// 5. 경찰서, 중앙역, 시청, 소형 동물 마을,
//    툰드라타운, 사하라 스퀘어, 열대우림
// 6. 모노레일, 거리, 가로등, 상점, 나무
// 7. 기존 크기 변신 및 배송 미션 유지
//
// E: NPC 대화 / 배송
// Q: 여우 -> 토끼 -> 곰 변신
//
// 중요: 모델의 얼굴은 로컬 +Z 방향을 향한다.
// 실제 이동 방향 (dx, dz)으로 회전값을 계산한다.
// ============================================================

const FORMS = [
    {
        id: 'fox',
        label: '여우',
        scale: 1,
        cameraHeight: 1.45,
        fur: '#d98a4e',
        belly: '#fff0d8',
        outfit: '#81a878'
    },
    {
        id: 'rabbit',
        label: '토끼',
        scale: 0.72,
        cameraHeight: 1.08,
        fur: '#a9a5bb',
        belly: '#f4eaf0',
        outfit: '#477fa8'
    },
    {
        id: 'bear',
        label: '곰',
        scale: 1.38,
        cameraHeight: 2.05,
        fur: '#997052',
        belly: '#dfbd9b',
        outfit: '#c18d64'
    }
];

const GATE_Z = -4.8;
const STATION_Z = -9.8;

const DISTRICTS = [
    {
        id: 'rabbit',
        name: 'LITTLE RODENTIA',
        korean: '소형 동물 구역',
        delivery: '작은 편지',
        x: -9,
        height: 2.3,
        color: '#a9dfbd'
    },
    {
        id: 'fox',
        name: 'SAVANNA CENTRAL',
        korean: '도심 중앙 구역',
        delivery: '일반 소포',
        x: 0,
        height: 3.05,
        color: '#f5ce8b'
    },
    {
        id: 'bear',
        name: 'TUNDRA EXPRESS',
        korean: '대형 동물 구역',
        delivery: '큰 택배',
        x: 9,
        height: 4.25,
        color: '#a9d9ef'
    }
];

// 대표 인물들을 간략한 3D 모델로 표현한다.
const NPC_DATA = [
    {
        name: '주디 홉스',
        species: 'rabbit',
        x: -5.8, z: 4.5,
        scale: 0.82,
        fur: '#aaa8bc',
        belly: '#f5ebf0',
        outfit: '#487eaa',
        lines: [
            '안녕! 나는 주디 홉스야. 모든 동물이 자신의 장점을 살릴 수 있는 도시지!',
            '동물의 크기를 바꾸려면 Q키를 눌러 봐. 크기에 맞는 구역을 찾아가!'
        ]
    },
    {
        name: '닉 와일드',
        species: 'fox',
        x: 5.7, z: 4.5,
        scale: 1.05,
        fur: '#db8a4a',
        belly: '#fff1d6',
        outfit: '#77a071',
        lines: [
            '이 도시에서는 작다고 얕보면 안 돼. 어디든 들어갈 수 있으니까.',
            '여우로 변신하면 가운데 통로를 이용할 수 있어.'
        ]
    },
    {
        name: '보고 서장',
        species: 'buffalo',
        x: -15.8, z: -10.5,
        scale: 1.42,
        fur: '#55596b',
        belly: '#727888',
        outfit: '#314b73',
        lines: [
            '여기는 ZPD 경찰서다. 모두 안전 수칙을 지키도록!',
            '구역마다 크기가 다르니 통행 전에 확인해.'
        ]
    },
    {
        name: '클로하우저',
        species: 'cheetah',
        x: -12.2, z: -10.4,
        scale: 1.2,
        fur: '#e8bd75',
        belly: '#ffdfad',
        outfit: '#527da7',
        lines: [
            '와! 어서 와! 경찰서에 온 걸 환영해!',
            '배송 미션을 끝내면 정말 멋진 시민이 될 거야!'
        ]
    },
    {
        name: '플래시',
        species: 'sloth',
        x: 14.3, z: 4.4,
        scale: 1.05,
        fur: '#8e8d7b',
        belly: '#d8cbbc',
        outfit: '#8cac98',
        lines: [
            '안... 녕... 하... 세... 요...',
            '급할... 수록... 천천히...'
        ]
    },
    {
        name: '가젤',
        species: 'gazelle',
        x: 9.6, z: 8.7,
        scale: 1.05,
        fur: '#dcb88e',
        belly: '#fff1d7',
        outfit: '#c96c9e',
        lines: [
            '이 도시는 정말 다양한 동물들이 모여 있는 곳이야!',
            '사바나 센트럴 광장에서 도시의 풍경을 즐겨 봐.'
        ]
    },
    {
        name: '피닉',
        species: 'fox',
        x: -6.4, z: 0.7,
        scale: 0.58,
        fur: '#c89b67',
        belly: '#fff1d7',
        outfit: '#a97a52',
        lines: [
            '난 피닉이야. 작다고 어린애로 보지 마.',
            '소형 동물 구역에는 아주 작은 건물들이 있어.'
        ]
    },
    {
        name: '미스터 빅',
        species: 'mouse',
        x: -19.1, z: -2.4,
        scale: 0.45,
        fur: '#a0a2a6',
        belly: '#e7e4e2',
        outfit: '#33313c',
        lines: [
            '여기는 작은 동물들도 자기만의 세계를 가진 곳이지.',
            '크기에 따라 달라지는 도시의 구조를 잘 살펴봐.'
        ]
    },
    {
        name: '프루프루',
        species: 'mouse',
        x: -18.6, z: 0.7,
        scale: 0.43,
        fur: '#e7e4e1',
        belly: '#fff8f2',
        outfit: '#e9a9c7',
        lines: [
            '리틀 로덴시아에 온 걸 환영해!',
            '작고 예쁜 가게들이 잔뜩 있지!'
        ]
    },
    {
        name: '벨웨더',
        species: 'sheep',
        x: 2.8, z: 1.4,
        scale: 0.9,
        fur: '#ede9df',
        belly: '#fffaf0',
        outfit: '#8ba6c7',
        lines: [
            '시청은 도시 중심부에 있어.',
            '서로 다른 크기의 주민들이 공존하는 게 이 도시의 특징이야.'
        ]
    },
    {
        name: '라이언하트 시장',
        species: 'lion',
        x: -3.8, z: 9.2,
        scale: 1.28,
        fur: '#e3b371',
        belly: '#f8dab2',
        outfit: '#6e8298',
        lines: [
            '환영하네! 이곳은 모든 동물이 함께 살아가는 도시라네.',
            '각 구역을 연결하는 중앙역과 모노레일도 둘러보게.'
        ]
    },
    {
        name: '게리',
        species: 'snake',
        x: 12, z: 1.0,
        scale: 1,
        fur: '#59bdd1',
        belly: '#a2ebea',
        outfit: '#59bdd1',
        lines: [
            '안녕! 나는 게리야. 나처럼 몸의 형태가 다른 동물도 있지.',
            '동물마다 움직이는 방식과 필요한 공간이 다르다는 게 재미있어!'
        ]
    }
];

// ============================================================
// 생성
// ============================================================

export function createAnimalCity({
    scene,
    player,
    portalTravel
}) {
    const world = scene.getObjectByName('World-animal');

    if (!world) {
        console.warn('World-animal을 찾지 못했습니다.');

        return {
            get cameraHeight() { return 1.4; },
            syncWorldState() { },
            cycleForm() { return false; },
            interact() { return false; },
            update() { }
        };
    }

    // 기존 portal-travel.js의 단순 건물은 숨기고
    // 새 도시 구조물로 대체한다.
    for (const child of world.children) {
        if (
            child.name.startsWith('City Building') ||
            child.name === 'Building Roof' ||
            child.name === 'Building Window'
        ) {
            child.visible = false;
        }
    }

    let active = false;
    let formIndex = 0;
    let completed = false;

    let heading = Math.PI;
    let walkCycle = 0;
    let noticeRemaining = 0;

    const gates = [];
    const npcs = [];
    const avatarModels = new Map();

    function mat(color, metalness = 0.03, roughness = 0.7) {
        return new THREE.MeshStandardMaterial({
            color,
            metalness,
            roughness
        });
    }

    const M = {
        road: mat('#7f9295'),
        pavement: mat('#eee1c9'),
        cream: mat('#f9f3e7'),
        dark: mat('#475b69'),
        teal: mat('#79bcb7'),
        gold: mat('#ebc17b'),
        coral: mat('#e4a18c'),
        blue: mat('#99c8df'),
        glass: new THREE.MeshStandardMaterial({
            color: '#b8e2ed',
            metalness: 0.18,
            roughness: 0.16,
            transparent: true,
            opacity: 0.78
        }),
        greenery: mat('#82b899'),
        trunk: mat('#917454'),
        steel: mat('#94a9b4', 0.55, 0.35),
        white: mat('#fffaf1'),
        snow: mat('#eaf6fc')
    };

    function makeBox(
        name, w, h, d, x, y, z,
        material, parent = world
    ) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            material
        );

        mesh.name = name;
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);

        return mesh;
    }

    function makeSphere(
        name, radius, x, y, z,
        material, parent = world
    ) {
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(radius, 16, 12),
            material
        );

        mesh.name = name;
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        parent.add(mesh);

        return mesh;
    }

    function makeCylinder(
        name, top, bottom, h, x, y, z,
        material, parent = world, segments = 16
    ) {
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(
                top, bottom, h, segments
            ),
            material
        );

        mesh.name = name;
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        parent.add(mesh);

        return mesh;
    }

    function makeCone(
        name, radius, height, x, y, z,
        material, parent = world
    ) {
        const mesh = new THREE.Mesh(
            new THREE.ConeGeometry(radius, height, 8),
            material
        );

        mesh.name = name;
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        parent.add(mesh);

        return mesh;
    }

    // ------------------------------------------------------------
    // 글씨 표지판 - 카메라를 바라보는 Sprite
    // ------------------------------------------------------------

    function label(
        text, x, y, z,
        width = 3.4,
        accent = '#f7dfa8'
    ) {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 180;

        const ctx = canvas.getContext('2d');

        ctx.fillStyle = 'rgba(48,66,77,0.94)';
        ctx.fillRect(7, 7, 754, 166);

        ctx.strokeStyle = accent;
        ctx.lineWidth = 7;
        ctx.strokeRect(12, 12, 744, 156);

        ctx.fillStyle = '#fffaf0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 60px "Malgun Gothic", Arial, sans-serif';
        ctx.fillText(text, 384, 92, 704);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;

        const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: tex,
                depthWrite: false,
                transparent: true
            })
        );

        sprite.position.set(x, y, z);
        sprite.scale.set(width, width * 0.235, 1);

        world.add(sprite);

        return sprite;
    }

    // ============================================================
    // 1. 주토피아 분위기의 거리
    // ============================================================

    makeBox(
        'Savanna Central Road',
        29, 0.06, 19,
        0, 0.052, -1.2,
        M.road
    );

    for (const x of [-17, 17]) {
        makeBox(
            'Wide Sidewalk',
            5.2, 0.08, 20,
            x, 0.065, -1.2,
            M.pavement
        );
    }

    // 세 배송 구역으로 이어지는 길
    for (const district of DISTRICTS) {
        makeBox(
            'District Walkway',
            3.85, 0.025, 13.1,
            district.x, 0.105, -3.2,
            M.pavement
        );

        for (const dx of [-1.91, 1.91]) {
            makeBox(
                'Walkway Border',
                0.065, 0.035, 12.9,
                district.x + dx, 0.133, -3.2,
                M.cream
            );
        }
    }

    // 횡단보도
    for (let i = 0; i < 8; i++) {
        makeBox(
            'Crosswalk Stripe',
            1, 0.018, 1.5,
            -5.3 + i * 1.5, 0.1, 3,
            M.cream
        );
    }

    // 중앙 광장
    makeCylinder(
        'Central Plaza',
        4.15, 4.15, 0.09,
        0, 0.08, 6.7,
        M.pavement, world, 48
    );

    // 광장 분수
    makeCylinder(
        'Fountain Base',
        1.15, 1.25, 0.32,
        0, 0.28, 11.3,
        M.steel, world, 32
    );

    makeCylinder(
        'Fountain Water',
        0.98, 0.98, 0.04,
        0, 0.47, 11.3,
        mat('#76c9dd', 0.1, 0.23)
    );

    const fountainJet = makeCylinder(
        'Fountain Jet',
        0.075, 0.13, 1.5,
        0, 1.24, 11.3,
        mat('#aeeaf4', 0.02, 0.22)
    );

    label(
        'SAVANNA CENTRAL',
        0, 6.9, 4.7,
        8.2,
        '#f4cd8b'
    );

    // ------------------------------------------------------------
    // 다채로운 스카이라인
    // InstancedMesh로 건물 창문 반복 배치
    // ------------------------------------------------------------

    function tower(x, z, w, h, d, wallColor, roofColor) {
        makeBox(
            'City Tower',
            w, h, d,
            x, h / 2, z,
            mat(wallColor, 0.07, 0.65)
        );

        makeBox(
            'Tower Roof',
            w + 0.3, 0.28, d + 0.3,
            x, h + 0.13, z,
            mat(roofColor, 0.2, 0.55)
        );

        const rows = Math.floor((h - 1) / 1.4);
        const columns = Math.max(2, Math.floor(w / 0.9));
        const count = rows * columns;

        const windows = new THREE.InstancedMesh(
            new THREE.BoxGeometry(0.42, 0.7, 0.04),
            mat('#f4e9ce', 0.06, 0.35),
            count
        );

        const temp = new THREE.Object3D();
        let index = 0;

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < columns; col++) {
                temp.position.set(
                    x - w * 0.5 + (col + 0.5) * (w / columns),
                    1.05 + row * 1.4,
                    z + d / 2 + 0.04
                );

                temp.updateMatrix();
                windows.setMatrixAt(index, temp.matrix);

                windows.setColorAt(
                    index,
                    new THREE.Color(
                        (row + col) % 4 === 0
                            ? '#a7dce5'
                            : '#fff0c6'
                    )
                );

                index++;
            }
        }

        windows.instanceMatrix.needsUpdate = true;
        if (windows.instanceColor) {
            windows.instanceColor.needsUpdate = true;
        }

        world.add(windows);
    }

    // 메인 거리 뒤쪽의 도시 스카이라인
    tower(-10, -18.5, 4.0, 12, 3.5, '#d1c1ae', '#bd9e92');
    tower(-5.3, -19, 3.2, 15, 3.6, '#b7d9dc', '#76aab9');
    tower(5.4, -19, 3.4, 16, 3.6, '#e0c5b8', '#b88c89');
    tower(10.2, -18.5, 4.2, 12, 3.5, '#bed5bd', '#89aa96');

    // ============================================================
    // 2. 주요 영화 장소
    // ============================================================

    // ------------------------------------------------------------
    // ZPD 경찰서
    // ------------------------------------------------------------

    makeBox(
        'ZPD Headquarters',
        9.3, 5.6, 4.5,
        -16.2, 2.8, -16.3,
        mat('#ddbd94')
    );

    for (const dx of [-3.6, -1.2, 1.2, 3.6]) {
        makeCylinder(
            'ZPD Columns',
            0.3, 0.38, 4.65,
            -16.2 + dx, 2.32, -13.75,
            mat('#f5d9ac')
        );
    }

    makeBox(
        'ZPD Roof',
        10.2, 0.65, 5.2,
        -16.2, 5.9, -16.3,
        mat('#7cb09f')
    );

    makeCylinder(
        'ZPD Dome',
        2.4, 2.8, 0.7,
        -16.2, 6.52, -16.3,
        mat('#91cac0'),
        world, 24
    );

    label(
        'ZPD POLICE DEPARTMENT',
        -16.2, 5.25, -13.3,
        6.9,
        '#f1d8aa'
    );

    // ------------------------------------------------------------
    // 중앙역
    // ------------------------------------------------------------

    makeBox(
        'Central Station',
        9.6, 5.0, 4.6,
        16, 2.5, -16.3,
        mat('#dfd3bf')
    );

    makeBox(
        'Station Roof',
        10.2, 0.5, 5.0,
        16, 5.2, -16.3,
        mat('#72b8bf')
    );

    for (const dx of [-3, -1, 1, 3]) {
        const arch = new THREE.Mesh(
            new THREE.TorusGeometry(
                0.85, 0.13, 10, 24, Math.PI
            ),
            mat('#f2e2cc')
        );

        arch.position.set(16 + dx, 3.1, -13.88);
        world.add(arch);

        makeBox(
            'Station Glass Entrance',
            1.5, 2.1, 0.1,
            16 + dx, 1.15, -13.85,
            M.glass
        );
    }

    label(
        'CENTRAL STATION',
        16, 5.85, -13.3,
        6.2,
        '#f6ddb4'
    );

    // ------------------------------------------------------------
    // 시청
    // ------------------------------------------------------------

    makeBox(
        'City Hall',
        7.4, 7.5, 3.1,
        0, 3.75, -20.3,
        mat('#e6d4ba')
    );

    for (const x of [-2.7, -0.9, 0.9, 2.7]) {
        makeCylinder(
            'City Hall Column',
            0.26, 0.3, 5.0,
            x, 2.5, -18.55,
            mat('#fff1d6')
        );
    }

    makeBox(
        'City Hall Pediment',
        8.1, 0.5, 3.4,
        0, 7.7, -20.3,
        mat('#c5a782')
    );

    label('CITY HALL', 0, 7.15, -18.4, 4.4);

    // ------------------------------------------------------------
    // 리틀 로덴시아
    // ------------------------------------------------------------

    makeBox(
        'Little Rodentia Ground',
        7.2, 0.07, 7.5,
        -18, 0.07, 3,
        mat('#f0d8c5')
    );

    for (let i = 0; i < 8; i++) {
        const x = -20.4 + (i % 4) * 1.5;
        const z = 1.1 + Math.floor(i / 4) * 2.1;
        const h = 1.0 + (i % 3) * 0.35;

        makeBox(
            'Rodentia Mini House',
            1.13, h, 1.1,
            x, h / 2, z,
            mat(
                ['#f5b6ae', '#f5d9a1', '#afd9d2', '#d0bee8'][i % 4]
            )
        );

        const roof = makeCone(
            'Mini Roof',
            0.8, 0.75,
            x, h + 0.35, z,
            mat('#be8d81')
        );

        roof.rotation.y = Math.PI / 4;

        makeBox(
            'Mini Door',
            0.27, 0.43, 0.04,
            x, 0.22, z + 0.57,
            M.dark
        );
    }

    label(
        'LITTLE RODENTIA',
        -18, 3.7, 3,
        5.3,
        '#f4c8b8'
    );

    // ------------------------------------------------------------
    // 툰드라타운
    // ------------------------------------------------------------

    makeBox(
        'Tundratown Plaza',
        7.1, 0.07, 7.5,
        18, 0.07, 3,
        M.snow
    );

    for (let i = 0; i < 5; i++) {
        const x = 15.4 + (i % 3) * 2.3;
        const z = 1.4 + Math.floor(i / 3) * 2.6;

        makeCylinder(
            'Snow Building',
            0.8, 1.0, 2.2,
            x, 1.1, z,
            mat('#c3e3ef')
        );

        makeCone(
            'Snow Roof',
            1.18, 1.3,
            x, 2.8, z,
            M.snow
        );
    }

    label(
        'TUNDRATOWN',
        18, 4.6, 3,
        4.4,
        '#c6f0ff'
    );

    // ------------------------------------------------------------
    // 사하라 스퀘어
    // ------------------------------------------------------------

    makeBox(
        'Sahara Square Platform',
        5.1, 0.08, 5.5,
        -19, 0.08, -7,
        mat('#e8bd86')
    );

    for (const x of [-20.5, -18, -16.5]) {
        makeCylinder(
            'Desert Palm Trunk',
            0.13, 0.19, 2.6,
            x, 1.4, -7,
            mat('#a47c54')
        );

        for (let j = 0; j < 5; j++) {
            const a = j * Math.PI * 2 / 5;

            const leaf = makeSphere(
                'Palm Leaf',
                0.68,
                x + Math.cos(a) * 0.57,
                2.95,
                -7 + Math.sin(a) * 0.57,
                mat('#76ad83')
            );

            leaf.scale.set(1.2, 0.24, 0.5);
            leaf.rotation.y = a;
        }
    }

    label(
        'SAHARA SQUARE',
        -19, 4.6, -7,
        4.7,
        '#f3c08b'
    );

    // ------------------------------------------------------------
    // 열대우림 구역
    // ------------------------------------------------------------

    makeBox(
        'Rainforest Plaza',
        5.4, 0.07, 6.2,
        19, 0.08, -7,
        mat('#8ec4a2')
    );

    for (const [x, z] of [
        [17, -9], [20, -8], [18.4, -5.7], [21, -5]
    ]) {
        makeCylinder(
            'Rainforest Tree',
            0.28, 0.34, 3.5,
            x, 1.75, z,
            M.trunk
        );

        for (const offset of [-0.8, 0, 0.8]) {
            makeSphere(
                'Rainforest Canopy',
                1.15,
                x + offset, 4.0, z,
                M.greenery
            );
        }
    }

    label(
        'RAINFOREST DISTRICT',
        19, 5.4, -7,
        5.4,
        '#a4e6b6'
    );

    // ============================================================
    // 3. 가로등과 모노레일
    // ============================================================

    for (const x of [-14.5, 14.5]) {
        for (const z of [-6, 1, 7]) {
            makeCylinder(
                'Street Lamp Post',
                0.095, 0.12, 4.2,
                x, 2.1, z,
                M.steel
            );

            makeBox(
                'Street Lamp Arm',
                0.7, 0.1, 0.13,
                x + (x < 0 ? 0.3 : -0.3),
                4.13, z,
                M.steel
            );

            const bulbX = x + (x < 0 ? 0.6 : -0.6);

            makeSphere(
                'Street Lamp',
                0.2,
                bulbX, 4.05, z,
                new THREE.MeshBasicMaterial({
                    color: '#fff0cb'
                })
            );
        }
    }

    // 도시 위를 지나는 모노레일
    makeBox(
        'Monorail Track',
        29, 0.25, 0.75,
        0, 9.1, -11.6,
        M.steel
    );

    for (const x of [-12, -6, 0, 6, 12]) {
        makeBox(
            'Monorail Support',
            0.4, 8.6, 0.45,
            x, 4.35, -11.6,
            M.steel
        );
    }

    const train = new THREE.Group();
    train.name = 'Moving Monorail';
    train.position.set(0, 9.75, -11.6);
    world.add(train);

    makeBox(
        'Train Body',
        4.5, 1.05, 1.15,
        0, 0, 0,
        M.cream,
        train
    );

    makeBox(
        'Train Blue Stripe',
        4.4, 0.2, 1.17,
        0, -0.16, 0,
        M.teal,
        train
    );

    for (const x of [-1.5, -0.55, 0.4, 1.35]) {
        makeBox(
            'Train Window',
            0.65, 0.47, 0.04,
            x, 0.16, 0.61,
            M.glass,
            train
        );
    }

    // ============================================================
    // 4. 크기별 통로와 배송 미션
    // ============================================================

    for (const district of DISTRICTS) {
        const gateMat = mat(district.color, 0.16, 0.46);

        for (const dx of [-1.95, 1.95]) {
            makeBox(
                `${district.id} Gate Column`,
                0.28, district.height, 0.5,
                district.x + dx,
                district.height / 2,
                GATE_Z,
                gateMat
            );
        }

        makeBox(
            'Gate Roof',
            4.3, 0.28, 0.58,
            district.x,
            district.height + 0.12,
            GATE_Z,
            M.dark
        );

        const indicatorMat = new THREE.MeshStandardMaterial({
            color: district.color,
            emissive: district.color,
            emissiveIntensity: 0.45
        });

        const indicator = makeBox(
            'Gate Indicator',
            3.8, 0.065, 0.07,
            district.x,
            district.height + 0.14,
            GATE_Z + 0.33,
            indicatorMat
        );

        label(
            district.korean,
            district.x,
            district.height + 0.85,
            GATE_Z,
            3.4,
            district.color
        );

        makeBox(
            'Delivery Station',
            1.6, 1.0, 1.1,
            district.x, 0.53, STATION_Z,
            M.dark
        );

        makeBox(
            'Delivery Counter',
            1.9, 0.14, 1.35,
            district.x, 1.1, STATION_Z,
            gateMat
        );

        // 상자와 리본을 같은 그룹에 묶어 함께 숨긴다.
        const parcel = new THREE.Group();
        parcel.position.set(district.x, 1.46, STATION_Z);
        world.add(parcel);

        makeBox(
            'Parcel',
            0.65, 0.56, 0.55,
            0, 0, 0,
            mat('#e9d5b4'),
            parcel
        );

        makeBox(
            'Parcel Ribbon',
            0.12, 0.58, 0.57,
            0, 0, 0,
            gateMat,
            parcel
        );

        const badge = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28),
            new THREE.MeshStandardMaterial({
                color: district.color,
                emissive: district.color,
                emissiveIntensity: 0.5
            })
        );

        badge.position.set(
            district.x, 2.25, STATION_Z
        );

        world.add(badge);

        label(
            district.delivery,
            district.x, 2.85, STATION_Z,
            2.7,
            district.color
        );

        gates.push({
            ...district,
            indicator,
            badge,
            parcel,
            passed: false,
            delivered: false
        });
    }

    // ============================================================
    // 5. 동물 캐릭터 공통 모델
    //
    // 모든 동물의 얼굴 = 로컬 +Z
    // 꼬리 = 로컬 -Z
    // ============================================================

    function createAnimalModel(species, options = {}) {
        const {
            fur = '#c6ae91',
            belly = '#f5e6d0',
            outfit = '#7190a5',
            scale = 1
        } = options;

        const group = new THREE.Group();

        const furMat = mat(fur);
        const bellyMat = mat(belly);
        const outfitMat = mat(outfit);
        const eyeWhite = mat('#fffdf9');
        const eyeBlack = mat('#25262c');
        const noseMat = mat('#5a444a');

        if (species === 'snake') {
            // 뱀은 몸통을 곡선 튜브로 표현
            const path = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.7, 0.22, -0.4),
                new THREE.Vector3(0.6, 0.24, -0.6),
                new THREE.Vector3(0.35, 0.5, 0),
                new THREE.Vector3(-0.2, 0.95, 0),
                new THREE.Vector3(0, 1.65, 0)
            ]);

            const body = new THREE.Mesh(
                new THREE.TubeGeometry(path, 36, 0.23, 12, false),
                furMat
            );

            group.add(body);

            makeSphere('Snake Head', 0.36,
                0, 1.88, 0.12, furMat, group);

            for (const s of [-1, 1]) {
                makeSphere('Snake Eye', 0.085,
                    s * 0.14, 1.99, 0.39,
                    eyeWhite, group);
                makeSphere('Snake Pupil', 0.042,
                    s * 0.14, 1.99, 0.46,
                    eyeBlack, group);
            }

            makeBox('Snake Tongue',
                0.055, 0.03, 0.28,
                0, 1.72, 0.55,
                mat('#e77a95'),
                group);

            group.scale.setScalar(scale);
            return group;
        }

        // 신발
        for (const s of [-1, 1]) {
            makeBox('Shoe',
                0.25, 0.16, 0.38,
                s * 0.22, 0.09, 0.12,
                eyeBlack, group);

            makeCylinder('Leg',
                0.14, 0.16, 0.55,
                s * 0.22, 0.34, 0,
                outfitMat, group);
        }

        // 몸통과 옷
        const body = makeSphere(
            'Body', 0.56,
            0, 0.98, 0,
            outfitMat, group
        );

        body.scale.set(0.95, 1.17, 0.8);

        // 가슴 털 / 셔츠
        const chest = makeSphere(
            'Chest', 0.3,
            0, 0.99, 0.4,
            bellyMat, group
        );

        chest.scale.set(1.0, 1.23, 0.45);

        // 팔
        for (const s of [-1, 1]) {
            const arm = makeCylinder(
                'Arm',
                0.13, 0.14, 0.72,
                s * 0.48, 1.0, 0.05,
                outfitMat, group
            );

            arm.rotation.z = s * 0.18;

            makeSphere(
                'Hand', 0.135,
                s * 0.52, 0.64, 0.1,
                furMat, group
            );
        }

        // 얼굴과 머리
        makeSphere(
            'Head', 0.47,
            0, 1.75, 0,
            furMat, group
        );

        const muzzle = makeSphere(
            'Muzzle', 0.24,
            0, 1.59, 0.405,
            bellyMat, group
        );

        muzzle.scale.set(1.15, 0.76, 0.77);

        makeSphere(
            'Nose', 0.065,
            0, 1.64, 0.575,
            noseMat, group
        );

        // 눈은 반드시 얼굴 앞(+Z)에 둔다.
        for (const s of [-1, 1]) {
            makeSphere(
                'Eye White', 0.078,
                s * 0.175, 1.79, 0.414,
                eyeWhite, group
            );

            makeSphere(
                'Pupil', 0.041,
                s * 0.175, 1.79, 0.48,
                eyeBlack, group
            );
        }

        // 종에 따른 귀와 꼬리
        if (species === 'rabbit') {
            for (const s of [-1, 1]) {
                const ear = new THREE.Mesh(
                    new THREE.CapsuleGeometry(0.115, 0.72, 5, 10),
                    furMat
                );

                ear.position.set(s * 0.25, 2.4, 0.02);
                ear.rotation.z = -s * 0.12;
                group.add(ear);

                const inner = new THREE.Mesh(
                    new THREE.CapsuleGeometry(0.058, 0.52, 5, 10),
                    mat('#e6a7b8')
                );

                inner.position.set(s * 0.25, 2.4, 0.13);
                inner.rotation.z = -s * 0.12;
                group.add(inner);
            }

            makeSphere('Rabbit Tail', 0.16,
                0, 0.85, -0.53, bellyMat, group);

        } else if (species === 'fox') {
            for (const s of [-1, 1]) {
                const ear = makeCone(
                    'Fox Ear', 0.24, 0.6,
                    s * 0.29, 2.19, 0.02,
                    furMat, group
                );

                ear.rotation.z = -s * 0.13;
            }

            const tail = makeSphere(
                'Fox Tail', 0.4,
                0, 0.82, -0.78,
                furMat, group
            );

            tail.scale.set(0.76, 0.88, 1.55);

            makeSphere(
                'Fox Tail Tip', 0.23,
                0, 0.75, -1.34,
                bellyMat, group
            );

        } else if (
            species === 'bear' ||
            species === 'mouse' ||
            species === 'cheetah' ||
            species === 'lion' ||
            species === 'sloth'
        ) {
            const earRadius = species === 'mouse' ? 0.28 : 0.19;

            for (const s of [-1, 1]) {
                makeSphere(
                    'Round Ear', earRadius,
                    s * 0.36, 2.07, 0.01,
                    furMat, group
                );
            }

            if (species === 'cheetah') {
                for (let i = 0; i < 16; i++) {
                    const angle = i * 2.4;

                    makeSphere(
                        'Cheetah Spot', 0.055,
                        Math.sin(angle) * 0.4,
                        1.61 + (i % 4) * 0.12,
                        Math.cos(angle) * 0.28,
                        eyeBlack, group
                    );
                }
            }

            if (species === 'lion') {
                const mane = makeSphere(
                    'Lion Mane', 0.62,
                    0, 1.82, -0.14,
                    mat('#a87649'), group
                );

                mane.scale.set(1.05, 1.1, 0.85);
            }

        } else if (
            species === 'buffalo' ||
            species === 'gazelle'
        ) {
            for (const s of [-1, 1]) {
                const horn = makeCone(
                    'Horn',
                    species === 'buffalo' ? 0.19 : 0.105,
                    species === 'buffalo' ? 0.7 : 1.1,
                    s * 0.34,
                    species === 'buffalo' ? 2.16 : 2.36,
                    0,
                    mat('#e8dfcc'),
                    group
                );

                horn.rotation.z = s * 0.15;
            }
        } else if (species === 'sheep') {
            for (const [x, y, z] of [
                [-0.35, 2.1, 0],
                [0, 2.2, -0.1],
                [0.35, 2.1, 0],
                [-0.2, 1.96, -0.3],
                [0.2, 1.96, -0.3]
            ]) {
                makeSphere(
                    'Sheep Wool',
                    0.25, x, y, z,
                    bellyMat, group
                );
            }
        }

        // 경찰 배지처럼 보이는 옷 장식
        const badge = makeSphere(
            'Uniform Badge', 0.095,
            0.21, 1.25, 0.4,
            mat('#f1c677', 0.45, 0.35),
            group
        );

        badge.scale.z = 0.32;

        group.scale.setScalar(scale);
        return group;
    }

    // ============================================================
    // 6. 플레이어 동물 모델
    // ============================================================

    const avatarRoot = new THREE.Group();
    avatarRoot.name = 'Animal Player Avatar';
    avatarRoot.visible = false;
    world.add(avatarRoot);

    for (const form of FORMS) {
        const model = createAnimalModel(
            form.id,
            form
        );

        model.visible = false;
        avatarRoot.add(model);
        avatarModels.set(form.id, model);
    }

    function currentForm() {
        return FORMS[formIndex];
    }

    function refreshAvatar() {
        for (const [id, model] of avatarModels) {
            model.visible = id === currentForm().id;
        }
    }

    // ============================================================
    // 7. 주요 NPC 배치
    // ============================================================

    for (const info of NPC_DATA) {
        const model = createAnimalModel(
            info.species,
            info
        );

        model.position.set(info.x, 0, info.z);

        // NPC는 기본적으로 방문객이 오는 +Z 방향을 바라본다.
        model.rotation.y = 0;

        world.add(model);

        npcs.push({
            ...info,
            model,
            talkIndex: 0,
            baseY: 0
        });
    }

    // 배경 시민도 추가
    const citizens = [
        ['rabbit', -13.4, 3.4, 0.64, '#c5b6cb', '#9db8dc'],
        ['fox', 11.8, 6.1, 0.91, '#ce955f', '#81b59a'],
        ['bear', -12, 0.5, 1.25, '#a98169', '#d7b6a7'],
        ['mouse', -19.2, 4.1, 0.35, '#bbb7b6', '#debacf'],
        ['gazelle', 18.3, 7.0, 1.1, '#dbbc9a', '#9abdd9'],
        ['sheep', -4.5, -1.5, 0.86, '#e8e4d9', '#b3c9ba']
    ];

    for (const [species, x, z, scale, fur, outfit] of citizens) {
        const model = createAnimalModel(species, {
            scale,
            fur,
            belly: '#f6e8d9',
            outfit
        });

        model.position.set(x, 0, z);
        world.add(model);
    }

    // ============================================================
    // 8. 접을 수 있는 미션 패널
    // ============================================================

    const panel = document.createElement('div');

    panel.style.cssText = `
    position:fixed;
    right:18px;
    top:18px;
    z-index:50;
    width:230px;
    background:rgba(43,65,77,0.94);
    border:1px solid rgba(246,232,197,0.65);
    border-radius:15px;
    color:#fff8eb;
    box-shadow:0 8px 26px rgba(0,0,0,0.18);
    font:13px/1.55 system-ui,sans-serif;
    overflow:hidden;
    display:none;
    pointer-events:auto;
  `;

    const panelHeader = document.createElement('button');
    panelHeader.type = 'button';

    panelHeader.style.cssText = `
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:10px;
    width:100%;
    border:0;
    background:transparent;
    color:#fff8eb;
    font:700 13px system-ui,sans-serif;
    text-align:left;
    padding:12px 14px;
    cursor:pointer;
  `;

    const panelBody = document.createElement('div');

    panelBody.style.cssText = `
    border-top:1px solid rgba(255,255,255,0.15);
    padding:12px 14px 15px;
    display:none;
  `;

    panel.append(panelHeader, panelBody);
    document.body.appendChild(panel);

    let expanded = false;

    function deliveryCount() {
        return gates.filter((g) => g.delivered).length;
    }

    function refreshPanel() {
        panelHeader.textContent =
            `동물 도시  ${deliveryCount()}/3   ${expanded ? '▲' : '▼'}`;

        panelHeader.setAttribute(
            'aria-expanded',
            String(expanded)
        );

        panelBody.style.display = expanded
            ? 'block'
            : 'none';

        panelBody.innerHTML = `
      <div style="margin-bottom:8px;color:#f5d39b;font-weight:700;">
        현재 모습: ${currentForm().label}
      </div>

      <div style="font-size:12px;opacity:.85;margin-bottom:10px;">
        Q 변신 · E 배송/대화
      </div>

      ${gates.map(g => `
        <div style="
          display:flex;
          justify-content:space-between;
          gap:8px;
          margin:5px 0;
        ">
          <span>${g.delivered ? '✓' : '○'} ${g.korean}</span>
          <span>${g.delivered ? '완료' : '진행 중'}</span>
        </div>
      `).join('')}

      <div style="
        margin-top:10px;
        padding-top:9px;
        border-top:1px solid rgba(255,255,255,.16);
        font-size:12px;
        opacity:.85;
      ">
        동물마다 알맞은 통로를 지나
        배송대에서 E키를 누르세요.
      </div>
    `;
    }

    panelHeader.addEventListener('click', () => {
        expanded = !expanded;
        refreshPanel();
    });

    // ------------------------------------------------------------
    // 작은 알림 및 상호작용 안내
    // ------------------------------------------------------------

    const toast = document.createElement('div');

    toast.style.cssText = `
    position:fixed;
    left:50%;
    top:26%;
    transform:translate(-50%,-50%);
    z-index:55;
    max-width:min(560px,calc(100vw - 34px));
    padding:13px 19px;
    border-radius:13px;
    background:rgba(40,59,74,0.95);
    border:1px solid #ecd9b6;
    color:#fff6e8;
    font:600 15px/1.55 system-ui,sans-serif;
    text-align:center;
    pointer-events:none;
    display:none;
  `;

    document.body.appendChild(toast);

    const hint = document.createElement('div');

    hint.style.cssText = `
    position:fixed;
    left:50%;
    bottom:90px;
    transform:translateX(-50%);
    z-index:40;
    padding:8px 14px;
    background:rgba(43,66,77,0.85);
    border-radius:10px;
    color:#fff5e9;
    font:600 13px system-ui,sans-serif;
    pointer-events:none;
    display:none;
  `;

    document.body.appendChild(hint);

    function notify(text, seconds = 2.8) {
        toast.textContent = text;
        toast.style.display = 'block';
        noticeRemaining = seconds;
    }

    // ============================================================
    // 9. NPC 대화
    // ============================================================

    function nearestNPC() {
        if (!active) return null;

        let result = null;
        let best = Infinity;

        for (const npc of npcs) {
            const d = Math.hypot(
                player.pos.x - npc.x,
                player.pos.z - npc.z
            );

            if (d < best) {
                best = d;
                result = npc;
            }
        }

        return best <= 2.2 ? result : null;
    }

    function talkToNPC(npc) {
        const line = npc.lines[
            npc.talkIndex % npc.lines.length
        ];

        npc.talkIndex++;

        notify(`${npc.name}: ${line}`, 4.2);

        return true;
    }

    // ============================================================
    // 10. 세계 상태 동기화
    // ============================================================

    function syncWorldState() {
        const shouldBeActive =
            world.visible &&
            !!portalTravel?.inWorld;

        if (active === shouldBeActive) return;

        active = shouldBeActive;

        avatarRoot.visible = active;
        player.obj.visible = !active;

        panel.style.display = active
            ? 'block'
            : 'none';

        hint.style.display = 'none';

        if (!active) {
            toast.style.display = 'none';
            noticeRemaining = 0;
            return;
        }

        heading = Math.PI;
        walkCycle = 0;

        avatarRoot.position.copy(player.pos);
        avatarRoot.rotation.y = heading;

        refreshAvatar();
        refreshPanel();

        notify(
            '동물 도시 도착! Q키로 변신하고 NPC에게 E키로 말을 걸어 보세요.',
            4
        );
    }

    // ============================================================
    // 11. Q키 변신
    // ============================================================

    function cycleForm() {
        if (!active) return false;

        formIndex = (formIndex + 1) % FORMS.length;

        refreshAvatar();
        refreshPanel();

        notify(
            `${currentForm().label} 모습으로 변신했어요!`,
            2.3
        );

        return true;
    }

    // ============================================================
    // 12. 게이트 통과 검사
    // ============================================================

    function checkGate(before) {
        const crossed =
            before.z > GATE_Z &&
            player.pos.z <= GATE_Z;

        if (!crossed) return;

        const gate = gates.find(
            g => Math.abs(player.pos.x - g.x) < 1.62
        );

        if (!gate) {
            player.pos.z = GATE_Z + 0.35;
            notify('표시된 통로를 통해 들어가세요.', 2);
            return;
        }

        if (currentForm().id !== gate.id) {
            player.pos.z = GATE_Z + 0.35;

            const needed = FORMS.find(
                f => f.id === gate.id
            );

            notify(
                `${gate.korean}은 ${needed.label} 모습으로 입장해야 해요.`,
                2.4
            );

            return;
        }

        if (!gate.passed) {
            gate.passed = true;

            notify(
                `${gate.korean} 통과 성공! 배송대로 가서 E를 누르세요.`,
                3
            );
        }
    }

    // ============================================================
    // 13. 배송 또는 NPC 대화
    // ============================================================

    function interact() {
        if (!active) return false;

        // 배송대 근처라면 배송을 우선한다.
        let nearestGate = null;
        let best = Infinity;

        for (const gate of gates) {
            const d = Math.hypot(
                player.pos.x - gate.x,
                player.pos.z - STATION_Z
            );

            if (d < best) {
                best = d;
                nearestGate = gate;
            }
        }

        if (nearestGate && best < 2.4) {
            if (nearestGate.delivered) {
                notify('이미 배송한 구역이에요.', 2);
                return true;
            }

            if (
                !nearestGate.passed ||
                currentForm().id !== nearestGate.id
            ) {
                notify(
                    '이 구역에 맞는 동물로 변신해 통로를 통과하세요.',
                    2.7
                );
                return true;
            }

            nearestGate.delivered = true;
            nearestGate.parcel.visible = false;

            nearestGate.badge.material.emissiveIntensity = 1.7;
            nearestGate.indicator.material.emissiveIntensity = 1.5;

            refreshPanel();

            if (deliveryCount() === 3 && !completed) {
                completed = true;

                notify(
                    '미션 완료! 동물 도시의 세 구역 배송을 마쳤어요!',
                    5
                );
            } else {
                notify(
                    `${nearestGate.delivery} 배송 성공! ${deliveryCount()}/3`,
                    3
                );
            }

            return true;
        }

        // 주변 NPC가 있으면 대화한다.
        const npc = nearestNPC();

        if (npc) {
            return talkToNPC(npc);
        }

        return false;
    }

    // ============================================================
    // 14. 이동 방향과 시선 수정
    //
    // 기존 버그:
    // player.obj.rotation.y에 Math.PI를 무조건 더하면
    // 캐릭터가 뒤를 보면서 걸을 수 있다.
    //
    // 수정:
    // 실제 좌표 이동 벡터를 이용한다.
    //
    // dx = 현재 x - 이전 x
    // dz = 현재 z - 이전 z
    // yaw = atan2(dx, dz)
    //
    // 동물 얼굴을 +Z로 모델링했으므로 이 수식이 맞는다.
    // ============================================================

    function updateFacing(dt, before) {
        const dx = player.pos.x - before.x;
        const dz = player.pos.z - before.z;

        const distance = Math.hypot(dx, dz);

        // 움직이고 있을 때만 시선 방향을 변경
        if (distance > 0.001) {
            const targetHeading = Math.atan2(dx, dz);

            // -PI~PI의 최단 회전각 계산
            const difference =
                THREE.MathUtils.euclideanModulo(
                    targetHeading - heading + Math.PI,
                    Math.PI * 2
                ) - Math.PI;

            // 갑자기 휙 돌지 않고 자연스럽게 회전
            const smoothing = 1 - Math.exp(-14 * dt);

            heading += difference * smoothing;

            walkCycle += dt * 10;
        }

        avatarRoot.rotation.y = heading;

        const form = currentForm();

        // 이동 애니메이션
        const moving = distance > 0.001;

        avatarRoot.position.copy(player.pos);

        avatarRoot.position.y += moving
            ? Math.abs(Math.sin(walkCycle)) * 0.065 * form.scale
            : 0;

        const model = avatarModels.get(form.id);

        if (model) {
            model.rotation.z = moving
                ? Math.sin(walkCycle) * 0.032
                : 0;
        }
    }

    // ============================================================
    // 15. 실시간 업데이트
    // ============================================================

    function update(dt, time, beforePosition) {
        syncWorldState();

        if (!active) return;

        const before = beforePosition
            ? beforePosition.clone()
            : player.pos.clone();

        // 먼저 게이트 충돌 검사
        checkGate(before);

        // 변경된 실제 위치로 방향 계산
        updateFacing(dt, before);

        // 모노레일 이동
        train.position.x = -12 + (time * 2.8) % 24;

        // 분수 움직임
        fountainJet.scale.y =
            0.82 + Math.sin(time * 2.5) * 0.12;

        // 배송 수정 애니메이션
        gates.forEach((gate, i) => {
            gate.badge.rotation.y += dt * 1.2;
            gate.badge.position.y =
                2.25 + Math.sin(time * 1.7 + i) * 0.12;
        });

        // NPC 대기 애니메이션
        npcs.forEach((npc, i) => {
            npc.model.position.y =
                npc.baseY + Math.sin(time * 1.3 + i) * 0.023;

            npc.model.rotation.y =
                Math.sin(time * 0.35 + i) * 0.05;
        });

        const npc = nearestNPC();

        const gate = gates.find(g =>
            Math.hypot(
                player.pos.x - g.x,
                player.pos.z - STATION_Z
            ) < 2.4
        );

        if (gate) {
            hint.textContent = `E · ${gate.korean} 배송`;
            hint.style.display = 'block';
        } else if (npc) {
            hint.textContent = `E · ${npc.name}와 대화`;
            hint.style.display = 'block';
        } else {
            hint.style.display = 'none';
        }

        if (noticeRemaining > 0) {
            noticeRemaining -= dt;

            if (noticeRemaining <= 0) {
                toast.style.display = 'none';
            }
        }
    }

    // ============================================================
    // main.js에 제공
    // ============================================================

    return {
        get cameraHeight() {
            return active
                ? currentForm().cameraHeight
                : 1.4;
        },

        get progress() {
            return {
                delivered: deliveryCount(),
                total: 3,
                completed
            };
        },

        syncWorldState,
        cycleForm,
        interact,
        update
    };
}
