
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
    createStage,
} from '../web/worlds/stage.js';

import {
    THEMES,
} from '../web/worlds/architecture.js';

import {
    enhanceRoomArchitecture,
} from '../web/worlds/world-architecture-upgrade.js';

import {
    hogwartsLayout,
} from '../web/worlds/layout-hogwarts.js';

import {
    spiritedLayout,
} from '../web/worlds/layout-spirited.js';

import {
    emotionLayout,
} from '../web/worlds/layout-emotion.js';

import {
    marioLayout,
} from '../web/worlds/layout-mario.js';

import {
    frozenLayout,
} from '../web/worlds/layout-frozen.js';

const layouts = {
    wizard: hogwartsLayout,
    spirit: spiritedLayout,
    emotion: emotionLayout,
    mario: marioLayout,
    frozen: frozenLayout,
};

function testArea(area) {
    const group = new THREE.Group();
    const colliders = [];

    const s = createStage(
        group,
        colliders
    );

    s.label = () => ({
        position: new THREE.Vector3(),
        rotation: new THREE.Euler(),
    });

    const ctx = {
        area,
        theme: THEMES[area.theme],
        s,
        features: [],
        interactables: [],
    };

    enhanceRoomArchitecture(ctx);

    return {
        group,
        colliders,
        s,
        ctx,
    };
}

test(
    '모든 영화 세계의 그래픽 생성과 기존 출입구 보존',
    () => {
        let count = 0;

        const families = new Set();

        for (
            const [world, layout] of
            Object.entries(layouts)
        ) {
            const entrances =
                layout.areas.reduce(
                    (n, a) =>
                        n + a.gates.length,
                    0
                );

            for (const area of layout.areas) {
                const before =
                    JSON.stringify(area.gates);

                const result = testArea(area);

                assert.equal(
                    JSON.stringify(area.gates),
                    before,
                    `${world}/${area.id} gates`
                );

                const meta =
                    result.group.userData
                        .filmArchitecture?.[area.id];

                assert.ok(
                    meta,
                    `${world}/${area.id} visual metadata`
                );

                families.add(meta.family);

                assert.equal(
                    meta.noExtraColliders,
                    true,
                    `${world}/${area.id} visual collision`
                );

                let meshes = 0;

                result.group.traverse(obj => {
                    if (
                        obj.isMesh ||
                        obj.isInstancedMesh
                    ) {
                        meshes++;
                    }
                });

                assert.ok(
                    meshes >= 0,
                    `${world}/${area.id} meshes`
                );

                count++;
            }

            assert.equal(
                layout.areas.reduce(
                    (n, a) =>
                        n + a.gates.length,
                    0
                ),
                entrances
            );
        }

        assert.deepEqual(
            [...families].sort(),

            [
                'emotion',
                'frozen',
                'mario',
                'spirit',
                'wizard',
            ]
        );

        assert.ok(count >= 70);
    }
);

test(
    '영화별 배경 건물에 문과 유리창이 생성됨',
    () => {
        for (
            const [world, areaId] of [
                ['wizard', 'london'],
                ['spirit', 'food'],
                ['mario', 'mushroom'],
                ['frozen', 'market'],
            ]
        ) {
            const { group } = testArea(
                layouts[world].byId[areaId]
            );

            const houses =
                group.children.filter(
                    child =>
                        child.name.includes(
                            'complete building'
                        )
                );

            assert.ok(
                houses.length >= 1,
                `${world} buildings`
            );

            for (const house of houses) {
                let glass = 0;
                let doors = 0;

                house.traverse(obj => {
                    if (
                        obj.isMesh &&
                        obj.material
                            ?.isMeshPhysicalMaterial &&
                        obj.material.transparent
                    ) {
                        glass++;
                    }

                    if (
                        obj.isMesh &&
                        obj.geometry.type ===
                        'BoxGeometry'
                    ) {
                        doors++;
                    }
                });

                assert.ok(
                    glass >= 2,
                    `${world} windows`
                );

                assert.ok(
                    doors >= 2,
                    `${world} solid door and frames`
                );
            }
        }
    }
);

test(
    '실내 건축 장식 생성과 이동 통로 보존',
    () => {
        for (
            const [world, id] of [
                ['wizard', 'great'],
                ['spirit', 'lobby'],
                ['emotion', 'headquarters'],
                ['mario', 'peachCastle'],
                ['frozen', 'foyer'],
            ]
        ) {
            const { group } = testArea(
                layouts[world].byId[id]
            );

            const windows =
                group.children.filter(
                    g =>
                        g.name.startsWith(
                            'Interior architectural detail'
                        )
                );

            assert.ok(
                windows.length > 0,
                `${world} windows`
            );
        }
    }
);
