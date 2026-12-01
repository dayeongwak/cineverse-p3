import * as THREE from 'three';
import { KONG_DUEL, applyKongItem, canStrikeKong, chooseKongAttack,
  distanceXZ, kongDuelOutcome, kongStrikeDamage } from './kong-duel-rules.js';

// Full 3D battle in the existing Kong stadium; never adds new permanent room
// colliders or changes the platform course, race route, or film story doors.
const G = {
  block: new THREE.BoxGeometry(.68,.68,.68),
  halo: new THREE.TorusGeometry(.7,.034,8,36),
  circle: new THREE.RingGeometry(1.86,2.01,52),
  barrel: new THREE.CylinderGeometry(.27,.31,.62,14),
  orb: new THREE.SphereGeometry(.14,12,10),
  bell: new THREE.SphereGeometry(.28,16,12),
  mushroom: new THREE.SphereGeometry(.29,16,12),
  flower: new THREE.OctahedronGeometry(.3,1),
  catEar: new THREE.ConeGeometry(.17,.34,5),
  catTail: new THREE.TorusGeometry(.27,.055,8,24,Math.PI*1.3),
};
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.43,metalness:.08,...extra});
const wood=mat('#99542c');
const gold=mat('#ffcc59',{metalness:.43,roughness:.26});
const danger=mat('#ff6d4f',{emissive:'#981a0d',emissiveIntensity:.47,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
const aura=mat('#ffe188',{emissive:'#a46c12',emissiveIntensity:.7,transparent:true,opacity:.87,depthWrite:false});
const fur=mat('#c58640');
const fire=mat('#ff8341',{emissive:'#b33104',emissiveIntensity:.75});

function makeQuestionTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');
  g.fillStyle='#ef9d23';g.fillRect(0,0,128,128);
  g.strokeStyle='#fff0ac';g.lineWidth=11;g.strokeRect(7,7,114,114);
  g.fillStyle='#fff8dd';g.font='bold 96px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('?',64,72);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function attachMesh(parent,g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=false;parent.add(o);return o;}
function cssHud(){
  const hud=document.createElement('aside');
  hud.id='kong-boss-hud';
  hud.setAttribute('aria-label','동키콩 보스전 상태');
  hud.style.cssText='position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:70;pointer-events:none;width:min(580px,calc(100vw - 24px));background:linear-gradient(135deg,#201a1aef,#36201aed);border:1px solid #edb779;border-radius:16px;color:#fff2db;padding:10px 15px;box-shadow:0 7px 28px #111a;font:600 12px/1.45 system-ui,\"Malgun Gothic\",sans-serif;text-align:center;white-space:pre-line';
  hud.hidden=true;
  // Hidden attribute outranks a later styling change in all supported browsers.
  hud.style.display='none';document.body.append(hud);return hud;
}

export function createKongArenaBattle({context,onResult=()=>{},notify=()=>{}}){
  const hud=cssHud();
  let fight=null;
  function showStatus(){
    if(!fight){hud.hidden=true;hud.style.display='none';return;}
    hud.hidden=false;hud.style.display='block';
    const s=fight;
    const hearts='♥'.repeat(Math.max(0,s.playerHp))+'♡'.repeat(KONG_DUEL.maxPlayerHp-Math.max(0,s.playerHp));
    const enemy='▰'.repeat(Math.max(0,s.bossHp))+'▱'.repeat(KONG_DUEL.maxBossHp-Math.max(0,s.bossHp));
    const item=s.inventory[0];
    hud.textContent=`🥊 동키콩 경기장 · ${Math.ceil(s.seconds)}초  [동맹 전: 라이벌]\n내 체력 ${hearts}  ·  DK ${enemy}\n${s.message}\n`+
      `WASD 이동 · Shift 달리기 · Space 회피 · F 반격 · E ?블록 · Q 아이템 사용 · Esc 포기\n`+
      `아이템 ${item?item.name+' (Q 사용)':'없음'}${s.inventory.length>1?' 외 '+(s.inventory.length-1)+'개':''}`+
      (s.mode==='cat'?`  🐱 고양이 변신 ${Math.ceil(s.modeTime)}초`:s.mode==='fire'?`  🔥 파이어 ${s.fireCharges}발`: '');
  }
  function clear(){
    const s=fight;if(!s)return;
    s.root.parent?.userData && (s.root.parent.userData.kongDuelActive=false);
    s.actor.model.scale.copy(s.originalScale);
    s.actor.model.rotation.copy(s.originalRotation);
    s.root.removeFromParent();
    // Dispose per-run meshes/materials; keep shared immutable geometries.
    // Materials for the power-ups and sparks are allocated per encounter.
    // Shared geometries/materials remain cached for the next duel.
    const shared=new Set([wood,gold,danger,aura,fur,fire]);
    const materials=new Set();
    s.root.traverse(o=>{
      if(!o.isMesh)return;
      const meshes=Array.isArray(o.material)?o.material:[o.material];
      for(const m of meshes)if(m&&!shared.has(m))materials.add(m);
      if(o.userData.ownsGeometry)o.geometry.dispose();
    });
    for(const m of materials)m.dispose();
    s.labelTexture?.dispose();
    if(s.catOverlay){s.catOverlay.removeFromParent();}
    s.player.obj.visible=true;
    fight=null;showStatus();
  }
  function finish(type){
    const s=fight;if(!s)return;
    const elapsed=KONG_DUEL.timeLimit-s.seconds;
    clear();
    onResult({type,elapsed,reason:type==='win'?'동키콩과 화해하고 동맹을 맺었어.':type==='lose'?'체력이 다했거나 제한 시간을 넘겼어.':'전투를 취소했어.'});
  }
  function spawnPickup(s,entry){
    const obj=new THREE.Group();obj.position.set(entry.x,.92,entry.z);obj.name='3D edible power-up '+entry.id;
    let geo=G.bell;if(entry.id==='mushroom')geo=G.mushroom;if(entry.id==='flower')geo=G.flower;
    const color=entry.id==='bell'?'#ffda56':entry.id==='mushroom'?'#ec534d':'#f1b652';
    const m=mat(color,{emissive:color,emissiveIntensity:.36,metalness:entry.id==='bell'?.36:.06});
    const b=attachMesh(obj,geo,m);s.pickupModels.push(b);
    if(entry.id==='bell'){
      attachMesh(obj,G.orb,gold,.0,-.22,.23).scale.set(.28,.24,.32);
      attachMesh(obj,G.orb,wood,-.17,.08,.06).scale.set(.34,.25,.25);
      attachMesh(obj,G.orb,wood,.17,.08,.06).scale.set(.34,.25,.25);
    }
    if(entry.id==='mushroom'){
      attachMesh(obj,G.orb,mat('#fff2cf'),0,-.21,0).scale.set(.7,.62,.7);
      attachMesh(obj,G.orb,mat('#fff2cf'),-.12,.10,.27).scale.set(.29,.25,.12);
      attachMesh(obj,G.orb,mat('#fff2cf'),.12,.10,.27).scale.set(.29,.25,.12);
    }
    const ring=attachMesh(obj,G.halo,aura,0,-.32,0);ring.rotation.x=Math.PI/2;
    s.root.add(obj);return obj;
  }
  function spawnBlock(s,entry,i){
    const root=new THREE.Group();root.position.set(entry.x,1.52,entry.z);s.root.add(root);
    const m=new THREE.MeshStandardMaterial({map:s.labelTexture,roughness:.36,metalness:.16});
    const cube=attachMesh(root,G.block,m);s.blocks.push(cube);
    const ring=attachMesh(root,G.halo,gold,0,-.51,0);ring.rotation.x=Math.PI/2;
    const box={entry,root,cube,ring,index:i,open:false,pickup:null,collected:false};
    s.boxes.push(box);
  }
  function attachCat(s){
    if(s.catOverlay)return;
    const ears=new THREE.Group();ears.position.set(0,1.67,0);
    for(const side of [-1,1]){
      const ear=attachMesh(ears,G.catEar,fur,side*.26,.13,0);ear.rotation.z=-side*.2;
    }
    const tail=attachMesh(ears,G.catTail,fur,0,-.93,-.28);tail.rotation.y=.7;
    s.player.obj.add(ears);s.catOverlay=ears;
  }
  function clearCat(s){if(s.catOverlay){s.catOverlay.removeFromParent();s.catOverlay=null;}}
  function start(){
    const ctx=context();
    if(fight||ctx?.world!=='mario'||ctx.area!=='jungle'||!ctx.room||!ctx.player)return false;
    const actor=ctx.room.cast?.actors?.find(a=>a.id==='dk'&&a.model);
    if(!actor)return false;
    const root=new THREE.Group();root.name='Kong duel / interactable 3D powerup arena';ctx.room.group.add(root);
    ctx.room.group.userData.kongDuelActive=true;
    const floorRim=attachMesh(root,new THREE.TorusGeometry(1,.018,8,96),gold,0,.105,-3.05);
    floorRim.rotation.x=-Math.PI/2;
    floorRim.scale.set(5.90,4.74,1);
    floorRim.userData.ownsGeometry=true;
    const state={root,actor,player:ctx.player,originalScale:actor.model.scale.clone(),
      originalRotation:actor.model.rotation.clone(),seconds:KONG_DUEL.timeLimit,
      playerHp:KONG_DUEL.maxPlayerHp,bossHp:KONG_DUEL.maxBossHp,
      mode:'normal',modeTime:0,fireCharges:0,inventory:[],
      boxes:[],blocks:[],pickupModels:[],labelTexture:makeQuestionTexture(),
      phase:'chase',attack:'punch',timer:1.2,turn:0,hitGrace:0,attackCooldown:0,
      dodge:0,dodgeCooldown:0,flash:0,barrels:[],fireballs:[],sparks:[],catOverlay:null,
      message:'크랭키콩의 조건! 동키콩을 이기면 정글 왕국이 아군이 돼.',
      bossPos:new THREE.Vector3(0,0,-5.6),telegraph:null,shockwave:null,
    };
    fight=state;
    for(const [i,entry]of KONG_DUEL.items.entries())spawnBlock(state,entry,i);
    state.telegraph=attachMesh(root,G.circle,danger,0,.09,-5.6);
    state.telegraph.rotation.x=-Math.PI/2;state.telegraph.visible=false;
    state.shockwave=attachMesh(root,G.halo,danger);state.shockwave.rotation.x=-Math.PI/2;state.shockwave.visible=false;
    state.player.pos.set(0,0,1.0);
    actor.model.position.copy(state.bossPos);
    notify('🥊 동키콩 보스전 시작! 빨간 경고 원을 피하고, 빈틈에 F로 반격! ?블록에 E로 아이템을 얻어 Q로 사용해.');
    showStatus();return true;
  }
  function announce(s,message){s.message=message;showStatus();}
  function collectNearBlock(){
    const s=fight;if(!s)return false;
    const candidate=s.boxes.find(b=>!b.open&&distanceXZ(s.player.pos,b.entry)<1.6);
    if(!candidate){announce(s,'? 블록에 가까이 가서 E를 눌러 봐!');return true;}
    candidate.open=true;candidate.cube.material.color.set('#777780');
    candidate.cube.material.emissive.set('#322a1f');candidate.cube.material.emissiveIntensity=.15;
    candidate.pickup=spawnPickup(s,candidate.entry);
    candidate.pickup.position.y=1.42;
    announce(s,`${candidate.entry.name} 등장! 빛나는 아이템에 다가가서 먹어 봐.`);
    return true;
  }
  function usePowerup(){
    const s=fight;if(!s)return false;
    const item=s.inventory.shift();
    if(!item){announce(s,'아직 아이템이 없어. 주변 ?블록을 E로 열고 아이템을 먹어 줘.');return true;}
    const updated=applyKongItem(s,item.id);
    s.playerHp=updated.playerHp;s.mode=updated.mode;s.modeTime=updated.modeTime;s.fireCharges=updated.fireCharges;
    if(item.id==='bell' || item.id==='flower')clearCat(s);
    if(item.id==='bell')attachCat(s);
    announce(s,item.id==='bell'?'🐱 슈퍼 벨! 고양이 변신 · 근접 공격 2배와 빠른 회피!':
      item.id==='mushroom'?'🍄 슈퍼 버섯! 체력 2칸 회복!':'🔥 파이어 플라워! F로 멀리서 불꽃 5발 공격!');
    return true;
  }
  function dodge(){
    const s=fight;if(!s||s.dodgeCooldown>0)return true;
    // Cover the telegraph+impact window; an early, correctly timed dodge
    // should not expire just before the boss lands its punch or slam.
    s.dodge=s.mode==='cat'?1.02:1.16;
    s.dodgeCooldown=s.mode==='cat'?1.19:1.52;
    const yaw=s.player.obj.rotation.y;
    s.player.pos.x+=Math.sin(yaw)*(s.mode==='cat'?1.55:1.12);
    s.player.pos.z+=Math.cos(yaw)*(s.mode==='cat'?1.55:1.12);
    clampPlayer(s);announce(s,'💨 회피! 공격 경고가 뜨면 Space로 피하고 반격해.');return true;
  }
  function spark(s,position,color='#ffe8a4'){
    for(let i=0;i<7;i++){
      const m=attachMesh(s.root,G.orb,mat(color,{emissive:color,emissiveIntensity:.65}));
      m.position.set(position.x,1.03,position.z);
      m.scale.setScalar(.42);
      s.sparks.push({mesh:m,age:.45,vx:(Math.random()-.5)*3.2,vz:(Math.random()-.5)*3.2,vy:.8+Math.random()*1.4});
    }
  }
  function strike(){
    const s=fight;if(!s||s.attackCooldown>0)return true;
    s.attackCooldown=s.mode==='cat'?.38:.52;
    const dist=distanceXZ(s.player.pos,s.bossPos);
    const powered=s.mode==='fire'&&s.fireCharges>0;
    if(powered){
      s.fireCharges--;
      // Even a missed fireball crosses the real 3D space; damage is checked
      // against the boss's recovery window, not awarded by pressing a button.
      const ball=attachMesh(s.root,G.orb,mat('#ff873d',{emissive:'#a72e0b',emissiveIntensity:1.2}),
        s.player.pos.x,1.18,s.player.pos.z);
      ball.scale.setScalar(1.35);
      s.fireballs.push({mesh:ball,x:s.player.pos.x,z:s.player.pos.z,
        tx:s.bossPos.x,tz:s.bossPos.z,t:.0,duration:Math.max(.18,dist/17)});
      if(!s.fireCharges){s.mode='normal';s.modeTime=0;}
    }
    if(!canStrikeKong({distance:dist,vulnerable:s.phase==='recover',mode:powered?'fire':s.mode,charges:powered?1:0})){
      announce(s,powered?'🔥 불꽃이 빗나갔어! 동키콩이 공격 후 멈출 때 쏴 봐.':'동키콩이 주먹을 뻗은 다음 잠깐 멈출 때 가까이 가서 F로 반격해!');
      return true;
    }
    s.bossHp=Math.max(0,s.bossHp-kongStrikeDamage(s.mode, powered?1:0));
    s.flash=.32;s.phase='recover';s.timer=Math.max(s.timer,.52);
    spark(s,s.bossPos,powered?'#ff8d40':s.mode==='cat'?'#ffe19a':'#fff1ce');
    announce(s,`💥 명중! 동키콩의 체력 ${s.bossHp}/${KONG_DUEL.maxBossHp}${s.mode==='cat'?' · 고양이 발톱 연속 공격!':''}`);
    if(kongDuelOutcome(s.playerHp,s.bossHp,s.seconds)==='win')finish('win');
    return true;
  }
  function clampPlayer(s){
    const a=KONG_DUEL.arena;
    s.player.pos.x=THREE.MathUtils.clamp(s.player.pos.x,a.minX,a.maxX);
    s.player.pos.z=THREE.MathUtils.clamp(s.player.pos.z,a.minZ,a.maxZ);
    s.player.pos.y=0;
  }
  function hurt(s){
    if(s.dodge>0||s.hitGrace>0)return false;
    s.playerHp=Math.max(0,s.playerHp-1);s.hitGrace=1.15;
    spark(s,s.player.pos,'#ff786c');
    announce(s,'💢 동키콩에게 맞았어! Space로 회피한 뒤 공격해.');
    if(kongDuelOutcome(s.playerHp,s.bossHp,s.seconds)==='lose')finish('lose');
    return true;
  }
  function launchBarrel(s){
    const start=s.bossPos;
    const dx=s.player.pos.x-start.x,dz=s.player.pos.z-start.z;
    const len=Math.max(.001,Math.hypot(dx,dz));
    const mesh=attachMesh(s.root,G.barrel,wood,start.x,1.05,start.z);mesh.rotation.z=Math.PI/2;
    const band1=attachMesh(mesh,G.halo,gold,0,.10,0);band1.scale.setScalar(.42);
    s.barrels.push({mesh,vx:dx/len*5.7,vz:dz/len*5.7,life:3.0});
    announce(s,'🪵 동키콩이 나무통을 던졌어! 옆으로 움직이거나 Space로 피해!');
  }
  function resolveAttack(s){
    const dist=distanceXZ(s.player.pos,s.bossPos);
    if(s.attack==='barrel'){launchBarrel(s);}
    else if(s.attack==='punch' && dist<2.35)hurt(s);
    else if(s.attack==='slam' && dist<3.65)hurt(s);
    if(!fight)return;
    if(s.attack==='slam'){
      s.shockwave.visible=true;
      s.shockwave.position.set(s.bossPos.x,.10,s.bossPos.z);
      s.shockwave.scale.setScalar(.1);
    }
    s.telegraph.visible=false;
    s.phase='recover';s.timer=.93;
    announce(s,s.attack==='slam'?'💫 바닥 충격파! 지금 동키콩이 빈틈을 보이고 있어!':
      s.attack==='punch'?'🥊 큰 주먹 공격! 빈틈에 F로 반격해!':'🪵 통을 피하고 반격할 기회야!');
  }
  function update(dt){
    const s=fight;if(!s)return;
    const ctx=context();
    if(ctx?.world!=='mario'||ctx.area!=='jungle'||ctx.room?.group!==s.root.parent){finish('cancel');return;}
    const delta=Math.min(Math.max(dt,0),.05);
    s.seconds-=delta;
    if(kongDuelOutcome(s.playerHp,s.bossHp,s.seconds)==='lose'){finish('lose');return;}
    s.attackCooldown=Math.max(0,s.attackCooldown-delta);
    s.dodge=Math.max(0,s.dodge-delta);
    s.dodgeCooldown=Math.max(0,s.dodgeCooldown-delta);
    s.hitGrace=Math.max(0,s.hitGrace-delta);
    s.flash=Math.max(0,s.flash-delta);
    if(s.mode!=='normal'){
      s.modeTime-=delta;
      if(s.modeTime<=0){s.mode='normal';s.fireCharges=0;clearCat(s);announce(s,'아이템 효과가 끝났어! 다시 ?블록을 열어 봐.');}
    }
    clampPlayer(s);
    for(const b of s.boxes){
      const t=KONG_DUEL.timeLimit-s.seconds+b.index;
      b.root.rotation.y=Math.sin(t*1.9)*.08;
      if(b.pickup&&!b.collected){
        b.pickup.position.y=1.08+Math.sin(t*3.4)*.23;
        b.pickup.rotation.y+=delta*2.4;
        if(distanceXZ(s.player.pos,b.entry)<1.12){
          b.collected=true;
          b.pickup.removeFromParent();
          s.inventory.push(b.entry);
          announce(s,`✨ ${b.entry.name} 획득! Q를 누르면 사용해. 남은 아이템 ${s.inventory.length}개`);
        }
      }
    }
    const dist=distanceXZ(s.player.pos,s.bossPos);
    s.timer-=delta;
    if(s.phase==='chase'){
      if(dist>2.25){
        const speed=s.bossHp<=4?2.17:1.58;
        s.bossPos.x+=(s.player.pos.x-s.bossPos.x)/dist*Math.min(delta*speed,dist-.85);
        s.bossPos.z+=(s.player.pos.z-s.bossPos.z)/dist*Math.min(delta*speed,dist-.85);
      }
      if(s.timer<=0){
        s.attack=chooseKongAttack(dist,s.bossHp<=4?2:1,s.turn++);
        s.phase='windup';s.timer=s.bossHp<=4?.76:1.0;
        s.telegraph.visible=true;
        announce(s,s.attack==='punch'?'🔴 큰 주먹 준비! Space로 피하고 F로 반격해!':
          s.attack==='slam'?'🔴 광역 바닥 충격파! 원 밖으로 빠져나가거나 Space로 피해!':'🔴 나무통 투척 준비! 이동하면서 피할 준비를 해!');
      }
    }else if(s.phase==='windup'&&s.timer<=0){resolveAttack(s);}
    else if(s.phase==='recover'&&s.timer<=0){s.phase='chase';s.timer=.45;}
    s.actor.model.position.copy(s.bossPos);
    s.actor.model.rotation.y=Math.atan2(s.player.pos.x-s.bossPos.x,s.player.pos.z-s.bossPos.z);
    s.actor.model.scale.copy(s.originalScale).multiplyScalar(1+.06*Math.sin((KONG_DUEL.timeLimit-s.seconds)*4));
    if(s.phase==='windup')s.actor.model.rotation.z=Math.sin((1-s.timer)*6)*.12;
    else s.actor.model.rotation.z=0;
    s.telegraph.position.set(s.bossPos.x,.115,s.bossPos.z);
    const size=s.attack==='slam'?1.88:s.attack==='barrel'?1.9:1.07;
    s.telegraph.scale.setScalar(size);
    s.telegraph.material.opacity=.34+.30*Math.abs(Math.sin(s.seconds*12));
    if(s.shockwave.visible){
      const size=s.shockwave.scale.x+delta*6.5;
      s.shockwave.scale.setScalar(size);
      if(size>5)s.shockwave.visible=false;
    }
    for(let i=s.fireballs.length-1;i>=0;i--){
      const p=s.fireballs[i];p.t+=delta;
      const k=Math.min(1,p.t/p.duration);
      p.mesh.position.x=p.x+(p.tx-p.x)*k;
      p.mesh.position.z=p.z+(p.tz-p.z)*k;
      p.mesh.position.y=1.18+Math.sin(k*Math.PI)*.28;
      if(k>=1){p.mesh.removeFromParent();p.mesh.material.dispose();s.fireballs.splice(i,1);}
    }
    for(let i=s.barrels.length-1;i>=0;i--){
      const p=s.barrels[i];p.life-=delta;
      p.mesh.position.x+=p.vx*delta;p.mesh.position.z+=p.vz*delta;
      p.mesh.rotation.x+=delta*6.2;
      if(distanceXZ(p.mesh.position,s.player.pos)<.62){
        hurt(s);if(!fight)return;
        p.life=0;
      }
      if(p.life<=0){p.mesh.removeFromParent();s.barrels.splice(i,1);}
    }
    for(let i=s.sparks.length-1;i>=0;i--){
      const p=s.sparks[i];p.age-=delta;p.mesh.position.x+=p.vx*delta;
      p.mesh.position.z+=p.vz*delta;p.mesh.position.y+=p.vy*delta;p.vy-=delta*9;
      p.mesh.scale.setScalar(Math.max(.01,p.age)*.6);
      if(p.age<=0){p.mesh.material.dispose();p.mesh.removeFromParent();s.sparks.splice(i,1);}
    }
    if(s.hitGrace>0&&Math.floor(s.hitGrace*10)%2===0)s.player.obj.visible=false;
    else s.player.obj.visible=true;
    if(Math.floor(s.seconds*4)!==Math.floor((s.seconds+delta)*4))showStatus();
  }
  function key(event){
    if(!fight)return false;
    if(event.code==='Escape'){if(!event.repeat)finish('cancel');return true;}
    if(['KeyE','KeyF','KeyQ','Space','Tab','KeyI','KeyV','KeyJ','KeyL','KeyR'].includes(event.code)){
      if(event.repeat)return true;
      if(event.code==='KeyE')collectNearBlock();
      if(event.code==='KeyF')strike();
      if(event.code==='KeyQ')usePowerup();
      if(event.code==='Space')dodge();
      return true;
    }
    return false;
  }
  function leave(){if(fight){const s=fight;clear();s.player.obj.visible=true;}}
  return {start,update,key,leave,
    get playing(){return fight!==null;},get busy(){return false;},
    get snapshot(){
      if(!fight)return null;
      const s=fight;
      return {playerHp:s.playerHp,bossHp:s.bossHp,timeLeft:s.seconds,
        mode:s.mode,inventory:s.inventory.map(i=>i.id),phase:s.phase,
        boss:{x:s.bossPos.x,z:s.bossPos.z}};
    },
  };
}
