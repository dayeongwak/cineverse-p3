
import * as THREE from 'three';

// 포털의 위치와 정보
// portal-travel.js에서도 동일한 정보를 사용한다.
export const CINEMA_PORTALS = [
    {
        id: 'wizard',
        label: '마법 학교',
        x: -17.2,
        z: -17.6,
        color: '#a89ce6'
    },
    {
        id: 'spirit',
        label: '영혼의 목욕탕',
        x: -8.6,
        z: -17.6,
        color: '#ef9c86'
    },
    {
        id: 'emotion',
        label: '감정의 세계',
        x: 0,
        z: -17.6,
        color: '#f1cb69'
    },
    {
        id: 'animal',
        label: '동물 도시',
        x: 8.6,
        z: -17.6,
        color: '#8fc6ad'
    },
    {
        id: 'food',
        label: '음식 날씨 마을',
        x: 17.2,
        z: -17.6,
        color: '#99c6ef'
    }
];

export function createCinemaLobby(
    scene,
    ground,
    sun,
    colliders
) {
    const lobby = new THREE.Group();

    lobby.name = 'CinemaLobby';
    scene.add(lobby);

    // --------------------------------------------------
    // 영화관 전체 분위기
    // --------------------------------------------------

    scene.background = new THREE.Color('#261c39');

    scene.fog = new THREE.FogExp2(
        '#261c39',
        0.008
    );

    ground.material.color.set('#38263f');

    sun.intensity = 0.9;

    const ambient = new THREE.AmbientLight(
        '#ffe5ef',
        1.5
    );

    lobby.add(ambient);

    // --------------------------------------------------
    // 기본 상자형 오브젝트 생성
    // --------------------------------------------------

    function addBox(
        name,
        w,
        h,
        d,
        x,
        y,
        z,
        color,
        metalness = 0
    ) {
        const geometry = new THREE.BoxGeometry(
            w,
            h,
            d
        );

        const material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.65,
            metalness
        });

        const mesh = new THREE.Mesh(
            geometry,
            material
        );

        mesh.name = name;

        mesh.position.set(x, y, z);

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        lobby.add(mesh);

        return mesh;
    }

    // --------------------------------------------------
    // 영화관 바닥과 벽
    // --------------------------------------------------

    addBox(
        'Cinema Floor',
        48, 0.2, 42,
        0, -0.11, -0.5,
        '#f2dfd4'
    );

    addBox(
        'Cinema Back Wall',
        48, 9, 0.6,
        0, 4.5, -20.5,
        '#45304f'
    );

    addBox(
        'Cinema Left Wall',
        0.6, 9, 41,
        -24, 4.5, -0.5,
        '#45304f'
    );

    addBox(
        'Cinema Right Wall',
        0.6, 9, 41,
        24, 4.5, -0.5,
        '#45304f'
    );

    // --------------------------------------------------
    // 중앙 카펫
    // --------------------------------------------------

    addBox(
        'Red Carpet',
        5, 0.04, 30,
        0, 0.02, -0.8,
        '#b54f76'
    );

    addBox(
        'Carpet Gold Left',
        0.12, 0.05, 30,
        -2.5, 0.05, -0.8,
        '#eec982'
    );

    addBox(
        'Carpet Gold Right',
        0.12, 0.05, 30,
        2.5, 0.05, -0.8,
        '#eec982'
    );

    // --------------------------------------------------
    // 천장 장식과 조명
    // --------------------------------------------------

    for (let x = -18; x <= 18; x += 6) {
        addBox(
            'Ceiling Trim',
            0.15, 0.2, 35,
            x, 8.2, -1,
            '#d9af73',
            0.5
        );

        const lamp = new THREE.Mesh(
            new THREE.SphereGeometry(
                0.35,
                16,
                12
            ),
            new THREE.MeshBasicMaterial({
                color: '#ffe6ae'
            })
        );

        lamp.position.set(x, 7.4, 0);

        lobby.add(lamp);
    }

    // --------------------------------------------------
    // 포털 이름표
    // --------------------------------------------------

    function addLabel(
        text,
        x,
        y,
        z,
        width = 4.8
    ) {
        const canvas = document.createElement('canvas');

        canvas.width = 640;
        canvas.height = 128;

        const ctx = canvas.getContext('2d');

        ctx.font =
            'bold 47px "Malgun Gothic", sans-serif';

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = '#fff3da';
        ctx.shadowColor = '#342037';
        ctx.shadowBlur = 8;

        ctx.fillText(
            text,
            320,
            64,
            600
        );

        const texture = new THREE.CanvasTexture(
            canvas
        );

        const material = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        const label = new THREE.Mesh(
            new THREE.PlaneGeometry(
                width,
                width * 0.2
            ),
            material
        );

        label.position.set(x, y, z);

        lobby.add(label);
    }

    // --------------------------------------------------
    // 다섯 개의 영화 포털
    // --------------------------------------------------

    const glowingMaterials = [];

    for (const portal of CINEMA_PORTALS) {
        const { x, z } = portal;

        // 발광하는 포털 표면
        const material = new THREE.MeshStandardMaterial({
            color: portal.color,
            emissive: portal.color,
            emissiveIntensity: 1.1,
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide
        });

        const door = new THREE.Mesh(
            new THREE.PlaneGeometry(3.7, 4.4),
            material
        );

        door.name = `Portal-${portal.id}`;

        door.position.set(x, 2.2, z);

        lobby.add(door);

        glowingMaterials.push(material);

        // 왼쪽 기둥
        addBox(
            'Portal Frame Left',
            0.25, 3.8, 0.35,
            x - 2, 1.9, z + 0.2,
            '#e8c68d',
            0.5
        );

        // 오른쪽 기둥
        addBox(
            'Portal Frame Right',
            0.25, 3.8, 0.35,
            x + 2, 1.9, z + 0.2,
            '#e8c68d',
            0.5
        );

        // 아치형 상단
        const arch = new THREE.Mesh(
            new THREE.TorusGeometry(
                2,
                0.15,
                10,
                48,
                Math.PI
            ),
            new THREE.MeshStandardMaterial({
                color: '#f4d49a',
                metalness: 0.6,
                roughness: 0.25
            })
        );

        arch.position.set(
            x,
            3.8,
            z + 0.2
        );

        lobby.add(arch);

        // 포털 이름표 배경
        addBox(
            'Portal Sign',
            5.2, 0.85, 0.25,
            x, 6.2, z,
            '#684b68'
        );

        addLabel(
            portal.label,
            x,
            6.2,
            z + 0.15
        );
    }

    // --------------------------------------------------
    // 영화관 충돌 경계
    // --------------------------------------------------

    colliders.push(
        // 뒤쪽 벽
        {
            type: 'box',
            lo: [-24.3, -20.8],
            hi: [24.3, -20.2],
            height: 9
        },

        // 왼쪽 벽
        {
            type: 'box',
            lo: [-24.3, -21],
            hi: [-23.7, 20],
            height: 9
        },

        // 오른쪽 벽
        {
            type: 'box',
            lo: [23.7, -21],
            hi: [24.3, 20],
            height: 9
        },

        // 앞쪽 이동 제한
        {
            type: 'box',
            lo: [-24.3, 19.5],
            hi: [24.3, 20.1],
            height: 9
        }
    );

    // --------------------------------------------------
    // 포털 발광 애니메이션
    // --------------------------------------------------

    return {
        update(time) {
            glowingMaterials.forEach(
                (material, index) => {
                    const wave = Math.sin(
                        time * 2 + index * 1.3
                    );

                    material.emissiveIntensity =
                        1.2 + wave * 0.3;

                    material.opacity =
                        0.78 + wave * 0.1;
                }
            );
        }
    };
}
