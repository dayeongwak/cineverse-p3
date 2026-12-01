/**
 * 피치 성의 실제 정문 위치. 북쪽 경계의 맵 게이트와 별도로 정문에서
 * E 상호작용을 제공하되, 이동은 기존 양방향 게이트를 그대로 사용한다.
 * Three.js 의존성이 없는 순수 데이터이므로 게임 없이도 회귀 검사 가능.
 */
export const PEACH_CASTLE = Object.freeze({
  rootZ: -8.5,
  porchLocalZ: 4.18,
  doorX: 0,
  // 현관 바로 앞에서 카메라가 문과 지붕을 동시에 볼 수 있는 위치
  useZ: -3.15,
  useRadius: 2.18,
  entranceTarget: 'peachCastle',
});

export function nearPeachCastleDoor(world, area, floor, x, z) {
  if (world !== 'mario' || area !== 'mushroom' || floor !== 0) return false;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  return Math.hypot(x - PEACH_CASTLE.doorX, z - PEACH_CASTLE.useZ)
    <= PEACH_CASTLE.useRadius;
}

/** The north map-edge connector is topology only. The playable entry is the
 * modelled castle front door inside the mushroom plaza, never a second door
 * behind the castle or a walk-through trigger at the rear boundary. */
export function isAbstractPeachCastleGate(world, area, gate) {
  return world === 'mario' && area === 'mushroom' &&
    gate?.target === PEACH_CASTLE.entranceTarget;
}
