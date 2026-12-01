import { readWardrobe } from './avatar-style.js';
import { installProgressUI } from './game-progression.js';

import {
  normalizeEconomy,
  awardCompletedMissions,
  installEconomyUI,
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

  for (
    const [key, item] of
    Object.entries(value)
  ) {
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
      entries.push([
        key,
        {
          place: 'ground',
          area: item.area,
          x: item.x,
          y: item.y,
          z: item.z,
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

    spiritChores:
      saved?.spiritChores === true,

    emotionTogether:
      saved?.emotionTogether === true,

    frozenTogether:
      saved?.frozenTogether === true,

    storyChapters: Object.fromEntries(
      [
        'wizard',
        'spirit',
        'emotion',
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

    dusk:
      saved?.dusk === true,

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

  save();

  return {
    state,
    save,
  };
}