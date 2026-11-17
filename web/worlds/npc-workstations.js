
import * as THREE from 'three';

// NPC 일과에 따라 작업 소품을 생성하고 애니메이션을 실행한다.
// 이동·대화·작업 중단 시 소품은 숨겨진다.

const WORK_ACTIONS = new Set([
    'book', 'write', 'eat', 'wand', 'scrub', 'stoke',
    'lever', 'memory', 'trade', 'ice', 'carry', 'haul',
]);

const WORLD_ACCENTS = {
    wizard: '#d4a7fb',
    spirit: '#e4b079',
    emotion: '#e8a8ef',
    mario: '#f1ce64',
    frozen: '#a8e8ff',
};

export function createNpcWorkstations(room, worldId) {
    const { s, group } = room;
    const accent = WORLD_ACCENTS[worldId] ?? '#d6ba8d';

    const cache = new Map();
    const current = new Map();

    function build(action, id) {
        const root = new THREE.Group();
        root.name = `NPC-workstation-${id}-${action}`;
        group.add(root);

        let animate = () => { };

        // 책 읽기 / 글쓰기
        if (action === 'book' || action === 'write') {
            s.box('#7b604d', 0, .70, 0, .89, .09, .58, root);

            for (const x of [-.32, .32]) {
                s.box('#574437', x, .35, 0, .085, .69, .08, root);
            }

            const left = s.box(
                '#f2dfbe', -.16, .773, 0,
                .29, .028, .37, root
            );

            const right = s.box(
                '#f6e8cb', .16, .773, 0,
                .29, .028, .37, root
            );

            s.box(
                '#76524f', 0, .765, -.19,
                .61, .045, .035, root
            );

            const ink = s.box(
                accent, .32, .83, -.12,
                .028, .15, .025, root
            );

            animate = time => {
                if (action === 'book') {
                    right.rotation.z =
                        .035 + .045 * Math.sin(time * 1.45);
                } else {
                    ink.rotation.z = .25 * Math.sin(time * 7);
                }

                left.rotation.z = -.035;
            };

            // 식사
        } else if (action === 'eat') {
            s.box(
                '#947458', 0, .68, 0,
                .80, .08, .70, root
            );

            for (const x of [-.28, .28]) {
                s.box(
                    '#5a4337', x, .34, 0,
                    .07, .64, .07, root
                );
            }

            s.ball(
                '#eadbd2', 0, .752, 0,
                .24, .035, .22, root
            );

            const bite = s.ball(
                '#c88453', 0, .806, 0,
                .11, .052, .10, root
            );

            animate = time => {
                const amount =
                    .75 + .12 * (1 + Math.sin(time * 3.2));

                bite.scale.set(
                    .11 * amount,
                    .052 * amount,
                    .10 * amount
                );
            };

            // 레버 조작
        } else if (action === 'lever') {
            s.box(
                '#5c536b', 0, .46, .02,
                .64, .83, .48, root
            );

            s.box(
                '#d7c8da', 0, .90, .02,
                .60, .075, .44, root
            );

            const pivot = new THREE.Group();
            pivot.position.set(0, .95, 0);
            root.add(pivot);

            s.column(
                '#b7c6d1', 0, .20, 0,
                .044, .40, pivot
            );

            s.ball(
                accent, 0, .43, 0,
                .115, .115, .115, pivot
            );

            const signal = s.glow(
                accent, .22, .91, -.12, .065, root
            );

            animate = time => {
                pivot.rotation.z = .38 * Math.sin(time * 2.0);

                signal.scale.setScalar(
                    .065 + .025 * (1 + Math.sin(time * 4))
                );
            };

            // 인사이드 아웃 기억 구슬 정리
        } else if (action === 'memory') {
            s.box(
                '#60627e', 0, .54, 0,
                .83, .11, .50, root
            );

            for (const x of [-.30, .30]) {
                s.box(
                    '#565871', x, .29, 0,
                    .055, .46, .06, root
                );
            }

            const orbs = [-.20, 0, .20].map((x, i) =>
                s.glow(
                    ['#ffce73', '#87d3ed', '#e8a2d0'][i],
                    x, .71, .02, .105, root
                )
            );

            animate = time => {
                orbs.forEach((orb, i) => {
                    orb.position.y =
                        .71 +
                        (i === 1 ? .18 : .025) *
                        Math.sin(time * 2.6 + i);
                });
            };

            // 얼음 마법 / 지팡이 마법
        } else if (action === 'ice' || action === 'wand') {
            const orb = s.mesh(
                new THREE.OctahedronGeometry(
                    action === 'ice' ? .31 : .17,
                    1
                ),
                s.paint(
                    action === 'ice' ? '#a8edff' : '#ddb5ff',
                    true
                ),
                0, 1.25, 0,
                1, 1.28, 1,
                root
            );

            const stars = [-1, 1].map(side =>
                s.glow(
                    '#f4faff',
                    side * .42,
                    1.18,
                    .1,
                    .055,
                    root
                )
            );

            animate = time => {
                orb.rotation.y = time * .76;
                orb.rotation.z = Math.sin(time * .8) * .21;

                const size = .88 + .16 * Math.sin(time * 2.4);

                orb.scale.set(size, size * 1.28, size);

                stars.forEach((star, i) => {
                    star.position.y =
                        1.15 +
                        .16 * Math.sin(time * 3 + i * 2);
                });
            };

            // 목욕탕 청소
        } else if (action === 'scrub') {
            s.box(
                '#a8c4c3', 0, .025, 0,
                .75, .045, .64, root
            );

            const cloth = s.box(
                '#e4d1ad', 0, .076, .05,
                .31, .028, .19, root
            );

            const bubbles = [-.20, -.05, .15].map((x, i) =>
                s.ball(
                    '#eaf8fa',
                    x,
                    .105,
                    -.15 + i * .11,
                    .035, .035, .035,
                    root
                )
            );

            animate = time => {
                cloth.position.x = .16 * Math.sin(time * 5.5);

                bubbles.forEach((bubble, i) => {
                    bubble.position.y =
                        .11 +
                        .045 *
                        (1 + Math.sin(time * 3.7 + i));
                });
            };

            // 보일러 관리
        } else if (action === 'stoke') {
            s.box(
                '#4c4b57', 0, .53, 0,
                .76, .92, .61, root
            );

            s.box(
                '#25252a', 0, .50, .315,
                .47, .51, .045, root
            );

            const fire = s.glow(
                '#f79f4e', 0, .48, .34, .15, root
            );

            const spark = s.glow(
                '#fff3a4', .09, .66, .32, .045, root
            );

            animate = time => {
                fire.scale.y =
                    .13 + .055 * Math.sin(time * 9);

                spark.position.y =
                    .66 + .15 * Math.sin(time * 5);
            };

            // 상점 업무
        } else if (action === 'trade') {
            s.box(
                '#987650', 0, .65, 0,
                .91, .13, .59, root
            );

            for (const x of [-.36, .36]) {
                s.box(
                    '#6d5540', x, .31, 0,
                    .06, .65, .06, root
                );
            }

            const goods = [-.25, 0, .25].map((x, i) =>
                s.box(
                    ['#dba475', '#a9cf8c', '#e0c3a0'][i],
                    x, .81, 0,
                    .20, .19, .24,
                    root
                )
            );

            animate = time => {
                goods[1].rotation.y =
                    .14 * Math.sin(time * 1.9);
            };

            // 물건 운반
        } else if (action === 'carry' || action === 'haul') {
            s.box(
                '#927256', 0, .20, 0,
                .56, .38, .45, root
            );

            const top = s.box(
                worldId === 'frozen'
                    ? '#a5ddeb'
                    : '#c9ad85',
                .15, .54, 0,
                .46, .31, .37,
                root
            );

            const edge = s.box(
                '#675044',
                -.14, .40, .25,
                .52, .045, .045,
                root
            );

            animate = time => {
                top.position.y =
                    .54 + .022 * Math.sin(time * 2);

                edge.rotation.y =
                    .025 * Math.sin(time * 2);
            };
        }

        root.visible = false;

        return { root, animate };
    }

    function update(actor, action, state, time) {
        const previous = current.get(actor.id);
        const key = `${actor.id}:${action}`;

        if (!WORK_ACTIONS.has(action)) {
            if (previous) {
                previous.root.visible = false;
            }

            current.delete(actor.id);
            return;
        }

        let station = cache.get(key);

        if (!station) {
            station = build(action, actor.id);
            cache.set(key, station);
        }

        if (previous && previous !== station) {
            previous.root.visible = false;
        }

        current.set(actor.id, station);
        station.root.visible = true;

        const heading =
            state.yaw ?? actor.model.rotation.y;

        const offset =
            action === 'scrub' ? .67 : .85;

        station.root.position.set(
            state.x + Math.sin(heading) * offset,
            .02,
            state.z + Math.cos(heading) * offset
        );

        station.root.rotation.y = heading;

        station.root.scale.setScalar(
            THREE.MathUtils.clamp(
                actor.height / 1.85,
                .75,
                1.25
            )
        );

        station.animate(time);
    }

    function hide(actorId) {
        const station = current.get(actorId);

        if (station) {
            station.root.visible = false;
        }

        current.delete(actorId);
    }

    return { update, hide };
}
