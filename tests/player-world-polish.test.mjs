import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { CAST } from '../web/worlds/cast.js';
import {
    BAG_CAPACITY, bagUsed, bagCapacity, canStoreItem,
    levelProgress, pendingLevelRewards, claimLevelReward
} from '../web/worlds/game-progression.js';
import { itemModel, ITEMS } from '../web/worlds/item-models.js';
import { createBackpack } from '../web/worlds/backpack.js';
import { characterConversation, PROACTIVE_IDS } from '../web/worlds/dialogue-personality.js';
import { createStage } from '../web/worlds/stage.js';
import { hogwartsLayout } from '../web/worlds/layout-hogwarts.js';
import { THEMES } from '../web/worlds/architecture.js';

// Basic contract checks are independent of the GPU/browser rendering pipeline.
test('가방 4종은 보관량이 순서대로 증가한다', () => {
    assert.deepEqual(Object.values(BAG_CAPACITY), [2, 4, 6, 9]);
    const state = { bagStyle: 'canvas', items: { juice: { place: 'held' }, popcorn: { place: 'bag' } } };
    assert.equal(bagUsed(state), 2);
    assert.equal(canStoreItem(state), false);
    state.bagStyle = 'leather';
    assert.equal(bagCapacity(state), 4);
    assert.equal(canStoreItem(state), true);
    state.items.juice.place = 'used';
    assert.equal(bagUsed(state), 1);
});

test('레벨 경험치는 현재/다음 레벨 요구량으로 계산, 보상은 점점 증가 및 한 번만 지급', () => {
    assert.deepEqual(levelProgress(0), { level: 1, current: 0, required: 100, total: 0, toNext: 100 });
    assert.equal(levelProgress(100).level, 2);
    assert.equal(levelProgress(120).current, 20);
    assert.equal(levelProgress(120).required, 200);
    const state = { xp: 1100, coins: 0, rewarded: [] };
    const rewards = pendingLevelRewards(state);
    assert.ok(rewards.length > 2);
    assert.ok(rewards[1].coins > rewards[0].coins);
    const once = claimLevelReward(state, rewards[0].level);
    assert.equal(once, rewards[0].coins);
    assert.equal(claimLevelReward(state, rewards[0].level), 0);
});

test('가방은 이전 모델보다 작으며 움직일 때 회전과 위치가 바뀐다', () => {
    const player = { obj: new THREE.Group() };
    const bag = createBackpack(player);
    let dimensions;
    bag.root.traverse(obj => {
        if (obj.isMesh && obj.geometry.type === 'BoxGeometry' && !dimensions) {
            dimensions = new THREE.Vector3(); obj.geometry.computeBoundingBox();
            obj.geometry.boundingBox.getSize(dimensions);
        }
    });
    assert.ok(dimensions.x < .5 && dimensions.y < .5);
    for (let i = 0; i < 10; i++) bag.updateMotion(.016, { moving: true, stride: i * .36 });
    assert.ok(Math.abs(bag.root.children[0].rotation.z) > .0001);
    bag.dispose();
    assert.equal(player.obj.children.length, 0);
});

test('과일 음료는 팝콘 모델과 다르고 다른 영화에서도 사용 가능한 소품', () => {
    const juice = ITEMS.find(item => item.id === 'juice');
    assert.equal(juice.portable, true);
    assert.equal(juice.icon, '🧃');
    const model = itemModel(juice);
    const cups = [];
    model.root.traverse(obj => { if (obj.isMesh) cups.push(obj); });
    assert.ok(cups.length >= 7);
    assert.ok(cups.some(obj => obj.material?.transparent));
});

test('캐릭터별 대사가 다르고 NPC가 먼저 말 걸기 대상에 등록됨', () => {
    const actors = ['harry', 'snape', 'joy', 'sadness', 'yubaba', 'anna', 'bowser'];
    const greetings = actors.map(id => characterConversation({ id }, { greeting: '기본', topics: [] }).greeting);
    assert.equal(new Set(greetings).size, greetings.length);
    for (const id of actors) assert.ok(PROACTIVE_IDS.has(id));
});

test('킹스크로스와 마법 승강장에 별도 기관차·승강장 기둥·9¾ 표시가 생성됨', () => {
    for (const id of ['kingsCross', 'platform']) {
        const area = hogwartsLayout.byId[id];
        const group = new THREE.Group();
        const s = createStage(group, []);
        const labels = [];
        s.label = (name) => { labels.push(name); return {}; };
        const ctx = { area, s, features: [] };
        const gates = JSON.stringify(area.gates);
        area.build({ ...ctx, theme: THEMES[area.theme], interactables: [] });
        assert.ok(group.getObjectByName('Detailed steam locomotive'));
        assert.ok(group.children.some(child => child.name.includes('Platform pillar')));
        assert.equal(JSON.stringify(area.gates), gates);
        // Trains are solid scenery, not ghost meshes: both the King's Cross
        // trains and the static Hogwarts Express cars must prevent walking through.
        assert.ok(s.colliders.length >= (id === 'kingsCross' ? 2 : 5),
            `${id}: train collision hulls must exist`);
        if (id === 'platform') assert.ok(labels.includes('9¾'));
    }
});

test('모든 영화 NPC의 대사가 각자의 성격과 업무에 맞게 구분된다', () => {
    const covered = [];
    for (const [world, cast] of Object.entries(CAST)) {
        for (const [id] of cast) {
            const result = characterConversation({ id }, { greeting: '기본 대화', topics: [] });
            assert.notEqual(result.greeting, '기본 대화', `${world}/${id}`);
            assert.ok(result.topics.length > 0, `${world}/${id}`);
            covered.push(id);
        }
    }
    assert.ok(covered.length >= 35);
});

test('인벤토리의 사용하기가 손에 든 음료와 동일한 F 행동을 호출한다', () => {
    const ui = readFileSync(new URL('../web/worlds/game-progression.js', import.meta.url), 'utf8');
    const items = readFileSync(new URL('../web/worlds/player-items.js', import.meta.url), 'utf8');
    const main = readFileSync(new URL('../web/main.js', import.meta.url), 'utf8');
    assert.match(ui, /movie-worlds-use-souvenir/);
    assert.match(items, /movie-worlds-use-souvenir/);
    assert.match(items, /if \(!use\(\)\)/);
    assert.match(main, /cam\.dist \* 0\.9/);
});