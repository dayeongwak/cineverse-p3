/**
 * Cinematography guide for the 3D Living Film screening room.
 * These poses describe real THREE.PerspectiveCamera orbit positions, not a
 * prerecorded film.  Camera target / pitch / distance are deliberately kept
 * separate so the same shot is reproducible on every screen size.
 */
export const SCREENING_SHOTS = Object.freeze({
  wide: Object.freeze({ title:'극장 와이드', distance:19, yaw:0, pitch:.12, target:Object.freeze([0,3.5,-14.2]) }),
  hero: Object.freeze({ title:'입체 주인공', distance:14, yaw:-.22, pitch:.16, target:Object.freeze([0,3.05,-14.7]) }),
  detail: Object.freeze({ title:'건축·재질 클로즈업', distance:10.2, yaw:.38, pitch:.20, target:Object.freeze([.55,2.85,-15.0]) }),
});
export const SCREENING_TOUR = Object.freeze(['wide','hero','detail','wide']);

export function shotPose(id) {
  const shot=SCREENING_SHOTS[id]??SCREENING_SHOTS.wide;
  return {distance:shot.distance,yaw:shot.yaw,pitch:shot.pitch,target:[...shot.target]};
}
export function mixShotPoses(a,b,t) {
  const k=Math.max(0,Math.min(1,t));
  const smooth=k*k*(3-2*k);
  const blend=(x,y)=>x+(y-x)*smooth;
  return {
    distance:blend(a.distance,b.distance),
    yaw:blend(a.yaw,b.yaw),
    pitch:blend(a.pitch,b.pitch),
    target:a.target.map((v,i)=>blend(v,b.target[i])),
  };
}
