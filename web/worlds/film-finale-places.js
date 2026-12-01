
import * as THREE from 'three';

// 추가 장소는 기존 layout()·roomBoundary()가 만드는
// 출입구와 충돌체를 사용한다.
// 장식은 중앙 통로를 비워 플레이어가 출입할 수 있게 배치한다.
const ROOMS = {
    kingsCross: [
        ['astronomy', '호그와트 천문탑', 'forest', 'grounds', 'S', 'N', 'tower'],
        ['requirement', '필요의 방', 'school', 'library', 'N', 'S', 'library'],
        ['chamberSecrets', '비밀의 방', 'dungeon', 'relic', 'N', 'S', 'chamber'],
        ['hogsmeadeVillage', '호그스미드 상점 거리', 'lake', 'station', 'W', 'E', 'village'],
    ],
    tunnel: [
        ['waterTrainCabin', '바다 위 열차 객실', 'spiritInside', 'station', 'N', 'S', 'carriage'],
        ['zenibaKitchen', '제니바의 부엌', 'spiritInside', 'cottage', 'N', 'S', 'kitchen'],
        ['spiritRiver', '하쿠의 강변', 'spiritMarsh', 'yard', 'E', 'W', 'river'],
    ],
    headquarters: [
        ['beliefSystem', '믿음의 물줄기', 'mind', 'islands', 'E', 'W', 'belief'],
        ['brainstorm', '생각 폭풍 실험실', 'inside', 'imagination', 'W', 'E', 'storm'],
        ['senseOfSelf', '자아의 정원', 'mind', 'headquarters', 'N', 'S', 'garden'],
    ],
    mushroom: [
        ['bowserAirship', '쿠파의 비행선', 'marioVolcano', 'darklands', 'W', 'E', 'airship'],
        ['peachKitchen', '피치 성 왕실 주방', 'marioCastle', 'peachGallery', 'N', 'S', 'kitchen'],
        ['brooklyn', '브루클린 파이프 거리', 'marioMeadow', 'toadMarket', 'E', 'W', 'village'],
        ['powerupGarden', '슈퍼스타 파워업 정원', 'marioMeadow', 'peachTraining', 'W', 'E', 'garden'],
    ],
    market: [
        ['enchantedForest', '마법의 숲과 정령석', 'snow', 'forest', 'W', 'E', 'forest'],
        ['ahtohallan', '아토할란의 기억 동굴', 'ice', 'ravine', 'N', 'S', 'ice'],
        ['iceCavern', '얼음궁전 수정 동굴', 'ice', 'iceHall', 'W', 'E', 'ice'],
        ['coronationGallery', '아렌델 대관식 갤러리', 'royals', 'chapel', 'N', 'S', 'gallery'],
    ],
};

const COLORS = {
    tower: ['#6a667a', '#c6b7ab', '#f5dc9e'],
    library: ['#584760', '#b19a76', '#e6c18b'],
    chamber: ['#345761', '#84a198', '#b6e8d8'],
    village: ['#926d63', '#d7b69a', '#fff0c6'],
    carriage: ['#57627e', '#ab9178', '#ffdf9d'],
    kitchen: ['#a77a69', '#eac6a1', '#ffe3a8'],
    river: ['#4c7b8c', '#99c5be', '#d6faff'],
    belief: ['#8880c5', '#d0bbef', '#fff5b8'],
    storm: ['#6778c2', '#aabfeb', '#ffdfa7'],
    garden: ['#6d9b86', '#b0d7ba', '#ffe5a8'],
    airship: ['#4a3b46', '#b97360', '#ffae72'],
    forest: ['#527e7f', '#91bda9', '#a9f0e6'],
    ice: ['#5e9cbd', '#c8f1fc', '#edffff'],
    gallery: ['#a98da7', '#eed2c5', '#ffe8ac'],
};

function buildFilmPlace(ctx, kind) {
    const { s, area } = ctx;

    const [base, trim, light] = COLORS[kind];
    const width = area.width;
    const depth = area.depth;
    const center = -Math.min(5.5, depth * .21);

    s.label(
        area.name,
        0,
        area.indoor ? 5.7 : 4.5,
        -depth / 2 + 1.2,
        Math.min(width - 2, 10),
        light
    );

    // 중앙은 항상 폭 5m 이상의 이동 통로로 남긴다.
    const pillar = (x, z, height = 3.9) => {
        s.column(base, x, height / 2, z, .35, height);
        s.column(trim, x, height - .15, z, .47, .28);
        s.solid(x, z, .8, .8, height);
    };

    const orb = (x, y, z, radius = .45) => {
        const mesh = s.mesh(
            new THREE.IcosahedronGeometry(radius, 1),
            new THREE.MeshStandardMaterial({
                color: light,
                emissive: light,
                emissiveIntensity: .48,
                metalness: .15,
                roughness: .24,
            }),
            x, y, z
        );

        mesh.castShadow = false;

        s.effects.push(t => {
            mesh.rotation.y = t * .35;
            mesh.position.y =
                y + .12 * Math.sin(t * 1.6 + x);
        });

        return mesh;
    };

    const desk = (x, z, size = 2.4) => {
        s.box(
            base, x, .63, z,
            size, 1.26, 1.65
        );

        s.box(
            trim, x, 1.32, z,
            size + .18, .13, 1.79
        );

        s.solid(x, z, size, 1.65, 1.32);
    };

    for (const side of [-1, 1]) {
        for (const z of [-6.5, 4.8]) {
            pillar(
                side * (width * .36),
                z,
                area.indoor ? 5.1 : 3.7
            );

            s.glow(
                light,
                side * width * .36,
                area.indoor ? 4.8 : 3.4,
                z,
                .13
            );
        }
    }

    if (['tower', 'ice', 'chamber'].includes(kind)) {
        for (const side of [-1, 1]) {
            for (const z of [-8, 0, 8]) {
                const x = side * 8.1;

                s.cone(
                    base, x, 2.9, z,
                    .95, 5.4
                );

                s.glow(light, x, 4.9, z, .14);
            }
        }

        for (let i = 0; i < 6; i++) {
            orb(
                Math.sin(i * Math.PI / 3) * 2.1,
                2.9 + (i % 2) * .35,
                center + Math.cos(i * Math.PI / 3) * 2.1,
                .33
            );
        }

        orb(0, 3.7, center, 1.05);

    } else if (['library', 'gallery'].includes(kind)) {
        for (const side of [-1, 1]) {
            for (const z of [-8, -2, 4, 9]) {
                const x = side * 8.4;

                s.box(
                    base, x, 2.2, z,
                    2.6, 4.4, 2.1
                );

                s.solid(x, z, 2.6, 2.1, 4.4);

                for (let i = 0; i < 4; i++) {
                    s.box(
                        trim,
                        x - side * 1.36,
                        .9 + i * .82,
                        z,
                        .12, .13, 1.8
                    );
                }
            }
        }

        desk(-3.6, center);
        desk(3.6, center);
        orb(0, 3, center, .65);

    } else if (['village', 'kitchen'].includes(kind)) {
        for (const side of [-1, 1]) {
            for (const z of [-8, 0, 8]) {
                const x = side * 8.5;

                s.box(
                    base, x, 2.0, z,
                    3.9, 4, 4.5
                );

                s.roof(
                    trim, x, 4.7, z,
                    4.2, 1.5, 4.9
                );

                s.solid(x, z, 3.9, 4.5, 4);

                // 건물의 문과 두 개의 유리창
                // 중앙 통로는 막지 않는다.
                s.box(
                    '#71534e',
                    x, 1.13, z + 2.3,
                    .95, 2.18, .12
                );

                for (const dx of [-1.25, 1.25]) {
                    const pane = s.box(
                        light,
                        x + dx,
                        2.6,
                        z + 2.35,
                        .65, 1.0, .055
                    );

                    pane.material =
                        new THREE.MeshPhysicalMaterial({
                            color: light,
                            transparent: true,
                            opacity: .76,
                            metalness: .1,
                            roughness: .19,
                            depthWrite: false,
                        });

                    s.box(
                        trim,
                        x + dx,
                        2.6,
                        z + 2.40,
                        .05, 1.02, .05
                    );
                }
            }
        }

        if (kind === 'kitchen') {
            desk(-3.7, -4.3);
            desk(3.7, -4.3);
        }

    } else if (['carriage', 'airship'].includes(kind)) {
        for (const side of [-1, 1]) {
            for (const z of [-7, -1, 5, 10]) {
                const x = side * 6.8;

                desk(x, z, 2.2);

                s.box(
                    light,
                    x + side * 1.2,
                    2.55,
                    z,
                    .08, 1.48, 2.4
                );
            }
        }

        for (const side of [-1, 1]) {
            s.column(
                trim,
                side * 4.5,
                3.5,
                center,
                .23,
                7.0
            );
        }

        orb(0, 3.0, center, .8);

    } else if (kind === 'storm') {
        for (let i = 0; i < 9; i++) {
            const ring = s.mesh(
                new THREE.TorusGeometry(
                    2 + i * .075,
                    .04,
                    8,
                    38
                ),
                s.paint(light, true),
                0, 3.4, center
            );

            ring.rotation.set(
                i * .34,
                i * .48,
                i * .21
            );

            s.effects.push(t => {
                ring.rotation.y =
                    i * .48 + t * .35;
            });
        }

        orb(0, 3.2, center, .65);

    } else {
        // 강변·마법 숲·자아의 정원·파워업 정원
        for (const side of [-1, 1]) {
            for (const z of [-7, 0, 7]) {
                const x = side * 8.7;

                s.column(
                    base,
                    x, 1.45, z,
                    .42, 2.9
                );

                s.ball(
                    trim,
                    x, 3.0, z,
                    1.15, 1.3, 1.1
                ).castShadow = false;

                s.solid(x, z, .9, .9, 2.9);
            }
        }

        for (let i = 0; i < 7; i++) {
            orb(
                (i - 3) * 1.2,
                2.1 + (i % 2) * .45,
                center,
                .25
            );
        }
    }

    ctx.features.push({
        label: `${area.name} 중심 장면`,
        x: 0,
        z: center,
        color: light,
    });
}

export function finaleFilmPlaces(
    entry,
    area,
    end,
    link
) {
    const rows = ROOMS[entry] ?? [];

    return {
        areas: rows.map(
            ([
                id,
                name,
                theme,
                ,
                ,
                ,
                kind
            ]) =>
                area(
                    id,
                    name,
                    [30, 28],
                    [0, 0],
                    theme,
                    ctx => buildFilmPlace(ctx, kind),
                    {
                        spawn: [0, 7],

                        indoor: [
                            'library',
                            'chamber',
                            'carriage',
                            'kitchen',
                            'storm',
                            'airship',
                            'ice',
                            'gallery',
                        ].includes(kind),

                        ceiling: 8.2,
                    }
                )
        ),

        links: rows.map(
            ([
                id,
                ,
                ,
                from,
                fromSide,
                toSide
            ]) =>
                link(
                    end(from, fromSide),
                    end(id, toSide),
                    {
                        style: 'gate',
                        width: 3.4,
                    }
                )
        ),
    };
}
