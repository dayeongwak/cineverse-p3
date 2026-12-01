import { buildColliderBVH, queryColliderBVH } from './collider-bvh.js';
/**
 * Non-rendering navigation checks shared by every film world.
 * These helpers intentionally have no Three.js or DOM dependency, so room
 * arrivals can be regression-tested without a WebGL browser.
 */
const finite = value => typeof value === 'number' && Number.isFinite(value);

export function isArrivalClear(area, colliders, x, z, radius = .35, floor = 0, colliderIndex = null) {
  if (![x,z,radius].every(finite) || radius < 0 || !area) return false;
  const bounds = floor === 0 ? area.walkBounds : null;
  const limitX = bounds?.x ?? [-area.width/2 + .42, area.width/2 - .42];
  const limitZ = bounds?.z ?? [-area.depth/2 + .42, area.depth/2 - .42];
  if (x < limitX[0] || x > limitX[1] || z < limitZ[0] || z > limitZ[1]) return false;
  // W10L1 broad phase: ask the BVH for colliders near the arrival point.
  // Precise circle-vs-box / circle-vs-circle checks below are the narrow phase.
  const reach = radius + .06;
  const candidates = colliderIndex
    ? queryColliderBVH(colliderIndex, [x - reach, z - reach, x + reach, z + reach])
    : (colliders ?? []);
  for (const collider of candidates) {
    if ((collider.level ?? 0) !== floor) continue;
    if (collider.type === 'box') {
      const cx = Math.min(Math.max(x, collider.lo[0]), collider.hi[0]);
      const cz = Math.min(Math.max(z, collider.lo[1]), collider.hi[1]);
      if (Math.hypot(x - cx, z - cz) < radius + .06) return false;
    } else if (collider.type === 'circle') {
      if (Math.hypot(x-collider.c[0], z-collider.c[1]) < (collider.r ?? 0) + radius + .06) return false;
    }
  }
  return true;
}

export function safeRoomArrival(area, colliders, entrance = null, radius = .35) {
  if (!area || !finite(area.width) || !finite(area.depth)) return null;
  const floor = entrance?.floor ?? 0;
  const candidates = [];
  const tryPoint = (x,z) => { if (finite(x) && finite(z)) candidates.push({x,z}); };
  if (entrance && [entrance.x,entrance.z,entrance.dx,entrance.dz].every(finite)) {
    // Arrive facing into the new room, with increasing clearance from the doorway.
    for (const inset of [2.05,2.8,3.6,4.8,6.2,1.25]) {
      for (const sideways of [0,.6,-.6,1.25,-1.25,2,-2]) {
        tryPoint(entrance.x-entrance.dx*inset+entrance.dz*sideways,
          entrance.z-entrance.dz*inset-entrance.dx*sideways);
      }
    }
  }
  if (Array.isArray(area.spawn) && floor === 0) tryPoint(area.spawn[0],area.spawn[1]);
  tryPoint(0,0);
  // Last resort: a small deterministic search, bounded to the room's walkable footprint.
  for (let r=1.3; r<=Math.max(area.width,area.depth)/2; r+=1.35) {
    for (let n=0;n<16;n++) {
      const angle=2*Math.PI*n/16;
      tryPoint(r*Math.cos(angle),r*Math.sin(angle));
    }
  }
  // The same room is checked at many candidate spawn points: build once.
  // For tiny rooms a linear scan avoids spending time constructing a BVH.
  const colliderIndex = (colliders?.length ?? 0) >= 12 ? buildColliderBVH(colliders) : null;
  const selected = candidates.find(p => isArrivalClear(area,colliders,p.x,p.z,radius,floor,colliderIndex));
  // Avoid a hard-lock if an exceptional room is fully obstructed: the user
  // can still reach its map and leave. The caller warns about this fallback.
  const point = selected ?? candidates.find(p => Number.isFinite(p.x) && Number.isFinite(p.z));
  return point ? {...point, floor, safe: !!selected,
    floorY: floor === 0 && Number.isFinite(area.walkHeight) ? area.walkHeight : (entrance?.floorY ?? area.floors?.[floor] ?? 0)} : null;
}


/** Find a free return point near a visible doorway inside a larger map room.
 * Used only for explicitly paired 3D entrances, not general map teleports.
 * Returns null if the entire doorway vicinity is blocked, allowing the
 * existing safeRoomArrival to handle emergency fallback as before.
 */
export function safeArrivalNearVisibleDoor(area, colliders, position, radius = .35) {
  if (!area || !position || !finite(position.x) || !finite(position.z)) return null;
  const index = (colliders?.length ?? 0) >= 12 ? buildColliderBVH(colliders) : null;
  for (const dz of [0, .38, .78, 1.2, 1.65]) {
    for (const dx of [0, -.55, .55, -1.05, 1.05]) {
      const x = position.x + dx;
      const z = position.z + dz;
      if (isArrivalClear(area, colliders, x, z, radius, 0, index)) {
        return {
          x, z, floor: 0, safe: true,
          floorY: finite(area.walkHeight) ? area.walkHeight : (area.floors?.[0] ?? 0),
        };
      }
    }
  }
  return null;
}

/** Return a reversible topology report, not a render-time graph traversal. */
export function inspectWorldRoutes(layout) {
  const problems = [];
  const byId = layout?.byId ?? {};
  const start = layout?.entry;
  const seen = new Set(start && byId[start] ? [start] : []);
  const queue = [...seen];
  for (const area of Object.values(byId)) {
    for (const gate of area.gates ?? []) {
      if (!byId[gate.target]) {
        problems.push(`${area.id}: 잘못된 목적지 ${gate.target}`);
        continue;
      }
      const reverse = byId[gate.target].gates?.some(other => other.key === gate.key && other.target === area.id);
      if (!reverse) problems.push(`${area.id} → ${gate.target}: 돌아오는 문 누락`);
    }
  }
  while (queue.length) {
    const id = queue.shift();
    for (const gate of byId[id]?.gates ?? []) {
      if (byId[gate.target] && !seen.has(gate.target)) {
        seen.add(gate.target); queue.push(gate.target);
      }
    }
  }
  for (const id of Object.keys(byId)) if (!seen.has(id)) problems.push(`시작 지점에서 연결되지 않은 장소: ${id}`);
  return { reachable: seen.size, total: Object.keys(byId).length, problems };
}
