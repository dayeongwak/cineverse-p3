
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    collisionSplit,
    actorMass,
} from '../web/worlds/interworld-gameplay.js';

import {
    FILM_SCENE_QUESTS,
    questRows,
} from '../web/worlds/film-quests.js';

import {
    createWorldSave,
} from '../web/worlds/world-save.js';

import {
    buyProduct,
    levelForXP,
} from '../web/worlds/world-economy.js';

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

const worlds = {
    wizard: hogwartsLayout,
    spirit: spiritedLayout,
    emotion: emotionLayout,
    mario: marioLayout,
    frozen: frozenLayout,
};

test(
    '무게가 크게 다른 캐릭터는 가벼운 쪽이 더 밀리고 심하면 넘어짐',
    () => {
        const heavy = actorMass(
            2.6,
            'bowser'
        );

        const light = actorMass(
            1.4,
            'toad'
        );

        const hit = collisionSplit(
            light,
            heavy,
            .32,
            4
        );

        assert.ok(hit.a > hit.b * 4);

        assert.equal(
            hit.toppleA,
            true
        );

        assert.equal(
            hit.toppleB,
            false
        );

        const peer = collisionSplit(
            80,
            80,
            .34,
            2
        );

        assert.equal(
            peer.a,
            peer.b
        );
    }
);

test(
    '일곱 개 새 장소가 실제 게이트로 연결되며 기존 다섯 영화와 장소 유지',
    () => {
        const added = [
            'owlery',
            'nightMarket',
            'coreVault',
            'toadMarket',
            'bowserDungeon',
            'iceGarden',
            'reindeerStable',
        ];

        const all = Object.values(worlds)
            .flatMap(layout => layout.areas);

        assert.equal(
            all.length,
            102
        );

        for (const id of added) {
            const room = all.find(
                area => area.id === id
            );

            assert.ok(room, id);

            assert.ok(
                room.gates.length,
                `no exit ${id}`
            );

            const parent = Object.values(worlds)
                .find(
                    layout => layout.byId[id]
                );

            assert.ok(
                parent.areas.some(
                    area => area.gates.some(
                        gate => gate.target === id
                    )
                )
            );
        }
    }
);

test('추가 심부름 11개가 세 영화에 더 이상 배치되지 않음',()=>{
  assert.equal(FILM_SCENE_QUESTS.length,0);
  for (const world of ['wizard','mario','frozen'])
    assert.deepEqual(questRows(world,{sceneQuests:['wizard-owl','mario-bowser']}),[]);
});

test('기존 저장 데이터의 삭제된 심부름은 새 코인과 경험치를 주지 않음',()=>{
  const storage={data:null,getItem(){return this.data;},setItem(_,v){this.data=v;}};
  const progress=createWorldSave(storage);
  progress.state.sceneQuests.push('mario-bowser','wizard-owl');
  const xp=progress.state.xp,coins=progress.state.coins;
  const awards=progress.save();
  assert.equal(progress.state.xp,xp);
  assert.equal(progress.state.coins,coins);
  assert.ok(progress.state.sceneQuests.includes('wizard-owl'));
  assert.ok(awards.every(r=>!r.id.startsWith('scene:')));
});

test(
    '다른 세계에서 B 빗자루, Z 앉기/X 눕기/Space 일어서기·점프 동작',
    async () => {
        const THREE = await import('three');

        const {
            createInterworldGameplay,
        } = await import(
            '../web/worlds/interworld-gameplay.js'
        );

        const player = {
            obj: new THREE.Group(),
            radius: .35,
            cameraHeight: 1.4,
            colliders: [],
        };

        Object.defineProperty(
            player,
            'pos',
            {
                get() {
                    return this.obj.position;
                },
            }
        );

        const log = [];

        const broom = {
            active: false,

            start(room) {
                this.active = true;
                log.push('broom');
            },
        };

        const avatar = {
            activeTheme: 'wizard',
            action() { },
        };

        const progress = {
            state: {
                shopOwned: [
                    'canvas',
                    'broom',
                ],
            },
        };

        const system = createInterworldGameplay({
            player,
            avatar,
            progress,
            broom,
            notify: message => log.push(message),
        });

        const room = {
            area: {
                id: 'mushroom',
                width: 25,
                depth: 25,
                indoor: false,
            },

            cast: {
                actors: [],
            },
        };

        const context = {
            room,
            world: 'mario',
            floor: 0,
            locked: false,
        };

        system.update(
            .016,
            context
        );

        assert.equal(
            system.key(
                {
                    code: 'KeyZ',
                    repeat: false,
                },
                context
            ),
            true
        );

        assert.equal(
            system.controlsLocked,
            true
        );

        system.update(
            .15,
            context
        );

        assert.ok(
            player.obj.scale.y < .9
        );

        assert.equal(
            system.key(
                {
                    code: 'Space',
                    repeat: false,
                },
                context
            ),
            true
        );

        assert.equal(
            system.controlsLocked,
            false
        );

        system.update(
            .4,
            context
        );

        assert.equal(
            system.key(
                {
                    code: 'KeyX',
                    repeat: false,
                },
                context
            ),
            true
        );

        system.update(
            .15,
            context
        );

        assert.equal(
            system.controlsLocked,
            true
        );

        assert.equal(
            system.key(
                {
                    code: 'KeyX',
                    repeat: false,
                },
                context
            ),
            true
        );

        assert.equal(
            system.controlsLocked,
            false
        );

        assert.equal(
            system.key(
                {
                    code: 'KeyB',
                    repeat: false,
                },
                context
            ),
            true
        );

        assert.equal(
            broom.active,
            true
        );

        assert.ok(
            log.includes('broom')
        );
    }
);

test(
    '플레이어와 NPC가 같은 위치에 있으면 서로 겹치지 않고 밀림',
    async () => {
        const THREE = await import('three');

        const {
            createInterworldGameplay,
        } = await import(
            '../web/worlds/interworld-gameplay.js'
        );

        const player = {
            obj: new THREE.Group(),
            radius: .35,
            cameraHeight: 1.4,
            colliders: [],
        };

        Object.defineProperty(
            player,
            'pos',
            {
                get() {
                    return this.obj.position;
                },
            }
        );

        const actor = {
            id: 'toad',
            height: 1.5,
            model: new THREE.Group(),
        };

        const scene = new THREE.Group();
        scene.add(actor.model);

        actor.model.position.set(
            .10,
            0,
            .05
        );

        const room = {
            area: {
                id: 'mushroom',
                width: 30,
                depth: 30,
            },

            cast: {
                actors: [actor],
            },
        };

        const system = createInterworldGameplay({
            player,
            avatar: null,

            progress: {
                state: {
                    shopOwned: [],
                },
            },

            broom: {
                active: false,
            },

            notify() { },
        });

        system.update(
            .05,
            {
                room,
                world: 'mario',
                floor: 0,
                locked: false,
            }
        );

        assert.ok(
            player.pos.distanceTo(
                actor.model.position
            ) > .2
        );

        assert.ok(
            actor.model.position.x > .10
        );
    }
);

test('세 영화에는 이전 심부름 수정과 E 한 번으로 완료되는 3D 미션이 나타나지 않음',async()=>{
  const THREE=await import('three');
  const {createStage}=await import('../web/worlds/stage.js');
  const {installSceneQuests}=await import('../web/worlds/film-quests.js');
  for(const [world,area] of [['wizard','owlery'],['mario','peachGallery'],['frozen','iceGarden']]) {
    const group=new THREE.Group();const s=createStage(group,[]);
    const room={group,s,features:[],interactables:[],area:{id:area}};
    installSceneQuests(room,world,{});
    assert.equal(room.interactables.length,0);
    assert.equal(room.features.length,0);
  }
});

