/** Player-only walking/running speed setting shared by lobby and all film worlds. */
export const MOVEMENT_SPEED_DEFAULT = 1;
export const MOVEMENT_SPEED_OPTIONS = Object.freeze([0.75, 1, 1.25, 1.5]);
export const MOVEMENT_SPEED_STORAGE_KEY = 'movie-worlds-settings-v1';

export function normalizeMovementSpeed(value) {
  const number = Number(value);
  return MOVEMENT_SPEED_OPTIONS.includes(number) ? number : MOVEMENT_SPEED_DEFAULT;
}

export function readMovementSpeed(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem?.(MOVEMENT_SPEED_STORAGE_KEY) || '{}');
    return normalizeMovementSpeed(saved?.movementSpeed);
  } catch {
    return MOVEMENT_SPEED_DEFAULT;
  }
}
