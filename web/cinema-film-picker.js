/** Cinema-programme helpers: independent of the three saved film worlds. */
export const CINEMA_FILM_IDS = Object.freeze(['wizard','mario','frozen']);
export function pickRandomCinemaFilm(random=Math.random) {
  const value=Number(random());
  const safe=Number.isFinite(value)?Math.max(0,Math.min(.9999999999,value)):0;
  return CINEMA_FILM_IDS[Math.floor(safe*CINEMA_FILM_IDS.length)];
}
export function reelFrame(elapsed) {
  return Math.floor(Math.max(0,elapsed)/.115)%CINEMA_FILM_IDS.length;
}
