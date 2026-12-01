import * as THREE from 'three';
import { pushOut } from '../physics.js';
import { findWalkPath } from './walk-path.js';
import { poseCastActor } from './people.js';
import { chooseCompanionGuideStop, createCompanionActivityProp, guideActivity } from './npc-companion-guide.js';
import { resolveCompanionChoice } from './npc-companion-activities.js';

// One optional background resident per room. Never commandeer a story actor.
const FOLLOW_DISTANCE = 1.55;
const MAX_DISTANCE = 20;
const REPATH_SECONDS = .65;
const SPEED = 2.35;
const WAIT_DISTANCE = 5.3;
const RESUME_DISTANCE = 3.3;

export function canInviteForWalk(actor, room, world) {
  return !!(actor?.id?.startsWith(`${world}-${room?.area?.id}-`) &&
    actor?.model?.visible && actor.model.parent &&
    (actor.floor ?? 0) === 0 && !room?.emergency);
}

/** 2D proportional approach: never teleport an NPC or move more than speed * dt. */
export function walkStep(from, to, dt, speed = SPEED) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  const distance = Math.min(Math.max(0, dt) * speed, Math.max(0, length));
  return length < 1e-5 ? { x: from.x, z: from.z, distance: 0 }
    : { x: from.x + dx * distance / length, z: from.z + dz * distance / length, distance };
}

export function createNpcCompanionWalk(room, world, notify = () => {}, readBondLevel = () => 0) {
  let companion = null;
  let path = [];
  let repath = 0;
  let pathTarget = new THREE.Vector3();
  let mode = 'follow'; // follow | guide | activity
  let destination = null;
  let waitingForPlayer = false;
  let activityUntil = 0;
  let souvenir = null;
  let hint = null;
  let waitingForChoice = false;
  let selectedChoice = null;

  function emit(name, detail) {
    if(typeof CustomEvent!=='function'||typeof globalThis.dispatchEvent!=='function')return null;
    const event=new CustomEvent(name,{detail,cancelable:name==='cineverse-companion-activity-start'});
    globalThis.dispatchEvent(event);
    return event;
  }
  const colliders = room.colliders.filter(item => (item.level ?? 0) === 0);
  const probe = new THREE.Vector3();

  function clearActivity() {
    if(mode==='activity' && companion)
      emit('cineverse-companion-activity-end',{actor:companion});
    souvenir?.dispose();
    souvenir = null;
    destination = null;
    mode = 'follow';
    waitingForPlayer = false;
    activityUntil = 0;
    hint = null;
    waitingForChoice = false;
    selectedChoice = null;
  }

  function stop({ silent = true } = {}) {
    if (!companion) return false;
    clearActivity();
    companion.followingPlayer = false;
    companion.wait = Math.max(companion.wait, .65);
    companion = null;
    path = [];
    repath = 0;
    if (!silent) notify('산책을 마쳤어. 주민이 원래 일정으로 돌아가.');
    return true;
  }

  function start(actor, {announce = true} = {}) {
    if (!canInviteForWalk(actor, room, world)) return false;
    if (companion === actor) return true;
    stop();
    companion = actor;
    companion.followingPlayer = true;
    companion.wait = Math.max(companion.wait, 1);
    path = [];
    repath = 0;
    if (announce) notify(`${actor.name}와 함께 산책을 시작했어. 다시 대화하면 산책을 마칠 수 있어.`);
    return true;
  }

  function guide(actor, player) {
    if (!canInviteForWalk(actor, room, world) || !player) return false;
    const goal = chooseCompanionGuideStop(room,actor,player);
    if (!goal) {
      notify('이곳에서는 안전하게 안내할 수 있는 길을 찾지 못했어. 다른 곳에서 다시 시도해 줘.');
      return false;
    }
    if (!start(actor, {announce:false})) return false;
    clearActivity();
    mode = 'guide';
    destination = goal;
    repath = 0;
    path = [];
    hint = `${actor.name}와 ${goal.label} 구경 중`;
    notify(`${actor.name}가 ${goal.label} 쪽으로 안내해 줄게. 멀어지면 기다려 줄 거야!`);
    return true;
  }

  function cancelGuide() {
    if (!companion || mode === 'follow') return false;
    clearActivity();
    path=[];repath=0;
    notify('안내를 마치고 자유롭게 산책할게.');
    return true;
  }

  function options(actor, available = true, player = null) {
    if (!canInviteForWalk(actor, room, world)) return [];
    if (companion === actor) {
      const common = [['🚶 함께 걷기 마치기', () => stop({silent:false})]];
      if (!available) return common;
      return mode === 'follow'
        ? [...common, ['🧭 근처 장소 안내해줘', () => guide(actor,player)]]
        : [...common, ['🧭 안내를 멈추고 산책하기', cancelGuide]];
    }
    if (!available) return [];
    return [
      ['🧭 근처 장소 구경시켜 줘', () => guide(actor,player)],
      ['🚶 잠깐 같이 산책할래?', () => start(actor)],
    ];
  }

  function walkToward(p, destinationPoint, dt, time, actor) {
    repath -= dt;
    if (repath <= 0 || !path.length || destinationPoint.distanceToSquared(pathTarget) > 2.25) {
      repath = REPATH_SECONDS;
      pathTarget.copy(destinationPoint);
      path = findWalkPath(p.clone(), destinationPoint, room.area, colliders, .34) ?? [];
    }
    if (!path.length) {
      poseCastActor(actor, dt, time, 'look', Math.atan2(destinationPoint.x-p.x,destinationPoint.z-p.z));
      return false;
    }
    let next=path[0];
    if(Math.hypot(next.x-p.x,next.z-p.z)<.38 && path.length>1) {
      path.shift();next=path[0];
    }
    const stepDt=Math.min(dt,.08);
    const target=walkStep(p,next,stepDt);
    probe.set(target.x,p.y,target.z);
    pushOut(probe,.34,colliders);
    const moved=Math.hypot(probe.x-p.x,probe.z-p.z);
    const yaw=Math.atan2(next.x-p.x,next.z-p.z);
    if(moved>.001 && moved<=SPEED*stepDt+.025) {
      p.x=probe.x;p.z=probe.z;
      actor.stride+=moved;
      poseCastActor(actor,dt,time,'walk',yaw);
      return true;
    }
    path=[];repath=0;
    poseCastActor(actor,dt,time,'look',yaw);
    return false;
  }

  function update(dt, time, player, {busy = false,floor = 0,playerYaw = 0} = {}) {
    const actor=companion;
    if(!actor) return;
    if(!canInviteForWalk(actor,room,world)){stop();return;}
    if(!player || floor !== 0 || busy || dt<=0){
      if(!busy && floor!==0)stop();
      return;
    }
    const p=actor.model.position;
    const playerGap=Math.hypot(p.x-player.x,p.z-player.z);
    if(playerGap>MAX_DISTANCE){stop({silent:false});return;}

    if(mode==='activity') {
      if(waitingForChoice) {
        // The player decides what to do; no unseen timer runs behind the UI.
        poseCastActor(actor,dt,time,'look',Math.atan2(player.x-p.x,player.z-p.z));
        return;
      }
      if(!activityUntil)activityUntil=time+6.5;
      const detail=guideActivity(world,selectedChoice);
      poseCastActor(actor,dt,time,detail.action,Math.atan2(player.x-p.x,player.z-p.z));
      souvenir?.update(time);
      if(time>=activityUntil){
        clearActivity();path=[];repath=0;
        notify('함께 활동을 마쳤어. 계속 산책하거나 다시 말을 걸 수 있어.');
      }
      return;
    }
    if(mode==='guide' && destination) {
      const goal=destination;
      const distToGoal=Math.hypot(p.x-goal.x,p.z-goal.z);
      if(distToGoal<.74) {
        if(Math.hypot(player.x-goal.x,player.z-goal.z)>3.0) {
          hint=`${actor.name}가 ${goal.label}에서 기다리는 중`;
          poseCastActor(actor,dt,time,'greet',Math.atan2(player.x-p.x,player.z-p.z));
        } else {
          mode='activity';
          waitingForPlayer=false;
          activityUntil=time+6.5;
          souvenir=createCompanionActivityProp(actor,world);
          const detail=guideActivity(world);
          hint=`${goal.label}에서 함께 구경 중`;
          // Interactive activities are opt-in. Without a mounted UI listener,
          // retain the original six-second scenery moment (also for headless tests).
          const choose = id => {
            const selected=resolveCompanionChoice(world,id);
            if(!selected || (selected.minLevel??0)>readBondLevel(world,actor.id) || companion!==actor || mode!=='activity' || !waitingForChoice)return false;
            selectedChoice=selected.id;
            waitingForChoice=false;
            activityUntil=0;
            souvenir?.dispose();
            souvenir=createCompanionActivityProp(actor,world,selected.id);
            hint=`${goal.label}에서 ${selected.name} 중`;
            notify(`${actor.name}와 ${selected.name}! ${selected.description}`);
            emit('cineverse-companion-activity-record',{
              world,area:room.area.id,actorId:actor.id,actorName:actor.name,
              activityId:selected.id,activityName:selected.name,memory:selected.memory,
            });
            return true;
          };
          const skip = () => {
            if(companion!==actor || mode!=='activity' || !waitingForChoice)return false;
            clearActivity();path=[];repath=0;
            notify('활동은 다음에 하기로 했어. 계속 자유롭게 산책할 수 있어.');
            return true;
          };
          const event=emit('cineverse-companion-activity-start',{
            actor,world,area:room.area.id,label:goal.label,bondLevel:readBondLevel(world,actor.id),choose,skip,
          });
          if(event?.defaultPrevented){
            waitingForChoice=true;
            activityUntil=0;
            hint=`${goal.label} · 함께 할 활동 고르는 중`;
            souvenir?.dispose();souvenir=null;
            poseCastActor(actor,dt,time,'look',Math.atan2(player.x-p.x,player.z-p.z));
          }else{
            notify(`${goal.label}에 도착했어! ${detail.description}`);
            poseCastActor(actor,dt,time,detail.action,Math.atan2(player.x-p.x,player.z-p.z));
          }
        }
        return;
      }
      if(playerGap>WAIT_DISTANCE) waitingForPlayer=true;
      else if(playerGap<RESUME_DISTANCE) waitingForPlayer=false;
      if(waitingForPlayer) {
        hint=`${actor.name}가 기다리는 중 · 가까이 다가가 줘`;
        poseCastActor(actor,dt,time,'greet',Math.atan2(player.x-p.x,player.z-p.z));
        return;
      }
      hint=`${actor.name}를 따라 ${goal.label}(으)로 이동 중`;
      walkToward(p,new THREE.Vector3(goal.x,p.y,goal.z),dt,time,actor);
      return;
    }

    const follow=new THREE.Vector3(player.x-Math.sin(playerYaw)*FOLLOW_DISTANCE,
      p.y,player.z-Math.cos(playerYaw)*FOLLOW_DISTANCE);
    follow.x=THREE.MathUtils.clamp(follow.x,-room.area.width/2+1,room.area.width/2-1);
    follow.z=THREE.MathUtils.clamp(follow.z,-room.area.depth/2+1,room.area.depth/2-1);
    const desiredGap=Math.hypot(p.x-follow.x,p.z-follow.z);
    if(desiredGap<.72) {
      poseCastActor(actor,dt,time,'look',Math.atan2(player.x-p.x,player.z-p.z));
      return;
    }
    walkToward(p,follow,dt,time,actor);
  }

  return {
    start,stop,guide,cancelGuide,options,update,
    get current(){return companion;},
    get selectedActivity(){return selectedChoice;},
    get guideStatus(){return companion && mode!=='follow' ? {mode,label:destination?.label ?? '',hint,waiting:waitingForPlayer} : null;},
    dispose(){stop();},
  };
}
