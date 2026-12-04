
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    createWorldSave,
} from '../web/worlds/world-save.js';

import {
    buyProduct,
    inventoryEntries,
    levelForXP,
} from '../web/worlds/world-economy.js';

function storage() {
    let value = null;

    return {
        getItem() {
            return value;
        },

        setItem(_key, next) {
            value = next;
        },
    };
}

test(
    '기본 가방만 지급하고 구매하지 않은 상품은 인벤토리에 표시하지 않음',
    () => {
        const state = createWorldSave(
            storage()
        ).state;

        assert.deepEqual(
            inventoryEntries(state).map(
                item => item.id
            ),
            ['petUpgrade','canvas']
        );

        assert.equal(
            inventoryEntries(state)[0].equipped,
            true
        );
    }
);

test(
    '구매한 가방·빗자루와 보관한 영화 소품을 한 인벤토리에 표시',
    () => {
        const saveFile = storage();
        const progress = createWorldSave(saveFile);
        const { state } = progress;

        state.coins = 900;

        assert.equal(
            buyProduct(state, 'star').ok,
            true
        );

        assert.equal(
            buyProduct(state, 'broom').ok,
            true
        );

        state.items['gift-feather'] = {
            place: 'bag',
        };

        state.items['gift-snowflake'] = {
            place: 'held',
        };

        state.items['popcorn'] = {
            place: 'used',
        };

        const ids = inventoryEntries(state).map(
            item => item.id
        );

        assert.deepEqual(ids, [
            'petUpgrade',
            'canvas',
            'star',
            'broom',
            'gift-feather',
            'gift-snowflake',
        ]);

        assert.equal(
            inventoryEntries(state).find(
                item => item.id === 'star'
            ).equipped,
            true
        );

        assert.equal(
            inventoryEntries(state).find(
                item => item.id === 'broom'
            ).kind,
            'gear'
        );

        const coins = state.coins;

        progress.save();

        const restored = createWorldSave(
            saveFile
        ).state;

        assert.equal(
            restored.coins,
            coins
        );

        assert.equal(
            restored.bagStyle,
            'star'
        );

        assert.deepEqual(
            inventoryEntries(restored).map(
                item => item.id
            ),
            ids
        );

        assert.ok(
            levelForXP(restored.xp) >= 1
        );
    }
);

test(
    '코인이 부족하면 구매 불가, 재구매 시 코인 차감 없음',
    () => {
        const state = createWorldSave(
            storage()
        ).state;

        assert.equal(
            buyProduct(state, 'crystal').ok,
            false
        );

        state.coins = 500;

        assert.equal(
            buyProduct(state, 'crystal').ok,
            true
        );

        assert.equal(
            state.coins,
            50
        );

        assert.equal(
            buyProduct(state, 'crystal').ok,
            true
        );

        assert.equal(
            state.coins,
            50
        );

        assert.equal(
            state.bagStyle,
            'crystal'
        );
    }
);
