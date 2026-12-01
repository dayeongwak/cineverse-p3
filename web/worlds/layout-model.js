import {
  enhanceRoomArchitecture,
} from './world-architecture-upgrade.js';

import {
  additionalFilmPlaces,
} from './film-extra-places.js';

import { finaleFilmPlaces } from './film-finale-places.js';
import { enhanceSceneFixtures } from './world-scene-fixes.js';

// 전체 지도 전용 좌표. 실제 방 내부 좌표(x, z)와는 별개다.
// 이미 존재하는 장소를 움직이지 않고 신규 18곳만 재배치한다.
// 각 장소는 원래 연결된 장소 근처의 비어 있는 지도 칸을 사용한다.
const FINALE_MAP_POSITIONS = Object.freeze({
  kingsCross: {
    astronomy: [3, 3],
    requirement: [1, 0],
    chamberSecrets: [7, 0],
    hogsmeadeVillage: [4, 5],
  },
  tunnel: {
    waterTrainCabin: [3, 3],
    zenibaKitchen: [5, 1],
    spiritRiver: [5, 2],
  },
  headquarters: {
    beliefSystem: [3, 3],
    brainstorm: [0, 1],
    senseOfSelf: [0, 4],
  },
  mushroom: {
    bowserAirship: [5, 2],
    peachKitchen: [2, 0],
    brooklyn: [0, 3],
    powerupGarden: [1, 2],
  },
  market: {
    enchantedForest: [3, 5],
    ahtohallan: [7, 2],
    iceCavern: [6, 3],
    coronationGallery: [0, 1],
  },
});

export const SIDE = {
  N: { dx: 0, dz: -1 },
  E: { dx: 1, dz: 0 },
  S: { dx: 0, dz: 1 },
  W: { dx: -1, dz: 0 },
};

export function area(
  id,
  name,
  size,
  map,
  theme,
  build,
  details = {}
) {
  const [width, depth] = size;

  return {
    id,
    name,
    width,
    depth,
    map,
    theme,

    build(ctx) {
      build(ctx);
      enhanceRoomArchitecture(ctx);
      enhanceSceneFixtures(ctx);
    },

    gates: [],
    ...details,
  };
}

export function end(
  areaId,
  side,
  offset = 0,
  conditions = {}
) {
  return {
    areaId,
    side,
    offset,
    ...conditions,
  };
}

export function link(
  a,
  b,
  details = {}
) {
  return {
    a,
    b,
    ...details,
  };
}

export function layout(entry, areas, links) {
  // 영화별 신규 장소와 연결 통로를 등록한다.
  const extra = additionalFilmPlaces(
    entry,
    area,
    end,
    link
  );

  const finale = finaleFilmPlaces(
    entry,
    area,
    end,
    link
  );

  areas = [
    ...areas,
    ...extra.areas,
    ...finale.areas,
  ];

  links = [
    ...links,
    ...extra.links,
    ...finale.links,
  ];

  // finaleFilmPlaces()의 [0,0] 임시 지도 위치를 확정 좌표로 교체.
  // 위치 수정은 전체 지도 표시에만 영향을 주며 문, 미션, 3D 배치는 그대로다.
  const destinations = FINALE_MAP_POSITIONS[entry] ?? {};

  for (const node of finale.areas) {
    const coordinate = destinations[node.id];

    if (!coordinate) {
      throw new Error(`새 장소 ${node.id}의 지도 좌표가 누락됐어.`);
    }

    node.map = [...coordinate];
  }

  // 새 장소 추가 때 다시 (0,0) 중복 오류가 생기지 않게 검증한다.
  const occupied = new Map();

  for (const node of areas) {
    const [x, y] = node.map ?? [];

    if (![x, y].every(Number.isInteger) || x < 0 || y < 0) {
      throw new Error(`지도 좌표 오류: ${node.id} (${x}, ${y})`);
    }

    const key = `${x},${y}`;

    if (occupied.has(key)) {
      throw new Error(
        `지도 위치 중복: ${occupied.get(key)} / ${node.id} (${key})`
      );
    }

    occupied.set(key, node.id);
  }

  const byId = Object.fromEntries(
    areas.map(node => [
      node.id,
      node,
    ])
  );

  if (!byId[entry]) {
    throw new Error(
      'Unknown entry ' + entry
    );
  }

  // 기존 지도 출입구 등록 방식 그대로 사용
  for (
    const [i, connection] of
    links.entries()
  ) {
    const {
      a,
      b,
      width = 2.8,
      mode = 'walk',
      style = 'passage',
      label,
    } = connection;

    for (
      const [from, to] of
      [[a, b], [b, a]]
    ) {
      const room = byId[from.areaId];
      const destination = byId[to.areaId];

      if (!room || !destination) {
        throw new Error(
          'Unknown link ' +
          from.areaId +
          ' → ' +
          to.areaId
        );
      }

      const { dx, dz } = SIDE[from.side];

      const span = dx
        ? room.depth
        : room.width;

      const w = from.width ?? width;

      if (
        Math.abs(from.offset) +
        w / 2 >
        span / 2 - .32
      ) {
        throw new Error(
          'Entrance extends past wall in ' +
          room.id
        );
      }

      room.gates.push({
        key: i,
        target: to.areaId,
        side: from.side,

        x: dx
          ? room.width * dx / 2
          : from.offset,

        z: dz
          ? room.depth * dz / 2
          : from.offset,

        offset: from.offset,
        dx,
        dz,
        width: w,

        floor: from.floor ?? 0,
        floorY: from.floorY ?? 0,

        mode: from.mode ?? mode,
        style: from.style ?? style,

        label:
          from.label ??
          label ??
          destination.name,

        effect:
          from.effect ??
          connection.effect,
      });
    }
  }

  return {
    entry,
    byId,
    areas,
    links,
  };
}

export function gateAt(
  gate,
  position,
  floor,
  depth = 1
) {
  if (gate.floor !== floor) {
    return false;
  }

  const x = position.x - gate.x;
  const z = position.z - gate.z;

  const along =
    x * gate.dx +
    z * gate.dz;

  const across = Math.abs(
    x * gate.dz -
    z * gate.dx
  );

  return (
    along > -depth &&
    along < 1.2 &&
    across < gate.width / 2 - .12
  );
}

export function stop(
  x,
  z,
  action = 'look',
  yaw = 0,
  seconds = 5
) {
  return [
    x,
    z,
    seconds,
    action,
    yaw,
  ];
}