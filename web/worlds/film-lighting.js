
import * as THREE from 'three';
import { filmColorFor } from './film-color-bible.js';

const domain = (
  zenith, horizon, glow, fill,
  bounce, key, reflection, stars = 0
) => ({
  zenith, horizon, glow, fill,
  bounce, key, reflection, stars,
});

const LIGHT = {
  london: domain('#7f929d', '#c4c6c3', '#e3c6a4', '#cddce9', '#6b655f', '#f1d4ae', .56),
  alley: domain('#65738d', '#b2a4a1', '#dba577', '#c2c8dc', '#655665', '#ffd4a7', .45),
  train: domain('#8898ac', '#c5c6c0', '#f7deb5', '#bdc9db', '#73646c', '#ffe0b4', .40),
  school: domain('#384455', '#9eabb0', '#f6d2a6', '#c9d3e0', '#837366', '#f9d8a6', .42, .06),
  library: domain('#30334c', '#897185', '#d8a472', '#dbc1af', '#594754', '#ffe2b9', .37),
  dungeon: domain('#303944', '#77837b', '#b08b58', '#afcbb7', '#50414b', '#f5d9a4', .32),
  forest: domain('#293d53', '#91a4b0', '#b8adb2', '#bacfdf', '#485f61', '#f1d9c6', .48),
  lake: domain('#18233f', '#5b7890', '#b0b9cc', '#9fb9dd', '#414852', '#f1d6b9', .44, .70),
  spiritRoad: domain('#989ab0', '#edbf9b', '#f7d280', '#dfc9ab', '#756c58', '#ffe2a7', .47),
  spiritNight: domain('#222c4a', '#647286', '#d99c80', '#aab5d1', '#5c4858', '#ffc489', .34, .30),
  spiritInside: domain('#4f3448', '#9d6f70', '#efbb89', '#e0b7a1', '#784f55', '#ffce9b', .42),
  spiritBoiler: domain('#423845', '#916d67', '#ec9162', '#c8a397', '#503d47', '#ffc18d', .31),
  spiritMarsh: domain('#535877', '#d5a4a8', '#ffd8a0', '#d2bdcf', '#6b6d82', '#ffcfaa', .52, .24),
  inside: domain('#7f72b3', '#dac1e3', '#fbd0aa', '#e5d7f5', '#947cbb', '#fff6dd', .53),
  mind: domain('#8775b4', '#e1b5db', '#f9cfdd', '#ece0fc', '#8f6fa2', '#fff1d4', .57),
  darkMind: domain('#423d65', '#9782a9', '#cda5c8', '#c4b5df', '#66577f', '#e4ccf4', .39, .12),

  // 버섯 왕국의 밝은 영화 색감을 유지하되 재질의 명암을 보존
  marioMeadow: domain('#66bff6', '#e3f7ff', '#fff9f1', '#f5faff', '#7abb76', '#fff0d7', .57),
  marioCastle: domain('#bf9bc2', '#f4dfeb', '#fff0cb', '#ffe8de', '#bd8fa8', '#ffe2b9', .50),
  marioJungle: domain('#397f94', '#86b8a6', '#dfc991', '#a3c1aa', '#4d7055', '#e8d29f', .41),
  marioSpace: domain('#191839', '#3e316e', '#b28ddb', '#afbaff', '#514277', '#e1d5ff', .37, .93),
  marioVolcano: domain('#301c36', '#734355', '#ec754c', '#c8a6bc', '#7a453b', '#ffb37b', .30, .15),

  arendelle: domain('#8dbbd3', '#e2eef0', '#ffebc8', '#e4f1fb', '#92b2b4', '#ffebcc', .67),
  royals: domain('#869eaf', '#ded8d1', '#ffe0ad', '#e7d8ce', '#a18b8b', '#ffe4b4', .53),
  snow: domain('#96b9d8', '#eef7fc', '#e8f7ff', '#e4f4ff', '#abc4d8', '#f1fbff', .61),
  ice: domain('#5a99c6', '#d4f1fc', '#e6eaff', '#d5f2ff', '#8fb6d4', '#e9faff', .72, .18),
  oaken: domain('#667c90', '#d6bfb2', '#ffc88b', '#ebc8aa', '#77606a', '#ffd7a0', .47),
};

const OVERRIDES = {
  great: {
    key: '#ffd1aa', fill: '#a9bddc',
    bounce: '#69555a', reflection: .36,
  },
  lake: {
    horizon: '#4f698c', key: '#c4d9f3',
    fill: '#a8c4e4', stars: .81,
  },
  bridge: {
    horizon: '#4d6784', key: '#ffc097',
    reflection: .44, stars: .54,
  },
  office: { key: '#ffd0a3', reflection: .43 },
  headquarters: { key: '#fff1d9', reflection: .59 },
  longterm: { horizon: '#b8b0d3', key: '#f2edf9' },
  ballroom: {
    key: '#ffdb9e', bounce: '#805864',
    reflection: .44,
  },
  iceHall: {
    key: '#d5edff', fill: '#a7d7fa',
    bounce: '#7e80b5', reflection: .77,
  },
};

const SKY_SIZE = [256, 128];
const geometry = new THREE.SphereGeometry(108, 40, 24);
const skyMaps = new Map();


function skyTexture(profile) {
  const { zenith, horizon, glow, stars } = profile;
  const key = [zenith, horizon, glow, stars].join('/');

  if (skyMaps.has(key)) return skyMaps.get(key);

  const [width, height] = SKY_SIZE;
  const bytes = new Uint8Array(width * height * 4);
  const top = new THREE.Color(zenith);
  const bottom = new THREE.Color(horizon);
  const sun = new THREE.Color(glow);
  const color = new THREE.Color();

  for (let y = 0; y < height; y++) {
    const altitude =
      Math.sin((y / (height - 1) - .5) * Math.PI);
    const upper = THREE.MathUtils.clamp(altitude, 0, 1);
    const lower = THREE.MathUtils.clamp(-altitude, 0, 1);

    for (let x = 0; x < width; x++) {
      const angle = x / width * Math.PI * 2;
      const lobe =
        Math.max(0, Math.cos(angle - 2.55)) *
        Math.exp(-Math.abs(altitude) * 3.8) * .49;

      const cloud = Math.pow(
        Math.max(
          0,
          Math.sin(angle * 2.0 + upper * 24) +
          Math.cos(angle * 5.0 - upper * 18) * .44
        ),
        2.4
      ) * Math.exp(
        -Math.pow((upper - .19) * 4.7, 2)
      ) * .063 * (1 - stars * .76);

      color.copy(bottom).lerp(top, Math.pow(upper, .60));
      color.lerp(
        sun,
        lobe * (1 - lower) * .78 + Math.min(.21, cloud)
      );
      color.multiplyScalar(1 - lower * .36);

      const hash = (
        Math.imul(x + 31, 1597334677) ^
        Math.imul(y + 127, 3812015801)
      ) >>> 0;

      if (
        upper > .23 &&
        stars > 0 &&
        hash % 997 < stars * 2.8
      ) {
        color.lerp(sun, .37 + stars * .14);
      }

      color.convertLinearToSRGB();

      const pixel = (y * width + x) * 4;
      bytes[pixel] = Math.round(
        THREE.MathUtils.clamp(color.r, 0, 1) * 255
      );
      bytes[pixel + 1] = Math.round(
        THREE.MathUtils.clamp(color.g, 0, 1) * 255
      );
      bytes[pixel + 2] = Math.round(
        THREE.MathUtils.clamp(color.b, 0, 1) * 255
      );
      bytes[pixel + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    bytes, width, height
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  skyMaps.set(key, texture);
  return texture;
}

export function addSky(group, profile) {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      map: skyTexture(profile),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );

  mesh.name = 'Film sky';
  mesh.renderOrder = -20;
  mesh.frustumCulled = false;
  group.add(mesh);
  return mesh;
}

export function createFilmLighting(group, area, theme) {
  const filmWorld = area.theme.startsWith('mario') ? 'mario' :
    ['arendelle', 'royals', 'snow', 'ice', 'oaken'].includes(area.theme) ? 'frozen' :
    ['london', 'alley', 'train', 'school', 'library', 'dungeon', 'forest', 'lake'].includes(area.theme) ? 'wizard' : null;
  const matched = filmWorld ? filmColorFor(filmWorld, area.id) : null;
  const grade = {
    ...LIGHT[area.theme],
    ...OVERRIDES[area.id],
    // Treat authored key/fill as a coloured studio light rather than an
    // ever-changing blanket tint over the film's recognisable palette.
    ...(matched ? {
      key: matched.sunColor,
      glow: matched.sunColor,
    } : {}),
  };

  // 마리오 세계는 높은 기본 밝기를 별도로 보정
  const mario = ['marioSpace','marioVolcano'].includes(area.theme);

  const sunLevel =
    theme.brightness *
    (area.indoor ? .73 : .98) *
    (mario ? .88 : 1);

  const fillLevel =
    theme.brightness *
    (area.indoor ? .74 : .90) *
    (mario ? .91 : 1);

  const sun = new THREE.DirectionalLight(
    grade.key,
    sunLevel
  );

  sun.position.set(
    -11,
    13,
    area.id === 'iceHall' ? -5 : 7
  );

  const hemisphere = new THREE.HemisphereLight(
    grade.fill,
    grade.bounce,
    fillLevel
  );

  const edge = new THREE.DirectionalLight(
    grade.fill,
    (area.indoor ? .29 : .35) * (mario ? .91 : 1)
  );

  edge.position.set(9, 5, -9);
  edge.target.position.set(0, 1, 0);

  group.add(sun, hemisphere, edge, edge.target);

  const sky =
    !area.indoor || area.openRoof
      ? addSky(group, grade)
      : null;

  return {
    grade, sun, hemisphere, edge, sky,
    sunLevel, fillLevel,
  };
}

export function applyFilmLighting(room, dusk) {
  const {
    grade, sun, hemisphere, sky,
    sunLevel, fillLevel,
  } = room.lighting;

  // Preserve each world's art direction at dusk: a single generic purple
  // sky made Mushroom Kingdom grey and Arendelle indistinguishable from Hogwarts.
  const profile = dusk ? {
    ...grade,
    zenith: new THREE.Color(grade.zenith).lerp(new THREE.Color('#344767'), .46).getStyle(),
    horizon: new THREE.Color(grade.horizon).lerp(new THREE.Color('#d7a0a1'), .34).getStyle(),
    key: new THREE.Color(grade.key).lerp(new THREE.Color('#ffc5a6'), .28).getStyle(),
    fill: new THREE.Color(grade.fill).lerp(new THREE.Color('#9ca6c6'), .21).getStyle(),
  } : grade;

  sun.color.set(profile.key);
  hemisphere.color.set(profile.fill);
  hemisphere.groundColor.set(profile.bounce);
  sun.intensity = sunLevel * (dusk ? .86 : 1);
  hemisphere.intensity = fillLevel * (dusk ? 1.05 : 1);

  if (sky) {
    sky.material.map = skyTexture(profile);
  }

  return profile;
}

const JOURNEY_SKY = {
  wizardTrain: LIGHT.train,
  wizardBoat: LIGHT.lake,
  spiritTrain: LIGHT.spiritMarsh,
  thoughtTrain: LIGHT.mind,
  sleigh: LIGHT.snow,
  fjord: LIGHT.arendelle,
};

export function rideLighting(group, kind) {
  const profile = JOURNEY_SKY[kind];
  return {
    dome: addSky(group, profile),
    profile,
  };
}
