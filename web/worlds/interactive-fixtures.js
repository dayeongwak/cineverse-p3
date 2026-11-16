
import * as THREE from 'three';

// 영화별 직접 조작 가능한 소품 목록
const FIXTURES = {
    wizard: [
        {
            id: 'kings-locker',
            area: 'kingsCross',
            kind: 'cabinet',
            x: -5.2,
            z: 5.9,
            name: '승강장 여행 보관함',
            color: '#766b70',
            inside: '여행용 트렁크'
        },
        {
            id: 'library-chest',
            area: 'library',
            kind: 'chest',
            x: 4.6,
            z: 4.9,
            name: '마법 도서관의 비밀 상자',
            color: '#70535e',
            inside: '오래된 마법 두루마리'
        },
        {
            id: 'charms-lever',
            area: 'charms',
            kind: 'lever',
            x: -4.1,
            z: 4.1,
            name: '마법 실습실의 수정 스위치',
            color: '#b59dd9'
        }
    ],

    spirit: [
        {
            id: 'tunnel-cabinet',
            area: 'tunnel',
            kind: 'cabinet',
            x: 3.0,
            z: 4.7,
            name: '붉은 터널의 나무 보관함',
            color: '#945e4e',
            inside: '낡은 손전등'
        },
        {
            id: 'bath-drawer',
            area: 'baths',
            kind: 'drawer',
            x: -4.1,
            z: 4.7,
            name: '약탕의 수건 서랍',
            color: '#ae8565',
            inside: '깨끗한 수건'
        },
        {
            id: 'boiler-lever',
            area: 'boiler',
            kind: 'lever',
            x: 2.9,
            z: 2.6,
            name: '보일러실의 증기 조절 레버',
            color: '#c17e56'
        }
    ],

    emotion: [
        {
            id: 'emotion-panel',
            area: 'headquarters',
            kind: 'button',
            x: 2.3,
            z: 5.4,
            name: '감정 본부의 반응 버튼',
            color: '#e7a8ed'
        },
        {
            id: 'memory-cabinet',
            area: 'longterm',
            kind: 'cabinet',
            x: 4.4,
            z: 4.3,
            name: '기억 보관함',
            color: '#9e9cd9',
            inside: '빛나는 기억'
        }
    ],

    mario: [
        {
            id: 'mario-question',
            area: 'mushroom',
            kind: 'question',
            x: -4.5,
            z: 7.0,
            name: '물음표 블록',
            color: '#f2c45e'
        },
        {
            id: 'peach-chest',
            area: 'peachCastle',
            kind: 'chest',
            x: 7.2,
            z: 5.6,
            name: '피치 성의 보물 상자',
            color: '#e2a7ba',
            inside: '왕국의 별 문장'
        },
        {
            id: 'jungle-lever',
            area: 'jungle',
            kind: 'lever',
            x: -3.4,
            z: 5.3,
            name: '콩 경기장의 장치 레버',
            color: '#79c48b'
        }
    ],

    frozen: [
        {
            id: 'arendelle-chest',
            area: 'market',
            kind: 'chest',
            x: 4.5,
            z: 6.5,
            name: '아렌델의 나무 보물 상자',
            color: '#8c6a5b',
            inside: '겨울 장갑'
        },
        {
            id: 'royal-cabinet',
            area: 'foyer',
            kind: 'cabinet',
            x: 4.3,
            z: 3.3,
            name: '왕궁의 장식장',
            color: '#a8b3d2',
            inside: '아렌델의 왕실 문장'
        },
        {
            id: 'ice-switch',
            area: 'iceHall',
            kind: 'lever',
            x: 3.7,
            z: 5.6,
            name: '얼음 궁전의 결정 스위치',
            color: '#9ddfeb'
        }
    ]
};

function buildFixture(
    room,
    spec,
    initialOpen,
    onToggle
) {
    const {
        s,
        group,
        features,
        interactables
    } = room;

    const root = new THREE.Group();

    root.name = 'Interactable ' + spec.name;

    root.position.set(
        spec.x,
        0,
        spec.z
    );

    group.add(root);

    const trim =
        spec.kind === 'question'
            ? '#fff0aa'
            : '#e7d8b7';

    const body = s.paint(spec.color);

    let moving = null;
    let light = null;
    let display = null;
    let coin = null;

    // 장식장
    if (spec.kind === 'cabinet') {
        s.box(
            '#453b43', 0, .84, 0,
            1.20, 1.66, .50, root
        );

        s.box(
            spec.color, 0, .86, -.03,
            1.28, 1.74, .54, root
        );

        moving = new THREE.Group();

        moving.position.set(
            -.55,
            .9,
            .245
        );

        root.add(moving);

        s.box(
            spec.color, .55, 0, 0,
            1.07, 1.57, .085,
            moving
        );

        s.box(
            trim, .95, 0, .072,
            .08, .15, .054,
            moving
        );

        for (const y of [-.43, .43]) {
            s.box(
                trim, .55, y, .049,
                .82, .045, .038,
                moving
            );
        }

        display = s.box(
            '#f6d5a2',
            0, .46, .0,
            .62, .20, .24,
            root
        );

        display.name = spec.inside;

        s.box(
            '#fff6e4',
            0, .76, .08,
            .44, .27, .10,
            root
        );

        s.solid(
            spec.x,
            spec.z,
            1.26,
            .55,
            1.68
        );

        // 보물 상자 또는 서랍
    } else if (
        spec.kind === 'chest' ||
        spec.kind === 'drawer'
    ) {
        s.box(
            '#5e4b4b',
            0, .42, 0,
            1.19, .83, .83,
            root
        );

        s.box(
            spec.color,
            0, .44, 0,
            1.25, .87, .90,
            root
        );

        for (const x of [-.49, .49]) {
            s.box(
                trim,
                x, .44, .47,
                .075, .73, .035,
                root
            );
        }

        if (spec.kind === 'chest') {
            moving = new THREE.Group();

            moving.position.set(
                0, .91, -.39
            );

            root.add(moving);

            s.box(
                spec.color,
                0, .085, .43,
                1.31, .20, .94,
                moving
            );

            s.box(
                trim,
                0, .193, .43,
                1.15, .034, .80,
                moving
            );

            s.box(
                '#ebcc8c',
                0, .46, .0,
                .34, .11, .20,
                root
            ).name = spec.inside;

            s.box(
                '#e7c98d',
                0, .66, .46,
                .22, .18, .06,
                root
            );

        } else {
            moving = new THREE.Group();

            moving.position.set(
                0, .57, .36
            );

            root.add(moving);

            s.box(
                spec.color,
                0, 0, 0,
                1.03, .33, .34,
                moving
            );

            s.box(
                trim,
                0, .035, .186,
                .19, .075, .06,
                moving
            );

            s.box(
                '#f4e3cd',
                0, .16, -.02,
                .65, .07, .23,
                moving
            ).name = spec.inside;
        }

        s.solid(
            spec.x,
            spec.z,
            1.25,
            .9,
            .85
        );

        // 레버
    } else if (spec.kind === 'lever') {
        s.box(
            '#424556',
            0, .19, 0,
            1.16, .38, .85,
            root
        );

        s.box(
            spec.color,
            0, .41, 0,
            .86, .11, .62,
            root
        );

        moving = new THREE.Group();

        moving.position.set(
            0, .49, 0
        );

        root.add(moving);

        s.column(
            '#b7c3cb',
            0, .31, 0,
            .057, .61,
            moving
        );

        s.ball(
            spec.color,
            0, .65, 0,
            .15, .15, .15,
            moving
        );

        light = s.glow(
            '#7a7182',
            .40, .51, .23,
            .095,
            root
        );

        s.solid(
            spec.x,
            spec.z,
            .9,
            .68,
            .4
        );

        // 버튼
    } else if (spec.kind === 'button') {
        s.box(
            '#5c5480',
            0, .44, 0,
            1.32, .80, .98,
            root
        );

        s.box(
            '#eee2ff',
            0, .87, .04,
            1.2, .10, .81,
            root
        );

        moving = s.box(
            spec.color,
            0, .99, .10,
            .42, .14, .40,
            root
        );

        light = s.glow(
            '#8a8298',
            .43, 1.04, -.15,
            .09,
            root
        );

        s.solid(
            spec.x,
            spec.z,
            1.32,
            .98,
            .89
        );

        // 슈퍼 마리오 물음표 블록
    } else if (spec.kind === 'question') {
        moving = new THREE.Group();

        moving.position.set(
            0, 1.27, 0
        );

        root.add(moving);

        s.box(
            '#e6a83d',
            0, 0, 0,
            .83, .83, .83,
            moving
        );

        for (const x of [-.30, .30]) {
            for (const y of [-.30, .30]) {
                s.ball(
                    '#fbe8a1',
                    x, y, .43,
                    .052, .052, .028,
                    moving
                );
            }
        }

        s.label(
            '?',
            0, .05, .465,
            .51,
            '#fff0ba',
            moving
        );

        coin = new THREE.Group();

        coin.position.set(
            0, 1.92, 0
        );

        root.add(coin);

        const disk = s.mesh(
            new THREE.CylinderGeometry(
                .22, .22, .05, 24
            ),
            s.paint('#f6cc52', true),
            0, 0, 0,
            1, 1, 1,
            coin
        );

        disk.rotation.x = Math.PI / 2;

        s.ball(
            '#fff7cf',
            0, 0, .05,
            .08, .12, .02,
            coin
        );
    }

    let open = initialOpen;

    let target =
        initialOpen ? 1 : 0;

    let amount = target;
    let burst = 0;

    function pose() {
        if (spec.kind === 'cabinet') {
            moving.rotation.y = -amount * 1.48;
        }

        if (spec.kind === 'chest') {
            moving.rotation.x = -amount * 1.23;
        }

        if (spec.kind === 'drawer') {
            moving.position.z = .36 + amount * .52;
        }

        if (spec.kind === 'lever') {
            moving.rotation.z = amount * .75 - .34;
        }

        if (spec.kind === 'button') {
            moving.position.y = .99 - amount * .09;
        }

        if (light) {
            light.material = light.material.clone();

            light.material.color.set(
                open ? '#8cffe2' : '#817b8e'
            );
        }

        if (display) {
            display.visible = amount > .1;
        }
    }

    pose();

    const lampMaterial = light?.material;

    let previousTime;

    s.effects.push(time => {
        const dt =
            previousTime === undefined
                ? 0
                : Math.min(
                    .05,
                    Math.max(0, time - previousTime)
                );

        previousTime = time;

        amount = THREE.MathUtils.damp(
            amount,
            target,
            8,
            dt
        );

        if (
            Math.abs(amount - target) < .0005
        ) {
            amount = target;
        }

        if (spec.kind === 'cabinet') {
            moving.rotation.y = -amount * 1.48;
        }

        if (spec.kind === 'chest') {
            moving.rotation.x = -amount * 1.23;
        }

        if (spec.kind === 'drawer') {
            moving.position.z = .36 + amount * .52;
        }

        if (spec.kind === 'lever') {
            moving.rotation.z = amount * .75 - .34;
        }

        if (spec.kind === 'button') {
            moving.position.y = .99 - amount * .09;
        }

        if (display) {
            display.visible = amount > .1;
        }

        if (light && lampMaterial) {
            lampMaterial.color.set(
                open ? '#8cffe2' : '#817b8e'
            );

            lampMaterial.emissive?.set(
                open ? '#8cffe2' : '#817b8e'
            );

            lampMaterial.emissiveIntensity =
                open ? 1.2 : .4;
        }

        if (coin) {
            burst = Math.max(
                0,
                burst - dt
            );

            coin.visible = burst > 0;

            coin.position.y =
                1.9 + (1 - burst) * 1.5;

            coin.rotation.y = time * 5;

            moving.position.y =
                1.27 +
                (
                    burst > 0
                        ? Math.sin(
                            (1 - burst) * Math.PI
                        ) * .18
                        : 0
                );
        }
    });

    const available = () => true;

    function interact() {
        open = !open;
        target = open ? 1 : 0;

        if (coin && open) {
            burst = 1;
        }

        onToggle(spec, open);
    }

    const label = () => {
        let action;

        if (spec.kind === 'button') {
            action = open ? '해제' : '누르기';

        } else if (spec.kind === 'lever') {
            action = open ? '내리기' : '올리기';

        } else if (spec.kind === 'question') {
            action = open
                ? '다시 원상복구'
                : '두드리기';

        } else {
            action = open ? '닫기' : '열기';
        }

        return `E · ${spec.name} ${action}`;
    };

    interactables.push({
        x: spec.x,
        z: spec.z,
        radius: 1.85,
        floor: 0,
        label,
        run: interact,
        enabled: available
    });

    features.push({
        x: spec.x,
        z: spec.z,
        label: spec.name,
        color: spec.color
    });
}

export function installInteractiveFixtures(
    room,
    worldId,
    progress,
    notify,
    onActivate = () => { }
) {
    const matches =
        FIXTURES[worldId]?.filter(
            entry => entry.area === room.area.id
        ) ?? [];

    for (const spec of matches) {
        const initial =
            progress.state.fixtures?.[spec.id] === true;

        buildFixture(
            room,
            spec,
            initial,
            (entry, open) => {

                // NPC에게 조작 이벤트 전달
                const events = room.group.userData;

                const serial =
                    (events.fixtureEvent?.serial ?? 0) + 1;

                events.fixtureEvent = {
                    serial,
                    x: entry.x,
                    z: entry.z,
                    name: entry.name
                };

                // 기존 상태 저장
                progress.state.fixtures ??= {};

                progress.state.fixtures[entry.id] = open;

                progress.save();

                const verb = open
                    ? entry.kind === 'lever'
                        ? '작동시켰어'
                        : entry.kind === 'button'
                            ? '눌렀어'
                            : '열었어'
                    : '원래대로 돌렸어';

                notify(
                    `${entry.name}을(를) ${verb}` +
                    (
                        open && entry.inside
                            ? ` 안에는 ${entry.inside}이(가) 있어.`
                            : ''
                    )
                );

                onActivate(
                    room.group.getObjectByName(
                        'Interactable ' + entry.name
                    )
                );
            }
        );
    }
}
