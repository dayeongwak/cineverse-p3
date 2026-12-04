
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  selectMapDestination,
  guardedRoomActivation,
} from '../web/worlds/map-navigation.js';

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

test(
  '102개 영화 장소의 지도 목적지가 모두 유효한 출입구 또는 안전한 기본 좌표로 연결됨',
  () => {
    let count = 0;

    for (
      const [world, layout] of
      Object.entries(layouts)
    ) {
      for (const area of layout.areas) {
        const origin = layout.entry;

        const target = selectMapDestination(
          layout,
          area.id,
          origin
        );

        assert.equal(
          target.target,
          area.id,
          `${world}/${area.id}`
        );

        assert.equal(
          target.effect,
          'map'
        );

        if (target.key !== undefined) {
          const arrival = area.gates.find(
            gate => gate.key === target.key
          );

          assert.ok(
            arrival,
            `${world}/${area.id}: 출입구 존재`
          );

          assert.equal(
            arrival.floor,
            0,
            `${world}/${area.id}: 지도 이동은 0층`
          );
        }

        count++;
      }
    }

    assert.equal(count, 102);

    assert.equal(
      selectMapDestination(
        layouts.mario,
        '__missing__'
      ),
      null
    );
  }
);

test(
  '같은 장소로 정상 이동하면 롤백을 실행하지 않음',
  () => {
    let done = 0;

    const result = guardedRoomActivation(
      () => ({ id: 'valid' }),

      room => {
        assert.equal(room.id, 'valid');
        done++;
      },

      () => {
        throw Error(
          'rollback should not run'
        );
      }
    );

    assert.equal(result.ok, true);
    assert.equal(done, 1);
  }
);

test(
  '목적지 준비 단계에서 오류가 발생하면 원래 상태를 복원함',
  () => {
    const state = {
      room: 'great',
      visible: true,
    };

    const result = guardedRoomActivation(
      () => {
        throw new Error(
          'shader compilation failed'
        );
      },

      () => {
        state.room = 'new';
      },

      () => {
        state.room = 'great';
        state.visible = true;
      }
    );

    assert.equal(result.ok, false);

    assert.match(
      result.error.message,
      /shader compilation failed/
    );

    assert.deepEqual(
      state,
      {
        room: 'great',
        visible: true,
      }
    );
  }
);

test(
  '새 장소 활성화 도중 오류가 발생해도 이전 장소로 롤백함',
  () => {
    const state = {
      room: 'platform',
      cover: false,
    };

    const result = guardedRoomActivation(
      () => 'iceHall',

      next => {
        state.room = next;
        state.cover = true;

        throw new Error(
          'camera failed'
        );
      },

      () => {
        state.room = 'platform';
        state.cover = false;
      }
    );

    assert.equal(result.ok, false);

    assert.deepEqual(
      state,
      {
        room: 'platform',
        cover: false,
      }
    );
  }
);

test(
  '게임 지도 루프에 실패 복구, 로딩 화면 종료 및 다시 시도 안내가 연결됨',
  () => {
    const src = readFileSync(
      new URL(
        '../web/portal-travel-core.js',
        import.meta.url
      ),
      'utf8'
    );

    assert.match(
      src,
      /function failMapTravel\(error\)/
    );

    assert.match(
      src,
      /cover\.hidden = true/
    );

    assert.match(
      src,
      /clearMapTravel\(\)/
    );

    assert.match(
      src,
      /guardedRoomActivation\(/
    );

    assert.match(
      src,
      /return failMapTravel\(error\)/
    );

    const app = readFileSync(
      new URL(
        '../web/main.js',
        import.meta.url
      ),
      'utf8'
    );

    assert.match(
      app,
      /renderer\.setAnimationLoop\(\(\) => \{/
    );

    assert.match(
      app,
      /\[Movie Worlds\] 일시적인 업데이트\/렌더링 오류/
    );

    assert.match(
      app,
      /webglcontextlost/
    );
  }
);
