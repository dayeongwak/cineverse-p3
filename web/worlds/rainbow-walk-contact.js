/**
 * Choose the road that a walking character can physically reach.
 * The Rainbow Road loops over itself in XZ, so the highest raycast hit is
 * not necessarily the surface beneath the character.
 *
 * `hits` are Three.js raycast intersections, sorted from highest to lowest
 * when the ray points straight down. This helper has no Three.js dependency
 * and can be regression-tested without WebGL.
 */
export function rainbowWalkingHeight(hits, currentY, platformY = 0, maxStepUp = 4.5) {
  if (!Number.isFinite(currentY) || !Number.isFinite(platformY)) return platformY;
  let best = null;
  let distance = Infinity;
  for (const hit of hits ?? []) {
    const y = hit?.point?.y;
    if (!Number.isFinite(y) || y < platformY - .08 || y > currentY + maxStepUp) continue;
    // Stay on the current layer instead of teleporting to a sky bridge above.
    const delta = Math.abs(y - currentY);
    if (delta < distance) { best = y; distance = delta; }
  }
  return best === null ? null : Math.max(platformY, best + .045);
}
