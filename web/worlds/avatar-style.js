
export const MOODS = {
  calm: '편안함',
  happy: '행복',
  sad: '슬픔',
  angry: '화남',
  nervous: '긴장',
  excited: '신남',
};

export const STYLES = {
  lobby: {
    name: '기본 모습',
    height: 1.77,
    colors: ['#8ea8d4', '#f0c9ad', '#6b4c42'],
    clothes: ['하늘빛 롱 원피스', '데일리 로맨틱'],
    hair: 'long',
  },
  wizard: {
    name: '해리 포터',
    height: 1.77,
    colors: ['#393240', '#e5b393', '#42312c'],
    clothes: ['호그와트 교복·망토', '기숙사 니트'],
    hair: 'short',
  },
  spirit: {
    name: '센과 치히로',
    height: 1.68,
    colors: ['#c26157', '#e8bf9d', '#514039'],
    clothes: ['목욕탕 작업복', '직원 앞치마'],
    hair: 'bun',
  },
  emotion: {
    name: '인사이드 아웃',
    height: 1.62,
    colors: ['#996acb', '#f3c68b', '#4c83c1'],
    clothes: ['감정 탐험복', '기억 정리복'],
    hair: 'bob',
  },
  mario: {
    name: '슈퍼 마리오',
    height: 1.71,
    colors: ['#e6454f', '#efbf9a', '#59382d'],
    clothes: ['모자와 멜빵', '정비 작업복'],
    hair: 'short',
  },
  frozen: {
    name: '겨울왕국',
    height: 1.74,
    colors: ['#3d809e', '#eac5aa', '#c88b51'],
    clothes: ['겨울 의상', '아렌델 외투'],
    hair: 'braid',
  },
};

export const CHARACTER_OPTIONS = {
  lobby: [],

  wizard: [
    {
      id: 'harry',
      name: '해리',
      height: 1.78,
      species: 'human',
      look: {
        outfitColor: '#252733',
        skin: '#efc4a0',
        hairColor: '#342923',
        hair: 'short',
        face: 'soft',
        eyes: 'almond',
        eyebrows: 'defined',
        eyeColor: '#6b776b',
        accessory: 'glasses',
      },
    },
    {
      id: 'hermione',
      name: '헤르미온느',
      height: 1.76,
      species: 'human',
      look: {
        outfitColor: '#343040',
        skin: '#ecc3aa',
        hairColor: '#765044',
        hair: 'bob',
        face: 'soft',
        eyes: 'wide',
        eyebrows: 'defined',
        eyeColor: '#6f7d69',
      },
    },
    {
      id: 'ron',
      name: '론',
      height: 1.90,
      species: 'human',
      look: {
        outfitColor: '#35343e',
        skin: '#f1c5a6',
        hairColor: '#ae5c34',
        hair: 'short',
        face: 'soft',
        eyes: 'wide',
        eyebrows: 'soft',
        eyeColor: '#7c99ac',
      },
    },
    {
      id: 'mcgonagall',
      name: '맥고나걸',
      height: 2.06,
      species: 'human',
      look: {
        outfitColor: '#224139',
        skin: '#d5b6a3',
        hairColor: '#554d48',
        hair: 'bun',
        face: 'slim',
        eyes: 'almond',
        eyebrows: 'defined',
      },
    },
  ],

  spirit: [
    {
      id: 'chihiro',
      name: '치히로',
      height: 1.45,
      species: 'human',
      look: {
        outfitColor: '#c68174',
        skin: '#efc6a9',
        hairColor: '#47342f',
        hair: 'bun',
        face: 'round',
        eyes: 'wide',
      },
    },
    {
      id: 'haku',
      name: '하쿠',
      height: 1.86,
      species: 'human',
      look: {
        outfitColor: '#e8ddcd',
        skin: '#e8c4a6',
        hairColor: '#39383c',
        hair: 'short',
        face: 'slim',
        eyes: 'almond',
      },
    },
    {
      id: 'lin',
      name: '린',
      height: 1.93,
      species: 'human',
      look: {
        outfitColor: '#a95457',
        skin: '#edc4a6',
        hairColor: '#342927',
        hair: 'bun',
        face: 'soft',
        eyes: 'almond',
      },
    },
    {
      id: 'noface',
      name: '가오나시',
      height: 2.25,
      species: 'noface',
      look: {
        outfitColor: '#222332',
        skin: '#f4e8db',
        hairColor: '#5c426e',
      },
    },
  ],

  emotion: [
    {
      id: 'joy',
      name: '기쁨이',
      height: 2.02,
      species: 'joy',
      look: {
        outfitColor: '#dad947',
        skin: '#fff0a8',
        hairColor: '#5eabed',
        hair: 'short',
        face: 'round',
        eyes: 'wide',
        eyebrows: 'defined',
        eyeColor: '#3275ba',
      },
    },
    {
      id: 'sadness',
      name: '슬픔이',
      height: 1.38,
      species: 'sadness',
      look: {
        outfitColor: '#b0d8ef',
        skin: '#7aafe1',
        hairColor: '#3974c0',
        hair: 'bob',
        face: 'round',
        eyes: 'soft',
        eyebrows: 'soft',
        accessory: 'glasses',
      },
    },
    {
      id: 'anger',
      name: '버럭이',
      height: 1.37,
      species: 'anger',
      look: {
        outfitColor: '#f0d7c0',
        skin: '#d55045',
        hairColor: '#993933',
        face: 'slim',
        eyes: 'almond',
        eyebrows: 'defined',
        eyeColor: '#842e32',
      },
    },
    {
      id: 'fear',
      name: '소심이',
      height: 2.24,
      species: 'fear',
      look: {
        outfitColor: '#afa6c5',
        skin: '#ae8fd3',
        hairColor: '#7b569e',
        face: 'slim',
        eyes: 'wide',
        eyebrows: 'soft',
        eyeColor: '#61448a',
      },
    },
    {
      id: 'disgust',
      name: '까칠이',
      height: 1.79,
      species: 'disgust',
      look: {
        outfitColor: '#76b96d',
        skin: '#91cd7f',
        hairColor: '#3d8555',
        hair: 'bob',
        face: 'soft',
        eyes: 'almond',
      },
    },
  ],

  mario: [
    {
      id: 'mario',
      name: '마리오',
      height: 1.86,
      species: 'mario',
      look: {
        outfitColor: '#ec343f',
        skin: '#f3bb91',
        hairColor: '#4d2b24',
        hair: 'short',
        face: 'round',
        eyes: 'wide',
      },
    },
    {
      id: 'luigi',
      name: '루이지',
      height: 2.02,
      species: 'mario',
      look: {
        outfitColor: '#44a853',
        skin: '#f4c39f',
        hairColor: '#4e302b',
        hair: 'short',
        face: 'slim',
        eyes: 'wide',
      },
    },
    {
      id: 'peach',
      name: '피치',
      height: 2.12,
      species: 'mario',
      look: {
        outfitColor: '#e85caa',
        skin: '#f7c4aa',
        hairColor: '#f2c952',
        hair: 'bob',
        face: 'round',
        eyes: 'wide',
      },
    },
    {
      id: 'toad',
      name: '키노피오',
      height: 1.48,
      species: 'mario',
      look: {
        outfitColor: '#3157c0',
        skin: '#edbd98',
        hairColor: '#ef4a53',
      },
    },
  ],

  frozen: [
    {
      id: 'elsa',
      name: '엘사',
      height: 2.04,
      species: 'human',
      look: {
        outfitColor: '#85d1e7',
        skin: '#f3ccbc',
        hairColor: '#f2dfad',
        hair: 'braid',
        face: 'slim',
        eyes: 'wide',
        eyebrows: 'defined',
      },
    },
    {
      id: 'anna',
      name: '안나',
      height: 1.96,
      species: 'human',
      look: {
        outfitColor: '#5267a1',
        skin: '#edbdab',
        hairColor: '#a35434',
        hair: 'braid',
        face: 'soft',
        eyes: 'wide',
      },
    },
    {
      id: 'kristoff',
      name: '크리스토프',
      height: 2.25,
      species: 'human',
      look: {
        outfitColor: '#545267',
        skin: '#e3b599',
        hairColor: '#c8a178',
        hair: 'short',
        face: 'soft',
        eyes: 'almond',
      },
    },
    {
      id: 'olaf',
      name: '올라프',
      height: 1.53,
      species: 'olaf',
      look: {
        outfitColor: '#e9f5fa',
        skin: '#f7fcff',
        hairColor: '#6d5748',
      },
    },
  ],
};

const choices = {
  face: ['round', 'soft', 'slim'],
  eyes: ['soft', 'wide', 'almond'],
  eyebrows: ['soft', 'straight', 'defined'],
  hair: ['short', 'bob', 'braid', 'bun', 'twin'],
  outfit: ['classic', 'casual'],
  accessory: ['none', 'glasses', 'scarf', 'badge'],
  appearanceMode: ['character', 'costume'],
};

const colorKeys = [
  'skin',
  'hairColor',
  'eyeColor',
  'outfitColor',
  'shoeColor',
];

const isColor = value =>
  typeof value === 'string' &&
  /^#[0-9a-f]{6}$/i.test(value);

export function cleanLook(value, scope) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return null;
  }

  const result = {};

  for (const [key, items] of Object.entries(choices)) {
    if (items.includes(value[key])) {
      result[key] = value[key];
    }
  }

  for (const key of colorKeys) {
    if (isColor(value[key])) {
      result[key] = value[key].toLowerCase();
    }
  }

  if (
    CHARACTER_OPTIONS[scope]?.some(
      option => option.id === value.character
    )
  ) {
    result.character = value.character;
  }

  return Object.keys(result).length ? result : null;
}

export function defaultLook(scope) {
  const style = STYLES[scope] ?? STYLES.lobby;
  const [outfitColor, skin, hairColor] = style.colors;

  return {
    face: 'soft',
    eyes: 'soft',
    eyebrows: 'soft',
    hair: style.hair ?? 'short',
    outfit: scope === 'lobby' ? 'casual' : 'classic',
    accessory: 'none',
    appearanceMode: 'character',
    character: CHARACTER_OPTIONS[scope]?.[0]?.id ?? null,
    skin,
    hairColor,
    eyeColor: '#614e42',
    outfitColor,
    shoeColor: scope === 'lobby' ? '#f2e8dc' : '#493c54',
  };
}

export function characterLook(scope, id) {
  const option = CHARACTER_OPTIONS[scope]?.find(
    item => item.id === id
  );

  return option
    ? {
      ...defaultLook(scope),
      ...option.look,
      character: option.id,
      appearanceMode: 'character',
    }
    : defaultLook(scope);
}

const wardrobePalettes = {
  lobby: [
    '#b695d8', '#62aab3', '#e48389',
    '#e0b35c', '#496e92', '#765f91',
  ],
  wizard: [
    '#393240', '#863b46', '#385d4e',
    '#405a89', '#866735', '#6b506e',
  ],
  spirit: [
    '#c26157', '#d88072', '#a9694d',
    '#b97688', '#79546f', '#627a68',
  ],
  emotion: [
    '#996acb', '#59b6be', '#e9996f',
    '#78a75a', '#608bd3', '#d36caa',
  ],
  mario: [
    '#e6454f', '#389b61', '#9760c0',
    '#ea9b37', '#3178c5', '#db6f95',
  ],
  frozen: [
    '#3d809e', '#7b6ca6', '#567b60',
    '#a65374', '#65a9b9', '#b7885d',
  ],
};

const skinTones = [
  '#f4d4bc', '#e9b992', '#d49a71',
  '#b77755', '#995b41', '#764832',
  '#583829',
];

export function randomLook(scope, previous) {
  const current = {
    ...defaultLook(scope),
    ...previous,
  };

  const pick = items =>
    items[Math.floor(Math.random() * items.length)];

  const look = { ...current };

  for (const [key, items] of Object.entries(choices)) {
    if (key === 'appearanceMode') continue;
    look[key] = pick(items);
  }

  look.skin = pick(
    scope === 'emotion'
      ? [
        '#f3c68b', '#91cce7', '#d1a1e4',
        '#a9d694', '#f1a2a5',
      ]
      : skinTones
  );

  look.hairColor = pick(
    scope === 'emotion'
      ? [
        '#4c83c1', '#705fc2', '#b46b94',
        '#468f87', '#ae534d',
      ]
      : [
        '#302628', '#574034', '#8f563e',
        '#bd854b', '#d5b884', '#a95d4a',
      ]
  );

  look.eyeColor = pick([
    '#513b32', '#7d5d42', '#42666f',
    '#536d4b', '#647999',
  ]);

  look.outfitColor = pick(
    wardrobePalettes[scope].filter(
      color => color !== current.outfitColor
    )
  );

  look.shoeColor = pick([
    '#483545', '#314253', '#694738',
    '#393139', '#786353',
  ]);

  return look;
}

export function readWardrobe(saved) {
  const looks = {};
  const presets = {};

  for (const key of Object.keys(STYLES)) {
    const look = cleanLook(saved?.looks?.[key], key);

    if (look) {
      looks[key] = look;
    }

    const slots = saved?.presets?.[key];

    if (Array.isArray(slots)) {
      presets[key] = Array.from(
        { length: 3 },
        (_, index) => cleanLook(slots[index], key)
      );
    }
  }

  return {
    looks,
    presets,
    mood: Object.hasOwn(MOODS, saved?.mood)
      ? saved.mood
      : 'calm',
    avatarTheme: Object.hasOwn(
      STYLES,
      saved?.avatarTheme
    )
      ? saved.avatarTheme
      : 'auto',
  };
}
