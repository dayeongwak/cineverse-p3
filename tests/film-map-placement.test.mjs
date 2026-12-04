
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { spiritedLayout } from '../web/worlds/layout-spirited.js';
import { emotionLayout } from '../web/worlds/layout-emotion.js';
import { marioLayout } from '../web/worlds/layout-mario.js';
import { frozenLayout } from '../web/worlds/layout-frozen.js';

const layouts = {
    wizard: hogwartsLayout,
    spirit: spiritedLayout,
    emotion: emotionLayout,
    mario: marioLayout,
    frozen: frozenLayout,
};

const finaleByWorld = {
    wizard: ['astronomy', 'requirement', 'chamberSecrets', 'hogsmeadeVillage'],
    spirit: ['waterTrainCabin', 'zenibaKitchen', 'spiritRiver'],
    emotion: ['beliefSystem', 'brainstorm', 'senseOfSelf'],
    mario: ['bowserAirship', 'peachKitchen', 'brooklyn', 'powerupGarden'],
    frozen: ['enchantedForest', 'ahtohallan', 'iceCavern', 'coronationGallery'],
};

test('102곳 지도 좌표가 세계별로 유일하고 정상 범위에 있다', () => {
    let count = 0;
    for (const [world, layout] of Object.entries(layouts)) {
        const used = new Set();
        for (const room of layout.areas) {
            assert.ok(room.map?.length === 2, `${world}/${room.id}`);
            assert.ok(room.map.every(n => Number.isInteger(n) && n >= 0), `${world}/${room.id}`);
            const key = room.map.join(',');
            assert.ok(!used.has(key), `중복 지도 좌표: ${world}/${room.id}, ${key}`);
            used.add(key);
            count++;
        }
    }
    assert.equal(count, 102);
});

test('추가한 18개 장소는 원래 연결된 영화 세계 안에서 유효한 지도 좌표를 가진다', () => {
    let added = 0;
    for (const [world, ids] of Object.entries(finaleByWorld)) {
        const layout = layouts[world];
        for (const id of ids) {
            const room = layout.byId[id];
            assert.ok(room, `${world}/${id}`);
            assert.notDeepEqual(room.map, [0, 0], id);
            assert.ok(room.gates.length >= 1, `출입구 없음: ${id}`);
            assert.ok(layout.areas.some(other =>
                other.id !== id && other.gates.some(gate => gate.target === id)
            ), `접근 가능한 연결 없음: ${id}`);
            added++;
        }
    }
    assert.equal(added, 18);
});

test('일반 빗자루는 구매 여부 확인, 퀴디치는 별도 경기용 대여 경로 유지', () => {
    const wrapper = readFileSync(new URL('../web/portal-travel.js', import.meta.url), 'utf8');
    const core = readFileSync(new URL('../web/portal-travel-core.js', import.meta.url), 'utf8');
    const game = readFileSync(new URL('../web/worlds/interworld-gameplay.js', import.meta.url), 'utf8');

    assert.match(wrapper, /shopOwned\?\.includes\('broom'\)/);
    assert.match(wrapper, /event\.code === 'KeyB' && core\.inWorld/);
    assert.match(game, /progress\.state\.shopOwned\?\.includes\('broom'\)/);
    assert.match(core, /startBroom:\s*\(\)\s*=>/);
    assert.match(core, /room\?\.area\.id !== 'pitch'/);
});

test('도움말에 개인 빗자루와 퀴디치 경기 대여 구분 및 인벤토리 설명이 포함됨', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    assert.match(html, /경기 시작 시 빗자루 대여/);
    assert.match(html, /구매한 개인 빗자루 탑승/);
    assert.match(html, /가방 인벤토리/);
    assert.match(html, /앉기·일어서기/);
});
