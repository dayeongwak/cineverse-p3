/** Distinct, restrained facial silhouettes for the three featured film worlds.
 * Pure data: one face mesh per character, no attached nose/cheek stickers. */
export const HERO_FACE_IDENTITY = Object.freeze({
  harry:    { jaw: .105, cheek: .115, chin: .035, nose: .87, eyeSpace: .98, forehead: .055 },
  hermione: { jaw: .16, cheek: .145, chin: -.035, nose: .83, eyeSpace: 1.07, forehead: .075 },
  ron:      { jaw: .065, cheek: .090, chin: .12, nose: 1.10, eyeSpace: .99, forehead: .015 },
  mario:    { jaw: .035, cheek: .22, chin: -.10, nose: 1.48, eyeSpace: .88, forehead: -.02 },
  luigi:    { jaw: .19, cheek: .05, chin: .11, nose: 1.22, eyeSpace: .95, forehead: .035 },
  peach:    { jaw: .20, cheek: .13, chin: -.045, nose: .72, eyeSpace: 1.10, forehead: .045 },
  elsa:     { jaw: .23, cheek: .13, chin: .06, nose: .81, eyeSpace: 1.05, forehead: .050 },
  anna:     { jaw: .11, cheek: .19, chin: -.07, nose: .91, eyeSpace: 1.08, forehead: .015 },
});
export const DEFAULT_FACE_IDENTITY = Object.freeze({ jaw: .105, cheek: .11, chin: 0, nose: 1, eyeSpace: 1, forehead: 0 });
export function faceIdentity(id = '') { return HERO_FACE_IDENTITY[id] || DEFAULT_FACE_IDENTITY; }
