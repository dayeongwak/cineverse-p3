
import * as THREE from 'three';

const PROFILES = {
  lobby: {
    filter: { saturation: 0.94, contrast: 1.05, brightness: 0.98, sepia: 0.03, hue: 0 },
    fogColor: '#bbcbe0', fogDensity: 0.012,
    background: '#b8d6f7', envIntensity: 0.58,
    sunColor: '#fff1dc', sunBoost: 1.0,
    vignette: 0.16,
    tint: 'radial-gradient(circle at 50% 45%, rgba(255,245,235,0.04) 0%, rgba(255,255,255,0) 44%, rgba(25,22,28,0.18) 100%)',
    grain: 0.02,
  },
  wizard: {
    filter: { saturation: 0.82, contrast: 1.08, brightness: 0.94, sepia: 0.12, hue: -6 },
    fogColor: '#8b96a7', fogDensity: 0.018,
    background: '#7d90ab', envIntensity: 0.42,
    sunColor: '#ffd8af', sunBoost: 0.92,
    vignette: 0.28,
    tint: 'linear-gradient(180deg, rgba(88,107,130,0.10) 0%, rgba(46,40,51,0.04) 45%, rgba(31,26,35,0.22) 100%), radial-gradient(circle at 50% 24%, rgba(247,217,176,0.10) 0%, rgba(255,255,255,0) 34%)',
    grain: 0.05,
  },
  spirit: {
    filter: { saturation: 0.93, contrast: 1.03, brightness: 1.0, sepia: 0.16, hue: -4 },
    fogColor: '#b48889', fogDensity: 0.014,
    background: '#d9b2a1', envIntensity: 0.50,
    sunColor: '#ffd09d', sunBoost: 0.98,
    vignette: 0.18,
    tint: 'linear-gradient(180deg, rgba(255,211,160,0.11) 0%, rgba(219,136,95,0.05) 42%, rgba(72,45,56,0.17) 100%), radial-gradient(circle at 50% 32%, rgba(255,223,181,0.12) 0%, rgba(255,255,255,0) 38%)',
    grain: 0.03,
  },
  emotion: {
    filter: { saturation: 1.14, contrast: 1.05, brightness: 1.03, sepia: 0.04, hue: 7 },
    fogColor: '#c8b6ef', fogDensity: 0.011,
    background: '#d7c0ff', envIntensity: 0.70,
    sunColor: '#fff4d6', sunBoost: 1.08,
    vignette: 0.12,
    tint: 'linear-gradient(180deg, rgba(190,146,255,0.10) 0%, rgba(125,210,255,0.06) 48%, rgba(255,198,227,0.09) 100%), radial-gradient(circle at 50% 22%, rgba(255,249,227,0.10) 0%, rgba(255,255,255,0) 40%)',
    grain: 0.015,
  },
  mario: {
    // 원색은 살리고 과도한 화면 밝기와 흰빛을 낮춤
    filter: { saturation: 1.07, contrast: 1.09, brightness: 0.95, sepia: 0.035, hue: -2 },
    fogColor: '#8eafc1', fogDensity: 0.012,
    background: '#7fb4d2', envIntensity: 0.67,
    sunColor: '#f2d4aa', sunBoost: 0.95,
    vignette: 0.19,
    tint: 'linear-gradient(180deg, rgba(30,57,92,0.16) 0%, rgba(255,234,192,0.015) 42%, rgba(20,28,47,0.22) 100%)',
    grain: 0.024,
  },
  frozen: {
    filter: { saturation: 0.95, contrast: 1.12, brightness: 1.03, sepia: 0.02, hue: 10 },
    fogColor: '#cfe6f6', fogDensity: 0.016,
    background: '#c8e7fb', envIntensity: 0.78,
    sunColor: '#e6f7ff', sunBoost: 1.08,
    vignette: 0.14,
    tint: 'linear-gradient(180deg, rgba(222,244,255,0.16) 0%, rgba(132,188,224,0.07) 40%, rgba(76,109,148,0.12) 100%), radial-gradient(circle at 50% 20%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 36%)',
    grain: 0.02,
  },
};

const AREA_OVERRIDES = {
  wizard: {
    lake: {
      fogColor: '#6e86a0',
      fogDensity: 0.021,
      filter: { saturation: 0.79, contrast: 1.09, brightness: 0.92, sepia: 0.10, hue: -10 },
      vignette: 0.30,
    },
    forest: { fogColor: '#6f7d85', fogDensity: 0.023 },
  },
  spirit: {
    boiler: {
      fogColor: '#9c7362',
      fogDensity: 0.018,
      filter: { saturation: 0.96, contrast: 1.07, brightness: 0.97, sepia: 0.18, hue: -6 },
    },
    bridge: { vignette: 0.22 },
  },
  emotion: {
    darkMind: {
      fogColor: '#8d7abb',
      fogDensity: 0.015,
      filter: { saturation: 1.00, contrast: 1.08, brightness: 0.96, sepia: 0.05, hue: -4 },
    },
  },
  mario: {
    // layout-mario.js의 실제 area.id 기준
    mushroom: {
      filter: { brightness: 0.96, saturation: 1.08 },
      fogColor: '#9cb5c3',
      fogDensity: 0.011,
    },
    peachCastle: {
      filter: { brightness: 0.94, saturation: 1.03, contrast: 1.09 },
      background: '#b5a5bc',
      fogColor: '#afa5b9',
      envIntensity: 0.60,
      vignette: 0.23,
    },
    jungle: {
      filter: { brightness: 0.94, saturation: 1.04 },
      background: '#729586',
      fogColor: '#789a84',
      fogDensity: 0.017,
      envIntensity: 0.59,
    },
    rainbow: {
      filter: { brightness: 0.92, saturation: 1.06, contrast: 1.09 },
      background: '#232444',
      fogColor: '#363252',
      fogDensity: 0.007,
      envIntensity: 0.59,
      vignette: 0.29,
    },
    darklands: {
      filter: { brightness: 0.90, saturation: 1.00, contrast: 1.10, hue: -5 },
      background: '#342838',
      fogColor: '#624351',
      fogDensity: 0.019,
      envIntensity: 0.51,
      vignette: 0.31,
    },
  },
  frozen: {
    iceHall: {
      fogColor: '#d9f2ff',
      fogDensity: 0.020,
      filter: { saturation: 0.90, contrast: 1.16, brightness: 1.06, sepia: 0.00, hue: 12 },
      vignette: 0.12,
    },
    snow: { fogDensity: 0.019 },
  },
};

export function filmLookFor(world, area) {
  const base = PROFILES[world] ?? PROFILES.lobby;
  const override = AREA_OVERRIDES[world]?.[area] ?? {};
  return {
    ...base,
    ...override,
    filter: {
      ...base.filter,
      ...(override.filter ?? {}),
    },
  };
}

function ensureOverlay() {
  const wrap = document.createElement('div');
  wrap.id = 'film-grade-overlay';
  wrap.style.cssText = [
    'position:fixed', 'inset:0', 'pointer-events:none', 'z-index:25',
    'mix-blend-mode:normal',
  ].join(';');

  const tint = document.createElement('div');
  tint.style.cssText =
    'position:absolute;inset:0;opacity:.12;transition:background .4s ease,opacity .4s ease';

  const vignette = document.createElement('div');
  vignette.style.cssText =
    'position:absolute;inset:-2%;opacity:.16;transition:opacity .4s ease,background .4s ease';

  const grain = document.createElement('div');
  grain.style.cssText = [
    'position:absolute', 'inset:-15%', 'opacity:.03',
    'mix-blend-mode:soft-light',
    'background-image:radial-gradient(circle, rgba(255,255,255,.5) 0.7px, transparent 0.8px)',
    'background-size:4px 4px',
    'transform:translateZ(0)',
  ].join(';');

  wrap.append(tint, vignette, grain);
  document.body.appendChild(wrap);
  return { wrap, tint, vignette, grain };
}

export function createGraphicsDirector({ renderer, scene, sun }) {
  const overlay = ensureOverlay();
  const baseSunIntensity = sun.intensity;
  const filterState = {
    saturation: 1,
    contrast: 1,
    brightness: 1,
    sepia: 0,
    hue: 0,
  };
  const envState = { value: scene.environmentIntensity ?? 0.6 };
  const fogColor = scene.fog?.color?.clone?.() ??
    new THREE.Color('#b8d6f7');
  const bgColor = scene.background?.clone?.() ??
    new THREE.Color('#b8d6f7');
  const sunColor = sun.color.clone();

  let density = scene.fog?.density ?? 0.012;
  let activeWorld = 'lobby';
  let activeArea = 'cinema';
  let marioExposureBlend = 0;

  function applyFilter() {
    renderer.domElement.style.filter =
      `saturate(${filterState.saturation.toFixed(3)}) ` +
      `contrast(${filterState.contrast.toFixed(3)}) ` +
      `brightness(${filterState.brightness.toFixed(3)}) ` +
      `sepia(${filterState.sepia.toFixed(3)}) ` +
      `hue-rotate(${filterState.hue.toFixed(1)}deg)`;
  }

  function setOverlay(profile) {
    overlay.tint.style.background = profile.tint;
    overlay.tint.style.opacity = String(
      Math.min(0.28, 0.06 + profile.vignette * 0.55)
    );
    overlay.vignette.style.background =
      `radial-gradient(circle at 50% 50%, ` +
      `rgba(255,255,255,0) 42%, ` +
      `rgba(6,8,14,${profile.vignette.toFixed(3)}) 100%)`;
    overlay.vignette.style.opacity = '1';
    overlay.grain.style.opacity = String(profile.grain);
  }

  return {
    update(world, area, dt) {
      if (world) activeWorld = world;
      if (area) activeArea = area;

      const profile = filmLookFor(activeWorld, activeArea);
      const speed = 1 - Math.exp(-3.2 * dt);

      for (const key of Object.keys(filterState)) {
        filterState[key] +=
          (profile.filter[key] - filterState[key]) * speed;
      }
      applyFilter();

      // 마리오 세계의 과한 노출만 제한한다.
      marioExposureBlend = THREE.MathUtils.damp(
        marioExposureBlend,
        activeWorld === 'mario' ? 1 : 0,
        4,
        dt
      );

      const maxExposure = THREE.MathUtils.lerp(
        1.25,
        0.97,
        marioExposureBlend
      );

      renderer.toneMappingExposure = Math.min(
        renderer.toneMappingExposure,
        maxExposure
      );

      envState.value +=
        ((profile.envIntensity ?? envState.value) -
          envState.value) * speed;
      scene.environmentIntensity = envState.value;

      fogColor.lerp(new THREE.Color(profile.fogColor), speed);
      bgColor.lerp(new THREE.Color(profile.background), speed);
      sunColor.lerp(new THREE.Color(profile.sunColor), speed);
      density +=
        ((profile.fogDensity ?? density) - density) * speed;

      sun.color.copy(sunColor);
      sun.intensity +=
        ((baseSunIntensity * (profile.sunBoost ?? 1)) -
          sun.intensity) * speed;

      if (scene.fog) {
        scene.fog.color.copy(fogColor);
        scene.fog.density = density;
      }

      if (scene.background?.isColor) {
        scene.background.copy(bgColor);
      }

      setOverlay(profile);
    },

    get state() {
      return { world: activeWorld, area: activeArea };
    },
  };
}
