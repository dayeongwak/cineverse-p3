/**
 * Restrained stylized proportions for the three featured films.
 * Scale existing rig pivots only; do NOT add a second face, hair-shell or
 * layers of disconnected facial pieces. All original animations are kept.
 * Values are relative character design decisions, not production meshes.
 */
export const FEATURED_NPC_PROFILES = Object.freeze({
  // 2001 Hogwarts cast: younger heads and relatively smaller bodies than the adults.
  harry:     { head: [.98, 1.02, 1.0], silhouette: 'round spectacles, dark hair, scar, school robe' },
  hermione:  { head: [.98, 1.02, .98], silhouette: 'full chestnut hair, school robe' },
  ron:       { head: [1.01, 1.02, 1.00], silhouette: 'ginger hair, freckles, school robe' },
  mcgonagall:{ head: [.94, 1.06, .96], silhouette: 'tall professor, pointed hat, green robe' },
  snape:     { head: [.94, 1.06, .96], silhouette: 'long black hair, severe silhouette' },
  dumbledore:{ head: [.99, 1.04, 1.00], silhouette: 'long white beard, embroidered robes' },
  // Frozen: keep face planes smooth; silhouette and colors do the recognition.
  elsa:      { head: [.93, 1.05, .96], silhouette: 'platinum braid, icy blue gown' },
  anna:      { head: [.97, 1.03, .97], silhouette: 'auburn hair, warm cape and blue dress' },
  hans:      { head: [.96, 1.03, .97], silhouette: 'formal dark-blond princely silhouette' },
  kristoff:  { head: [.94, 1.03, .98], silhouette: 'broad winter coat and sandy hair' },
  oaken:     { head: [1.02, 1.01, 1.00], silhouette: 'stocky build, winter outfit' },
});

export function adjustFeaturedHuman(id, head) {
  const profile = FEATURED_NPC_PROFILES[id];
  if (!profile || !head) return false;
  head.scale.x *= profile.head[0];
  head.scale.y *= profile.head[1];
  head.scale.z *= profile.head[2];
  return true;
}

export const MARIO_PROFILE = Object.freeze({
  mario: {body: [1.08, .97, 1.05], head: [1.11, 1.06, 1.06]},
  luigi: {body: [.93, 1.04, .93], head: [.98, 1.05, .98]},
  peach: {body: [.93, 1.05, .94], head: [.98, 1.04, .97]},
  toad: {body: [.92, .96, .94], head: [1.09, 1.03, 1.05]},
  toadGold: {body: [.92, .96, .94], head: [1.09, 1.03, 1.05]},
  kong: {body: [1.10, 1, 1.08], head: [1.06, 1, 1.03]},
  bowser: {body: [1.14, 1, 1.14], head: [1.02, 1, 1.05]},
});

export function adjustFeaturedMario(id, root, head) {
  const profile = MARIO_PROFILE[id];
  if (!profile || !root || !head) return false;
  root.scale.x *= profile.body[0];
  root.scale.y *= profile.body[1];
  root.scale.z *= profile.body[2];
  head.scale.set(...profile.head);
  return true;
}
