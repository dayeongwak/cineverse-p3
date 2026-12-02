/**
 * Ground-plane collision primitives shared by cinema and movie worlds.
 * The solver keeps the player's radius outside solid AABBs and circles.
 * Small swept steps prevent fast movement from crossing a thin wall in one frame.
 * It does not replace 3D mesh colliders or vertical stair/floor physics.
 */
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

export function pushOut(pos, radius, colliders) {
  let px = pos.x, pz = pos.z;
  if (!(Number.isFinite(px) && Number.isFinite(pz) && radius > 0)) return pos;
  // A correction against one obstacle may enter another: iterate until stable.
  for (let iteration = 0; iteration < 5; iteration++) {
    let adjusted = false;
    for (const c of colliders) {
      if (!c) continue;
      if (c.type === 'box') {
        if (!c.lo || !c.hi) continue;
        // Fast reject before expensive sqrt.
        if (px < c.lo[0] - radius || px > c.hi[0] + radius ||
            pz < c.lo[1] - radius || pz > c.hi[1] + radius) continue;
        const qx = clamp(px, c.lo[0], c.hi[0]);
        const qz = clamp(pz, c.lo[1], c.hi[1]);
        const dx = px - qx, dz = pz - qz;
        const dist = Math.hypot(dx, dz);
        if (dist >= radius - 1e-5) continue;
        if (dist > 1e-9) {
          px = qx + dx / dist * radius;
          pz = qz + dz / dist * radius;
        } else {
          const gaps = [px - c.lo[0], c.hi[0] - px, pz - c.lo[1], c.hi[1] - pz];
          const k = gaps.indexOf(Math.min(...gaps));
          if (k === 0) px = c.lo[0] - radius;
          else if (k === 1) px = c.hi[0] + radius;
          else if (k === 2) pz = c.lo[1] - radius;
          else pz = c.hi[1] + radius;
        }
        adjusted = true;
      } else if (c.type === 'circle' && c.c && c.r >= 0) {
        const dx = px - c.c[0], dz = pz - c.c[1];
        const dist = Math.hypot(dx, dz);
        const minDist = c.r + radius;
        if (dist >= minDist - 1e-5) continue;
        const nx = dist > 1e-9 ? dx / dist : 1;
        const nz = dist > 1e-9 ? dz / dist : 0;
        px = c.c[0] + nx * minDist;
        pz = c.c[1] + nz * minDist;
        adjusted = true;
      }
    }
    if (!adjusted) break;
  }
  pos.x = px; pos.z = pz;
  return pos;
}

export function moveCircleSwept(pos, radius, colliders, dx, dz, stepSize = 0.12) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return pos;
  if (!colliders?.length) { pos.x += dx; pos.z += dz; return pos; }
  // Starting embedded inside existing scenery? Escape before moving.
  pushOut(pos, radius, colliders);
  const distance = Math.hypot(dx, dz);
  if (distance < 1e-10) return pos;
  const steps = Math.max(1, Math.ceil(distance / Math.max(0.04, stepSize)));
  const sx = dx / steps, sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    pos.x += sx; pos.z += sz;
    pushOut(pos, radius, colliders);
  }
  return pos;
}
