import { readWardrobe } from './avatar-style.js';
import { installProgressUI } from './game-progression.js';

import {
  normalizeEconomy,
  awardCompletedMissions,
  installEconomyUI, applyDiscoveryReward, consumePetScanCharge,
  collectWorldLoot, grantMiniGameReward, developFilmPhoto, openSecretCache, discoverFilmRelic,
} from './world-economy.js';

const SAVE_KEY = 'movie-worlds-progress-v1';

function knownStrings(values) {
  return Array.isArray(values)
    ? [
      ...new Set(
        values.filter(
          value =>
            typeof value === 'string' &&
            value.length <= 32
        )
      ),
    ]
    : [];
}

function readFixtures(value) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(
        ([key, state]) =>
          /^[a-z0-9-]{3,40}$/.test(key) &&
          typeof state === 'boolean'
      )
      .slice(0, 128)
  );
}

function readItems(value) {
  if (
    !value ||
    typeof value !== 'object'
  ) {
    return {};
  }

  const entries = [];

  const activeItems = new Set(['popcorn','juice','library-book','practice-wand',
    'mushroom-snack','snowball','gift-feather','gift-mushroom','gift-snowflake']);
  for (
    const [key, item] of
    Object.entries(value)
  ) {
    if (!activeItems.has(key)) continue;
    if (
      !/^[a-z-]{2,24}$/.test(key) ||
      !item ||
      typeof item !== 'object'
    ) {
      continue;
    }

    if (
      item.place === 'held' ||
      item.place === 'used' ||
      item.place === 'bag'
    ) {
      entries.push([
        key,
        { place: item.place },
      ]);
    }

    if (
      item.place === 'ground' &&
      /^[a-zA-Z]{2,24}$/.test(item.area) &&
      [
        item.x,
        item.y,
        item.z,
      ].every(
        n =>
          Number.isFinite(n) &&
          Math.abs(n) <= 60
      )
    ) {
      // Older versions placed snack props above a counter on the RIGHT wall.
      // That counter no longer exists. Migrate only the exact obsolete spawn;
      // preserve manually dropped items and all non-ground inventory records.
      const legacySnack = key === 'popcorn'
        ? { oldX: 12.83, oldZ: 7.76, x: -20.43, z: 0.95 }
        : key === 'juice'
          ? { oldX: 16.20, oldZ: 7.76, x: -20.43, z: 2.55 }
          : null;
      const fromOldCounter = item.area === 'cinema' && legacySnack &&
        Math.abs(item.x - legacySnack.oldX) < 0.32 &&
        Math.abs(item.z - legacySnack.oldZ) < 0.32;
      entries.push([
        key,
        {
          place: 'ground',
          area: item.area,
          x: fromOldCounter ? legacySnack.x : item.x,
          y: fromOldCounter ? 1.235 : item.y,
          z: fromOldCounter ? legacySnack.z : item.z,
        },
      ]);
    }
  }

  return Object.fromEntries(entries);
}

export function createWorldSave(storage) {
  let saved;

  try {
    storage ??= globalThis.localStorage;

    saved = JSON.parse(
      storage?.getItem(SAVE_KEY) ?? 'null'
    );
  } catch {
    saved = null;
  }

  const state = {
    ...readWardrobe(saved),

    items: readItems(saved?.items),

    fixtures: readFixtures(
      saved?.fixtures
    ),

    // The five roaming Hogwarts spells are learned independently of the
    // main story, and remain unlocked across rooms and browser restarts.
    wizardSpells: knownStrings(saved?.wizardSpells)
      .filter(id => ['lumos','leviosa','reparo','protego','expelliarmus'].includes(id)),

    runes: knownStrings(
      saved?.runes
    ),

    lanterns: knownStrings(
      saved?.lanterns
    ),

    memories: knownStrings(
      saved?.memories
    ),

    marioCoins: knownStrings(
      saved?.marioCoins
    ),

    sceneQuests: knownStrings(
      saved?.sceneQuests
    ),

    marioSpent:
      Number.isSafeInteger(saved?.marioSpent) &&
        saved.marioSpent >= 0 &&
        saved.marioSpent <= 4
        ? saved.marioSpent
        : 0,

    bestKartLap:
      Number.isFinite(saved?.bestKartLap) &&
        saved.bestKartLap > 0
        ? saved.bestKartLap
        : null,

    hogwartsHouse:
      [
        'gryffindor',
        'ravenclaw',
        'hufflepuff',
        'slytherin',
      ].includes(saved?.hogwartsHouse)
        ? saved.hogwartsHouse
        : null,

    quidditchBest:
      Number.isFinite(saved?.quidditchBest) &&
        saved.quidditchBest > 0
        ? saved.quidditchBest
        : null,

    quidditchWins:
      Number.isSafeInteger(saved?.quidditchWins) &&
        saved.quidditchWins >= 0
        ? Math.min(
          999,
          saved.quidditchWins
        )
        : 0,

    marioJumpBest:
      Number.isFinite(saved?.marioJumpBest) &&
        saved.marioJumpBest > 0
        ? saved.marioJumpBest
        : null,

    // A genuine Kong duel victory makes him an ally across sessions.
    // Existing saves are not silently promoted: the boss can be challenged
    // after the old jumping story as a standalone activity.
    marioKongAlly: saved?.marioKongAlly === true,

    marioJumpWins:
      Number.isSafeInteger(saved?.marioJumpWins) &&
        saved.marioJumpWins >= 0
        ? Math.min(
          999,
          saved.marioJumpWins
        )
        : 0,

    heroKartWins:
      Number.isSafeInteger(saved?.heroKartWins) &&
        saved.heroKartWins >= 0
        ? Math.min(
          999,
          saved.heroKartWins
        )
        : 0,

    frozenTogether:
      saved?.frozenTogether === true,

    storyChapters: Object.fromEntries(
      [
        'wizard',
        'mario',
        'frozen',
      ].map(
        world => [
          world,
          Number.isSafeInteger(
            saved?.storyChapters?.[world]
          )
            ? Math.min(
              16,
              Math.max(
                0,
                saved.storyChapters[world]
              )
            )
            : 0,
        ]
      )
    ),

    // Main-film chapters are triggered by the ! NPC, not by entering a room.
    // Separate from the older auto-play storyChapters for save compatibility.
    guidedStory: Object.fromEntries(
      ['wizard', 'spirit', 'emotion', 'mario', 'frozen'].map(world => [world,
        Number.isSafeInteger(saved?.guidedStory?.[world])
          ? Math.max(0, Math.min(saved.guidedStory[world], 16)) : 0,
      ])
    ),

    storyChoices: Object.fromEntries(
      Object.entries(
        saved?.storyChoices &&
          typeof saved.storyChoices === 'object' &&
          !Array.isArray(saved.storyChoices)
          ? saved.storyChoices
          : {}
      ).filter(
        ([world, choice]) =>
          [
            'wizard',
            'spirit',
            'emotion',
            'mario',
            'frozen',
          ].includes(world) &&
          typeof choice === 'string' &&
          /^[a-z]{2,16}$/.test(choice)
      )
    ),

    emotion:
      typeof saved?.emotion === 'string'
        ? saved.emotion
        : null,

    dusk: false,

    levitationUses:
      Number.isSafeInteger(saved?.levitationUses) &&
        saved.levitationUses > 0
        ? saved.levitationUses
        : 0,
  };

  normalizeEconomy(saved, state);

  // 기존 미션 완료 기록도 최초 한 번 보상 지급
  awardCompletedMissions(state);

  const save = () => {
    const newlyEarned =
      awardCompletedMissions(state);

    try {
      storage?.setItem(
        SAVE_KEY,
        JSON.stringify(state)
      );
    } catch {
      // 저장소 사용이 불가능한 경우에도 세션은 진행
    }

    globalThis.dispatchEvent?.(new Event('movie-worlds-progress-changed'));
    return newlyEarned;
  };

  // 공통 상점 UI는 한 번만 생성
  installEconomyUI(state, save);
  installProgressUI(state, save);
  let rewardToastTimer = null;
  function notifyExplorationReward(reward, label) {
    if (!reward || typeof document === 'undefined' || !document.body) return;
    let toast = document.getElementById('cineverse-discovery-reward');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'cineverse-discovery-reward';
      toast.setAttribute('role','status');
      toast.setAttribute('aria-live','polite');
      toast.style.cssText = 'position:fixed;top:136px;right:16px;left:auto;transform:none;z-index:100;' +
        'max-width:min(360px,calc(100vw - 24px));padding:11px 17px;text-align:left;' +
        'color:#ffedcb;background:#202d3ff0;border:1px solid #e5c68e;border-radius:15px;' +
        'font:700 13px/1.45 system-ui;box-shadow:0 10px 26px #0008;pointer-events:none';
      document.body.append(toast);
    }
    toast.textContent = `${label} · +${reward.coins}🪙 +${reward.xp}XP`;
    toast.hidden = false;
    globalThis.clearTimeout?.(rewardToastTimer);
    rewardToastTimer = globalThis.setTimeout?.(()=>{toast.hidden=true;},2300);
  }
  globalThis.addEventListener?.('movie-worlds-exploration-visit', event => {
    const d=event.detail ?? {};
    const reward = applyDiscoveryReward(state,'visit',d.world,d.area);
    if (reward) {save(); notifyExplorationReward(reward,'새로운 장소 발견');}
  });
  globalThis.addEventListener?.('movie-worlds-pet-discovery', event => {
    const d=event.detail ?? {};
    const reward = applyDiscoveryReward(state,'pet',d.world,d.area,
        `${d.kind ?? 'item'}:${d.name ?? ''}`);
    if (reward) {
      const loot=collectWorldLoot(state,d.world,`${d.area}:${d.kind??'place'}:${d.name??''}`,'pet');
      save();notifyExplorationReward(reward,`🐾 ${d.name ?? '새로운 단서'}`);
      if(loot)notifyExplorationReward({coins:loot.coins||0,xp:0},loot.overflow
        ? `🎒 가방이 가득 차서 ${loot.coins}코인으로 교환`:
          `🎒 ${loot.item.name} ${loot.count}개 가방에 보관`);
    }
  });
  globalThis.addEventListener?.('cineverse-film-relic-discovered',event=>{
    const {world,area}=event.detail||{};
    const reward=discoverFilmRelic(state,world,area);
    if(reward){save();notifyExplorationReward(reward,
      `🔎 숨겨진 영화 유물${reward.item?' · '+reward.item.name:''}`);}
  });
  globalThis.addEventListener?.('cineverse-secret-chest-opened',event=>{
    const {world,area}=event.detail||{};
    const result=openSecretCache(state,world,area);
    if(result){save();notifyExplorationReward(result,`🗝️ 비밀 보물상자${result.item?` · ${result.item.name}`:''}`);}
  });
  globalThis.addEventListener?.('cineverse-photo-saved', event=>{
    const photo=developFilmPhoto(state,event.detail);
    if(photo){save();notifyExplorationReward({coins:0,xp:0},'📸 사진을 가방에 보관했어 · 판매 가능');}
  });
  globalThis.addEventListener?.('cineverse-minigame-finished', event=>{
    const d=event.detail||{};
    const reward=grantMiniGameReward(state,d.world,d.score,d.session);
    if(reward){save();notifyExplorationReward(reward,`🎮 ${reward.score}점`);}
  });
  globalThis.addEventListener?.('movie-worlds-pet-scan-charge' , () => {
    if (consumePetScanCharge(state)) save();
  });

  save();

  return {
    state,
    save,
  };
}