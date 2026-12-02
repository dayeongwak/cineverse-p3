import * as THREE from 'three';
import { filmLookFor } from './graphics-director.js';
import { filmNightBlend } from './film-color-bible.js';
import { setWorldGlowStrength } from './material-library.js';

export const TIME_SAVE_KEY = 'movie-worlds-clock-v1';
export const DEFAULT_DAY_SECONDS = 720; // 12 real minutes per full in-game day.
export const formatClock = hour => {
  const minutes = Math.floor(THREE.MathUtils.euclideanModulo(hour, 24) * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};
export function sunlightAt(hour) {
  const angle = (THREE.MathUtils.euclideanModulo(hour, 24) - 6) * Math.PI / 12;
  const elevation = Math.sin(angle);
  const daylight = THREE.MathUtils.smoothstep(elevation, -.12, .28);
  const sunset = Math.max(0, 1 - Math.abs(elevation) / .52)
    * Math.max(0, Math.cos((hour - 18) * Math.PI / 12));
  const sunrise = Math.max(0, 1 - Math.abs(elevation) / .52)
    * Math.max(0, Math.cos((hour - 6) * Math.PI / 12));
  const twilight = Math.max(sunset, sunrise);
  const vector = new THREE.Vector3(-Math.cos(angle), elevation, .28).normalize();
  return { elevation, daylight, twilight, vector };
}

const SKY_WHITE = new THREE.Color('#fff5da');
const SKY = {
  dawn: new THREE.Color('#9daec9'),
  dusk: new THREE.Color('#ba7791'),
  night: new THREE.Color('#16243c'),
  fog: new THREE.Color('#344663'),
  light: new THREE.Color('#ffb77b'),
  moon: new THREE.Color('#9bb9e7'),
  white: new THREE.Color('#ffffff'),
};
export const validSpeed = speed => [0, 1, 4, 12].includes(Number(speed)) ? Number(speed) : 1;

// Saved hours and the last chosen running speed carry over between visits.
// "Pause" applies only to the current play session: the next launch always
// starts with the clock running rather than silently staying frozen.
export function initialClockState(saved) {
  const hour = Number(saved?.hour);
  const savedSpeed = validSpeed(saved?.speed);
  const lastSpeed = validSpeed(saved?.lastSpeed);
  const speed = savedSpeed || lastSpeed || 1;
  return { hour: Number.isFinite(hour) && hour >= 0 && hour < 24 ? hour : 9,
    speed, lastSpeed: speed };
}

export function advanceGameHour(hour, dt, speed = 1, daySeconds = DEFAULT_DAY_SECONDS) {
  if (!Number.isFinite(hour) || !Number.isFinite(dt) || dt <= 0 || speed === 0
      || !Number.isFinite(daySeconds) || daySeconds <= 0) return hour;
  return THREE.MathUtils.euclideanModulo(hour + dt * speed * 24 / daySeconds, 24);
}

export function parseClockTime(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value));
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? hour + minute / 60 : null;
}

function loadClock() {
  try {
    return initialClockState(JSON.parse(globalThis.localStorage?.getItem(TIME_SAVE_KEY) || 'null'));
  } catch {
    return initialClockState(null);
  }
}

function clockUI(state) {
  const panel = document.createElement('aside');
  panel.id = 'movie-clock';
  panel.setAttribute('aria-label', '게임 시간과 조명 설정');
  panel.style.cssText = [
    'position:fixed', 'z-index:32', 'left:12px', 'top:12px',
    'width:auto', 'max-width:min(280px,calc(100vw - 24px))', 'box-sizing:border-box',
    'padding:6px 10px', 'background:#1c2335df', 'color:#fff3db',
    'border:1px solid #d7c29a88', 'border-radius:12px',
    'box-shadow:0 8px 22px #090d1f58',
    'font:12px/1.5 system-ui,sans-serif',
  ].join(';');

  const heading = document.createElement('div');
  heading.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px';
  const time = document.createElement('strong');
  time.id = 'movie-clock-time';
  time.style.cssText = 'font-size:15px;font-variant-numeric:tabular-nums;letter-spacing:.035em';
  const phase = document.createElement('span');
  phase.id = 'movie-clock-phase';
  phase.style.cssText = 'font-size:11px;color:#e3d0b0';
  const showSettings = document.createElement('button');
  showSettings.type = 'button';
  showSettings.textContent = '⚙';
  showSettings.setAttribute('aria-label','시간 설정 펼치기');
  showSettings.setAttribute('aria-expanded','false');
  showSettings.style.cssText = 'padding:2px 6px;border:1px solid #ffffff35;border-radius:7px;background:transparent;color:#ffefd2;cursor:pointer';
  heading.append(time, phase, showSettings);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1439';
  slider.step = '1';
  slider.id = 'movie-clock-slider';
  slider.setAttribute('aria-label', '슬라이더로 게임 시각 변경');
  slider.style.cssText = 'width:100%;cursor:pointer;accent-color:#dfb37c';

  const manualRow = document.createElement('div');
  manualRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px 0 8px';
  const manualLabel = document.createElement('label');
  manualLabel.htmlFor = 'movie-clock-manual';
  manualLabel.textContent = '시각 직접 입력';
  const manual = document.createElement('input');
  manual.type = 'time';
  manual.id = 'movie-clock-manual';
  manual.step = '60';
  manual.setAttribute('aria-label', '시각 직접 입력, 24시간 형식');
  manual.style.cssText = 'width:112px;padding:4px;border-radius:7px;border:1px solid #9f9fa6;background:#343e50;color:#fff3db;font:inherit;color-scheme:dark';
  manualRow.append(manualLabel, manual);

  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:5px';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'movie-clock-toggle';
  const speedLabel = document.createElement('label');
  speedLabel.textContent = '진행 속도 ';
  const speed = document.createElement('select');
  speed.id = 'movie-clock-speed';
  speed.setAttribute('aria-label', '시간 흐름 속도');
  for (const [value, text] of [['0','정지'], ['1','1×'], ['4','4×'], ['12','12×']]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    speed.append(option);
  }
  toggle.style.cssText = 'padding:4px 8px;border-radius:7px;border:1px solid #b5a28b;background:#343e50;color:#fff3db;cursor:pointer';
  speed.style.cssText = 'padding:4px;border-radius:7px;border:1px solid #9f9fa6;background:#343e50;color:#fff3db';
  speedLabel.append(speed);
  buttons.append(toggle, speedLabel);

  const status = document.createElement('div');
  status.id = 'movie-clock-status';
  status.style.cssText = 'font-size:11px;color:#d7c8ac;margin-top:7px';
  const settings = document.createElement('div');
  settings.id = 'movie-clock-settings';
  settings.hidden = true;
  settings.style.cssText = 'margin-top:9px;min-width:225px';
  settings.append(slider, manualRow, buttons, status);
  panel.append(heading, settings);
  showSettings.addEventListener('click', () => {
    settings.hidden = !settings.hidden;
    showSettings.setAttribute('aria-expanded', String(!settings.hidden));
    showSettings.setAttribute('aria-label',settings.hidden ? '시간 설정 펼치기' : '시간 설정 접기');
    panel.style.padding = settings.hidden ? '6px 10px' : '11px 13px';
  });
  document.body.append(panel);

  // Never overwrite a value while the player is actively dragging or typing.
  let sliderDragging = false;
  const sync = () => {
    time.textContent = formatClock(state.hour);
    phase.textContent = state.hour >= 6 && state.hour < 10 ? '🌅 아침' :
      state.hour >= 10 && state.hour < 17 ? '☀ 낮' :
        state.hour >= 17 && state.hour < 20 ? '🌇 노을' : '🌙 밤';
    if (!sliderDragging && document.activeElement !== slider)
      slider.value = String(Math.floor(state.hour * 60));
    if (document.activeElement !== manual) manual.value = formatClock(state.hour);
    speed.value = String(state.speed);
    toggle.textContent = state.speed === 0 ? '▶ 자동 재생' : 'Ⅱ 일시정지';
    status.textContent = state.speed === 0
      ? '시간 멈춤 · 시각을 변경하거나 자동 재생 가능'
      : '자동으로 시간이 흐르는 중 · 시각은 언제든 변경 가능';
  };

  slider.addEventListener('pointerdown', () => { sliderDragging = true; });
  slider.addEventListener('pointerup', () => { sliderDragging = false; });
  slider.addEventListener('pointercancel', () => { sliderDragging = false; });
  slider.addEventListener('blur', () => { sliderDragging = false; sync(); });
  slider.addEventListener('input', () => {
    state.hour = Number(slider.value) / 60;
    state.persist();
    sync();
  });
  // Changing the time does NOT pause the running clock.
  manual.addEventListener('change', () => {
    const hour = parseClockTime(manual.value);
    if (hour !== null) { state.hour = hour; state.persist(); }
    sync();
  });
  manual.addEventListener('blur', sync);
  toggle.addEventListener('click', () => {
    state.speed = state.speed === 0 ? state.lastSpeed : 0;
    if (state.speed) state.lastSpeed = state.speed;
    state.persist(); sync();
  });
  speed.addEventListener('change', () => {
    state.speed = validSpeed(speed.value);
    if (state.speed) state.lastSpeed = state.speed;
    state.persist(); sync();
  });
  sync();
  return { sync, panel };
}

export function createDayNightCycle({ scene, sun, defaultDaySeconds = DEFAULT_DAY_SECONDS }) {
  const saved = loadClock();
  const state = {
    ...saved,
    persist() {
      try { globalThis.localStorage?.setItem(TIME_SAVE_KEY,
        // Save the last RUNNING speed: a fresh launch always resumes automatically.
        JSON.stringify({ hour: state.hour, speed: state.speed || state.lastSpeed,
          lastSpeed: state.lastSpeed })); }
      catch { /* storage denied: time still works in this session */ }
    },
  };
  const hemi = new THREE.HemisphereLight('#d4e9ff', '#48566c', .55);
  hemi.name = 'Dynamic daylight sky and ground bounce';
  scene.add(hemi);
  const moon = new THREE.DirectionalLight('#9ebde6', .12);
  moon.name = 'Night moonlight';
  moon.castShadow = false;
  scene.add(moon, moon.target);
  // The sun/moon are also actual visible objects, not only changing light values.
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1.9, 18, 12),
    new THREE.MeshBasicMaterial({ color: '#ffe6b3', fog: false, toneMapped: false }));
  sunDisc.name = 'Visible setting and rising sun';
  sunDisc.castShadow = false;
  sunDisc.renderOrder = -3;
  scene.add(sunDisc);
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(1.22, 18, 12),
    new THREE.MeshBasicMaterial({ color: '#c9daf1', fog: false, toneMapped: false }));
  moonDisc.name = 'Visible night moon';
  moonDisc.castShadow = false;
  scene.add(moonDisc);
  const ui = clockUI(state);
  const direction = new THREE.Vector3(1, 1, .4).normalize();
  const moonDir = new THREE.Vector3();
  const skyColor = new THREE.Color();
  const fogColor = new THREE.Color();
  const sunlightColor = new THREE.Color();
  const lastGroup = { name: '', room: null };
  let savedSince = 0;
  let uiSince = 0;
  let glowSince = 0;

  function update(dt, world = 'lobby', area = 'cinema', playerPosition = new THREE.Vector3(), indoor = false) {
    state.hour = advanceGameHour(state.hour, dt, state.speed, defaultDaySeconds);
    savedSince += dt;
    uiSince += dt;
    glowSince += dt;
    if (savedSince >= 6) { savedSince = 0; state.persist(); }
    if (uiSince >= .20) { uiSince = 0; ui.sync(); }

    // The film colour grade is a cinematographic choice, not an accidental
    // consequence of a previously saved time. Only the lobby follows the clock.
    const fixedMovieLighting = world !== 'lobby';
    const light = sunlightAt(fixedMovieLighting ? 12 : state.hour);
    direction.copy(light.vector);
    const profile = filmLookFor(world, area);
    const indoorDay = indoor ? .48 + light.daylight * .52 : light.daylight;
    const day = Math.max(0, Math.min(1, indoorDay));
    const nightBlend = fixedMovieLighting ? 0 : filmNightBlend(world, area, light.daylight, indoor);
    // Start with the matched movie location's sky/fog colours, then make
    // gentle time-of-day changes instead of replacing them with one generic
    // blue/purple palette at every visit.
    skyColor.set(profile.background).lerp(SKY.night, nightBlend);
    skyColor.lerp(state.hour < 12 ? SKY.dawn : SKY.dusk, fixedMovieLighting ? 0 : light.twilight * .14);
    fogColor.set(profile.fogColor).lerp(SKY.fog, nightBlend * .70);
    sunlightColor.set(profile.sunColor).lerp(SKY.light, light.twilight * .27);

    // GraphicsDirector still owns the authored film palette; the clock only
    // overrides the final daylight response of that palette each frame.
    if (scene.background?.isColor) scene.background.copy(skyColor);
    if (scene.fog?.color) scene.fog.color.copy(fogColor);
    scene.environmentIntensity = (profile.envIntensity ?? .6) * (.36 + .64 * day);
    sun.color.copy(sunlightColor);
    sun.intensity = (profile.sunBoost ?? 1) * (indoor ? .38 + .66 * day : .04 + 1.24 * day);
    sun.castShadow = light.daylight > .055;
    hemi.intensity = indoor ? .18 + .22 * day : .14 + .52 * day;
    moon.intensity = indoor ? .03 : (1 - light.daylight) * .28;
    moonDir.set(-direction.x, .60, -direction.z).normalize();
    moon.position.copy(playerPosition).addScaledVector(moonDir, 65);
    moon.target.position.copy(playerPosition);
    sunDisc.visible = !indoor && light.elevation > -.10;
    sunDisc.position.copy(playerPosition).addScaledVector(direction, 82);
    sunDisc.material.color.copy(sunlightColor).lerp(SKY_WHITE, .55);
    moonDisc.visible = !indoor && light.elevation < -.10;
    moonDisc.position.copy(playerPosition).addScaledVector(moonDir, 80);

    // Each movie room also has its own authored film lights and sky dome.
    // Apply time multipliers to the ACTIVE room without changing room data.
    const name = `${world}/${area}`;
    if (name !== lastGroup.name || (world !== 'lobby' && !lastGroup.room)) {
      lastGroup.name = name;
      lastGroup.room = scene.getObjectByName(`World-${world}`)
        ?.getObjectByName(`Location-${area}`) ?? null;
    }
    const authored = lastGroup.room?.userData?.filmLighting;
    if (authored) {
      authored.sun.intensity = authored.sunLevel * (indoor ? .50 + day * .45 : .09 + .98 * day);
      authored.hemisphere.intensity = authored.fillLevel * (indoor ? .70 + .25 * day : .24 + .76 * day);
      authored.edge.intensity = indoor ? .25 : .10 + day * .26;
      if (authored.sky) {
        // The sky dome texture is already painted in its own colour gamut.
        // Multiply by white in daylight; apply a measured night tint only.
        authored.sky.material.color.copy(SKY.white).lerp(SKY.night, nightBlend * .60);
      }
    }
    if (glowSince > .5) {
      glowSince = 0;
      setWorldGlowStrength(.70 + (1 - light.daylight) * .72);
    }
  }

  return {
    state, direction, update,
    get hour() { return state.hour; },
    setHour(hour) {
      if (Number.isFinite(hour)) {
        state.hour = THREE.MathUtils.euclideanModulo(hour, 24);
        state.persist(); ui.sync();
      }
    },
    dispose() { ui.panel.remove(); scene.remove(hemi, moon, moon.target, sunDisc, moonDisc); },
  };
}
