/**
 * Adjacent-scene continuity. Rooms keep local coordinates for NPCs, collisions
 * and saves; a non-interactive neighbour is temporarily aligned across the
 * matching physical doorway. Only the active room owns navigation/updates.
 *
 * Important: clear the preview BEFORE an enterRoom()/ride/world switch; the
 * next room must always resume at its canonical origin for safe-room arrival.
 */

export function joinedDoorTransform(from, to) {
  if (!from || !to || ![from.x, from.z, from.dx, from.dz, to.x, to.z, to.dx, to.dz]
    .every(Number.isFinite)) return null;
  if (Math.hypot(from.dx, from.dz) < .9 || Math.hypot(to.dx, to.dz) < .9) return null;
  // THREE rotation.y maps local +Z onto (sin(yaw), cos(yaw)). The inward
  // direction of the next doorway must match the outward source direction.
  const yaw = Math.atan2(from.dx, from.dz) - Math.atan2(-to.dx, -to.dz);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const rx = c * to.x + s * to.z;
  const rz = -s * to.x + c * to.z;
  return {
    x: from.x - rx,
    y: (from.floorY ?? 0) - (to.floorY ?? 0),
    z: from.z - rz,
    yaw,
  };
}

// A pair, not an individual doorway, owns the vista range. This keeps the
// approach from A -> B and the reverse view from B -> A identical.
const PAIR_VISTA_RANGE = Object.freeze({
  'causeway:market': 27,
  'causeway:court': 23,
  'court:docks': 19,
  'ahtohallan:ravine': 15,
});
const CLOSED_STYLES = new Set(['pipe','brick','trap','lift','rail','boat']);
const CINEMATIC_EFFECTS = new Set(['train','boat','sled','magic','pipe','lift']);
const pairKey = (a,b) => [a,b].sort().join(':');

export function doorwayVistaDistance(world, sourceId, gate) {
  if (!gate || gate.mode !== 'walk' || !gate.target ||
      CLOSED_STYLES.has(gate.style) || CINEMATIC_EFFECTS.has(gate.effect)) return 0;
  // Peach's actual entrance is inside the outdoor plaza; its map-edge link
  // must never become a second visual door behind the castle.
  if (world === 'mario' && pairKey(sourceId,gate.target) === 'mushroom:peachCastle') return 0;
  // The same physical pair produces the same viewing distance on both sides.
  return PAIR_VISTA_RANGE[pairKey(sourceId,gate.target)] ?? 12.5;
}

export function doorVistaCandidates(world, room, player, floor = 0, maxVisible = 2) {
  if (!room?.area?.gates || !player) return [];
  const valid = [];
  for (const gate of room.area.gates) {
    if (gate.floor !== floor) continue;
    const maxDistance = doorwayVistaDistance(world, room.area.id, gate);
    if (!maxDistance) continue;
    const dx = player.x - gate.x, dz = player.z - gate.z;
    const normal = dx * gate.dx + dz * gate.dz;
    const side = Math.abs(dx * gate.dz - dz * gate.dx);
    // The view widens with distance; standing to the side of a wide bridge
    // must not make its far shore vanish. Still bound the total preview work.
    if (normal > 1 || normal < -maxDistance ||
        side > gate.width / 2 + 1.3 + Math.abs(normal) * .24) continue;
    valid.push({gate, distance: Math.hypot(dx, dz)});
  }
  valid.sort((a,b)=>a.distance-b.distance || a.gate.key-b.gate.key);
  return valid.slice(0,Math.max(1,Math.min(2,maxVisible)));
}

export function createRoomVista({ loadRoom, deferLoading = false }) {
  const previews = new Map();
  const pending = new Set();
  // Expensive room geometry must not be constructed inside a walking frame.
  // Request an idle-time warm-up instead; if the player reaches the gate first,
  // its regular transition loading remains hidden behind the fade.
  function queueWarmup(world, target) {
    if (!deferLoading || world.rooms?.has(target) || pending.has(target)) return;
    pending.add(target);
    const work = () => {
      pending.delete(target);
      if (world.rooms?.has(target)) return;
      try { loadRoom(world, target); }
      catch (error) { console.warn('[CINEVERSE] 이웃 장소 미리 준비 실패',target,error); }
    };
    if (typeof globalThis.requestIdleCallback === 'function') {
      const whenIdle = deadline => {
        if ((deadline?.timeRemaining?.() ?? 0) < 9 && !deadline?.didTimeout) {
          globalThis.requestIdleCallback(whenIdle);
          return;
        }
        work();
      };
      globalThis.requestIdleCallback(whenIdle);
    } else {
      setTimeout(work, 150);
    }
  }

  function remove(key) {
    const item = previews.get(key);
    if (!item) return;
    const { group, transform, lights, hiddenAprons, scenery } = item;
    group.visible = transform.visible;
    group.position.copy(transform.position);
    group.rotation.copy(transform.rotation);
    group.scale.copy(transform.scale);
    for (const [light, visible] of lights) light.visible = visible;
    for (const [mesh, visible] of scenery) mesh.visible = visible;
    for (const [apron, visible] of hiddenAprons) apron.visible = visible;
    previews.delete(key);
  }

  function clear() {
    for (const key of [...previews.keys()]) remove(key);
  }

  function update(world, source, player, floor = 0, maxVisible = 2) {
    if (!world || !source || !player) { clear(); return; }
    const candidates = doorVistaCandidates(world.id, source, player, floor, maxVisible);
    const requested = new Set(candidates.map(({gate})=>gate.key));
    for (const key of [...previews.keys()]) if (!requested.has(key)) remove(key);
    for (const {gate} of candidates) {
      if (previews.has(gate.key)) continue;
      try {
        if (deferLoading && !world.rooms?.has(gate.target)) {
          queueWarmup(world, gate.target);
          continue;
        }
        const targetRoom = loadRoom(world, gate.target);
        if (!targetRoom || targetRoom === source || targetRoom.emergency) continue;
        const reverseGate = targetRoom.area.gates.find(other =>
          other.key === gate.key && other.target === source.area.id);
        // A scenic doorway is only genuinely two-way when both endpoints
        // agree that it is a physical walk connection.
        if (!doorwayVistaDistance(world.id,targetRoom.area.id,reverseGate)) continue;
        const transform = joinedDoorTransform(gate, reverseGate);
        if (!transform) continue;
        const group = targetRoom.group;
        if (group.visible) continue; // Never move or hide an already-active room.
        const record = {
          group,
          transform: {
            position: group.position.clone(), rotation: group.rotation.clone(),
            scale: group.scale.clone(), visible: group.visible,
          },
          lights: [], hiddenAprons: [], scenery: [],
        };
        group.traverse(node => {
          if (node.isLight) {
            record.lights.push([node, node.visible]);
            node.visible = false; // Avoid double-exposure from preview lighting.
          }
          // Each room carries its own 108m sky sphere. Without hiding it, the
          // preview sky paints across the ACTIVE room's horizon, abruptly
          // changing colours before the player has crossed the doorway.
          if (node.name === 'Film sky' || node.name === 'Entrance label') {
            record.scenery.push([node, node.visible]);
            node.visible = false;
          }
        });
        // The physical neighbour owns the space beyond this doorway. Hide
        // decorative fallback aprons on both sides to prevent Z-fighting.
        for (const part of [source.group.userData?.edgeAprons?.get(gate.key),
          group.userData?.edgeAprons?.get(gate.key)]) {
          if (part) {
            record.hiddenAprons.push([part, part.visible]);
            part.visible = false;
          }
        }
        group.position.set(transform.x, transform.y, transform.z);
        group.rotation.set(0, transform.yaw, 0);
        group.visible = true;
        previews.set(gate.key, record);
      } catch (error) {
        // A visual preview must never prevent gameplay or navigation.
        console.warn('[CINEVERSE] 연결 장소 미리보기 건너뜀', gate.target, error);
      }
    }
  }
  return { update, clear, get activeCount() { return previews.size; } };
}
