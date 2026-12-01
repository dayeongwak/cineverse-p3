/** Distinct, restrained facial silhouettes for the three featured film worlds.
 * Pure data: one face mesh per character, no attached nose/cheek stickers. */
export const HERO_FACE_IDENTITY = Object.freeze({
  harry:    { jaw: .12, cheek: .13, chin: .04, nose: .85, eyeSpace: .98, forehead: .04 },
  hermione: { jaw: .14, cheek: .17, chin: -.02, nose: .82, eyeSpace: 1.06, forehead: .07 },
  ron:      { jaw: .07, cheek: .085, chin: .095, nose: 1.13, eyeSpace: .97, forehead: .015 },
  mario:    { jaw: .035, cheek: .22, chin: -.10, nose: 1.48, eyeSpace: .88, forehead: -.02 },
  luigi:    { jaw: .19, cheek: .05, chin: .11, nose: 1.22, eyeSpace: .95, forehead: .035 },
  peach:    { jaw: .20, cheek: .13, chin: -.045, nose: .72, eyeSpace: 1.10, forehead: .045 },
  elsa:     { jaw: .23, cheek: .13, chin: .06, nose: .81, eyeSpace: 1.05, forehead: .050 },
  anna:     { jaw: .11, cheek: .19, chin: -.07, nose: .91, eyeSpace: 1.08, forehead: .015 },
});
export const DEFAULT_FACE_IDENTITY = Object.freeze({ jaw: .105, cheek: .11, chin: 0, nose: 1, eyeSpace: 1, forehead: 0 });
export function faceIdentity(id = '') { return HERO_FACE_IDENTITY[id] || DEFAULT_FACE_IDENTITY; }
