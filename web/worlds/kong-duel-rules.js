/** Deterministic, DOM/Three-free Kong arena combat rules for regression tests. */
export const KONG_DUEL = Object.freeze({
  maxPlayerHp: 5, maxBossHp: 8, timeLimit: 150,
  arena: Object.freeze({minX:-5.95,maxX:5.95,minZ:-7.45,maxZ:1.65}),
  bossSpawn: Object.freeze({x:0,z:-5.6}),
  playerSpawn: Object.freeze({x:0,z:1.0}),
  items: Object.freeze([
    Object.freeze({id:'bell', name:'슈퍼 벨', x:-4.0,z:-2.0,color:'#ffda63', duration:17}),
    Object.freeze({id:'mushroom', name:'슈퍼 버섯',x:4.05,z:-2.3,color:'#ed665b'}),
    Object.freeze({id:'flower',name:'파이어 플라워',x:0,z:-3.0,color:'#f7a34a',charges:5}),
  ]),
});
export function distanceXZ(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
export function inKongArena(point){const b=KONG_DUEL.arena;return point.x>=b.minX&&point.x<=b.maxX&&point.z>=b.minZ&&point.z<=b.maxZ}
export function chooseKongAttack(distance, phase, turn=0){
  if(distance>4.2)return 'barrel';
  if(phase===2 && turn%2===0)return 'slam';
  return distance<=2.7?'punch':'slam';
}
export function kongStrikeDamage(mode, charges=0){return mode==='cat'?2:mode==='fire'&&charges>0?1:1}
export function canStrikeKong({distance,vulnerable,mode='normal',charges=0}) {
  return Boolean(vulnerable) && (mode==='fire'&&charges>0?distance<=8:distance<=(mode==='cat'?2.75:2.05));
}
export function applyKongItem(state,id){
  if(id==='mushroom') return {...state,playerHp:Math.min(KONG_DUEL.maxPlayerHp,state.playerHp+2)};
  if(id==='bell') return {...state,mode:'cat',modeTime:17,fireCharges:0};
  if(id==='flower')return {...state,mode:'fire',modeTime:24,fireCharges:5};
  return {...state};
}
export function kongDuelOutcome(playerHp,bossHp,timeLeft){
  if(bossHp<=0)return 'win';
  if(playerHp<=0||timeLeft<=0)return 'lose';
  return 'active';
}
