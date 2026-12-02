/**
 * Deterministic on-screen timing for the CINEVERSE 2D → 3D glasses reveal.
 * All times are measured in the screening-room clock (seconds).
 * No 3D mesh is allowed to pop out before the character wears the glasses.
 */
export const GLASSES_SEQUENCE = Object.freeze({
  seatingSeconds: 0.72,
  twoDSeconds: 3.3,
  puttingOnSeconds: 1.65,
  popOutSeconds: 2.65,
  admireSeconds: 4.75,
  minimum3DSeconds: 1.35,
});

const clamp01 = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const ease = v => { const k = clamp01(v); return k*k*(3-2*k); };

/**
 * @param {number} time Time since the film was selected.
 * @param {number|null} glassesAt Time of the action: taking the glasses up.
 * @returns phase, animated glasses progress, 3D reveal, and auto-entry readiness.
 */
export function glassesBeat(time, glassesAt = null) {
  const t = Math.max(0, Number(time) || 0);
  if (glassesAt == null || !Number.isFinite(glassesAt) || t < glassesAt) {
    return { phase: t < GLASSES_SEQUENCE.seatingSeconds ? 'seating' : 'flat-film',
      glasses: 0, reveal: 0, ready: false, glassesOn: false, immersiveSeconds: 0 };
  }
  const glasses = ease((t - glassesAt) / GLASSES_SEQUENCE.puttingOnSeconds);
  const revealStart = glassesAt + GLASSES_SEQUENCE.puttingOnSeconds;
  const reveal = ease((t - revealStart) / GLASSES_SEQUENCE.popOutSeconds);
  const immersiveSeconds = Math.max(0, t - (revealStart + GLASSES_SEQUENCE.popOutSeconds));
  const ready = immersiveSeconds >= GLASSES_SEQUENCE.admireSeconds;
  return { phase: glasses < 1 ? 'wearing-glasses' : reveal < 1 ? 'pop-out' : 'three-dimensional',
    glasses, reveal, ready, glassesOn: glasses >= 1, immersiveSeconds };
}
