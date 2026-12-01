/**
 * Subtle third-person look-ahead. All inputs are world-space metres and seconds.
 * Teleports and camera locks return zero so the camera never flies across rooms.
 */
export function cameraLookAhead(dx, dz, dt, locked = false) {
  if (locked || !Number.isFinite(dx) || !Number.isFinite(dz) ||
      !Number.isFinite(dt) || dt <= 0 || dt > .12) return { x: 0, z: 0 };
  const distance = Math.hypot(dx, dz);
  if (distance < .0001 || distance > 1.25) return { x: 0, z: 0 };
  const amount = Math.min(.32, distance / dt * .055);
  return { x: dx / distance * amount, z: dz / distance * amount };
}
