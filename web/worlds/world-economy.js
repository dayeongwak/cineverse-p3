
import {
    FILM_SCENE_QUESTS,
} from './film-quests.js';
import { ITEMS } from './item-models.js';

// 다섯 영화 공통 진행도.
// 이미 지급한 보상 ID는 다시 지급하지 않는다.
export const SHOP = Object.freeze({
    canvas: {
        name: '기본 캔버스 가방',
        price: 0,
        kind: 'bag',
    },
    leather: {
        name: '빈티지 가죽 가방',
        price: 90,
        kind: 'bag',
    },
    star: {
        name: '별빛 탐험 가방',
        price: 220,
        kind: 'bag',
    },
    crystal: {
        name: '크리스털 왕실 가방',
        price: 450,
        kind: 'bag',
    },
    broom: {
        name: '마법 빗자루 이용권',
        price: 350,
        kind: 'gear',
    },
});

const WORLDS = [
    'wizard',
    'spirit',
    'emotion',
    'mario',
    'frozen',
];

const MILESTONES = [
    ['house', s => !!s.hogwartsHouse, 80, 65],
    ['quidditch', s => s.quidditchWins > 0, 125, 110],
    ['chores', s => s.spiritChores, 95, 75],
    ['emotionFriends', s => s.emotionTogether, 100, 90],
    ['frozenFriends', s => s.frozenTogether, 100, 90],
    ['kartWin', s => s.heroKartWins > 0, 115, 100],
    ['kartLap', s => s.bestKartLap !== null, 60, 55],
    ['jumpWin', s => s.marioJumpWins > 0, 100, 85],
    ['levitation', s => s.levitationUses > 0, 90, 80],
];

const COLLECTIONS = [
    ['wizard', 'runes', 35, 25],
    ['spirit', 'lanterns', 35, 25],
    ['emotion', 'memories', 35, 25],
    ['mario', 'marioCoins', 35, 25],
];

export function levelForXP(xp) {
    let level = 1;

    while (
        level < 100 &&
        xp >= 100 * level * (level + 1) / 2
    ) {
        level++;
    }

    return level;
}

export function normalizeEconomy(saved, state) {
    state.xp = Number.isSafeInteger(saved?.xp)
        ? Math.max(0, Math.min(1e7, saved.xp))
        : 0;

    state.coins = Number.isSafeInteger(saved?.coins)
        ? Math.max(0, Math.min(1e7, saved.coins))
        : 0;

    state.rewarded = Array.isArray(saved?.rewarded)
        ? [
            ...new Set(
                saved.rewarded.filter(
                    x => typeof x === 'string' && x.length < 60
                )
            ),
        ].slice(0, 500)
        : [];

    state.shopOwned = [
        'canvas',
        ...new Set(
            (
                Array.isArray(saved?.shopOwned)
                    ? saved.shopOwned
                    : []
            ).filter(
                x => Object.hasOwn(SHOP, x) && x !== 'canvas'
            )
        ),
    ];

    state.bagStyle =
        state.shopOwned.includes(saved?.bagStyle) &&
            SHOP[saved.bagStyle]?.kind === 'bag'
            ? saved.bagStyle
            : 'canvas';

    return state;
}

export function awardCompletedMissions(state) {
    const unlocked = new Set(state.rewarded);
    const newRewards = [];

    function grant(id, xp, coins) {
        if (unlocked.has(id)) {
            return;
        }

        unlocked.add(id);

        state.xp += xp;
        state.coins += coins;

        newRewards.push({
            id,
            xp,
            coins,
        });
    }

    // 기존 영화 활동 보상
    for (
        const [id, condition, xp, coins] of
        MILESTONES
    ) {
        if (condition(state)) {
            grant(`mission:${id}`, xp, coins);
        }
    }

    // 기존 수집품 보상
    for (
        const [world, field, xp, coins] of
        COLLECTIONS
    ) {
        for (const item of state[field] ?? []) {
            if (typeof item === 'string') {
                grant(
                    `collection:${world}:${item}`,
                    xp,
                    coins
                );
            }
        }
    }

    // 새 영화별 장면 미션 11개 보상
    for (const quest of FILM_SCENE_QUESTS) {
        if (
            state.sceneQuests?.includes(quest.id)
        ) {
            grant(
                `scene:${quest.id}`,
                quest.xp,
                quest.coins
            );
        }
    }

    // 기존 영화 스토리 보상
    for (const world of WORLDS) {
        for (
            let i = 1;
            i <= Math.min(
                16,
                state.storyChapters?.[world] ?? 0
            );
            i++
        ) {
            grant(
                `story:${world}:${i}`,
                55,
                45
            );
        }
    }

    state.rewarded = [...unlocked];

    return newRewards;
}

export function buyProduct(state, id) {
    const entry = SHOP[id];

    if (!entry) {
        return {
            ok: false,
            reason: '알 수 없는 상품이야.',
        };
    }

    if (state.shopOwned.includes(id)) {
        if (entry.kind === 'bag') {
            state.bagStyle = id;
        }

        return {
            ok: true,
            reason: '이미 가지고 있어. 가방은 착용했어.',
        };
    }

    if (state.coins < entry.price) {
        return {
            ok: false,
            reason: `${entry.price - state.coins}코인이 더 필요해.`,
        };
    }

    state.coins -= entry.price;
    state.shopOwned.push(id);

    if (entry.kind === 'bag') {
        state.bagStyle = id;
    }

    return {
        ok: true,
        reason: `${entry.name} 구매 완료!`,
    };
}

// 구매한 장비와 보관 중인 영화 소품을 하나의 인벤토리로 표시.
// 기존 소품의 3D 사용 동작은 player-items.js가 담당한다.
export function inventoryEntries(state) {
    const owned = new Set(state.shopOwned ?? ['canvas']);
    owned.add('canvas');

    const equipment = Object.entries(SHOP)
        .filter(([id]) => owned.has(id))
        .map(([id, item]) => ({
            id,
            name: item.name,
            kind: item.kind,
            icon: id === 'broom' ? '🧹' : ({
                canvas: '🎒',
                leather: '👜',
                star: '🌟',
                crystal: '💎',
            }[id] ?? '🎒'),
            equipped:
                item.kind === 'bag' &&
                state.bagStyle === id,
        }));

    const props = ITEMS
        .filter(spec =>
            ['bag', 'held'].includes(
                state.items?.[spec.id]?.place
            )
        )
        .map(spec => ({
            id: spec.id,
            name: spec.name,
            kind: 'prop',
            icon: ({
                wizard: '🪄',
                spirit: '🏮',
                emotion: '🔮',
                mario: '🍄',
                frozen: '❄️',
                lobby: '🍿',
            }[spec.world] ?? '🎁'),
            world: spec.world,
            place: state.items[spec.id].place,
        }));

    return [...equipment, ...props];
}

export function installEconomyUI(state, save) {
    if (
        typeof document === 'undefined' ||
        typeof document.createElement !== 'function' ||
        typeof document.getElementById !== 'function'
    ) {
        return null;
    }

    // 저장 시스템에서 한 번만 생성한다.
    if (document.getElementById('world-tools-dock')) {
        return null;
    }

    const style = document.createElement('style');
    style.id = 'world-tools-styles';

    style.textContent = `
      #world-tools-dock {
        position: fixed;
        z-index: 37;
        top: 72px;
        right: max(14px, env(safe-area-inset-right));
        display: flex;
        gap: 7px;
        align-items: stretch;
        justify-content: flex-end;
        width: max-content;
        max-width: calc(100vw - 26px);
        pointer-events: auto;
      }

      #world-tools-dock button {
        min-width: 86px;
        min-height: 38px;
        padding: 8px 11px;
        border: 1px solid #e9cda2;
        border-radius: 11px;
        background: #24283ce8;
        color: #fff2de;
        box-shadow: 0 5px 18px #0a10216b;
        font: 750 12px/1.25 system-ui,
          'Malgun Gothic', sans-serif;
        cursor: pointer;
        backdrop-filter: blur(7px);
      }

      #world-tools-dock button:hover,
      #world-tools-dock button:focus-visible {
        background: #47415b;
        outline: 2px solid #ffdfa8;
        outline-offset: 2px;
      }

      #world-tools-dock button[aria-expanded='true'] {
        background: #e6cc9e;
        color: #222638;
      }

      #world-tools-overlay[hidden] {
        display: none !important;
      }

      #world-tools-overlay {
        position: fixed;
        inset: 0;
        z-index: 114;
        padding: 16px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: #0a0e1cc4;
        backdrop-filter: blur(4px);
      }

      #world-tools-panel {
        width: min(750px, 100%);
        max-height: min(90vh, 90dvh);
        overflow: auto;
        box-sizing: border-box;
        background: linear-gradient(
          155deg,
          #323049,
          #202c38 70%,
          #1a2633
        );
        border: 1px solid #ecd2a4;
        border-radius: 20px;
        padding: clamp(15px, 3vw, 24px);
        box-shadow: 0 25px 70px #0408149a;
        color: #fff1df;
        font: 13px/1.5 system-ui,
          'Malgun Gothic', sans-serif;
      }

      #world-tools-panel button {
        border: 1px solid #a7b9bd8c;
        background: #364351;
        color: #fff0df;
        border-radius: 9px;
        min-height: 34px;
        padding: 7px 10px;
        font: 650 12px/1.3 system-ui, sans-serif;
        cursor: pointer;
      }

      #world-tools-panel button:hover {
        background: #4c5b6c;
      }

      #world-tools-panel button:disabled {
        opacity: .55;
        cursor: default;
      }

      #world-tools-panel button:focus-visible,
      #world-tools-dock button:focus-visible {
        outline: 2px solid #ffdda8;
        outline-offset: 2px;
      }

      .world-tools-head {
        display: flex;
        gap: 12px;
        justify-content: space-between;
        align-items: flex-start;
      }

      .world-tools-head h2 {
        margin: 0;
        font-size: 20px;
        color: #fff1d6;
      }

      .world-tools-head p {
        margin: 4px 0 0;
        color: #d6c9ba;
        font-size: 12px;
      }

      #world-tools-panel .world-tools-close {
        font-size: 18px;
        min-width: 37px;
      }

      .world-tools-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 17px 0;
      }

      .world-tools-stats span {
        padding: 7px 10px;
        background: #111a2b8a;
        border: 1px solid #d5b98b40;
        border-radius: 10px;
      }

      .world-tools-tabs {
        display: flex;
        gap: 8px;
        margin: 0 0 15px;
      }

      #world-tools-panel
      .world-tools-tabs button[aria-pressed='true'] {
        background: #e8cea3;
        border-color: #ffe5bd;
        color: #273040;
      }

      .world-inventory-filter {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }

      #world-tools-panel
      .world-inventory-filter button {
        min-height: 30px;
        padding: 5px 10px;
      }

      #world-tools-panel
      .world-inventory-filter button[aria-pressed='true'] {
        border-color: #eecf93;
        color: #ffe0a7;
        background: #50435e;
      }

      .world-inventory-grid {
        display: grid;
        grid-template-columns:
          repeat(4, minmax(0, 1fr));
        gap: 10px;
      }

      .world-inventory-slot {
        min-width: 0;
        min-height: 142px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        padding: 13px 8px 10px;
        border: 1px solid #a5b4be5c;
        border-radius: 13px;
        background: #172336a8;
        text-align: center;
        box-sizing: border-box;
      }

      .world-inventory-slot.is-equipped {
        border-color: #f0d39d;
        background: #4a3d4b85;
      }

      .world-inventory-icon {
        font-size: 30px;
        height: 44px;
        display: grid;
        place-content: center;
      }

      .world-inventory-slot strong {
        min-height: 37px;
        font-size: 12px;
        overflow-wrap: anywhere;
      }

      .world-inventory-slot small {
        color: #c5d5d8;
        margin-bottom: 8px;
      }

      #world-tools-panel
      .world-inventory-slot button {
        min-height: 29px;
        margin-top: auto;
        width: 100%;
      }

      .world-inventory-empty {
        padding: 23px;
        border: 1px dashed #9caeb086;
        border-radius: 12px;
        text-align: center;
        color: #d1d5d4;
      }

      .world-shop-grid {
        display: grid;
        grid-template-columns:
          repeat(2, minmax(0, 1fr));
        gap: 10px;
      }

      .world-shop-item {
        display: flex;
        gap: 12px;
        align-items: center;
        padding: 12px;
        min-width: 0;
        background: #162136bf;
        border: 1px solid #9eabbd64;
        border-radius: 13px;
      }

      .world-shop-icon {
        font-size: 29px;
        flex: 0 0 38px;
        text-align: center;
      }

      .world-shop-info {
        display: grid;
        gap: 3px;
        flex: 1;
        min-width: 0;
      }

      .world-shop-info strong {
        overflow-wrap: anywhere;
      }

      .world-shop-info small {
        color: #cbd0db;
      }

      #world-tools-panel .world-shop-item button {
        flex-shrink: 0;
      }

      .world-tools-note {
        color: #c2d0d7;
        font-size: 12px;
        margin: 14px 0 0;
      }

      .world-tools-status {
        min-height: 19px;
        margin: 11px 0 0;
        color: #ffe09f;
        font-size: 12px;
      }

      /*
       * 영화 세계 탐험 중에는 왼쪽 아래 HUD를 작게 접어
       * 다른 게임 안내가 가려지지 않도록 한다.
       */
      body.movie-world-exploring #hud {
        width: auto;
        max-width: max-content;
        padding: 5px;
        bottom: max(12px,
          env(safe-area-inset-bottom));
        left: max(12px,
          env(safe-area-inset-left));
        border-radius: 10px;
      }

      body.movie-world-exploring #hud .hud-title,
      body.movie-world-exploring #hud .hud-hint,
      body.movie-world-exploring #hud #fps,
      body.movie-world-exploring #hud .quality-line,
      body.movie-world-exploring #hud #graphics-note {
        display: none !important;
      }

      body.movie-world-exploring
      #hud #help-toggle {
        white-space: nowrap;
      }

      body.movie-photo-active #world-tools-dock {
        display: none !important;
      }

      @media(max-width: 620px) {
        #world-tools-dock {
          gap: 5px;
        }

        #world-tools-dock button {
          min-width: 73px;
          min-height: 34px;
          padding: 7px 8px;
          font-size: 11px;
        }

        .world-inventory-grid {
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
        }

        .world-shop-grid {
          grid-template-columns: 1fr;
        }
      }
    `;

    document.head.append(style);

    function make(tag, className = '', text = '') {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text) {
            element.textContent = text;
        }

        return element;
    }

    function button(label, action) {
        const element = make('button', '', label);
        element.type = 'button';
        element.addEventListener('click', action);

        return element;
    }

    // 미니맵 아래에 가방·상점 버튼을 나란히 배치
    const dock = make('nav');
    dock.id = 'world-tools-dock';
    dock.setAttribute('aria-label', '가방과 상점');

    const inventoryButton = button(
        '🎒 가방 I',
        () => toggle('inventory')
    );

    const shopButton = button(
        '🛍️ 상점',
        () => toggle('shop')
    );

    inventoryButton.id = 'world-inventory-button';
    shopButton.id = 'world-shop-button';

    inventoryButton.setAttribute(
        'aria-haspopup',
        'dialog'
    );

    shopButton.setAttribute(
        'aria-haspopup',
        'dialog'
    );

    inventoryButton.setAttribute(
        'aria-expanded',
        'false'
    );

    shopButton.setAttribute(
        'aria-expanded',
        'false'
    );

    dock.append(inventoryButton, shopButton);

    const overlay = make('div');
    overlay.id = 'world-tools-overlay';
    overlay.hidden = true;

    const panel = make('section');
    panel.id = 'world-tools-panel';

    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute(
        'aria-label',
        '가방 인벤토리와 상점'
    );

    overlay.append(panel);
    document.body.append(dock, overlay);

    let mode = null;
    let filter = 'all';
    let returnFocus = inventoryButton;
    let statusMessage = '';

    // 미니맵의 실제 높이를 기준으로 버튼 위치 조정
    function positionDock() {
        const mini = document.getElementById(
            'world-map-small'
        );

        const inWorld = Boolean(
            mini &&
            !mini.hidden &&
            mini.getBoundingClientRect().height > 0
        );

        document.body.classList.toggle(
            'movie-world-exploring',
            inWorld
        );

        const bottomOfMap = inWorld
            ? mini.getBoundingClientRect().bottom + 10
            : 71;

        const space =
            (globalThis.innerHeight ?? 800) -
            dock.offsetHeight -
            12;

        dock.style.top =
            `${Math.round(
                Math.max(
                    12,
                    Math.min(bottomOfMap, space)
                )
            )}px`;

        dock.style.right = inWorld
            ? `${Math.max(
                8,
                Math.round(
                    (globalThis.innerWidth ?? 1024) -
                    mini.getBoundingClientRect().right
                )
            )}px`
            : 'max(14px, env(safe-area-inset-right))';
    }

    // 지도가 나중에 생성되어도 자동으로 위치 갱신
    positionDock();

    globalThis.setInterval?.(
        positionDock,
        350
    );

    globalThis.addEventListener?.(
        'resize',
        positionDock
    );

    function close() {
        if (overlay.hidden) return;

        overlay.hidden = true;
        mode = null;

        inventoryButton.setAttribute(
            'aria-expanded',
            'false'
        );

        shopButton.setAttribute(
            'aria-expanded',
            'false'
        );

        returnFocus?.focus?.();
    }

    function open(next) {
        // 지도 전체 화면이 열려 있으면 먼저 닫는다.
        const largeMap = document.getElementById(
            'world-map-overlay'
        );

        if (largeMap && !largeMap.hidden) {
            document.getElementById(
                'world-map-close'
            )?.click();
        }

        returnFocus = next === 'inventory'
            ? inventoryButton
            : shopButton;

        mode = next;
        statusMessage = '';
        overlay.hidden = false;

        inventoryButton.setAttribute(
            'aria-expanded',
            String(mode === 'inventory')
        );

        shopButton.setAttribute(
            'aria-expanded',
            String(mode === 'shop')
        );

        // 게임 이동 키가 눌린 상태로 남지 않도록
        globalThis.dispatchEvent?.(
            new Event('blur')
        );

        draw();

        panel.querySelector(
            '.world-tools-close'
        )?.focus();
    }

    function toggle(next) {
        if (!overlay.hidden && mode === next) {
            close();
        } else {
            open(next);
        }
    }

    overlay.addEventListener(
        'click',
        event => {
            if (event.target === overlay) {
                close();
            }
        }
    );

    // 기존 I키 인벤토리와 새 인벤토리 중복 실행 방지
    globalThis.addEventListener?.(
        'keydown',
        event => {
            if (
                overlay.hidden &&
                event.code === 'KeyI' &&
                !event.repeat
            ) {
                const tag = event.target?.tagName;

                if (
                    [
                        'INPUT',
                        'TEXTAREA',
                        'SELECT',
                    ].includes(tag) ||
                    event.target?.isContentEditable ||
                    document.body.classList.contains(
                        'movie-photo-active'
                    ) ||
                    document.getElementById(
                        'help-panel'
                    )?.hidden === false ||
                    document.querySelector(
                        '.wardrobe-backdrop'
                    )?.hidden === false
                ) {
                    return;
                }

                event.preventDefault();
                event.stopImmediatePropagation();

                open('inventory');
                return;
            }

            if (overlay.hidden) return;

            if (
                event.code === 'Escape' ||
                (
                    event.code === 'KeyI' &&
                    mode === 'inventory'
                )
            ) {
                event.preventDefault();
                event.stopImmediatePropagation();
                close();
            } else if (
                ![
                    'Tab',
                    'ShiftLeft',
                    'ShiftRight',
                ].includes(event.code)
            ) {
                // 인벤토리나 상점이 열려 있는 동안
                // 캐릭터 이동 입력 방지
                event.stopImmediatePropagation();
            }
        },
        true
    );

    globalThis.addEventListener?.(
        'movie-worlds-toggle-inventory',
        () => toggle('inventory')
    );

    globalThis.addEventListener?.(
        'movie-worlds-inventory-result',
        event => {
            statusMessage =
                event.detail?.message ?? '';

            if (
                !overlay.hidden &&
                mode === 'inventory'
            ) {
                draw();
            }
        }
    );

    function notify(text) {
        statusMessage = text;
        draw();
    }

    function stats() {
        const row = make(
            'div',
            'world-tools-stats'
        );

        const level = levelForXP(
            state.xp ?? 0
        );

        row.append(
            make(
                'span',
                '',
                `⭐ 레벨 ${level}`
            ),

            make(
                'span',
                '',
                `✨ ${state.xp ?? 0} XP`
            ),

            make(
                'span',
                '',
                `🪙 ${state.coins ?? 0} 코인`
            )
        );

        return row;
    }

    function itemTile(item) {
        const tile = make(
            'div',
            'world-inventory-slot'
        );

        if (item.equipped) {
            tile.classList.add('is-equipped');
        }

        tile.append(
            make(
                'span',
                'world-inventory-icon',
                item.icon
            ),

            make(
                'strong',
                '',
                item.name
            )
        );

        if (item.kind === 'bag') {
            tile.append(
                make(
                    'small',
                    '',
                    item.equipped
                        ? '장착 중'
                        : '가방 디자인'
                )
            );

            const equip = button(
                item.equipped
                    ? '착용 중'
                    : '착용하기',
                () => {
                    state.bagStyle = item.id;

                    save();

                    globalThis.dispatchEvent?.(
                        new Event(
                            'movie-worlds-bag-change'
                        )
                    );

                    notify(
                        `${item.name}을(를) 착용했어.`
                    );
                }
            );

            equip.disabled = item.equipped;
            tile.append(equip);

        } else if (item.kind === 'gear') {
            tile.append(
                make(
                    'small',
                    '',
                    '모든 세계 공통 장비'
                )
            );

            const hint = button(
                '사용 방법',
                () => {
                    notify(
                        '🧹 실외에서 B · Space 상승 · Q 하강 · E 착륙'
                    );
                }
            );

            tile.append(hint);

        } else {
            tile.append(
                make(
                    'small',
                    '',
                    item.place === 'held'
                        ? '손에 들고 있음'
                        : '인벤토리에 보관 중'
                )
            );

            const action = button(
                item.place === 'held'
                    ? '사용: F'
                    : '손에 들기',
                () => {
                    if (item.place === 'held') {
                        notify(
                            '게임 화면으로 돌아가 F키를 누르면 사용할 수 있어.'
                        );

                        return;
                    }

                    // 실제 3D 소품을 손에 장착하도록 요청
                    globalThis.dispatchEvent?.(
                        new CustomEvent(
                            'movie-worlds-equip-souvenir',
                            {
                                detail: {
                                    id: item.id,
                                },
                            }
                        )
                    );
                }
            );

            tile.append(action);
        }

        return tile;
    }

    function drawInventory(container) {
        const tabs = make(
            'div',
            'world-inventory-filter'
        );

        for (
            const [id, label] of [
                ['all', '전체'],
                ['bag', '가방'],
                ['gear', '장비'],
                ['prop', '소품'],
            ]
        ) {
            const tab = button(
                label,
                () => {
                    filter = id;
                    draw();
                }
            );

            tab.setAttribute(
                'aria-pressed',
                String(filter === id)
            );

            tabs.append(tab);
        }

        container.append(tabs);

        const list = inventoryEntries(state).filter(
            item =>
                filter === 'all' ||
                item.kind === filter
        );

        if (list.length === 0) {
            container.append(
                make(
                    'p',
                    'world-inventory-empty',
                    '아직 이 종류의 아이템이 없어. 영화 세계의 미션을 완료하거나 상점에서 구매해 봐.'
                )
            );
        } else {
            const grid = make(
                'div',
                'world-inventory-grid'
            );

            grid.append(
                ...list.map(itemTile)
            );

            container.append(grid);
        }

        container.append(
            make(
                'p',
                'world-tools-note',
                '가방·장비는 모든 세계에서 소유 상태가 유지돼. 영화별 소품은 원래 세계에서만 손에 꺼낼 수 있어.'
            )
        );
    }

    function drawShop(container) {
        const grid = make(
            'div',
            'world-shop-grid'
        );

        for (
            const [id, item] of
            Object.entries(SHOP)
        ) {
            const owned =
                state.shopOwned?.includes(id);

            const row = make(
                'div',
                'world-shop-item'
            );

            row.append(
                make(
                    'span',
                    'world-shop-icon',
                    id === 'broom'
                        ? '🧹'
                        : ({
                            canvas: '🎒',
                            leather: '👜',
                            star: '🌟',
                            crystal: '💎',
                        }[id] ?? '🎁')
                )
            );

            const info = make(
                'div',
                'world-shop-info'
            );

            info.append(
                make(
                    'strong',
                    '',
                    item.name
                ),

                make(
                    'small',
                    '',
                    owned
                        ? '이미 구매함 · 인벤토리에서 확인'
                        : `${item.price} 코인`
                )
            );

            const action = button(
                owned
                    ? '보유 중'
                    : '구매',
                () => {
                    const response = buyProduct(
                        state,
                        id
                    );

                    if (response.ok) {
                        save();
                    }

                    notify(
                        response.reason
                    );
                }
            );

            action.disabled = Boolean(owned);

            row.append(info, action);
            grid.append(row);
        }

        container.append(grid);

        container.append(
            make(
                'p',
                'world-tools-note',
                '상점은 구매 전용이야. 구매한 아이템은 🎒 가방의 인벤토리에 자동으로 들어가.'
            )
        );
    }

    function draw() {
        if (overlay.hidden) return;

        inventoryButton.setAttribute(
            'aria-expanded',
            String(mode === 'inventory')
        );

        shopButton.setAttribute(
            'aria-expanded',
            String(mode === 'shop')
        );

        panel.replaceChildren();

        const header = make(
            'div',
            'world-tools-head'
        );

        const headings = make('div');

        headings.append(
            make(
                'h2',
                '',
                mode === 'inventory'
                    ? '🎒 여행 가방'
                    : '🛍️ 영화 세계 상점'
            ),

            make(
                'p',
                '',
                mode === 'inventory'
                    ? '모든 세계에서 획득한 아이템을 관리해.'
                    : '미션으로 모은 코인으로 아이템을 구매해.'
            )
        );

        const closeButton = button(
            '×',
            close
        );

        closeButton.className =
            'world-tools-close';

        closeButton.setAttribute(
            'aria-label',
            '닫기'
        );

        header.append(
            headings,
            closeButton
        );

        panel.append(
            header,
            stats()
        );

        const tabs = make(
            'div',
            'world-tools-tabs'
        );

        for (
            const [id, text] of [
                ['inventory', '🎒 가방'],
                ['shop', '🛍️ 상점'],
            ]
        ) {
            const tab = button(
                text,
                () => {
                    mode = id;
                    filter = 'all';
                    statusMessage = '';
                    draw();
                }
            );

            tab.setAttribute(
                'aria-pressed',
                String(mode === id)
            );

            tabs.append(tab);
        }

        panel.append(tabs);

        if (mode === 'inventory') {
            drawInventory(panel);
        } else {
            drawShop(panel);
        }

        const status = make(
            'p',
            'world-tools-status',
            statusMessage
        );

        status.setAttribute(
            'role',
            'status'
        );

        panel.append(status);
    }

    return {
        open,
        close,
        draw,

        inventoryEntries: () =>
            inventoryEntries(state),
    };
}
