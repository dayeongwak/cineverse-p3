import * as THREE from 'three';
import { pushOut } from '../physics.js';
import { findWalkPath } from './walk-path.js';
import { resolveCompanionChoice } from './npc-companion-activities.js';

const OFFSET = [[1.55,0],[-1.55,0],[0,1.55],[0,-1.55],
  [1.25,1.25],[-1.25,1.25],[1.25,-1.25],[-1.25,-1.25]];

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

/** Choose an accessible standing position near a real map landmark.
 * Only same-room, ground-floor points are considered; nothing triggers a quest/teleport. */
export function chooseCompanionGuideStop(room, actor, player) {
  if (!room?.area || !actor?.model || !player) return null;
  const { area } = room;
  const colliders = (room.colliders ?? []).filter(c => (c.level ?? 0) === 0);
  const margin = .85;
  const from = actor.model.position;
  const fromPlayer = new THREE.Vector3(player.x, from.y, player.z);
  const temporary = new THREE.Vector3();
  const gates = area.gates ?? [];
  const isSafe = (x,z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        Math.abs(x) > area.width*.5-margin ||
        Math.abs(z) > area.depth*.5-margin ||
        gates.some(g => (g.floor ?? 0) === 0 && Math.hypot(x-g.x,z-g.z) < 2.45)) return false;
    temporary.set(x,from.y,z);
    pushOut(temporary,.38,colliders);
    return Math.hypot(temporary.x-x,temporary.z-z) < .02;
  };
  const reachable = (x,z) => {
    const target = new THREE.Vector3(x,from.y,z);
    const d = distance(from,target);
    if (d < 2.4 || d > 19 || distance(fromPlayer,target)>22 || !isSafe(x,z)) return false;
    return !!findWalkPath(from,target,area,colliders,.36) &&
      !!findWalkPath(fromPlayer,target,area,colliders,.36);
  };
  // Features are map labels authored alongside the room geometry. Approach
  // from outside so the NPC does not stand INSIDE a statue, chest or desk.
  for (const feature of (room.features ?? []).slice(0,20)) {
    if (!feature?.label || (feature.floor ?? 0) !== 0 ||
        !Number.isFinite(feature.x) || !Number.isFinite(feature.z)) continue;
    if (distance(from,feature)<3 || distance(from,feature)>17) continue;
    const choices = OFFSET.map(([dx,dz]) => ({x:feature.x+dx,z:feature.z+dz}))
      .sort((a,b) => distance(from,a)-distance(from,b));
    const approach = choices.find(p => reachable(p.x,p.z));
    if (approach) return { ...approach, label:String(feature.label), kind:'landmark' };
  }
  // Not every place has a map feature. Existing patrol points provide safe,
  // known ground positions; do not invent a named landmark for these stops.
  for (const stop of actor.stops ?? []) {
    if (!Array.isArray(stop) || !Number.isFinite(stop[0]) || !Number.isFinite(stop[1])) continue;
    if (reachable(stop[0],stop[1])) return {x:stop[0],z:stop[1],label:'산책길',kind:'walk'};
  }
  for (const radius of [4.2,6.0,8.0]) {
    for (let i=0;i<8;i++) {
      const angle = i*Math.PI/4 + .27;
      const x=from.x+Math.cos(angle)*radius,z=from.z+Math.sin(angle)*radius;
      if (reachable(x,z)) return {x,z,label:'산책길',kind:'walk'};
    }
  }
  return null;
}

const ACTIVITIES = {
  wizard: { action:'book', description:'잠시 책을 펼쳐 함께 살펴봤어.' },
  mario: { action:'offer', description:'반짝이는 기념품을 함께 구경했어.' },
  frozen: { action:'ice', description:'반짝이는 눈꽃을 함께 감상했어.' },
};

export function guideActivity(world, choiceId = null) {
  return resolveCompanionChoice(world, choiceId) ??
    ACTIVITIES[world] ?? {action:'explain',description:'주민과 함께 풍경을 구경했어.'};
}

/** Small, short-lived 3D activity prop. Never changes quests or inventory. */
export function createCompanionActivityProp(actor, world, choiceId = null) {
  const root = new THREE.Group();
  root.name='Companion guided outing souvenir';
  const meshes=[];
  const add=(geometry,color,x=0,y=0,z=0) => {
    const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
      color,roughness:.48,metalness:world==='frozen'?.10:.05,
      emissive:world==='frozen' ? new THREE.Color('#1b4c63') : new THREE.Color(0x000000),
      emissiveIntensity:world==='frozen' ? .27 : 0,
    }));
    mesh.position.set(x,y,z);root.add(mesh);meshes.push(mesh);
  };
  if(world==='wizard') {
    if(choiceId==='friendship-magic') {
      add(new THREE.IcosahedronGeometry(.14,1),'#f8d9ff',0,.08,0);
      add(new THREE.TorusGeometry(.19,.015,8,24),'#fff0ba');
    } else if(choiceId==='feather') {
      add(new THREE.ConeGeometry(.055,.28,12),'#f7f0df',0,.08,0);
      add(new THREE.CylinderGeometry(.007,.007,.28,7),'#d7be9e',0,-.015,0);
    } else if(choiceId==='lumos') {
      add(new THREE.IcosahedronGeometry(.115,1),'#e5efff',0,.035,0);
      add(new THREE.TorusGeometry(.15,.012,8,24),'#bfc7ff');
    } else {
      add(new THREE.BoxGeometry(.24,.035,.19),'#744b5a');
      add(new THREE.BoxGeometry(.105,.015,.16),'#f2dfb8',-.057,.027,0);
      add(new THREE.BoxGeometry(.105,.015,.16),'#f2dfb8',.057,.027,0);
    }
  } else if(world==='frozen') {
    if(choiceId==='friendship-aurora') {
      add(new THREE.IcosahedronGeometry(.17,1),'#d8c6ff');
      add(new THREE.TorusGeometry(.23,.015,8,24),'#86e8f7');
    } else if(choiceId==='snowflake') {
      add(new THREE.IcosahedronGeometry(.053,0),'#d9fcff');
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3;
        add(new THREE.BoxGeometry(.021,.022,.24),'#a8eaff',
          Math.sin(angle)*.11,0,Math.cos(angle)*.11);
        meshes.at(-1).rotation.y=angle;
      }
    } else {
      add(new THREE.OctahedronGeometry(.15,0),choiceId==='aurora'?'#d6adf3':'#a7efff');
      add(new THREE.TorusGeometry(.15,.012,6,20),choiceId==='aurora'?'#f8cee8':'#f3fdff');
    }
  } else {
    if(choiceId==='friendship-star') {
      add(new THREE.IcosahedronGeometry(.17,0),'#ffe27c',0,.05,0);
      add(new THREE.TorusGeometry(.21,.018,8,24),'#f5f6ff');
    } else if(choiceId==='mushroom') {
      add(new THREE.CylinderGeometry(.055,.065,.12,14),'#f3e0c0',0,-.045,0);
      add(new THREE.SphereGeometry(.15,16,10,0,Math.PI*2,0,Math.PI*.52),'#e65d63',0,.015,0);
      for(const x of [-.07,.07])add(new THREE.SphereGeometry(.027,8,8),'#fff4df',x,.09,.04);
    } else if(choiceId==='coin') {
      const coin=new THREE.CylinderGeometry(.14,.14,.027,28);
      add(coin,'#f8d05f');meshes.at(-1).rotation.x=Math.PI/2;
      add(new THREE.TorusGeometry(.10,.011,6,24),'#fff1ab');
    } else {
      add(new THREE.IcosahedronGeometry(.13,0),'#f7d478');
      add(new THREE.TorusGeometry(.15,.015,6,18),'#ffe8a3');
    }
  }
  const hand=actor.handSocket;
  if(hand) {hand.add(root);root.position.set(0,-.03,.16);}
  else {actor.model.add(root);root.position.set(0,actor.height*.63,.31);}
  return {
    update(time) {root.rotation.y=time*1.35;root.position.y=(hand?-.03:actor.height*.63)+Math.sin(time*3)*.019;},
    dispose() {root.removeFromParent();for(const mesh of meshes){mesh.geometry.dispose();mesh.material.dispose();}},
  };
}
