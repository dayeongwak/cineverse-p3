
import {
    enhanceFilmArchitecture,
} from './film-architecture-detail.js';

import * as THREE from 'three';

// 기존 문과 창문은 그대로 생성하고,
// 추가 그래픽은 새 모듈에서 덧붙인다.
// 모든 출입구는 실제 이동 가능한 상태로 유지한다.

const WINDOWS = new Set([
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

const glassMaterials = new Map();

function glass(color) {
    if (!glassMaterials.has(color)) {
        glassMaterials.set(
            color,
            new THREE.MeshPhysicalMaterial({
                color,
                metalness: .13,
                roughness: .21,
                clearcoat: .8,
                transparent: true,
                opacity: .77,
                side: THREE.DoubleSide,
                depthWrite: false,
            })
        );
    }

    return glassMaterials.get(color);
}

export function enhanceRoomArchitecture(ctx) {
    // 새 그래픽을 추가하되 원본 출입구·충돌체는 유지
    enhanceFilmArchitecture(ctx);

    const { area, s, theme } = ctx;

  // The custom train shed owns its windows and 9¾ brick pillars. The generic
  // room decoration must not cover real train-track wall openings or add doors.
  if (area.id === 'kingsCross' || area.id === 'platform') return;


    if (
        !area.indoor ||
        area.openRoof
    ) {
        return;
    }

    const wallHeight =
        area.ceiling ?? 6.35;

    if (wallHeight < 4.5) {
        return;
    }

    // 기존 이동 통로 양옆에 열린 문을 설치한다.
    for (const gate of area.gates) {
        if (
            gate.floor !== 0 ||
            gate.mode === 'ride' ||
            [
                'pipe',
                'lift',
                'rail',
                'boat',
                'trap',
                'brick',
            ].includes(gate.style)
        ) {
            continue;
        }

        const root = new THREE.Group();

        root.name =
            `Open hinged entrance to ${gate.target}`;

        root.position.set(
            gate.x - gate.dx * .29,
            gate.floorY,
            gate.z - gate.dz * .29
        );

        root.rotation.y = Math.atan2(
            -gate.dx,
            -gate.dz
        );

        s.group.add(root);

        const span = Math.max(
            1.1,
            gate.width / 2 - .12
        );

        const color =
            area.theme === 'marioCastle'
                ? '#ca7b85'
                : area.theme === 'spiritInside'
                    ? '#865b4b'
                    : theme.wood;

        for (const sign of [-1, 1]) {
            const leaf = new THREE.Group();

            leaf.position.set(
                sign * (gate.width / 2 - .08),
                0,
                0
            );

            leaf.rotation.y =
                sign * 1.24;

            root.add(leaf);

            const board = s.box(
                color,
                -sign * span / 2,
                1.47,
                .08,
                span,
                2.9,
                .15,
                leaf
            );

            board.castShadow = true;

            for (
                const y of [.55, 2.3]
            ) {
                s.box(
                    theme.trim,
                    -sign * span / 2,
                    y,
                    .18,
                    span - .12,
                    .055,
                    .045,
                    leaf
                );
            }

            s.ball(
                '#e4c996',
                -sign * span * .74,
                1.32,
                .22,
                .095,
                .09,
                .045,
                leaf
            );
        }

        s.box(
            theme.trim,
            0,
            3.13,
            0,
            gate.width + .40,
            .24,
            .39,
            root
        );
    }

    // 기존 창문은 새 장식과 겹치지 않도록
    // 지정된 실내 테마에서만 생성한다.
    if (!WINDOWS.has(area.theme)) {
        return;
    }

    if (
        [
            'peachCastle',
            'peachGallery',
            'bowserKeep',
        ].includes(area.id)
    ) {
        return;
    }

    const windowY = Math.min(
        3.45,
        wallHeight - 1.35
    );

    const tint =
        area.theme === 'spiritInside'
            ? '#ebba88'
            : area.theme === 'royals'
                ? '#9fbfcf'
                : '#88b7ca';

    for (
        const side of ['N', 'S', 'E', 'W']
    ) {
        if (
            area.openSides?.includes(side)
        ) {
            continue;
        }

        const isZ =
            side === 'N' ||
            side === 'S';

        const length = isZ
            ? area.width
            : area.depth;

        if (length < 13) {
            continue;
        }

        const offset =
            side === 'N' ||
                side === 'W'
                ? -1
                : 1;

        const sideGates =
            area.gates.filter(
                gate =>
                    gate.side === side &&
                    gate.floor === 0
            );

        const count = Math.min(
            3,
            Math.max(
                2,
                Math.floor(length / 8)
            )
        );

        for (let i = 0; i < count; i++) {
            const along =
                (i - (count - 1) / 2) *
                Math.min(
                    7,
                    (length - 5) / count
                );

            if (
                sideGates.some(
                    gate =>
                        Math.abs(
                            gate.offset - along
                        ) <
                        gate.width / 2 + 1.35
                )
            ) {
                continue;
            }

            const root = new THREE.Group();

            root.name =
                `Framed window ${side}-${i}`;

            root.position.set(
                isZ
                    ? along
                    : offset * (
                        area.width / 2 - .27
                    ),

                windowY,

                isZ
                    ? offset * (
                        area.depth / 2 - .27
                    )
                    : along
            );

            root.rotation.y =
                side === 'N'
                    ? 0
                    : side === 'S'
                        ? Math.PI
                        : side === 'W'
                            ? Math.PI / 2
                            : -Math.PI / 2;

            s.group.add(root);

            const width = 1.43;
            const height = 2.13;

            // 벽을 제거하지 않고
            // 기존의 단단한 벽 위에 유리창을 설치한다.
            s.box(
                theme.trim,
                0, 0, 0,
                width + .21,
                height + .20,
                .13,
                root
            );

            s.mesh(
                new THREE.PlaneGeometry(
                    width,
                    height
                ),

                glass(tint),

                0, 0, .09,
                1, 1, 1,
                root
            );

            s.box(
                '#e7d3b1',
                0, 0, .13,
                .055,
                height,
                .055,
                root
            );

            s.box(
                '#e7d3b1',
                0, 0, .13,
                width,
                .055,
                .055,
                root
            );

            s.box(
                theme.trim,
                0,
                -height / 2 - .14,
                .16,
                width + .38,
                .12,
                .33,
                root
            );
        }
    }
}
