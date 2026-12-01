/**
 * Film color / atmosphere bible (art direction, not a claim of studio LUTs).
 *
 * All values are hand-matched to publicly visible production-still colour
 * relationships, and deliberately avoid tinted character skin or expensive
 * full-screen post-process passes. Every room uses the same shared source for
 * the authored sky, fog, main sun, and final exposure.
 */
const palette = (background, fogColor, sunColor, exposure, filter, extras = {}) =>
  Object.freeze({ background, fogColor, sunColor, exposure, filter: Object.freeze(filter), ...extras });

const LOOKS = Object.freeze({
  wizard: Object.freeze({
    default: palette('#778493', '#909aa3', '#e4d2b6', .94,
      { saturation: .89, contrast: 1.075, brightness: .985, sepia: .035, hue: -2 },
      { envIntensity: .49, fogDensity: .015, vignette: .20, grain: .020,
        tint: 'linear-gradient(180deg,rgba(83,94,108,.055),transparent 56%,rgba(34,30,33,.090))' }),
    great: palette('#3f414a', '#5a544e', '#f4c182', .945,
      { saturation: .93, contrast: 1.105, brightness: .995, sepia: .070, hue: -2 },
      { envIntensity: .50, fogDensity: .011, vignette: .19, grain: .021,
        tint: 'radial-gradient(circle at 50% 18%,rgba(255,191,109,.095),transparent 55%)' }),
    library: palette('#665953', '#72675e', '#f5c895', .97,
      { saturation: .91, contrast: 1.075, brightness: 1.01, sepia: .055, hue: 0 },
      { envIntensity: .53, fogDensity: .011, vignette: .19, grain: .019 }),
    charms: palette('#626170', '#8a8280', '#f5d3a8', 1.0,
      { saturation: .95, contrast: 1.055, brightness: 1.02, sepia: .025, hue: -2 },
      { envIntensity: .54, fogDensity: .010, vignette: .13 }),
    dungeon: palette('#414b4c', '#646761', '#cbb691', .90,
      { saturation: .78, contrast: 1.10, brightness: .96, sepia: .065, hue: -8 },
      { envIntensity: .39, fogDensity: .018, vignette: .24 }),
    grounds: palette('#8193a0', '#a5b1b5', '#eadbc2', .99,
      { saturation: .93, contrast: 1.055, brightness: 1.025, sepia: .018, hue: -2 },
      { envIntensity: .57, fogDensity: .013, vignette: .11 }),
    lake: palette('#556f88', '#7b92a0', '#d7dbe0', .91,
      { saturation: .81, contrast: 1.09, brightness: .97, sepia: 0, hue: -5 },
      { envIntensity: .42, fogDensity: .016, vignette: .23 }),
    forest: palette('#536a70', '#788b83', '#c1d2cb', .94,
      { saturation: .87, contrast: 1.08, brightness: .995, sepia: .018, hue: -3 },
      { envIntensity: .44, fogDensity: .019, vignette: .19 }),
  }),
  mario: Object.freeze({
    default: palette('#79c3ec', '#d7eefb', '#ffe1ad', .985,
      { saturation: 1.11, contrast: 1.055, brightness: .985, sepia: 0, hue: -1 },
      { envIntensity: .69, fogDensity: .0043, vignette: .030, grain: .003,
        tint: 'linear-gradient(180deg,rgba(255,249,242,.020),transparent 62%)' }),
    mushroom: palette('#7ec8ef', '#d8f1ff', '#ffe2ae', .99,
      { saturation: 1.12, contrast: 1.045, brightness: .99, sepia: 0, hue: -1 },
      { envIntensity: .70, fogDensity: .0038, vignette: .024, grain: .002,
        tint: 'linear-gradient(180deg,rgba(255,250,245,.030),transparent 58%)' }),
    peachTraining: palette('#80c9ef', '#daf3ff', '#ffe0aa', .975,
      { saturation: 1.13, contrast: 1.045, brightness: .975, sepia: 0, hue: -1 },
      { envIntensity: .68, fogDensity: .0045, vignette: .028 }),
    peachCastle: palette('#cfbfd0', '#e2d7e1', '#ffd59a', .92,
      { saturation: 1.055, contrast: 1.095, brightness: .965, sepia: .010, hue: -2 },
      { envIntensity: .53, fogDensity: .0105, vignette: .14 }),
    peachGallery: palette('#d6c1cc', '#e3d9df', '#ffd9a2', .925,
      { saturation: 1.03, contrast: 1.085, brightness: .97, sepia: .012, hue: -2 },
      { envIntensity: .54, fogDensity: .0102, vignette: .13 }),
    jungle: palette('#74b5bc', '#b0d8bf', '#ffe1ac', 1.035,
      { saturation: 1.09, contrast: 1.06, brightness: 1.025, sepia: .008, hue: -1 },
      { envIntensity: .68, fogDensity: .009, vignette: .07 }),
    rainbow: palette('#232444', '#363252', '#c7c2ff', .95,
      { saturation: 1.12, contrast: 1.065, brightness: 1.0, sepia: 0, hue: 0 },
      { envIntensity: .56, fogDensity: .005, vignette: .18, grain: .005 }),
    darklands: palette('#36253b', '#6b3f45', '#f6ae73', .96,
      { saturation: 1.055, contrast: 1.11, brightness: .995, sepia: .035, hue: -2 },
      { envIntensity: .52, fogDensity: .013, vignette: .21 }),
  }),
  frozen: Object.freeze({
    default: palette('#9cbfd8', '#cfdeea', '#f6efe6', 1.00,
      { saturation: .97, contrast: 1.065, brightness: .99, sepia: 0, hue: 1 },
      { envIntensity: .63, fogDensity: .012, vignette: .10, grain: .010,
        tint: 'linear-gradient(180deg,rgba(205,234,255,.040),transparent 56%)' }),
    market: palette('#aacad8', '#d4e0e3', '#f8e7ce', 1.01,
      { saturation: 1.00, contrast: 1.07, brightness: .995, sepia: .012, hue: 0 },
      { envIntensity: .64, fogDensity: .011, vignette: .080 }),
    court: palette('#a5b5c7', '#d1d9de', '#f2dbc2', .985,
      { saturation: .96, contrast: 1.085, brightness: .975, sepia: .018, hue: 0 },
      { envIntensity: .60, fogDensity: .011, vignette: .10 }),
    ballroom: palette('#a59ca8', '#cbb9ad', '#ffdb9f', 1.035,
      { saturation: .99, contrast: 1.075, brightness: 1.02, sepia: .03, hue: 0 },
      { envIntensity: .63, fogDensity: .009, vignette: .13 }),
    forest: palette('#a9cbe0', '#dbe8ef', '#e7f0f5', 1.035,
      { saturation: .91, contrast: 1.075, brightness: 1.015, sepia: 0, hue: 0 },
      { envIntensity: .62, fogDensity: .013, vignette: .075 }),
    mountain: palette('#7ea5cb', '#c0d9ea', '#e3f4ff', .985,
      { saturation: .89, contrast: 1.11, brightness: .99, sepia: 0, hue: 2 },
      { envIntensity: .64, fogDensity: .015, vignette: .12,
        tint: 'linear-gradient(180deg,rgba(161,212,255,.060),transparent 58%)' }),
    iceHall: palette('#82cde9', '#d3f0fb', '#ddf7ff', .995,
      { saturation: .94, contrast: 1.10, brightness: 1.005, sepia: 0, hue: 1 },
      { envIntensity: .78, fogDensity: .0085, vignette: .09,
        tint: 'linear-gradient(180deg,rgba(203,244,255,.080),transparent 65%)' }),
    balcony: palette('#73a5cf', '#bce0f1', '#d8efff', .99,
      { saturation: .94, contrast: 1.09, brightness: .995, sepia: 0, hue: 1 },
      { envIntensity: .69, fogDensity: .010, vignette: .10 }),
  }),
});

export const FILM_COLOR_BIBLE = LOOKS;
export function filmColorFor(world = 'lobby', area = '') {
  return LOOKS[world]?.[area] ?? LOOKS[world]?.default ?? null;
}
export function filmExposureFor(world = 'lobby', area = '') {
  return filmColorFor(world, area)?.exposure ?? 1.02;
}

// Keep bright animated outdoor shots readable for most of the day; time is
// never disabled, and players can still deliberately choose a nighttime mood.
export function filmNightBlend(world, area, daylight, indoor = false) {
  const day = Math.min(1, Math.max(0, Number.isFinite(daylight) ? daylight : 1));
  if (indoor) return .13 * (1 - day);
  if (world === 'mario' && ['mushroom', 'peachTraining'].includes(area)) {
    return .52 * (1 - day);
  }
  if (world === 'frozen' && ['mountain', 'iceHall', 'balcony'].includes(area)) {
    return .57 * (1 - day);
  }
  return .83 * (1 - day);
}
