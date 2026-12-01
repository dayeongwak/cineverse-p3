/**
 * Film-inspired Hogwarts uniform palette. These are authored hex choices for
 * our procedural Three.js costume, not sampled/official studio RGB values.
 * Ravenclaw uses the blue/silver pairing seen in the films (the books use bronze).
 */
export const HOGWARTS_HOUSE_COLORS = Object.freeze({
  gryffindor: Object.freeze({ id: 'gryffindor', name: '그리핀도르', primary: '#762C39', secondary: '#D6AD57', ink: '#F3E8D1', animal: 'lion' }),
  slytherin: Object.freeze({ id: 'slytherin', name: '슬리데린', primary: '#25584D', secondary: '#BBC6C9', ink: '#ECF2ED', animal: 'serpent' }),
  ravenclaw: Object.freeze({ id: 'ravenclaw', name: '래번클로', primary: '#2A4C7B', secondary: '#BFCFDE', ink: '#F4F6F9', animal: 'raven' }),
  hufflepuff: Object.freeze({ id: 'hufflepuff', name: '후플푸프', primary: '#E0B849', secondary: '#313137', ink: '#2B2932', animal: 'badger' }),
});

export function hogwartsHouseColors(id) {
  return Object.hasOwn(HOGWARTS_HOUSE_COLORS, id) ? HOGWARTS_HOUSE_COLORS[id] : null;
}

/** Every wizard school outfit is charcoal after sorting, independent of skin/hair settings. */
export const SORTED_SCHOOL_ROBE = '#32323C';
