
import * as THREE from 'three';

// 기존 맵과 동일한 출입구·충돌 시스템을 사용하는 추가 장소
function makePlace(ctx, theme) {
    const { s, area } = ctx;

    const w = area.width;
    const d = area.depth;

    const colors = {
        owlery: [
            '#78676b',
            '#c6b6a6',
            '#e4d3b6',
        ],
        nightMarket: [
            '#60434a',
            '#b17b68',
            '#e4b987',
        ],
        coreVault: [
            '#594c83',
            '#b598d4',
            '#dbd4fb',
        ],
        toadMarket: [
            '#a3c7a0',
            '#eecc9b',
            '#ffe3b6',
        ],
        bowserDungeon: [
            '#473640',
            '#7d5c63',
            '#d5966c',
        ],
        iceGarden: [
            '#659db5',
            '#a8e0ee',
            '#e8fcff',
        ],
        reindeerStable: [
            '#7a655a',
            '#c09c79',
            '#f0d0ab',
        ],
    };

    const [base, detail, light] = colors[theme];

    const border = (x, z) =>
        s.solid(x, z, 1.3, 1.3, 2.7);

    const plaque = text =>
        s.label(
            text,
            0,
            4.45,
            -d / 2 + .95,
            8.6,
            light
        );

    const lamp = (
        x,
        z,
        color = light
    ) => {
        s.column(base, x, 1.35, z, .09, 2.65);
        s.glow(color, x, 2.87, z, .16);
        border(x, z);
    };

    if (theme === 'owlery') {
        plaque('호그와트 부엉이 탑');

        s.column(
            '#797180',
            0, 3.0, -4.6,
            4.35, 6.0
        );

        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;

            const x = Math.cos(a) * 4.15;
            const z =
                -4.6 + Math.sin(a) * 4.15;

            s.column(
                detail,
                x, 2.0, z,
                .28, 3.98
            );

            s.ball(
                i % 2 ? '#bfa997' : '#e2d3c1',
                x, 4.1, z,
                .54, .56, .48
            );

            border(x, z);
        }

        for (const x of [-7.7, 7.7]) {
            s.box(
                detail,
                x, 1.2, 5.1,
                3.2, 2.2, 1.8
            );

            s.solid(x, 5.1, 3.2, 1.8, 2.2);
        }

        for (const x of [-4.3, 4.3]) {
            lamp(x, 8.0);
        }
    } else if (theme === 'nightMarket') {
        plaque('밤의 기차역 · 등불 시장');

        for (const x of [-8.3, 8.3]) {
            for (const z of [-5.9, 1.9, 8.0]) {
                s.box(
                    '#9f6e57',
                    x, .77, z,
                    4.0, 1.54, 2.4
                );

                s.roof(
                    iColor(x),
                    x, 2.32, z,
                    4.4, 1.38, 2.6
                );

                s.solid(x, z, 4, 2.4, 1.54);

                s.box(
                    '#e0b584',
                    x, 1.51, z,
                    3.5, .13, .55
                );

                s.glow(
                    '#ffbf79',
                    x, 2.75, z,
                    .26
                );
            }
        }

        for (const z of [-9, 0, 8]) {
            lamp(-3.4, z, '#ffca8e');
        }

        for (const z of [-9, 0, 8]) {
            lamp(3.4, z, '#ffca8e');
        }
    } else if (theme === 'coreVault') {
        plaque('핵심 기억 보관소');

        for (const sign of [-1, 1]) {
            for (let i = 0; i < 6; i++) {
                const x = sign * 7.5;
                const z = -8.5 + i * 3.25;

                s.box(
                    '#7869a5',
                    x, 2.25, z,
                    2.2, 4.2, 2.8
                );

                s.solid(x, z, 2.2, 2.8, 4.2);

                for (let j = 0; j < 3; j++) {
                    const color = [
                        '#f4d36c',
                        '#a6d6ef',
                        '#e7afd6',
                    ][j];

                    const orb = s.ball(
                        color,
                        x - sign * .8,
                        1.0 + j * 1.1,
                        z,
                        .34, .34, .34
                    );

                    orb.material = s.paint(
                        color,
                        true
                    );
                }
            }
        }

        const core = s.mesh(
            new THREE.IcosahedronGeometry(
                1.45,
                1
            ),
            s.paint('#c9a6ff', true),
            0, 3.25, -4.0,
            1, 1, 1
        );

        s.effects.push(t => {
            core.rotation.y = t * .32;

            core.position.y =
                3.25 +
                .14 * Math.sin(t * 1.1);
        });
    } else if (theme === 'toadMarket') {
        plaque('키노피오의 버섯 상점 거리');

        for (const x of [-8.8, 8.8]) {
            for (const z of [-6, 1, 8]) {
                s.ball(
                    '#f0ddbb',
                    x, 1.36, z,
                    1.65, 1.35, 1.55
                );

                s.ball(
                    z < 0
                        ? '#db6672'
                        : z > 5
                            ? '#6d98db'
                            : '#e6ae52',
                    x, 2.66, z,
                    2.22, .82, 2.02
                );

                s.box(
                    '#925f4d',
                    x, .75, z + 1.46,
                    .8, 1.4, .12
                );

                s.ball(
                    '#87c8eb',
                    x - 1.0, 1.45, z + 1.18,
                    .36, .36, .10
                );

                s.ball(
                    '#87c8eb',
                    x + 1.0, 1.45, z + 1.18,
                    .36, .36, .10
                );

                s.solid(
                    x, z,
                    3.3, 3.3, 2.9
                );
            }
        }

        for (const x of [-3.4, 3.4]) {
            lamp(x, -6.5, '#ffe49f');
        }
    } else if (theme === 'bowserDungeon') {
        plaque('쿠파 성 · 지하 감옥');

        for (const x of [-9, 9]) {
            for (const z of [-8, 0, 8]) {
                s.box(
                    '#433c46',
                    x, 2.55, z,
                    3.8, 5.2, 6.4
                );

                s.solid(
                    x, z,
                    3.8, 6.4, 5.2
                );

                for (let i = 0; i < 4; i++) {
                    s.column(
                        '#a88479',
                        x - Math.sign(x) * 2.05,
                        1.9,
                        z - 2.1 + i * 1.35,
                        .057,
                        3.2
                    );
                }

                s.glow(
                    '#ff8f4d',
                    x - Math.sign(x) * 2.45,
                    2.7,
                    z,
                    .23
                );
            }
        }

        s.box(
            '#a25145',
            0, .10, -1.3,
            3.4, .12, 17
        );

        for (const x of [-3.0, 3.0]) {
            lamp(x, -8, '#ff936b');
        }
    } else if (theme === 'iceGarden') {
        plaque('엘사의 눈꽃 정원');

        const blossoms = [];

        for (const x of [-9, -5, 5, 9]) {
            for (const z of [-7, -1, 6]) {
                s.column(
                    '#89c5d9',
                    x, 1.25, z,
                    .25, 2.5
                );

                const crystal = s.mesh(
                    new THREE.OctahedronGeometry(
                        .83,
                        1
                    ),
                    s.paint('#b5ebff', true),
                    x, 2.9, z,
                    1, 1.4, 1
                );

                blossoms.push(crystal);
                border(x, z);
            }
        }

        const halo = s.mesh(
            new THREE.TorusGeometry(
                2.8, .10, 8, 42
            ),
            s.paint('#e1fcff', true),
            0, 5, -3.0,
            1, 1, 1
        );

        halo.rotation.x = Math.PI / 2;

        s.effects.push(t => {
            halo.rotation.z = t * .22;

            blossoms.forEach((o, i) => {
                o.rotation.y = t * .20 + i;
            });
        });
    } else if (theme === 'reindeerStable') {
        plaque('스벤의 순록 마구간');

        for (const x of [-8.0, 8.0]) {
            for (const z of [-5, 3]) {
                s.box(
                    '#997353',
                    x, 1.1, z,
                    5.2, 2.2, 5.0
                );

                s.roof(
                    '#74535c',
                    x, 3.35, z,
                    6.1, 1.8, 5.6
                );

                s.solid(
                    x, z,
                    5.2, 5.0, 2.2
                );

                s.box(
                    '#e9d0a3',
                    x, 1.9, z + 2.53,
                    4.4, .12, .11
                );

                lamp(
                    x * .68,
                    z + 2.4,
                    '#ffdda6'
                );
            }
        }

        for (const x of [-3.5, 3.5]) {
            s.box(
                '#d6c49c',
                x, .18, -7.5,
                2.4, .35, 2.4
            );
        }
    }

    ctx.features.push({
        x: 0,
        z: -3.0,
        label: ctx.area.name,
        color: light,
    });
}

function iColor(value) {
    return value > 0
        ? '#a8616b'
        : '#587c8e';
}

// 기존 지도 검증 및 출입구 생성보다 먼저 장소 추가
export function additionalFilmPlaces(
    entry,
    area,
    end,
    link
) {
    const specs = {
        kingsCross: [
            [
                'owlery',
                '부엉이 탑',
                [26, 24],
                [1, 1],
                'forest',
                'forest',
                'W',
                'owlery',
            ],
        ],

        tunnel: [
            [
                'nightMarket',
                '등불 시장과 밤의 선로',
                [27, 26],
                [5, 3],
                'spiritNight',
                'station',
                'N',
                'nightMarket',
            ],
        ],

        headquarters: [
            [
                'coreVault',
                '핵심 기억 보관소',
                [23, 24],
                [4, 2],
                'inside',
                'longterm',
                'N',
                'coreVault',
            ],
        ],

        mushroom: [
            [
                'toadMarket',
                '키노피오 버섯 상점 거리',
                [27, 26],
                [0, 2],
                'marioMeadow',
                'peachTraining',
                'N',
                'toadMarket',
            ],
            [
                'bowserDungeon',
                '쿠파 성 지하 감옥',
                [25, 25],
                [4, 3],
                'marioVolcano',
                'bowserKeep',
                'N',
                'bowserDungeon',
            ],
        ],

        market: [
            [
                'iceGarden',
                '엘사의 눈꽃 정원',
                [26, 25],
                [6, 1],
                'ice',
                'iceHall',
                'E',
                'iceGarden',
            ],
            [
                'reindeerStable',
                '스벤의 순록 마구간',
                [25, 24],
                [4, 6],
                'snow',
                'forest',
                'E',
                'reindeerStable',
            ],
        ],
    };

    const rows = specs[entry] ?? [];

    return {
        areas: rows.map(
            ([id, name, size, map, theme]) =>
                area(
                    id,
                    name,
                    size,
                    map,
                    theme,
                    ctx => makePlace(ctx, id),
                    {
                        indoor: [
                            'coreVault',
                            'bowserDungeon',
                            'reindeerStable',
                        ].includes(id),

                        ceiling: 7.6,
                        spawn: [0, 6.7],
                    }
                )
        ),

        links: rows.map(
            ([, , , , , origin, side, id]) =>
                link(
                    // Bowser's dungeon is entered behind the throne. The old
                    // centre gate opened directly into the solid throne dais.
                    // The eastern aisle is clear and visually joins both halls.
                    end(origin, side, id === 'bowserDungeon' ? 6.8 : 0),
                    end(
                        id,
                        ({ N: 'S', S: 'N', E: 'W', W: 'E' })[side]
                    ),
                    {
                        width: 3.5,
                        style: 'gate',
                    }
                )
        ),
    };
}
