
import * as THREE from 'three';

import {
    CINEMA_PORTALS
} from './cinema-lobby.js';

// --------------------------------------------------
// 영화 세계별 임시 시각 설정
// --------------------------------------------------

const LOOKS = {
    wizard: {
        sky: '#252d51',
        floor: '#64759a',
        accent: '#b1a0ed'
    },

    spirit: {
        sky: '#29203b',
        floor: '#82636f',
        accent: '#f3a47b'
    },

    emotion: {
        sky: '#302451',
        floor: '#8a75c0',
        accent: '#ffe28c'
    },

    animal: {
        sky: '#7db5c4',
        floor: '#b4c7a3',
        accent: '#6dbda2'
    },

    food: {
        sky: '#94c6ee',
        floor: '#c4d59a',
        accent: '#f8b565'
    }
};

// --------------------------------------------------
// 포털 이동 시스템 생성
// --------------------------------------------------

export function createPortalTravel({
    scene,
    player,
    dog,
    ballMesh,
    colliders,
    ground
}) {
    const lobby = scene.getObjectByName(
        'CinemaLobby'
    );

    if (!lobby) {
        throw new Error(
            'CinemaLobby 그룹을 찾지 못했습니다.'
        );
    }

    // 영화관의 기존 상태 보관
    const originalColliders = colliders.slice();

    const lobbyBackground = scene.background;
    const lobbyFog = scene.fog;

    const lobbyGroundColor =
        ground.material.color.clone();

    const dogWasVisible = dog.obj.visible;
    const ballWasVisible = ballMesh.visible;

    let activeWorld = null;

    // --------------------------------------------------
    // 포털 입장 안내
    // --------------------------------------------------

    const prompt = document.createElement('div');

    prompt.style.cssText = `
    position: fixed;
    bottom: 35px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 20;
    color: #fff7e9;
    background: rgba(35, 22, 50, 0.88);
    padding: 13px 22px;
    border: 1px solid #dfc39e;
    border-radius: 14px;
    font: 600 16px system-ui, sans-serif;
    text-align: center;
    pointer-events: none;
    display: none;
  `;

    document.body.appendChild(prompt);

    // --------------------------------------------------
    // 각 영화 세계의 임시 공간 생성
    // --------------------------------------------------

    function buildWorld(portal) {
        const look = LOOKS[portal.id];

        const group = new THREE.Group();

        group.name = `World-${portal.id}`;
        group.visible = false;

        scene.add(group);

        const worldColliders = [];

        // 기본 상자 모델
        function addBox(
            x,
            y,
            z,
            w,
            h,
            depth,
            color,
            solid = false
        ) {
            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(
                    w,
                    h,
                    depth
                ),
                new THREE.MeshStandardMaterial({
                    color,
                    roughness: 0.7
                })
            );

            mesh.position.set(x, y, z);

            mesh.castShadow = true;
            mesh.receiveShadow = true;

            group.add(mesh);

            if (solid) {
                worldColliders.push({
                    type: 'box',

                    lo: [
                        x - w / 2,
                        z - depth / 2
                    ],

                    hi: [
                        x + w / 2,
                        z + depth / 2
                    ],

                    height: y + h / 2
                });
            }

            return mesh;
        }

        // 구형 오브젝트
        function addSphere(
            x,
            y,
            z,
            radius,
            color
        ) {
            const mesh = new THREE.Mesh(
                new THREE.SphereGeometry(
                    radius,
                    16,
                    12
                ),
                new THREE.MeshStandardMaterial({
                    color,
                    roughness: 0.5
                })
            );

            mesh.position.set(x, y, z);
            mesh.castShadow = true;

            group.add(mesh);

            return mesh;
        }

        // 원뿔 지붕
        function addRoof(
            x,
            y,
            z,
            radius,
            color
        ) {
            const mesh = new THREE.Mesh(
                new THREE.ConeGeometry(
                    radius,
                    2.3,
                    8
                ),
                new THREE.MeshStandardMaterial({
                    color
                })
            );

            mesh.position.set(x, y, z);

            group.add(mesh);
        }

        // --------------------------------------------------
        // 공통 조명과 바닥
        // --------------------------------------------------

        group.add(
            new THREE.HemisphereLight(
                '#fff5e9',
                look.floor,
                1.7
            )
        );

        addBox(
            0, -0.12, -3,
            42, 0.2, 42,
            look.floor
        );

        addBox(
            0, 0.035, 0,
            3, 0.07, 22,
            look.accent
        );

        // 임시 세계 경계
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

        // --------------------------------------------------
        // 1. 마법 학교
        // --------------------------------------------------

        if (portal.id === 'wizard') {
            // 성의 중앙 건물
            addBox(
                0, 3, -14,
                7, 6, 4,
                '#8e94b6',
                true
            );

            // 양옆 첨탑
            for (const x of [-5, 5]) {
                addBox(
                    x, 4, -14,
                    2.8, 8, 3,
                    '#777eaa',
                    true
                );

                addRoof(
                    x,
                    9.1,
                    -14,
                    2.2,
                    '#4b426f'
                );
            }

            // 공중에 떠 있는 마법 불빛
            for (let i = 0; i < 8; i++) {
                addSphere(
                    -6 + i * 1.7,
                    4.8 + Math.sin(i) * 0.5,
                    -7,
                    0.18,
                    '#ffe7ae'
                );
            }
        }

        // --------------------------------------------------
        // 2. 영혼의 목욕탕
        // --------------------------------------------------

        else if (portal.id === 'spirit') {
            // 목욕탕 중심 건물
            addBox(
                0, 3, -13,
                10, 6, 5,
                '#a94b5e',
                true
            );

            // 지붕
            addBox(
                0, 6.4, -13,
                11.5, 0.6, 6,
                '#654155'
            );

            // 위층
            addBox(
                0, 7.7, -13,
                7.5, 2, 4,
                '#d18c72',
                true
            );

            addBox(
                0, 8.9, -13,
                9, 0.6, 5,
                '#67415b'
            );

            // 등불
            for (const x of [-7, -5, 5, 7]) {
                addSphere(
                    x,
                    3.8,
                    -6,
                    0.65,
                    '#ffb17c'
                );
            }
        }

        // --------------------------------------------------
        // 3. 감정의 세계
        // --------------------------------------------------

        else if (portal.id === 'emotion') {
            // 감정 제어 본부
            addBox(
                0, 1.2, -10,
                8, 2.2, 3,
                '#d5c6f9',
                true
            );

            // 기억 구슬
            const memoryColors = [
                '#ffd35e',
                '#73d0f2',
                '#f09ec0',
                '#a3deaa',
                '#b69af2'
            ];

            for (let i = 0; i < 13; i++) {
                const angle =
                    i * Math.PI * 2 / 13;

                addSphere(
                    Math.sin(angle) * 8,
                    2.2 + i % 3,
                    -12 + Math.cos(angle) * 5,
                    0.65,
                    memoryColors[i % 5]
                );
            }
        }

        // --------------------------------------------------
        // 4. 동물 도시
        // --------------------------------------------------

        else if (portal.id === 'animal') {
            const buildingColors = [
                '#e4b0aa',
                '#efdbac',
                '#94c6bb'
            ];

            for (let i = 0; i < 7; i++) {
                const x = (i - 3) * 4.8;

                const h =
                    3.5 + i % 3 * 2.1;

                // 도시 건물
                addBox(
                    x,
                    h / 2,
                    -14,
                    3.3,
                    h,
                    4,
                    buildingColors[i % 3],
                    true
                );

                // 건물 지붕
                addBox(
                    x,
                    h + 0.3,
                    -14,
                    3.7,
                    0.6,
                    4.4,
                    '#f0eee3'
                );
            }
        }

        // --------------------------------------------------
        // 5. 음식 날씨 마을
        // --------------------------------------------------

        else if (portal.id === 'food') {
            // 구름
            for (const x of [-9, -3, 4, 10]) {
                addSphere(
                    x, 8, -13,
                    2.1,
                    '#ffffff'
                );

                addSphere(
                    x + 1.8,
                    8.1,
                    -13.2,
                    1.6,
                    '#ffffff'
                );
            }

            // 음식 오브젝트: 도넛
            for (let i = 0; i < 7; i++) {
                const donut = new THREE.Mesh(
                    new THREE.TorusGeometry(
                        0.6,
                        0.23,
                        12,
                        24
                    ),
                    new THREE.MeshStandardMaterial({
                        color:
                            i % 2
                                ? '#f6b4cd'
                                : '#ca8b59'
                    })
                );

                donut.position.set(
                    -8 + i * 2.5,
                    3 + i % 3,
                    -9 - i % 2 * 2
                );

                donut.rotation.x = Math.PI / 2;

                group.add(donut);
            }
        }

        // --------------------------------------------------
        // 영화관 복귀를 상징하는 링
        // --------------------------------------------------

        const exitRing = new THREE.Mesh(
            new THREE.TorusGeometry(
                1.2,
                0.14,
                12,
                40
            ),
            new THREE.MeshStandardMaterial({
                color: '#ffe5ad',
                emissive: '#b27934',
                emissiveIntensity: 0.6
            })
        );

        exitRing.position.set(-9, 2, 4);

        group.add(exitRing);

        return {
            ...portal,
            ...look,
            group,
            colliders: worldColliders,
            exitRing
        };
    }

    // 모든 영화 세계를 처음에는 숨겨 둔다.
    const worlds = CINEMA_PORTALS.map(
        buildWorld
    );

    // --------------------------------------------------
    // 포털 입장
    // --------------------------------------------------

    function enter(world) {
        if (activeWorld) {
            return false;
        }

        lobby.visible = false;

        world.group.visible = true;

        activeWorld = world;

        // 기존 colliders 배열 자체를 유지하면서
        // 활성 세계의 충돌 데이터로 변경한다.
        colliders.splice(
            0,
            colliders.length,
            ...world.colliders
        );

        scene.background = new THREE.Color(
            world.sky
        );

        scene.fog = new THREE.FogExp2(
            world.sky,
            0.011
        );

        ground.material.color.set(
            world.floor
        );

        // 플레이어 시작 위치
        player.pos.set(0, 0, 8);

        player.obj.rotation.y = Math.PI;

        // 기존 강아지와 공 숨기기
        dog.obj.visible = false;
        ballMesh.visible = false;

        return true;
    }

    // --------------------------------------------------
    // 영화관 복귀
    // --------------------------------------------------

    function returnToCinema() {
        if (!activeWorld) {
            return false;
        }

        activeWorld.group.visible = false;

        activeWorld = null;

        lobby.visible = true;

        // 영화관 충돌 데이터 복구
        colliders.splice(
            0,
            colliders.length,
            ...originalColliders
        );

        scene.background = lobbyBackground;
        scene.fog = lobbyFog;

        ground.material.color.copy(
            lobbyGroundColor
        );

        // 영화관 시작 위치
        player.pos.set(0, 0, 6);

        player.obj.rotation.y = Math.PI;

        dog.obj.visible = dogWasVisible;
        ballMesh.visible = ballWasVisible;

        return true;
    }

    // --------------------------------------------------
    // 가장 가까운 포털 감지
    // --------------------------------------------------

    function nearestPortal() {
        let nearest = null;
        let nearestDistance = Infinity;

        for (const world of worlds) {
            const distance = Math.hypot(
                player.pos.x - world.x,
                player.pos.z - world.z
            );

            if (distance < nearestDistance) {
                nearest = world;
                nearestDistance = distance;
            }
        }

        return nearestDistance < 2.6
            ? nearest
            : null;
    }

    // --------------------------------------------------
    // E키 상호작용
    // --------------------------------------------------

    function interact() {
        // 영화 세계에 있다면 영화관 복귀
        if (activeWorld) {
            return returnToCinema();
        }

        // 영화관에 있다면 가까운 포털로 입장
        const near = nearestPortal();

        return near
            ? enter(near)
            : false;
    }

    // --------------------------------------------------
    // 안내창 및 복귀 링 애니메이션
    // --------------------------------------------------

    function update(time) {
        const near = activeWorld
            ? null
            : nearestPortal();

        prompt.style.display =
            activeWorld || near
                ? 'block'
                : 'none';

        if (activeWorld) {
            prompt.textContent =
                `${activeWorld.label} · 임시 3D 공간 | E 또는 R: 영화관 복귀`;

            activeWorld.exitRing.rotation.z =
                Math.sin(time) * 0.06;
        } else if (near) {
            prompt.textContent =
                `${near.label} | E: 포털 입장`;
        }
    }

    // --------------------------------------------------
    // 외부에서 사용할 기능
    // --------------------------------------------------

    return {
        get inWorld() {
            return activeWorld !== null;
        },

        interact,
        returnToCinema,
        update
    };
}
