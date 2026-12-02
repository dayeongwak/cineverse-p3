/** Shared proximity rule for doors with a physical frame.  Doors are initially closed.
 * Logical transitions such as pipes, the 9¾ wall and open paths are not doors. */
export function shouldBuildAutomaticDoor(gate, area) {
  const style = gate?.style || 'open';
  if (gate?.mode !== 'walk' || ['pipe','brick','train','open','trap'].includes(style)) return false;
  return Boolean(area?.indoor || ['gate','ice','lift','rail','boat'].includes(style));
}
export function automaticDoorTarget(gate, position, floor, reach = 2.8) {
  if (!gate || !position || gate.floor !== floor) return 0;
  return Math.hypot(position.x-gate.x, position.z-gate.z) < reach ? 1 : 0;
}
