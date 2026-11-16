export const SIDE = {
  N: { dx: 0, dz: -1 },
  E: { dx: 1, dz: 0 },
  S: { dx: 0, dz: 1 },
  W: { dx: -1, dz: 0 },
};

export function area(id, name, size, map, theme, build, details = {}) {
  const [width, depth] = size;
  return { id, name, width, depth, map, theme, build, gates: [], ...details };
}

export function end(areaId, side, offset = 0, conditions = {}) {
  return { areaId, side, offset, ...conditions };
}

export function link(a, b, details = {}) {
  return { a, b, ...details };
}

export function layout(entry, areas, links) {
  const byId = Object.fromEntries(areas.map(node => [node.id, node]));
  if (!byId[entry]) throw new Error('Unknown entry ' + entry);

  for (const [i, connection] of links.entries()) {
    const { a, b, width = 2.8, mode = 'walk', style = 'passage', label } = connection;
    for (const [from, to] of [[a,b],[b,a]]) {
      const room = byId[from.areaId];
      const destination = byId[to.areaId];
      if (!room || !destination) throw new Error('Unknown link ' + from.areaId + ' → ' + to.areaId);
      const { dx, dz } = SIDE[from.side];
      const span = dx ? room.depth : room.width;
      const w = from.width ?? width;
      if (Math.abs(from.offset) + w / 2 > span / 2 - .32) {
        throw new Error('Entrance extends past wall in ' + room.id);
      }
      room.gates.push({
        key: i, target: to.areaId, side: from.side,
        x: dx ? room.width * dx / 2 : from.offset,
        z: dz ? room.depth * dz / 2 : from.offset,
        offset: from.offset, dx, dz, width: w, floor: from.floor ?? 0,
        floorY: from.floorY ?? 0, mode: from.mode ?? mode,
        style: from.style ?? style, label: from.label ?? label ?? destination.name,
        effect: from.effect ?? connection.effect,
      });
    }
  }
  return { entry, byId, areas, links };
}

export function gateAt(gate, position, floor, depth = 1) {
  if (gate.floor !== floor) return false;
  const x = position.x - gate.x;
  const z = position.z - gate.z;
  const along = x * gate.dx + z * gate.dz;
  const across = Math.abs(x * gate.dz - z * gate.dx);
  return along > -depth && along < 1.2 && across < gate.width / 2 - .12;
}

export function stop(x, z, action = 'look', yaw = 0, seconds = 5) {
  return [x,z,seconds,action,yaw];
}
