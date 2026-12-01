
import * as THREE from 'three';

// 모든 영화 세계에서 사용되는 추가 그래픽.
// 기존 충돌체, 포털, 저장 데이터, 미션은 변경하지 않는다.
const FAMILY = {
    london: 'wizard',
    alley: 'wizard',
    train: 'wizard',
    school: 'wizard',
    library: 'wizard',
    dungeon: 'wizard',
    forest: 'wizard',
    lake: 'wizard',

    spiritRoad: 'spirit',
    spiritNight: 'spirit',
    spiritInside: 'spirit',
    spiritBoiler: 'spirit',
    spiritMarsh: 'spirit',

    inside: 'emotion',
    mind: 'emotion',
    darkMind: 'emotion',

    marioMeadow: 'mario',
    marioCastle: 'mario',
    marioJungle: 'mario',
    marioSpace: 'mario',
    marioVolcano: 'mario',

    arendelle: 'frozen',
    royals: 'frozen',
    snow: 'frozen',
    ice: 'frozen',
    oaken: 'frozen',
};

const COLORS = {
    wizard: {
        wall: '#a4927b',
        metal: '#bca779',
        glass: '#93b8c9',
        accent: '#746c84',
    },

    spirit: {
        wall: '#8c554a',
        metal: '#e0b47b',
        glass: '#f9bc85',
        accent: '#b63f48',
    },

    emotion: {
        wall: '#8b8bc6',
        metal: '#e3d7fc',
        glass: '#b7e7f5',
        accent: '#c29bdc',
    },

    mario: {
        wall: '#d89fac',
        metal: '#f4dfab',
        glass: '#99d4f5',
        accent: '#e07891',
    },

    frozen: {
        wall: '#a4bfd2',
        metal: '#d7edf3',
        glass: '#b4ecff',
        accent: '#7fa5c8',
    },
};

const LEGACY_WINDOWS = new Set([
    'london',
    'alley',
    'train',
    'school',
    'library',
    'spiritInside',
    'royals',
    'oaken',
    'marioCastle',
]);

function insideFace(ctx, side, u, y) {
    const w = ctx.area.width / 2 - .205;
    const d = ctx.area.depth / 2 - .205;

    const node = new THREE.Group();

    node.name = `Interior architectural detail ${side}`;

    if (side === 'N') {
        node.position.set(u, y, -d);
    }

    if (side === 'S') {
        node.position.set(-u, y, d);
        node.rotation.y = Math.PI;
    }

    if (side === 'E') {
        node.position.set(w, y, u);
        node.rotation.y = -Math.PI / 2;
    }

    if (side === 'W') {
        node.position.set(-w, y, -u);
        node.rotation.y = Math.PI / 2;
    }

    ctx.s.group.add(node);

    return node;
}

// 기존 출입구 근처에 새 장식을 만들지 않는다.
function gateClear(
    area,
    side,
    offset,
    halfWidth = 1.3
) {
    return !(area.gates ?? []).some(
        gate =>
            gate.side === side &&
            gate.floor === 0 &&
            Math.abs(gate.offset - offset) <
            gate.width / 2 + halfWidth + .45
    );
}

function makeGlass(tint) {
    return new THREE.MeshPhysicalMaterial({
        color: tint,
        emissive: tint,
        emissiveIntensity: .09,
        metalness: .10,
        roughness: .17,
        clearcoat: .72,
        transparent: true,
        opacity: .84,
        side: THREE.DoubleSide,
        depthWrite: false,
    });
}

function windowPanel(
    ctx,
    parent,
    width,
    height,
    palette,
    kind,
    material
) {
    const { s } = ctx;

    const base = s.box(
        palette.wall,
        0, 0, 0,
        width + .28,
        height + .30,
        .135,
        parent
    );

    base.castShadow = false;

    const pane = s.mesh(
        new THREE.PlaneGeometry(width, height),
        material,
        0, 0, .105,
        1, 1, 1,
        parent
    );

    pane.castShadow = false;

    const mullion =
        kind === 'wizard'
            ? 3
            : kind === 'frozen'
                ? 2
                : 1;

    for (let i = 1; i < mullion + 1; i++) {
        const x =
            -width / 2 +
            i * width / (mullion + 1);

        s.box(
            palette.metal,
            x, 0, .15,
            .048, height, .054,
            parent
        ).castShadow = false;
    }

    const rows =
        kind === 'spirit'
            ? 3
            : 2;

    for (let i = 1; i <= rows; i++) {
        s.box(
            palette.metal,
            0,
            -height / 2 + i * height / (rows + 1),
            .15,
            width, .047, .053,
            parent
        ).castShadow = false;
    }

    // 창틀과 창턱을 생성한다.
    s.box(
        palette.metal,
        0, -height / 2 - .16, .22,
        width + .57, .13, .35,
        parent
    ).castShadow = false;

    if (
        kind === 'wizard' ||
        kind === 'frozen'
    ) {
        const pediment = s.box(
            palette.metal,
            0, height / 2 + .18, .035,
            width + .41, .14, .24,
            parent
        );

        pediment.castShadow = false;
    }

    if (kind === 'spirit') {
        for (
            const x of [
                -width / 2 - .09,
                width / 2 + .09,
            ]
        ) {
            s.box(
                palette.accent,
                x, .08, .16,
                .10, height + .43, .14,
                parent
            );
        }
    }
}

function wallDetails(ctx, family, palette, glass) {
    const { area, s, theme } = ctx;
    const roof = area.ceiling ?? 6.35;

    if (
        !area.indoor ||
        area.openRoof ||
        roof < 4.3
    ) {
        return;
    }

    // 기존 벽에 창틀과 석조·목조 장식을 추가한다.
    for (
        const side of ['N', 'S', 'E', 'W']
    ) {
        if (area.openSides?.includes(side)) {
            continue;
        }

        const span =
            side === 'N' || side === 'S'
                ? area.width
                : area.depth;

        const count =
            span > 26
                ? 3
                : 2;

        for (let i = 0; i < count; i++) {
            const u =
                (i - (count - 1) / 2) *
                (span * .65 / count);

            if (
                !gateClear(area, side, u, 1.32)
            ) {
                continue;
            }

            const mount = insideFace(
                ctx,
                side,
                u,
                Math.min(3.18, roof - 2.0)
            );

            // 기존 창문과 새 창문이 겹치지 않도록 구분.
            if (LEGACY_WINDOWS.has(area.theme)) {
                for (const sign of [-1, 1]) {
                    s.box(
                        palette.metal,
                        sign * .87,
                        -.05,
                        0,
                        .09, 2.28, .16,
                        mount
                    ).castShadow = false;
                }
            } else {
                windowPanel(
                    ctx,
                    mount,
                    1.15,
                    1.80,
                    palette,
                    family,
                    glass
                );
            }

            if (
                family === 'wizard' ||
                family === 'frozen'
            ) {
                s.box(
                    theme.trim,
                    0, 1.27, -.012,
                    1.68, .19, .30,
                    mount
                ).castShadow = false;

                s.mesh(
                    new THREE.ConeGeometry(.20, .38, 4),
                    s.paint(palette.metal),
                    0, 1.53, 0,
                    1, 1, 1,
                    mount
                ).castShadow = false;
            }

            if (family === 'mario') {
                s.ball(
                    '#f8d9a5',
                    0, 1.21, .11,
                    .23, .23, .12,
                    mount
                ).castShadow = false;
            }

            if (family === 'emotion') {
                s.glow(
                    palette.accent,
                    0, 1.25, .09,
                    .14,
                    mount
                ).castShadow = false;
            }
        }
    }

    // 천장 보와 몰딩으로 실내 공간감을 강화한다.
    if (
        roof > 6 &&
        area.width >= 13 &&
        area.depth >= 13
    ) {
        const y = roof - .34;

        const positions = [
            -.29,
            .29,
        ].map(
            fraction => [
                0,
                y,
                area.depth * fraction,
            ]
        );

        const beams = s.repeatBoxes(
            family === 'spirit'
                ? '#854d49'
                : palette.metal,
            [
                area.width * .89,
                .22,
                .24,
            ],
            positions
        );

        beams.castShadow = false;

        for (
            const z of [
                -area.depth * .29,
                area.depth * .29,
            ]
        ) {
            s.box(
                palette.wall,
                0, y - .19, z,
                area.width * .28,
                .055,
                .27
            ).castShadow = false;
        }
    }
}

// 플레이어가 들어갈 수 없는 외곽에 배경 건물 생성.
function house(
    ctx,
    palette,
    family,
    sign,
    z,
    index,
    glass
) {
    const { area, s } = ctx;
    const span = area.width / 2;

    if (span < 10) {
        return;
    }

    const side =
        sign > 0
            ? 'E'
            : 'W';

    if (
        !gateClear(area, side, z, 3.25)
    ) {
        return;
    }

    const root = new THREE.Group();

    root.name =
        `Backdrop ${family} complete building ${index}`;

    root.position.set(
        sign * (span + 2.8),
        0,
        z
    );

    root.rotation.y =
        -sign * Math.PI / 2;

    s.group.add(root);

    const height =
        3.65 +
        (index % 2) * .68;

    const surface =
        family === 'wizard'
            ? '#aaa091'
            : family === 'spirit'
                ? '#a77b67'
                : family === 'frozen'
                    ? '#c1bbb2'
                    : palette.wall;

    const roof =
        family === 'spirit'
            ? '#644d5c'
            : family === 'frozen'
                ? '#728ca3'
                : '#5d5762';

    if (family === 'mario') {
        // 문·창문이 있는 버섯집
        s.ball(
            '#f8e4cc',
            0, 1.55, 0,
            2.3, 1.60, 1.46,
            root
        );

        s.ball(
            index % 2
                ? '#8eaade'
                : '#dc7089',
            0, 3.22, 0,
            3.04, 1.32, 2.15,
            root
        );

        for (
            const x of [-1.55, 0, 1.55]
        ) {
            s.ball(
                '#fff0d6',
                x, 3.83, .53,
                .42, .25, .42,
                root
            ).castShadow = false;
        }

    } else {
        // 실제 입체 몸통을 갖는 배경 건물
        s.box(
            surface,
            0, height / 2, 0,
            5.10, height, 3.7,
            root
        );

        s.box(
            palette.wall,
            0, .23, 1.90,
            5.33, .42, .12,
            root
        );

        s.roof(
            roof,
            0, height + .53, 0,
            5.82,
            1.12 + (
                family === 'frozen'
                    ? .92
                    : .25
            ),
            4.16,
            root
        );

        s.box(
            palette.metal,
            0, height - .15, 1.91,
            5.24, .15, .14,
            root
        );

        if (family === 'wizard') {
            // 영국식 목조 건물 외관
            for (
                const x of [-2.22, 2.22]
            ) {
                s.box(
                    '#695b54',
                    x, height / 2, 1.94,
                    .12, height, .13,
                    root
                );
            }

            s.box(
                '#695b54',
                0, height * .77, 1.94,
                5.0, .13, .12,
                root
            );

            s.box(
                '#695b54',
                0, height * .41, 1.94,
                5.0, .10, .12,
                root
            );

            const stack = s.box(
                '#8b7970',
                1.6, height + 1.03, -.48,
                .57, 1.35, .56,
                root
            );

            stack.castShadow = false;
        }

        if (family === 'spirit') {
            // 붉은 목재 기둥과 일본식 처마
            for (
                const x of [-2.0, 2.0]
            ) {
                s.box(
                    '#853e42',
                    x, height / 2, 1.95,
                    .13, height + .17, .17,
                    root
                );
            }

            s.box(
                '#e2ad78',
                0, 2.53, 2.0,
                4.25, .14, .22,
                root
            );
        }

        if (family === 'frozen') {
            // 지붕 위에 쌓인 눈
            s.box(
                '#eaf3f7',
                0, height + .15, 0,
                5.85, .20, 4.25,
                root
            ).castShadow = false;

            for (
                const x of [-2.02, 2.02]
            ) {
                s.cone(
                    '#e6f4fa',
                    x, height + .10, 1.72,
                    .18, .58,
                    root
                ).castShadow = false;
            }
        }
    }

    // 문은 건물 몸통 앞에 배치.
    // 포털용 출입구를 막지 않는다.
    const front =
        family === 'mario'
            ? 1.36
            : 1.92;

    s.box(
        family === 'spirit'
            ? '#65424a'
            : '#735947',
        0, .91, front + .018,
        1.05, 1.79, .14,
        root
    );

    s.box(
        palette.metal,
        0, 1.85, front + .06,
        1.35, .16, .21,
        root
    );

    s.ball(
        '#e9c88c',
        .35, .85, front + .135,
        .065, .065, .040,
        root
    ).castShadow = false;

    for (
        const x of [-1.52, 1.52]
    ) {
        const pane = new THREE.Group();

        pane.position.set(
            x,
            family === 'mario'
                ? 1.55
                : 2.35,
            front + .06
        );

        root.add(pane);

        windowPanel(
            ctx,
            pane,
            .74,
            1.07,
            palette,
            family,
            glass
        );
    }

    if (family === 'spirit') {
        for (
            const x of [-1.15, 1.15]
        ) {
            s.glow(
                '#f4b983',
                x, 2.19, front + .26,
                .15,
                root
            ).castShadow = false;

            s.box(
                '#a14f51',
                x, 2.54, front + .20,
                .52, .48, .06,
                root
            );
        }
    }
}

function outdoorStreet(ctx, family, palette, glass) {
    const { area } = ctx;

    if (
        area.indoor &&
        !area.openRoof
    ) {
        return;
    }

    const streetThemes = {
        wizard: [
            'london',
            'alley',
            'train',
        ],

        spirit: [
            'spiritRoad',
            'spiritNight',
        ],

        mario: [
            'marioMeadow',
        ],

        frozen: [
            'arendelle',
            'royals',
        ],
    };

    if (
        !streetThemes[family]?.includes(
            area.theme
        )
    ) {
        return;
    }

    if (
        area.width < 24 ||
        area.depth < 22
    ) {
        return;
    }

    const sites = [
        -area.depth * .20,
        area.depth * .16,
    ];

    for (
        const sign of [-1, 1]
    ) {
        for (
            let i = 0;
            i < sites.length;
            i++
        ) {
            house(
                ctx,
                palette,
                family,
                sign,
                sites[i],
                i,
                glass
            );
        }
    }
}

function landmark(ctx, family, palette) {
    const { s, area } = ctx;

    const w = area.width / 2;
    const d = area.depth / 2;

    if (
        area.indoor &&
        !area.openRoof
    ) {
        return;
    }

    if (
        area.width < 22 ||
        area.depth < 21
    ) {
        return;
    }

    // 멀리 보이는 성·산·목욕탕 배경
    // 플레이어의 이동 경계 밖에 생성
    if (
        family === 'wizard' &&
        [
            'grounds',
            'lake',
            'forest',
            'hut',
        ].includes(area.id)
    ) {
        for (
            const sign of [-1, 1]
        ) {
            const x = sign * (w + 9);

            const z =
                -d - 10 -
                Math.abs(sign) * 3;

            s.column(
                '#756d78',
                x, 6.2, z,
                1.25, 12.4
            ).castShadow = false;

            s.cone(
                '#595366',
                x, 13.7, z,
                1.7, 4.0
            ).castShadow = false;

            s.box(
                '#b6a38e',
                x, 9.2, z + 1.28,
                .65, 1.65, .11
            ).castShadow = false;
        }
    }

    if (
        family === 'spirit' &&
        [
            'bridge',
            'food',
            'service',
        ].includes(area.id)
    ) {
        for (
            const sign of [-1, 1]
        ) {
            const x = sign * (w + 8.0);
            const z = -d - 7.0;

            s.box(
                '#76535d',
                x, 5.1, z,
                7.5, 10.2, 5.8
            ).castShadow = false;

            s.roof(
                '#65414c',
                x, 11.3, z,
                9.9, 1.9, 7.2
            ).castShadow = false;

            s.roof(
                '#ad5960',
                x, 7.4, z,
                8.9, 1.45, 6.7
            ).castShadow = false;

            for (
                const hx of [-2.0, 0, 2.0]
            ) {
                s.glow(
                    '#f4b779',
                    x + hx, 5.8, z + 3.0,
                    .16
                ).castShadow = false;
            }
        }
    }

    if (
        family === 'mario' &&
        area.theme === 'marioVolcano'
    ) {
        for (
            const sign of [-1, 1]
        ) {
            const x = sign * (w + 7);

            s.cone(
                '#5e4756',
                x, 4.6, -d - 6,
                3.2, 9.2
            ).castShadow = false;

            s.cone(
                '#b86e5c',
                x, 9.65, -d - 6,
                1.15, 2.3
            ).castShadow = false;

            s.glow(
                '#ed785b',
                x, 7.8, -d - 4.0,
                .23
            ).castShadow = false;
        }
    }

    if (
        family === 'frozen' &&
        [
            'market',
            'court',
            'mountain',
            'forest',
        ].includes(area.id)
    ) {
        for (
            const sign of [-1, 1]
        ) {
            const x = sign * (w + 9.0);

            s.cone(
                '#90b3ca',
                x, 5.6, -d - 12,
                6.2, 11.5
            ).castShadow = false;

            s.cone(
                '#e3f3f8',
                x, 9.2, -d - 12,
                3.3, 4.4
            ).castShadow = false;
        }
    }
}

function worldAccents(ctx, family, palette) {
    const { s, area } = ctx;

    const indoor =
        area.indoor &&
        !area.openRoof;

    const w = area.width / 2;
    const d = area.depth / 2;

    if (family === 'wizard') {
        // 호그와트 복도·교실 장식
        if (
            indoor &&
            [
                'school',
                'library',
                'dungeon',
            ].includes(area.theme)
        ) {
            for (
                const sign of [-1, 1]
            ) {
                const x = sign * (w - .65);

                for (
                    const z of [
                        -d * .36,
                        d * .36,
                    ]
                ) {
                    s.box(
                        '#685066',
                        x, 4.5, z,
                        .18, 1.65, .96
                    );

                    s.box(
                        '#cfb278',
                        x - sign * .17,
                        5.3, z,
                        .24, .17, 1.11
                    );

                    s.glow(
                        '#f1c997',
                        x - sign * .20,
                        3.4, z,
                        .13
                    ).castShadow = false;
                }
            }
        }

    } else if (family === 'spirit') {
        // 붉은 목재와 따뜻한 등불
        if (indoor) {
            for (
                const sign of [-1, 1]
            ) {
                for (
                    const z of [
                        -d * .37,
                        d * .33,
                    ]
                ) {
                    s.box(
                        '#7c3f43',
                        sign * (w - .43),
                        3.1, z,
                        .22, 5.7, .30
                    );

                    s.box(
                        '#e5b888',
                        sign * (w - .48),
                        5.8, z,
                        .31, .12, 1.4
                    );

                    s.glow(
                        '#ffc37b',
                        sign * (w - .70),
                        2.35, z,
                        .16
                    ).castShadow = false;
                }
            }
        }

    } else if (family === 'emotion') {
        // 기억 저장 설비와 감정별 조명
        const paletteGlow = [
            '#fbe28c',
            '#95d2f4',
            '#eab2d3',
            '#99e5d8',
        ];

        const positions = [];

        for (
            const sign of [-1, 1]
        ) {
            for (let i = 0; i < 4; i++) {
                positions.push([
                    sign * (w - .9),
                    1.72,
                    -d * .48 + i * d * .32,
                ]);
            }
        }

        const batch = s.repeatBoxes(
            '#7c8bbb',
            [.15, 2.3, .15],
            positions
        );

        batch.castShadow = false;

        for (
            const sign of [-1, 1]
        ) {
            for (let i = 0; i < 4; i++) {
                s.glow(
                    paletteGlow[i],
                    sign * (w - .78),
                    2.88,
                    -d * .48 + i * d * .32,
                    .16
                ).castShadow = false;
            }
        }

        if (
            area.id === 'headquarters' ||
            area.id === 'coreVault'
        ) {
            const orbit = s.mesh(
                new THREE.TorusGeometry(
                    1.4, .045, 8, 40
                ),
                s.paint('#cbbaff', true),
                0, 6.6, -d * .28,
                1, 1, 1
            );

            orbit.castShadow = false;

            s.effects.push(t => {
                orbit.rotation.y = t * .15;
            });
        }

    } else if (family === 'mario') {
        if (area.theme === 'marioCastle') {
            // 피치 성의 금빛 기둥
            for (
                const sign of [-1, 1]
            ) {
                for (
                    const z of [
                        -d * .36,
                        d * .34,
                    ]
                ) {
                    const x = sign * (w - .7);

                    s.column(
                        '#f4e1bf',
                        x, 3.4, z,
                        .34, 6.8
                    );

                    s.column(
                        '#e3b56d',
                        x, 6.7, z,
                        .50, .20
                    );

                    s.glow(
                        '#ffe7aa',
                        x - sign * .30,
                        5.62, z,
                        .12
                    ).castShadow = false;
                }
            }

        } else if (
            area.theme === 'marioJungle'
        ) {
            // 정글의 덩굴 식물
            for (
                const sign of [-1, 1]
            ) {
                for (
                    const z of [
                        -d * .33,
                        d * .27,
                    ]
                ) {
                    const x =
                        sign * (w - 1.4);

                    s.column(
                        '#5b7750',
                        x, 2.1, z,
                        .11, 4.2
                    );

                    s.ball(
                        '#80b574',
                        x, 4.0, z,
                        1.1, .52, .89
                    ).castShadow = false;
                }
            }
        }

    } else if (family === 'frozen') {
        // 얼음 결정과 반사 장식
        for (
            const sign of [-1, 1]
        ) {
            for (
                const z of [
                    -d * .33,
                    d * .28,
                ]
            ) {
                const x =
                    sign * (w - .8);

                const crystal = s.mesh(
                    new THREE.OctahedronGeometry(.33, 0),

                    new THREE.MeshPhysicalMaterial({
                        color: palette.glass,
                        roughness: .10,
                        metalness: .12,
                        transparent: true,
                        opacity: .92,
                        clearcoat: 1.0,
                    }),

                    x,
                    indoor ? 4.4 : 1.55,
                    z,
                    1, 1.6, 1
                );

                crystal.castShadow = false;
            }
        }

        if (
            indoor &&
            area.theme === 'ice'
        ) {
            const disc = s.mesh(
                new THREE.RingGeometry(
                    1.8, 1.89, 52
                ),

                s.paint('#d7f5fd', true),

                0, .045, -d * .28,
                1, 1, 1
            );

            disc.rotation.x =
                -Math.PI / 2;

            disc.castShadow = false;
        }
    }
}

export function enhanceFilmArchitecture(ctx) {
    const family =
        FAMILY[ctx.area.theme];

    if (
        !family ||
        !ctx.theme ||
        !ctx.s
    ) {
        return;
    }

    const palette = COLORS[family];

    const start =
        ctx.s.group.children.length;

    const solids =
        ctx.s.colliders.length;

    const glass = makeGlass(
        palette.glass
    );
    // These rooms use their own full-scale railway architecture. Mark the
    // enhancement as inspected without placing facade/windows on train holes.
    if (ctx.area.id === 'kingsCross' || ctx.area.id === 'platform') {
        ctx.s.group.userData.filmArchitecture ??= {};
        ctx.s.group.userData.filmArchitecture[ctx.area.id] = {
            family, added: 0, noExtraColliders: true,
        };
        return;
    }

    wallDetails(
        ctx,
        family,
        palette,
        glass
    );

    outdoorStreet(
        ctx,
        family,
        palette,
        glass
    );

    landmark(
        ctx,
        family,
        palette
    );

    worldAccents(
        ctx,
        family,
        palette
    );

    const added =
        ctx.s.group.children.length - start;

    ctx.s.group.userData.filmArchitecture ??= {};

    ctx.s.group.userData.filmArchitecture[
        ctx.area.id
    ] = {
        family,
        added,
        noExtraColliders:
            ctx.s.colliders.length === solids,
    };
}
