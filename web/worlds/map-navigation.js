/**
 * 지도에서 이동할 목적지를 안전하게 해석한다.
 * 기존 출입구의 층/연결 구조를 그대로 사용하며, 없는 장소로는 이동하지 않는다.
 */
export function selectMapDestination(layout, id, fromId = null) {
  const area = layout?.byId?.[id];
  if (!area) return null;

  const hasSpawn = Array.isArray(area.spawn)
    && area.spawn.length >= 2
    && area.spawn.slice(0, 2).every(Number.isFinite);

  // 지도 직접 이동은 0층에서 시작한다. 가능하면 현재 구역과 맞닿은 문을 우선 사용한다.
  const groundGates = (area.gates ?? []).filter(gate => gate.floor === 0);
  const entry = hasSpawn ? null
    : (groundGates.find(gate => gate.target === fromId) ?? groundGates[0] ?? null);

  return { target: id, key: entry?.key, effect: 'map' };
}

/**
 * Automatically crossed walk gates can be difficult to reach where an object
 * or collision boundary is very close to the doorway. Offer E as an optional
 * second method, while keeping the original walk-through trigger intact.
 * No teleport to arbitrary places: only connected ground-floor gates qualify.
 */
export function nearbyWalkGate(area, position, floor, reach = 2.7) {
  if (!area?.gates || !position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
  let closest = null;
  let best = Infinity;
  for (const gate of area.gates) {
    if (gate.mode !== 'walk' || gate.floor !== floor) continue;
    const x = position.x - gate.x;
    const z = position.z - gate.z;
    const along = x * gate.dx + z * gate.dz;
    const across = Math.abs(x * gate.dz - z * gate.dx);
    // Player remains inside the room, facing the opening. Tolerate a little
    // sideways error but never activate an unrelated gate across the room.
    if (along < -reach || along > 0.65 || across > gate.width / 2 + 0.25) continue;
    const distance = Math.hypot(x, z);
    if (distance < best) { best = distance; closest = gate; }
  }
  return closest;
}

/**
 * 모델 생성·소품 등록·카메라 배치 중 오류가 발생하더라도 상태를 복구한다.
 * 복구 중 오류까지 던지면 원본 오류를 잃으므로 별도로 기록한다.
 */
export function guardedRoomActivation(prepare, activate, rollback) {
  try {
    const next = prepare();
    activate(next);
    return { ok: true, next };
  } catch (error) {
    try {
      rollback();
    } catch (rollbackError) {
      console.error('[Movie Worlds] 이전 장소 복구 오류', rollbackError);
    }
    return { ok: false, error };
  }
}
