// Pure data and AI functions. Can be tested without WebGL/Three.js.
const COLORS = Object.freeze({
  mario: '#ed3944', peach: '#f4a8b9', toad: '#2b74c0',
  dk: '#d88934', general: '#3e3b76',
});
// Film: Mario's red kart, Peach's motorbike, Toad's huge blue truck,
// Donkey Kong's barrel-inspired buggy and the Koopa General's blue shell.
// Personality changes pace/steering WITHOUT teleporting any opponent.
export const FILM_RAINBOW_RACERS = Object.freeze([
  Object.freeze({ id: 'mario', name: '마리오', vehicle: 'kart', color: COLORS.mario,
    topSpeed: 15.7, lane: -.45, startOffset: 10.5, personality: 'balanced' }),
  Object.freeze({ id: 'peach', name: '피치 공주', vehicle: 'bike', color: COLORS.peach,
    topSpeed: 16.1, lane: .85, startOffset: 5.2, personality: 'precise' }),
  Object.freeze({ id: 'toad', name: '키노피오', vehicle: 'truck', color: COLORS.toad,
    topSpeed: 14.65, lane: -1.15, startOffset: 15.8, personality: 'brave' }),
  Object.freeze({ id: 'dk', name: '동키콩', vehicle: 'barrel', color: COLORS.dk,
    topSpeed: 15.1, lane: 1.25, startOffset: 21.1, personality: 'strong' }),
  Object.freeze({ id: 'general', name: '쿠파 장군', vehicle: 'spiny', color: COLORS.general,
    topSpeed: 16.0, lane: .12, startOffset: 26.4, personality: 'aggressive' }),
]);

export function filmRivalPace(spec, u, elapsed) {
  const wave = Math.sin(u * 31 + elapsed * .45 + spec.startOffset);
  const base = 1 + wave * (spec.personality === 'aggressive' ? .055 : .027);
  const surge = spec.personality === 'aggressive' && u > .35 && u < .77 ? 1.065 :
    spec.personality === 'strong' && u > .16 && u < .35 ? 1.045 :
    spec.personality === 'precise' && u > .58 ? 1.02 : 1;
  return spec.topSpeed * base * surge;
}

export function filmRivalLane(spec, u, elapsed, width) {
  const sway = spec.personality === 'aggressive' ? .35 :
    spec.personality === 'precise' ? .08 : .16;
  const desired = spec.lane + sway * Math.sin(u * 32 + elapsed * .65 + spec.startOffset);
  return Math.max(-width / 2 + .83, Math.min(width / 2 - .83, desired));
}

