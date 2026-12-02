import * as THREE from 'three';

// Film-aware weather for visible rooms only. Does not modify authored world geometry.
export const WEATHER_SAVE_KEY = 'cineverse-weather-visual-mode-v1';
export const WEATHER_MODES = Object.freeze(['auto', 'clear', 'rain', 'snow']);
export function validWeatherMode(value) {
  return WEATHER_MODES.includes(value) ? value : 'auto';
}

/** Pure decision function, shared by the simulation and regression tests. */
export function weatherFor(world, area, indoor, hour, mode = 'auto') {
  if (!['wizard', 'mario', 'frozen'].includes(world) || indoor) return 'clear';
  const chosen = validWeatherMode(mode);
  if (chosen !== 'auto') return chosen;
  // Rainbow Road is a driving course above the clouds, not a rainstorm.
  if (world === 'mario') return area === 'rainbow' ? 'clear' : 'breeze';
  if (world === 'frozen') return ['iceHall', 'ballroom', 'icePalace'].includes(area) ? 'clear' : 'snow';
  // Hogwarts grounds receive a passing shower at dusk; the clock is already
  // controllable, so the effect can be reproduced for a course presentation.
  const h = THREE.MathUtils.euclideanModulo(Number(hour) || 0, 24);
  return (h >= 16 && h < 20) || (h >= 5 && h < 6.5) ? 'rain' : 'breeze';
}

export const weatherLighting = kind => kind === 'rain'
  ? { sun: .67, fog: 1.24, tint: '#a4bdce' }
  : kind === 'snow'
    ? { sun: .88, fog: 1.12, tint: '#d8efff' }
    : { sun: 1, fog: 1, tint: null };

const LOCATION_LABEL = { wizard: '호그와트', mario: '버섯 왕국', frozen: '아렌델' };
const LABEL = { clear: '맑음', rain: '비', snow: '눈', breeze: '산들바람' };

function createWeatherControl(readMode, setMode) {
  const row = document.createElement('div');
  row.id = 'cineverse-weather-setting';
  row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:9px;margin-top:8px';
  const label = document.createElement('label');
  label.htmlFor = 'cineverse-weather-select';
  label.textContent = '3D 날씨 시연';
  const select = document.createElement('select');
  select.id = 'cineverse-weather-select';
  select.setAttribute('aria-label', '날씨 효과 선택');
  select.style.cssText = 'width:112px;padding:4px;border-radius:7px;border:1px solid #9f9fa6;background:#343e50;color:#fff3db;font:inherit';
  for (const [mode, name] of [['auto', '자동'], ['clear', '맑음'], ['rain', '비'], ['snow', '눈']]) {
    const option = document.createElement('option');
    option.value = mode;
    option.textContent = name;
    select.append(option);
  }
  select.value = readMode();
  select.addEventListener('change', () => setMode(select.value));
  row.append(label, select);
  const note = document.createElement('div');
  note.id = 'cineverse-weather-caption';
  note.style.cssText = 'font-size:10px;color:#d7c8ac;margin-top:4px';
  note.textContent = '야외에서만 표시 · 빛/안개/입자/물결 비교';
  // The clock settings are closed by default. Add controls inside them,
  // rather than creating another permanently visible HUD overlay.
  const settings = document.getElementById('movie-clock-settings');
  if (settings) settings.append(row, note);
  return { select, row, note };
}

function makeParticleMesh(geometry, color, maximum, { opacity = .78, blending = THREE.NormalBlending } = {}) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity,
    depthWrite: false, side: THREE.DoubleSide, blending, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geometry, material, maximum);
  mesh.count = 0;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Geometry-first atmospheric simulation:
 *   - one instanced draw call for moving 3D rain / snow / wind flecks;
 *   - one shared pool of physically shaded wet ground patches;
 *   - one instanced pool of ring-shaped 3D rain splashes;
 *   - fog and sunlight use existing film/day-night rig, no extra shadow maps.
 */
export function createReactiveWeather({ scene, sun, readHour = () => 12 } = {}) {
  if (!scene) throw new Error('3D 장면이 필요해');
  let mode = 'auto';
  try { mode = validWeatherMode(globalThis.localStorage?.getItem(WEATHER_SAVE_KEY)); }
  catch { /* private browsing */ }
  const setMode = value => {
    mode = validWeatherMode(value);
    try { globalThis.localStorage?.setItem(WEATHER_SAVE_KEY, mode); } catch { /* optional */ }
    if (control) control.select.value = mode;
  };
  const control = typeof document === 'undefined' ? null : createWeatherControl(() => mode, setMode);

  const rain = makeParticleMesh(new THREE.CylinderGeometry(.009, .008, .36, 5), '#c6dcf5', 112, { opacity: .55 });
  rain.name = 'CG · Instanced 3D rainfall';
  const snow = makeParticleMesh(new THREE.IcosahedronGeometry(.038, 0), '#f2faff', 90, { opacity: .90 });
  snow.name = 'CG · Instanced snow crystals';
  const breeze = makeParticleMesh(new THREE.TetrahedronGeometry(.046, 0), '#ffeab6', 29,
    { opacity: .52, blending: THREE.AdditiveBlending });
  breeze.name = 'CG · Wind-carried golden motes';

  // Physical material reacts to the HDR environment and changing sun.
  const wetGeometry = new THREE.CircleGeometry(1, 28);
  wetGeometry.rotateX(-Math.PI / 2);
  const wetMaterial = new THREE.MeshPhysicalMaterial({
    color: '#839fae', metalness: .22, roughness: .08, clearcoat: 1,
    clearcoatRoughness: .06, transparent: true, opacity: .40,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    side: THREE.DoubleSide,
  });
  const puddles = new THREE.InstancedMesh(wetGeometry, wetMaterial, 11);
  puddles.name = 'CG · PBR rainy surface reflections';
  puddles.castShadow = false;
  puddles.receiveShadow = true;
  puddles.frustumCulled = false;
  puddles.count = 0;
  // Actual 3D torus geometry (rather than a screen-space overlay).
  const rippleGeometry = new THREE.TorusGeometry(.15, .007, 5, 16);
  rippleGeometry.rotateX(-Math.PI / 2);
  const ripples = makeParticleMesh(rippleGeometry, '#e7f5ff', 20, { opacity: .44 });
  ripples.name = 'CG · 3D concentric rain ripples';

  const light = new THREE.PointLight('#dceaff', 0, 9, 2);
  light.name = 'CG · Soft rainfall light';
  light.castShadow = false;
  scene.add(rain, snow, breeze, puddles, ripples, light);

  const dummy = new THREE.Object3D();
  const colors = new THREE.Color();
  const activeMeshes = [rain, snow, breeze];
  const options = { rain, snow, breeze };
  let current = { kind: 'clear', mode, world: 'lobby', area: 'cinema', indoor: true };
  let seconds = 0;
  let location = '';
  let authoredSnow = null;
  const seed = i => (Math.sin(i * 78.233 + i * i * 4.188) * 43758.5453) % 1;
  const frac = x => ((x % 1) + 1) % 1;
  const sample = (i, salt = 0) => frac(seed(i + salt));

  function update(dt, context, position, optionsExtra = {}) {
    const world = context?.world ?? 'lobby';
    const area = context?.area ?? 'cinema';
    const indoor = Boolean(optionsExtra.indoor || context?.hidden || world === 'lobby');
    const kind = optionsExtra.forceClear ? 'clear' : weatherFor(world, area, indoor, readHour(), mode);
    current = { kind, mode, world, area, indoor };
    const quality = optionsExtra.quality || 'auto';
    const reduced = quality === 'performance';
    const elapsed = Math.max(0, Math.min(Number(dt) || 0, .08));
    seconds += elapsed;
    if (location !== `${world}/${area}`) {
      location = `${world}/${area}`; seconds = 0;
      // Frozen rooms already contain animated shader snow. Reuse that single
      // GPU effect instead of stacking a second snowfall over the same room.
      authoredSnow = world === 'frozen' ? scene.getObjectByName('World-frozen')
        ?.getObjectByName(`Location-${area}`)?.getObjectByName('Arendelle snowfall') : null;
    }
    if (authoredSnow) authoredSnow.visible = kind === 'snow';

    // Day-night code updates all of these *before* the weather system.
    // Scale its resulting values rather than replacing film-specific colours.
    const lighting = weatherLighting(kind);
    if (kind === 'rain' && scene.background?.isColor)
      scene.background.lerp(colors.set('#667f98'), .16);
    if (sun && kind !== 'clear' && kind !== 'breeze') {
      sun.intensity *= lighting.sun;
      if (scene.fog?.isFogExp2) scene.fog.density *= lighting.fog;
      if (scene.fog?.color) scene.fog.color.lerp(colors.set(lighting.tint), .12);
    }
    light.visible = kind === 'rain';
    light.intensity = kind === 'rain' && !reduced ? .17 : 0;
    light.position.set((position?.x || 0) - 1, (position?.y || 0) + 2.7, (position?.z || 0) + 1);

    for (const mesh of activeMeshes) { mesh.visible = false; mesh.count = 0; }
    const particle = kind === 'snow' && authoredSnow ? null : options[kind];
    if (particle && !indoor) {
      const max = kind === 'rain' ? 112 : kind === 'snow' ? 90 : 29;
      const count = reduced ? Math.floor(max * .34) : quality === 'quality' ? max : Math.floor(max * .7);
      const field = kind === 'rain' ? 7.0 : 8.5;
      const height = kind === 'rain' ? 6.0 : 5.4;
      const speed = kind === 'rain' ? 6.8 : kind === 'snow' ? .95 : .45;
      const wind = kind === 'rain' ? 1.0 : kind === 'snow' ? .35 : 1.65;
      particle.count = count;
      particle.visible = count > 0;
      for (let i = 0; i < count; i++) {
        const y = frac(sample(i, 8) - seconds * speed / height);
        const x = sample(i, 1) * 2 - 1;
        const z = sample(i, 3) * 2 - 1;
        const phase = seconds * .43 + i * .31;
        dummy.position.set(
          (position?.x || 0) + x * field + (1 - y) * wind + Math.sin(phase) * (kind === 'snow' ? .28 : .06),
          (position?.y || 0) + .10 + y * height,
          (position?.z || 0) + z * field + Math.cos(phase) * .19,
        );
        dummy.rotation.set(kind === 'rain' ? .26 : phase * .38, phase * .28, kind === 'rain' ? -.16 : phase * .12);
        dummy.scale.setScalar(kind === 'snow' ? .64 + sample(i, 14) * 1.2 : 1);
        dummy.updateMatrix();
        particle.setMatrixAt(i, dummy.matrix);
      }
      particle.instanceMatrix.needsUpdate = true;
    }

    // Ground decorations remain close to the user and are never colliders.
    // Skip shallow film floors such as Rainbow Road and all indoor rooms.
    const hasWetGround = kind === 'rain' && !reduced && Number.isFinite(optionsExtra.floorY) && !optionsExtra.busy;
    puddles.count = hasWetGround ? 11 : 0;
    puddles.visible = hasWetGround;
    ripples.count = hasWetGround ? 20 : 0;
    ripples.visible = hasWetGround;
    if (hasWetGround) {
      const floor = optionsExtra.floorY + .018;
      for (let i = 0; i < puddles.count; i++) {
        const a = sample(i, 21) * Math.PI * 2;
        const r = .8 + sample(i, 22) * 3.55;
        dummy.position.set(position.x + Math.sin(a) * r, floor,
          position.z + Math.cos(a) * r);
        dummy.rotation.set(0, a, 0);
        dummy.scale.set(.24 + sample(i, 23) * .42, 1, .12 + sample(i, 24) * .33);
        dummy.updateMatrix(); puddles.setMatrixAt(i, dummy.matrix);
      }
      puddles.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < ripples.count; i++) {
        const a = sample(i, 41) * Math.PI * 2;
        const r = 1 + sample(i, 42) * 3.2;
        const age = frac(seconds * (.48 + sample(i, 43) * .34) + sample(i, 44));
        dummy.position.set(position.x + Math.cos(a) * r, floor + .011,
          position.z + Math.sin(a) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(.20 + age * 1.5);
        dummy.updateMatrix(); ripples.setMatrixAt(i, dummy.matrix);
      }
      ripples.instanceMatrix.needsUpdate = true;
    }
    if (control) {
      const hint = world === 'lobby' ? '영화 세계의 야외에서 날씨를 시연할 수 있어' :
        indoor ? '실내 · 날씨 효과 숨김' : `${LOCATION_LABEL[world]} · ${LABEL[kind]}`;
      if (control.note.textContent !== hint) control.note.textContent = hint;
    }
    return current;
  }

  function dispose() {
    for (const object of [...activeMeshes, puddles, ripples]) {
      object.removeFromParent();object.geometry.dispose();object.material.dispose();
    }
    light.removeFromParent();control?.row.remove();control?.note.remove();
  }
  return { update, dispose, setMode, get mode() { return mode; }, get current() { return current; },
    meshes: { rain, snow, breeze, puddles, ripples } };
}
