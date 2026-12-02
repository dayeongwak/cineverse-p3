/** Keep race vehicles visually separate on the same arc-length track. */
export const RIVAL_LONG_GAP = 2.95;
export const RIVAL_SIDE_GAP = 1.95;

/** A safe road position last occupied by the player before falling. */
export function recoveryOnRainbow(lastDistance, lastLateral, roadHalfWidth) {
  const d = Number.isFinite(lastDistance) ? Math.max(0, lastDistance) : 0;
  const maxSide = Number.isFinite(roadHalfWidth) ? Math.max(0, roadHalfWidth - .75) : 0;
  const oldSide = Number.isFinite(lastLateral) ? lastLateral : 0;
  // Keep the nearby road progress, but never respawn with wheels hanging off.
  const side = Math.max(-maxSide, Math.min(maxSide, oldSide));
  return { distance: d, lateral: Math.abs(side) > maxSide*.85 ? side*.65 : side };
}

/**
 * Resolve a kart's intended centre position against the player and previously
 * placed NPC racers. Prefer an adjacent lane; only separate longitudinally on
 * narrow bridges where there is physically no room for two wide vehicles.
 */
export function spacedRainbowRival(distance, lateral, roadWidth, neighbours = []) {
  const maxSide = Math.max(.35, roadWidth / 2 - .9);
  const preferredLane = Math.max(-maxSide, Math.min(maxSide, lateral));
  const nearby = neighbours.filter(other => Number.isFinite(other.distance) &&
    Number.isFinite(other.lateral));
  const candidates = [preferredLane, -maxSide, maxSide, 0]
    .filter((candidate, index, all) => all.findIndex(x=>Math.abs(x-candidate)<.0001)===index)
    .sort((a,b)=>Math.abs(a-preferredLane)-Math.abs(b-preferredLane));
  const overlaps = (d,lane) => nearby.some(other =>
    Math.abs(d-other.distance)<RIVAL_LONG_GAP-1e-5 &&
    Math.abs(lane-other.lateral)<RIVAL_SIDE_GAP-1e-5);

  // Adjacent lane is preferred because it does not change an NPC's progress.
  for (const lane of candidates) {
    if (!overlaps(distance,lane)) return {distance,lateral:lane};
  }
  // On a narrow bridge vehicles cannot always fit next to each other. Keep
  // the closest feasible longitudinal spacing against ALL nearby racers.
  let best = null;
  for (const lane of candidates) for (const direction of [-1,1]) {
    let d = distance;
    for (let tries=0;tries<=nearby.length;tries++) {
      const obstacle=nearby.find(other =>
        Math.abs(other.lateral-lane)<RIVAL_SIDE_GAP-1e-5 &&
        Math.abs(d-other.distance)<RIVAL_LONG_GAP-1e-5);
      if (!obstacle) break;
      d = obstacle.distance + direction*RIVAL_LONG_GAP;
    }
    if (d<0 || overlaps(d,lane)) continue;
    const cost = Math.abs(d-distance) + Math.abs(lane-preferredLane)*.18;
    if (!best || cost<best.cost) best={distance:d,lateral:lane,cost};
  }
  return best ? {distance:best.distance,lateral:best.lateral} :
    {distance:Math.max(0,distance),lateral:preferredLane};
}
