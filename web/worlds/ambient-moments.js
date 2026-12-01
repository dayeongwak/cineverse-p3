/** Low-frequency gestures for stationary background residents.
 * Does not open a dialogue, change routes or affect main-story actors.
 */
export function ambientGreeting(actor, player, time, busy = false) {
  if (!player || busy || !Number.isFinite(time) || !actor?.model || actor.wait <= 0) return null;
  const dx = player.x - actor.model.position.x;
  const dz = player.z - actor.model.position.z;
  const gap = Math.hypot(dx, dz);
  if (gap < 1.25 || gap > 3.25) return null;
  if (time < (actor.ambientGreetingUntil ?? -Infinity))
    return { action: 'greet', yaw: Math.atan2(dx, dz) };
  const nextAllowed = actor.ambientGreetingAgain ?? -Infinity;
  if (time >= nextAllowed) {
    actor.ambientGreetingUntil = time + 1.10;
    actor.ambientGreetingAgain = time + 17 + (actor.id?.length ?? 0) % 7;
  }
  return time < actor.ambientGreetingUntil
    ? { action: 'greet', yaw: Math.atan2(dx, dz) }
    : null;
}
