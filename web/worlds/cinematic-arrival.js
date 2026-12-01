/**
 * Film-like arrivals without taking control of WASD, mouse orbit, collisions,
 * story dialogues, kart cameras, or the existing photography mode.
 * Uses a short focal-length ease and lightweight letterbox bars; no render pass.
 */
export const ARRIVAL_PROFILES = Object.freeze({
  wizard: Object.freeze({ duration: 2.4, zoom: 3.0 }),
  spirit: Object.freeze({ duration: 2.65, zoom: 2.5 }),
  emotion: Object.freeze({ duration: 2.1, zoom: 2.8 }),
  mario: Object.freeze({ duration: 1.9, zoom: 2.25 }),
  frozen: Object.freeze({ duration: 2.6, zoom: 3.1 }),
});

// Key visual locations receive slightly slower, more composed arrival lenses.
// This alters only FOV, not position/orbit, so a player retains movement.
export const FILM_SCENE_ARRIVALS = Object.freeze({
  'wizard/대연회장': Object.freeze({ duration: 2.90, zoom: 3.55 }),
  'wizard/호그와트 교정': Object.freeze({ duration: 2.55, zoom: 3.1 }),
  'mario/버섯 왕국 · 피치 성 광장': Object.freeze({ duration: 2.58, zoom: 3.15 }),
  'frozen/북쪽 산과 얼음궁전': Object.freeze({ duration: 2.65, zoom: 3.15 }),
  'frozen/얼음궁전 눈꽃 홀': Object.freeze({ duration: 2.92, zoom: 3.50 }),
});
export function arrivalProfile(world, area='') {
  return FILM_SCENE_ARRIVALS[`${world}/${area}`] ?? ARRIVAL_PROFILES[world] ?? null;
}

export function arrivalEnvelope(elapsed, duration) {
  if (!Number.isFinite(elapsed) || !Number.isFinite(duration) || duration <= 0 || elapsed < 0 || elapsed >= duration) return 0;
  const f = elapsed / duration;
  return Math.sin(Math.PI * f) ** 2;
}

export function arrivalFov(base, world, elapsed, area='') {
  const profile = arrivalProfile(world, area);
  if (!profile) return base;
  return base - profile.zoom * arrivalEnvelope(elapsed, profile.duration);
}

export function createCinematicArrival({ camera, host = document.body, events = window, motionQuery = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') }) {
  const baseFov = camera.fov;
  const bars = document.createElement('div');
  bars.className = 'film-arrival-bars';
  bars.setAttribute('aria-hidden', 'true');
  host.append(bars);
  let world = null;
  let area = '';
  let elapsed = 1000;
  let active = false;

  function onLocation(event) {
    const next = event.detail?.world;
    if (!ARRIVAL_PROFILES[next] || motionQuery?.matches) return;
    world = next;
    area = event.detail?.area ?? '';
    elapsed = 0;
    active = true;
  }
  events.addEventListener('movie-worlds-location', onLocation);

  function update(dt, { photoActive = false, storyActive = false, controlsLocked = false, inWorld = true } = {}) {
    // Photograph mode owns camera FOV, and must never receive an animated override.
    if (photoActive) {
      active = false;
      bars.style.opacity = '0';
      return;
    }
    const interrupt = !inWorld || storyActive || controlsLocked || motionQuery?.matches;
    if (interrupt) active = false;
    const profile = arrivalProfile(world, area);
    if (active && profile) elapsed = Math.min(profile.duration, elapsed + Math.max(0, Math.min(.1, dt || 0)));
    if (active && elapsed >= profile.duration) active = false;
    const glow = active && profile ? arrivalEnvelope(elapsed, profile.duration) : 0;
    const target = active ? arrivalFov(baseFov, world, elapsed, area) : baseFov;
    const speed = 1 - Math.exp(-10 * Math.min(Math.max(dt || 0, 0), .1));
    const nextFov = camera.fov + (target - camera.fov) * speed;
    if (Math.abs(nextFov - camera.fov) > .001) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    } else if (!active && Math.abs(camera.fov - baseFov) < .025 && camera.fov !== baseFov) {
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
    }
    bars.style.opacity = (glow * .72).toFixed(3);
  }

  function dispose() {
    events.removeEventListener('movie-worlds-location', onLocation);
    bars.remove();
  }

  return { update, dispose, get active() { return active; } };
}
