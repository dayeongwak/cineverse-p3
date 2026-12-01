
import * as THREE from 'three';
import { pushOut } from '../physics.js';

// 전 세계에서 사용하는 무게 기반 충돌 계산.
// NPC의 이동 경로 자체를 없애지 않고,
// 물리 반응을 일시적으로 더하는 방식으로 작동한다.
export function actorMass(height = 1.75, id = '') {
    const size = Math.max(
        .9,
        Math.min(2.65, height)
    );

    const factor =
        /bowser|kong|hagrid|troll|kamaji/i.test(id)
            ? 2.6
            : /olaf|toad|sadness|bunny|pig/i.test(id)
                ? .58
                : 1;

    return Math.max(
        16,
        size * size * 24 * factor
    );
}

export function collisionSplit(
    massA,
    massB,
    overlap,
    speed = 0
) {
    const a = Math.max(1, massA);
    const b = Math.max(1, massB);

    const impulse =
        Math.max(0, overlap) +
        Math.min(1.3, Math.max(0, speed) * .065);

    return {
        a: impulse * b / (a + b),
        b: impulse * a / (a + b),

        toppleA:
            b / a > 2.7 &&
            speed > 2.4,

        toppleB:
            a / b > 2.7 &&
            speed > 2.4,
    };
}

const clamp = THREE.MathUtils.clamp;

const VALID = new Set([
    'idle',
    'sit',
    'lie',
    'fall',
]);

export function createInterworldGameplay({
    player,
    avatar,
    progress,
    broom,
    notify,
}) {
    const state = new WeakMap();

    const oldPosition = player.pos.clone();

    let posture = 'idle';
    let poseAmount = 0;
    let jumpClock = -1;
    let knockedDown = 0;
    let lastArea = '';
    let lastWorld = '';
    let elapsed = 0;

    const rootScale = player.obj.scale.clone();

    const playerMass = () => {
        const height = Math.max(
            1.2,
            (player.cameraHeight ?? 1.4) / .77
        );

        return actorMass(
            height,
            avatar?.activeTheme ?? 'player'
        );
    };

    function restore() {
        posture = 'idle';
        poseAmount = 0;
        jumpClock = -1;
        knockedDown = 0;

        player.obj.rotation.x = 0;
        player.obj.rotation.z = 0;
        player.obj.scale.copy(rootScale);
    }

    function key(
        event,
        { room, world, floor, locked }
    ) {
        if (
            event.repeat ||
            !room ||
            !world ||
            locked
        ) {
            return false;
        }

        // 구매한 빗자루를 다른 영화 세계에서도 사용
        if (event.code === 'KeyB') {
            if (
                !progress.state.shopOwned?.includes('broom')
            ) {
                return false;
            }

            if (
                room.area.indoor ||
                floor !== 0 ||
                room.kart?.driving
            ) {
                notify(
                    '빗자루는 실외에서만 탈 수 있어.'
                );

                return true;
            }

            restore();
            broom.start(room);
            avatar?.action('drive');

            notify(
                '🧹 여행 가방의 빗자루를 꺼냈어! Space 상승 · Q 하강 · E 착륙'
            );

            return true;
        }

        // Z: 앉기 / 일어서기
        if (event.code === 'KeyZ') {
            posture =
                posture === 'sit'
                    ? 'idle'
                    : 'sit';

            jumpClock = -1;
            avatar?.action(posture);

            return true;
        }

        // X: 눕기 / 일어서기
        if (event.code === 'KeyX') {
            posture =
                posture === 'lie'
                    ? 'idle'
                    : 'lie';

            jumpClock = -1;
            avatar?.action(posture);

            return true;
        }

        // Space: 일어나기 또는 점프
        if (event.code === 'Space') {
            if (posture !== 'idle') {
                posture = 'idle';
                avatar?.action(null);
                return true;
            }

            if (jumpClock < 0) {
                jumpClock = 0;
                avatar?.action('jump');
            }

            return true;
        }

        return false;
    }

    function recoilFor(actor) {
        let value = state.get(actor);

        if (!value) {
            value = {
                x: 0,
                z: 0,
                roll: 0,
                down: 0,
                cooldown: 0,
                lastX: actor.model.position.x,
                lastZ: actor.model.position.z,
            };

            state.set(actor, value);
        }

        return value;
    }

    function update(
        dt,
        { room, world, floor, locked }
    ) {
        elapsed += dt;

        const marker = room?.area?.id ?? '';

        if (
            world !== lastWorld ||
            marker !== lastArea
        ) {
            restore();

            oldPosition.copy(player.pos);
            lastWorld = world;
            lastArea = marker;
        }

        // 소용돌이 중에는 포털이 캐릭터 크기를 관리하므로
        // 이 컨트롤러가 원래 크기로 덮어쓰지 않는다.
        if (!room) {
            if (!locked) {
                restore();
            }

            return;
        }

        if (broom.active) {
            restore();
            return;
        }

        if (locked) {
            oldPosition.copy(player.pos);
            return;
        }

        const t = Math.max(.002, dt);

        const dx =
            player.pos.x - oldPosition.x;

        const dz =
            player.pos.z - oldPosition.z;

        const walked = Math.hypot(dx, dz);

        const velocity =
            walked < 2
                ? Math.min(8, walked / t)
                : 0;

        const safe =
            !locked &&
            walked < 2;

        oldPosition.copy(player.pos);

        const actors = room.cast?.actors ?? [];

        // 플레이어와 NPC 충돌
        if (safe && actors.length) {
            const mass = playerMass();

            const rPlayer = Math.max(
                .34,
                player.radius ?? .35
            );

            for (const actor of actors) {
                if (
                    !actor?.model?.visible ||
                    !actor.model.parent
                ) {
                    continue;
                }

                const p = actor.model.position;

                const deltaX =
                    p.x - player.pos.x;

                const deltaZ =
                    p.z - player.pos.z;

                const npcRadius = clamp(
                    (actor.height ?? 1.65) * .21,
                    .28,
                    .76
                );

                const radius = rPlayer + npcRadius;
                const dist = Math.hypot(deltaX, deltaZ);

                if (dist > radius + .35) {
                    continue;
                }

                const response = recoilFor(actor);

                const dirX =
                    dist > .001
                        ? deltaX / dist
                        : Math.sin(elapsed * 7.17);

                const dirZ =
                    dist > .001
                        ? deltaZ / dist
                        : Math.cos(elapsed * 7.17);

                const split = collisionSplit(
                    mass,
                    actorMass(actor.height, actor.id),
                    Math.max(0, radius - dist),
                    velocity
                );

                // 가벼운 쪽이 더 크게 밀리도록 분배
                player.pos.x -= dirX * split.a;
                player.pos.z -= dirZ * split.a;

                response.x += dirX * split.b;
                response.z += dirZ * split.b;

                response.roll +=
                    Math.min(.42, split.b * .24) *
                    Math.sign(dirX || 1);

                if (
                    response.cooldown <= 0 &&
                    velocity > .9
                ) {
                    if (split.toppleB) {
                        response.down = Math.max(
                            response.down,
                            1.1
                        );
                    }

                    if (split.toppleA) {
                        knockedDown = Math.max(
                            knockedDown,
                            1.1
                        );
                    }

                    response.cooldown = .48;
                }
            }

            // NPC끼리도 서로 통과하지 않도록
            // 플레이어 주변 NPC만 검사해 계산량을 줄인다.
            const nearby = actors.filter(
                a =>
                    a?.model?.visible &&
                    a.model.parent &&
                    a.model.position.distanceToSquared(
                        player.pos
                    ) < 80
            );

            for (let i = 0; i < nearby.length; i++) {
                const a = nearby[i];
                const ap = a.model.position;

                for (
                    let j = i + 1;
                    j < nearby.length;
                    j++
                ) {
                    const b = nearby[j];
                    const bp = b.model.position;

                    const d = Math.hypot(
                        bp.x - ap.x,
                        bp.z - ap.z
                    );

                    const radius =
                        clamp(
                            (a.height ?? 1.7) * .18,
                            .26,
                            .65
                        ) +
                        clamp(
                            (b.height ?? 1.7) * .18,
                            .26,
                            .65
                        );

                    if (
                        d >= radius ||
                        d < .0001
                    ) {
                        continue;
                    }

                    const normalX =
                        (bp.x - ap.x) / d;

                    const normalZ =
                        (bp.z - ap.z) / d;

                    const ar = recoilFor(a);
                    const br = recoilFor(b);

                    const firstSpeed = Math.hypot(
                        ap.x - ar.lastX,
                        ap.z - ar.lastZ
                    ) / t;

                    const secondSpeed = Math.hypot(
                        bp.x - br.lastX,
                        bp.z - br.lastZ
                    ) / t;

                    const impact = Math.min(
                        5,
                        firstSpeed + secondSpeed
                    );

                    const parts = collisionSplit(
                        actorMass(a.height, a.id),
                        actorMass(b.height, b.id),
                        radius - d,
                        impact
                    );

                    ar.x -= normalX * parts.a;
                    ar.z -= normalZ * parts.a;

                    br.x += normalX * parts.b;
                    br.z += normalZ * parts.b;

                    if (
                        ar.cooldown <= 0 &&
                        parts.toppleA
                    ) {
                        ar.down = 1.1;
                        ar.cooldown = .65;
                    }

                    if (
                        br.cooldown <= 0 &&
                        parts.toppleB
                    ) {
                        br.down = 1.1;
                        br.cooldown = .65;
                    }
                }
            }

            pushOut(
                player.pos,
                rPlayer,
                player.colliders
            );

            player.pos.x = clamp(
                player.pos.x,
                -room.area.width / 2 + rPlayer,
                room.area.width / 2 - rPlayer
            );

            player.pos.z = clamp(
                player.pos.z,
                -room.area.depth / 2 + rPlayer,
                room.area.depth / 2 - rPlayer
            );
        }

        // NPC의 기존 이동 루틴은 그대로 두고
        // 반동을 현재 프레임의 외형에 반영
        for (const actor of actors) {
            if (!actor?.model) {
                continue;
            }

            const recoil = recoilFor(actor);

            recoil.cooldown = Math.max(
                0,
                recoil.cooldown - dt
            );

            recoil.down = Math.max(
                0,
                recoil.down - dt
            );

            recoil.x =
                clamp(recoil.x, -.95, .95) *
                Math.exp(-5.6 * dt);

            recoil.z =
                clamp(recoil.z, -.95, .95) *
                Math.exp(-5.6 * dt);

            recoil.roll *=
                Math.exp(-4.5 * dt);

            recoil.lastX =
                actor.model.position.x;

            recoil.lastZ =
                actor.model.position.z;

            actor.model.position.x += recoil.x;
            actor.model.position.z += recoil.z;

            const falling = recoil.down > 0;

            const desired = falling
                ? Math.sign(recoil.roll || 1) * 1.12
                : recoil.roll;

            actor.model.rotation.z =
                THREE.MathUtils.damp(
                    actor.model.rotation.z,
                    desired,
                    falling ? 9 : 6,
                    dt
                );

            actor.model.rotation.x =
                THREE.MathUtils.damp(
                    actor.model.rotation.x,
                    falling ? .44 : 0,
                    7,
                    dt
                );
        }

        knockedDown = Math.max(
            0,
            knockedDown - dt
        );

        if (knockedDown > 0) {
            posture = 'fall';
        } else if (posture === 'fall') {
            posture = 'idle';
        }

        if (!VALID.has(posture)) {
            posture = 'idle';
        }

        const target =
            posture === 'sit'
                ? .60
                : posture === 'lie'
                    ? .27
                    : posture === 'fall'
                        ? .38
                        : 1;

        poseAmount = THREE.MathUtils.damp(
            poseAmount,
            1 - target,
            7.7,
            dt
        );

        const form = 1 - poseAmount;

        player.obj.scale.set(
            rootScale.x,
            rootScale.y * form,
            rootScale.z
        );

        const lean =
            posture === 'lie'
                ? 1.27
                : posture === 'fall'
                    ? 1.08
                    : posture === 'sit'
                        ? .15
                        : 0;

        player.obj.rotation.x =
            THREE.MathUtils.damp(
                player.obj.rotation.x,
                lean,
                8,
                dt
            );

        player.obj.rotation.z =
            THREE.MathUtils.damp(
                player.obj.rotation.z,
                posture === 'fall' ? .24 : 0,
                7,
                dt
            );

        // 간단한 점프 곡선:
        // 처음과 끝은 0, 중간에서 높이가 최대.
        if (jumpClock >= 0) {
            jumpClock += dt;

            const span = .72;
            const u = Math.min(
                1,
                jumpClock / span
            );

            const height =
                1.05 * 4 * u * (1 - u);

            player.pos.y =
                (room.area.floors?.[floor] ?? 0) +
                height;

            if (u >= 1) {
                jumpClock = -1;

                player.pos.y =
                    room.area.floors?.[floor] ?? 0;

                avatar?.action(null);
            }
        }
    }

    return {
        key,
        update,
        restore,

        get controlsLocked() {
            return (
                posture === 'sit' ||
                posture === 'lie' ||
                posture === 'fall'
            );
        },
    };
}
