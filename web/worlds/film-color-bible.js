/**
 * Film color / atmosphere bible.
 *
 * This pass uses visually matched movie-facing anchor colours. These RGB
 * values are authored approximations, not direct sampling of studio film masters
 * for each world's signature spaces:
 * - Harry Potter: Hogwarts exterior / lake, Great Hall feast, library, dungeon
 * - Super Mario Bros. Movie: Mushroom Kingdom, Peach Castle, Jungle Kingdom,
 *   Rainbow Road, Dark Lands
 * - Frozen: Arendelle market, castle court / ballroom, North Mountain,
 *   Elsa's ice palace hall / balcony
 *
 * We keep the implementation lightweight: a shared source for background, fog,
 * sun colour, exposure and screen-grade filter, without allocating runtime
 * objects or adding extra lamps.
 */
const palette = (background, fogColor, sunColor, exposure, filter, extras = {}) =>
  Object.freeze({ background, fogColor, sunColor, exposure, filter: Object.freeze(filter), ...extras });

const LOOKS = Object.freeze({
  wizard: Object.freeze({
    // Hogwarts exterior / arrival silhouette: bg rgb(96,116,139), fog rgb(127,138,149), key rgb(226,196,162)
    default: palette('#60748b', '#7f8a95', '#e2c4a2', .93,
      { saturation: .87, contrast: 1.085, brightness: .972, sepia: .030, hue: -2 },
      { envIntensity: .47, fogDensity: .016, vignette: .20, grain: .020,
        tint: 'linear-gradient(180deg,rgba(74,84,99,.065),transparent 56%,rgba(31,27,31,.100))' }),
    // Great Hall candlelight: bg rgb(49,45,48), fog rgb(93,77,68), key rgb(247,198,139)
    great: palette('#28252a', '#59473f', '#f7c481', .92,
      { saturation: .94, contrast: 1.120, brightness: 1.002, sepia: .078, hue: -1 },
      { envIntensity: .52, fogDensity: .011, vignette: .19, grain: .022,
        tint: 'radial-gradient(circle at 50% 18%,rgba(255,189,110,.105),transparent 55%)' }),
    // Library / classroom wood and parchment: bg rgb(90,71,61)
    // Candlelit sandstone entry and colder staircases remain separate shots.
    entry: palette('#514746', '#71665f', '#eec994', .954,
      { saturation:.89, contrast:1.090, brightness:.988, sepia:.054, hue:-2 },
      { envIntensity:.49, fogDensity:.011, vignette:.16 }),
    stairs: palette('#4c5360', '#737681', '#d7c2a4', .925,
      { saturation:.84, contrast:1.095, brightness:.978, sepia:.028, hue:-3 },
      { envIntensity:.47, fogDensity:.012, vignette:.19 }),
    alley: palette('#665f59', '#8d8176', '#eec592', .971,
      { saturation:.88, contrast:1.085, brightness:.990, sepia:.068, hue:-2 },
      { envIntensity:.51, fogDensity:.013, vignette:.14 }),
    platform: palette('#4b505b', '#77777d', '#efc79c', .950,
      { saturation:.88, contrast:1.100, brightness:.988, sepia:.050, hue:-1 },
      { envIntensity:.48, fogDensity:.012, vignette:.18 }),
    kingsCross: palette('#74777b', '#a29f99', '#e9d4bb', .976,
      { saturation:.87, contrast:1.068, brightness:1.008, sepia:.026, hue:-1 },
      { envIntensity:.55, fogDensity:.009, vignette:.10 }),
    station: palette('#5e6a78', '#929ba4', '#e5cfb0', .954,
      { saturation:.86, contrast:1.078, brightness:.997, sepia:.024, hue:-2 },
      { envIntensity:.51, fogDensity:.013, vignette:.16 }),
    library: palette('#5a473d', '#7a6757', '#f1c38a', .958,
      { saturation: .90, contrast: 1.082, brightness: .998, sepia: .060, hue: -1 },
      { envIntensity: .53, fogDensity: .011, vignette: .18, grain: .019 }),
    charms: palette('#595968', '#807775', '#f0cf9d', .988,
      { saturation: .94, contrast: 1.060, brightness: 1.010, sepia: .024, hue: -2 },
      { envIntensity: .54, fogDensity: .010, vignette: .14 }),
    dungeon: palette('#374748', '#5e6659', '#cab087', .892,
      { saturation: .77, contrast: 1.115, brightness: .952, sepia: .060, hue: -8 },
      { envIntensity: .38, fogDensity: .019, vignette: .25 }),
    // Grounds / castle lawn daytime: bg rgb(112,135,154)
    mirror: palette('#414f65', '#667282', '#e6d8b5', .922,
      { saturation:.83, contrast:1.105, brightness:.970, sepia:.016, hue:-4 },
      { envIntensity:.45, fogDensity:.014, vignette:.22 }),
    corridor: palette('#3c444d', '#626762', '#ddbf91', .912,
      { saturation:.81, contrast:1.115, brightness:.960, sepia:.047, hue:-4 },
      { envIntensity:.42, fogDensity:.017, vignette:.23 }),
    chess: palette('#343942', '#676967', '#e0c8a7', .911,
      { saturation:.82, contrast:1.112, brightness:.968, sepia:.031, hue:-3 },
      { envIntensity:.43, fogDensity:.013, vignette:.24 }),
    relic: palette('#48404d', '#706474', '#e8d5a8', .910,
      { saturation:.83, contrast:1.110, brightness:.970, sepia:.029, hue:-3 },
      { envIntensity:.44, fogDensity:.014, vignette:.24 }),
    grounds: palette('#70879a', '#a1b0b5', '#e2d0b7', .982,
      { saturation: .91, contrast: 1.060, brightness: 1.018, sepia: .016, hue: -2 },
      { envIntensity: .56, fogDensity: .013, vignette: .11 }),
    lake: palette('#334b66', '#678097', '#d4dae4', .902,
      { saturation: .80, contrast: 1.095, brightness: .965, sepia: 0, hue: -5 },
      { envIntensity: .41, fogDensity: .016, vignette: .23 }),
    forest: palette('#455f62', '#6e7f77', '#c3c8ba', .928,
      { saturation: .85, contrast: 1.085, brightness: .988, sepia: .016, hue: -3 },
      { envIntensity: .43, fogDensity: .019, vignette: .19 }),
    // Additional Hogwarts scenes: calibrated individually rather than relying
    // on a generic outdoor grade (which made London, the bank and interiors match).
    privet: palette('#89949b', '#bec4c2', '#e7d8c2', .970,
      { saturation:.83, contrast:1.065, brightness:.982, sepia:.016, hue:-2 },
      { envIntensity:.53, fogDensity:.009, vignette:.09 }),
    london: palette('#6c7987', '#a2a8ab', '#e8d8bf', .948,
      { saturation:.80, contrast:1.079, brightness:.972, sepia:.017, hue:-3 },
      { envIntensity:.52, fogDensity:.012, vignette:.12 }),
    wands: palette('#483c38', '#726258', '#f1c08a', .921,
      { saturation:.86, contrast:1.117, brightness:.958, sepia:.065, hue:-2 },
      { envIntensity:.44, fogDensity:.016, vignette:.23 }),
    bank: palette('#a39c90', '#c2b9a8', '#f7e5c9', .982,
      { saturation:.75, contrast:1.094, brightness:.991, sepia:.031, hue:-1 },
      { envIntensity:.63, fogDensity:.007, vignette:.10 }),
    launch: palette('#43576a', '#728699', '#e0c9a6', .912,
      { saturation:.82, contrast:1.097, brightness:.961, sepia:.017, hue:-4 },
      { envIntensity:.45, fogDensity:.016, vignette:.22 }),
    keys: palette('#343c49', '#606b79', '#d9c7a6', .888,
      { saturation:.82, contrast:1.141, brightness:.950, sepia:.016, hue:-5 },
      { envIntensity:.38, fogDensity:.017, vignette:.25 }),
    hut: palette('#55645d', '#8a8b79', '#e4c69d', .925,
      { saturation:.86, contrast:1.094, brightness:.976, sepia:.028, hue:-4 },
      { envIntensity:.48, fogDensity:.014, vignette:.19 }),
    hutRoom: palette('#4e3d32', '#806452', '#ffca88', .931,
      { saturation:.93, contrast:1.117, brightness:.973, sepia:.080, hue:0 },
      { envIntensity:.46, fogDensity:.013, vignette:.22 }),
    pitch: palette('#536d78', '#8da3a5', '#e3d2b2', .955,
      { saturation:.91, contrast:1.081, brightness:.990, sepia:.008, hue:-3 },
      { envIntensity:.53, fogDensity:.011, vignette:.14 }),
  }),
  mario: Object.freeze({
    // Mushroom Kingdom average sky / hills: bg rgb(120,198,239), fog rgb(217,240,251), key rgb(255,226,178)
    default: palette('#6cbeec', '#91d5f3', '#fff4e6', .98,
      { saturation: 1.20, contrast: 1.075, brightness: 1.01, sepia: 0, hue: 0 },
      { envIntensity: .67, fogDensity: .0021, vignette: .028, grain: .002, sunBoost: .99,
        tint: 'linear-gradient(180deg,rgba(145,217,255,.016),transparent 72%)' }),
    mushroom: palette('#73c7f2', '#9bd9f6', '#fff6ef', 1.00,
      { saturation: 1.23, contrast: 1.085, brightness: 1.015, sepia: 0, hue: 0 },
      { envIntensity: .70, fogDensity: .0019, vignette: .025, grain: .002, sunBoost: 1.01,
        tint: 'linear-gradient(180deg,rgba(119,199,255,.012),transparent 70%)' }),
    peachTraining: palette('#74c4f0', '#9dd8f3', '#fff3e8', .98,
      { saturation: 1.20, contrast: 1.075, brightness: 1.005, sepia: 0, hue: 0 },
      { envIntensity: .68, fogDensity: .0021, vignette: .025, sunBoost: 1.0 }),
    // Peach Castle / throne room pastel blush: bg rgb(205,182,202)
    peachCastle: palette('#cdb6ca', '#e4d3df', '#ffd59d', .914,
      { saturation: 1.040, contrast: 1.104, brightness: .960, sepia: .010, hue: -2 },
      { envIntensity: .54, fogDensity: .0107, vignette: .15 }),
    // Peach gallery has a cooler pastel wall than the warm throne room.
    peachGallery: palette('#b8aac9', '#daccdf', '#ffe4bc', .934,
      { saturation:1.060, contrast:1.075, brightness:.978, sepia:.006, hue:0 },
      { envIntensity:.57, fogDensity:.009, vignette:.095 }),
    // Dark Kong jungle: wet foliage and sunshafts rather than generic meadow sky.
    jungle: palette('#468d8a', '#9ec6ac', '#f7d39c', 1.004,
      { saturation:1.064, contrast:1.074, brightness:1.009, sepia:.008, hue:-2 },
      { envIntensity:.65, fogDensity:.010, vignette:.075 }),
    rainbow: palette('#1d2148', '#34305d', '#c4c3ff', .946,
      { saturation: 1.11, contrast: 1.070, brightness: .992, sepia: 0, hue: 0 },
      { envIntensity: .57, fogDensity: .0052, vignette: .18, grain: .005 }),
    darklands: palette('#2f2135', '#5b3440', '#f2a56a', .946,
      { saturation: 1.042, contrast: 1.115, brightness: .988, sepia: .036, hue: -2 },
      { envIntensity: .51, fogDensity: .0135, vignette: .22 }),
    bowserKeep: palette('#332335', '#624258', '#ef8d5e', .930,
      { saturation:1.055, contrast:1.120, brightness:.970, sepia:.034, hue:-3 },
      { envIntensity:.46, fogDensity:.014, vignette:.23 }),
  }),
  frozen: Object.freeze({
    // Arendelle daylight: bg rgb(155,189,212), fog rgb(216,228,235), key rgb(246,235,225)
    default: palette('#9bbdd4', '#d8e4eb', '#f6ebe1', .998,
      { saturation: .96, contrast: 1.070, brightness: .992, sepia: 0, hue: 1 },
      { envIntensity: .64, fogDensity: .012, vignette: .10, grain: .010,
        tint: 'linear-gradient(180deg,rgba(205,234,255,.040),transparent 56%)' }),
    market: palette('#9ec0cb', '#d7dee0', '#f5ddc3', 1.004,
      { saturation: .99, contrast: 1.075, brightness: .992, sepia: .012, hue: 0 },
      { envIntensity: .64, fogDensity: .011, vignette: .080 }),
    causeway: palette('#88b1c6', '#cbdce3', '#f5e5d1', .998,
      { saturation:.96, contrast:1.080, brightness:.996, sepia:.009, hue:0 },
      { envIntensity:.62, fogDensity:.011, vignette:.09 }),
    docks: palette('#7eafc3', '#c6dadf', '#f6e0c3', .998,
      { saturation:.97, contrast:1.082, brightness:.995, sepia:.010, hue:0 },
      { envIntensity:.63, fogDensity:.012, vignette:.10 }),
    court: palette('#859eae', '#c5d2d8', '#f0dcc7', .96,
      { saturation: .95, contrast: 1.090, brightness: .972, sepia: .018, hue: 0 },
      { envIntensity: .60, fogDensity: .011, vignette: .10 }),
    foyer: palette('#777e91', '#b7b2b0', '#f9ddb6', .986,
      { saturation:.94, contrast:1.075, brightness:.995, sepia:.028, hue:0 },
      { envIntensity:.57, fogDensity:.009, vignette:.14 }),
    chapel: palette('#727c98', '#b2b4c4', '#f7d5ac', .965,
      { saturation:.96, contrast:1.090, brightness:.976, sepia:.019, hue:-1 },
      { envIntensity:.56, fogDensity:.010, vignette:.17 }),
    gallery: palette('#8c8d9c', '#c4c0c2', '#f5dcbc', .990,
      { saturation:.94, contrast:1.080, brightness:.996, sepia:.022, hue:0 },
      { envIntensity:.60, fogDensity:.009, vignette:.12 }),
    bedroom: palette('#8a789d', '#c9b6c1', '#f7debf', 1.00,
      { saturation:.98, contrast:1.066, brightness:1.006, sepia:.020, hue:0 },
      { envIntensity:.61, fogDensity:.009, vignette:.12 }),
    ballroom: palette('#938c99', '#cab59f', '#ffd89d', 1.026,
      { saturation: .98, contrast: 1.080, brightness: 1.012, sepia: .030, hue: 0 },
      { envIntensity: .63, fogDensity: .009, vignette: .13 }),
    forest: palette('#b7d3e2', '#e1ecf2', '#eff6fb', 1.028,
      { saturation: .90, contrast: 1.078, brightness: 1.012, sepia: 0, hue: 0 },
      { envIntensity: .62, fogDensity: .013, vignette: .075 }),
    post: palette('#9ba9b6', '#d8e2e5', '#f7e7d1', 1.008,
      { saturation:.93, contrast:1.070, brightness:1.002, sepia:.013, hue:0 },
      { envIntensity:.60, fogDensity:.014, vignette:.08 }),
    shop: palette('#65575a', '#9d8a80', '#ffca91', 1.010,
      { saturation:1.02, contrast:1.072, brightness:1.018, sepia:.050, hue:-1 },
      { envIntensity:.55, fogDensity:.010, vignette:.14 }),
    icefield: palette('#76a6c3', '#daeaf2', '#effaff', .994,
      { saturation:.90, contrast:1.095, brightness:.988, sepia:0, hue:1 },
      { envIntensity:.62, fogDensity:.015, vignette:.10 }),
    trolls: palette('#6f8695', '#a8c3cc', '#dce4d7', .965,
      { saturation:.85, contrast:1.100, brightness:.969, sepia:0, hue:1 },
      { envIntensity:.51, fogDensity:.017, vignette:.20 }),
    mountain: palette('#74a2ca', '#c6dff0', '#e8f8ff', .980,
      { saturation: .88, contrast: 1.115, brightness: .988, sepia: 0, hue: 2 },
      { envIntensity: .65, fogDensity: .015, vignette: .12,
        tint: 'linear-gradient(180deg,rgba(161,212,255,.060),transparent 58%)' }),
    // Purple-blue night interior from Elsa's first ice-palace sequence.
    iceHall: palette('#507bb8', '#b7dafa', '#b8ecff', .99,
      { saturation:.97, contrast:1.113, brightness:1.006, sepia:0, hue:1 },
      { envIntensity:.81, fogDensity:.0082, vignette:.10,
        tint:'linear-gradient(180deg,rgba(91,78,172,.075),transparent 61%,rgba(40,83,160,.07))' }),
    balcony: palette('#669bcc', '#c6e5f4', '#dff4ff', .988,
      { saturation: .93, contrast: 1.094, brightness: .994, sepia: 0, hue: 1 },
      { envIntensity: .70, fogDensity: .010, vignette: .10 }),
    ravine: palette('#6e93b4', '#bcd6e8', '#e9f7ff', .978,
      { saturation:.87, contrast:1.095, brightness:.980, sepia:0, hue:1 },
      { envIntensity:.59, fogDensity:.015, vignette:.13 }),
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
  if (world === 'frozen' && ['court','foyer','ballroom','chapel','gallery','bedroom'].includes(area)) {
    return 0;
  }
  return .83 * (1 - day);
}
