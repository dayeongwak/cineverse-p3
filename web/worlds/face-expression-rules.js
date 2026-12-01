/**
 * Emotion used to paint the single integrated face texture.
 * Keep speaking distinct from neutral when the mouth is momentarily closed,
 * while allowing the mouth-open flag to animate independently.
 * This module intentionally has no Three.js dependency for fast regression tests.
 */
export function resolveFaceExpression(mood = 'calm', action = 'look') {
  if (['nervous', 'surprised', 'afraid'].includes(mood) || action === 'ice') return 'surprised';
  if (['focused','curious','relieved'].includes(mood)) return mood;
  if (mood === 'sad') return 'sad';
  if (mood === 'angry') return 'angry';
  if (['happy', 'excited'].includes(mood) || ['greet', 'eat'].includes(action)) return 'happy';
  if (['talk', 'offer'].includes(action)) return 'speaking';
  return 'calm';
}
