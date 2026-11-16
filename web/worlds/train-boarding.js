import * as THREE from 'three';
import { pushOut } from '../physics.js';

const PALETTES={
  wizard:['#803541','#534654','#b38962','#895958','#e8b984'],
  spirit:['#9b584d','#5d535b','#ac8569','#957665','#ffd295'],
  emotion:['#b68cbd','#826f98','#c9acd1','#b694bd','#eed1e9'],
  animal:['#769b9a','#506671','#bcbaa4','#839793','#f5deb5'],
};

const DOOR_WIDTH=1.43;
const FLOOR=.52;

function buildCoach(s,world,gate,placement){
  const [body,roof,trim,seat,light]=PALETTES[world];
  const custom=!!placement;
  const depth=placement?.depth??2.48;
  const length=placement?.length??5.92;
  const outward=custom?new THREE.Vector3(0,0,1):new THREE.Vector3(-gate.dx,0,-gate.dz);
  const tangent=new THREE.Vector3(outward.z,0,-outward.x);
  const door=custom?new THREE.Vector3(placement.x,gate.floorY,placement.z+depth*.5)
    :new THREE.Vector3(gate.x,gate.floorY,gate.z).addScaledVector(outward,.16);
  const root=new THREE.Group();
  root.name='Station coach';
  root.position.copy(door).addScaledVector(outward,-depth*.5);
  root.rotation.y=Math.atan2(outward.x,outward.z);
  s.group.add(root);
  const z=depth*.5;
  s.box(roof,0,.25,0,length,.32,depth,root);
  s.box('#685c59',0,FLOOR-.08,0,length-.064,.16,depth-.06,root);
  s.box(roof,0,3.13,0,length+.16,.24,depth+.21,root);
  s.box(body,0,1.72,-z,length,2.42,.12,root);
  for(const side of [-1,1]){
    const span=(length-DOOR_WIDTH)*.5;
    const middle=side*(DOOR_WIDTH*.5+span*.5);
    s.box(body,middle,1.05,z,span,1.04,.126,root);
    s.box(body,middle,2.71,z,span,.54,.126,root);
    s.box(trim,middle,1.53,z+.07,span,.053,.043,root);
    s.box(body,side*(length*.5-.04),1.73,0,.092,2.44,depth,root);
    for(const u of [.25,.75]){
      const x=side*(DOOR_WIDTH*.5+span*u);
      s.box(trim,x,2.03,z+.038,span*.424,.77,.073,root);
      const pane=s.box(light,x,2.03,z+.079,span*.377,.65,.024,root);
      pane.material=s.paint(light,true);
    }
    s.box(trim,side*(DOOR_WIDTH*.5+.034),1.69,z+.067,.099,2.31,.14,root);
    const wheel=s.column('#3c3a42',side*(length*.5-.86),.21,z-.20,.26,.17,root);
    wheel.rotation.x=Math.PI/2;
    s.box(seat,side*1.10,.80,-.48,.63,.25,.92,root);
    s.box(seat,side*1.32,1.16,-.48,.18,.62,.94,root);
  }
  s.box(trim,0,2.855,z+.071,DOOR_WIDTH+.17,.133,.13,root);
  s.box(trim,0,.20,z+.29,1.38,.15,.48,root);
  s.box(trim,0,.377,z+.13,1.38,.124,.33,root);
  const sill=s.box(light,0,.493,z+.074,1.39,.049,.20,root);
  sill.material=s.paint(light,true);
  s.glow(light,0,2.82,z-.12,.16,root);
  s.box('#6a5553',0,2.71,z-.76,.93,.16,.49,root);

  const doorRig=new THREE.Group();
  doorRig.name='Train door';
  doorRig.position.set(0,0,z+.049);
  root.add(doorRig);
  function leaf(parent,x,w){
    const panel=s.box(body,x,1.664,0,w-.033,2.267,.095,parent);
    panel.name='Door panel';
    const window=s.box(light,x,2.05,.054,w*.68,.69,.024,parent);
    window.material=s.paint(trim,true);
    s.box(trim,x+w*.34,1.29,.081,.065,.22,.06,parent);
  }
  let setOpen;
  if(world==='wizard'){
    const hinge=new THREE.Group();
    hinge.position.x=DOOR_WIDTH*.5-.01;
    doorRig.add(hinge);
    leaf(hinge,-DOOR_WIDTH*.5,DOOR_WIDTH);
    setOpen=t=>{hinge.rotation.y=t*1.51;};
  }else{
    const leaves=[-1,1].map(side=>{
      const slider=new THREE.Group();
      doorRig.add(slider);
      leaf(slider,0,DOOR_WIDTH*.5);
      return {side,slider};
    });
    setOpen=t=>{
      for(const {side,slider} of leaves)slider.position.set(side*(DOOR_WIDTH*.25+t*.70),0,-t*.115);
    };
  }
  setOpen(0);

  if(custom){
    s.solid(root.position.x,root.position.z,length,depth+.10,gate.floorY+3.25);
    s.colliders.at(-1).level=gate.floor;
  }
  const arrow=door.clone().addScaledVector(outward,.39);
  s.label(gate.label,arrow.x,gate.floorY+3.44,arrow.z,Math.min(3.25,length*.67),'#ffe0a4');
  return {gate,door,tangent,outward,clearWidth:DOOR_WIDTH,setOpen,root};
}

export function createTrainBoards(ctx,world){
  const boards=[];
  for(const gate of ctx.area.gates){
    if(gate.mode!=='ride'||gate.effect!=='train')continue;
    const placements=ctx.area.trainDoors??[null];
    for(const placement of placements)boards.push(buildCoach(ctx.s,world,gate,placement));
  }
  return boards;
}

export function findTrainBoard(boards,position,floor,colliders){
  let nearest=null;
  let closest=Infinity;
  for(const board of boards){
    if(board.gate.floor!==floor)continue;
    const delta=position.clone().sub(board.door);
    const forward=delta.dot(board.outward);
    const side=delta.dot(board.tangent);
    const distance=delta.length();
    if(forward<.25||forward>3.38||Math.abs(side)>2.08||distance>=closest)continue;
    const approach=board.door.clone().addScaledVector(board.outward,.77);
    const probe=new THREE.Vector3();
    let clear=true;
    for(const t of [.25,.5,.75,1]){
      probe.copy(position).lerp(approach,t);
      const x=probe.x,z=probe.z;
      pushOut(probe,.26,colliders);
      if(Math.hypot(probe.x-x,probe.z-z)>.055){clear=false;break;}
    }
    if(clear){closest=distance;nearest=board;}
  }
  return nearest;
}

export function createBoarding(board,position){
  const start=position.clone();
  const points=[
    start,
    board.door.clone().addScaledVector(board.outward,.77),
    board.door.clone().addScaledVector(board.outward,.25).add(new THREE.Vector3(0,.23,0)),
    board.door.clone().addScaledVector(board.outward,-.12).add(new THREE.Vector3(0,FLOOR,0)),
    board.door.clone().addScaledVector(board.outward,-.98).add(new THREE.Vector3(0,FLOOR,0)),
  ];
  const legs=points.slice(1).map((to,i)=>{
    const from=points[i];
    return {from,to,duration:Math.max(.14,from.distanceTo(to)/1.88)};
  });
  const moveEnd=.44+legs.reduce((sum,leg)=>sum+leg.duration,0);
  const side=start.clone().sub(board.door).dot(board.tangent);
  return {board,start,legs,moveEnd,side,elapsed:0,moving:false,fade:0};
}

export function advanceBoarding(boarding,player,dt){
  boarding.elapsed+=dt;
  const {elapsed,board,moveEnd,legs}=boarding;
  board.setOpen(THREE.MathUtils.smoothstep(elapsed,.06,.43));
  boarding.moving=elapsed>=.44&&elapsed<moveEnd;
  boarding.fade=THREE.MathUtils.smoothstep(elapsed,moveEnd+.09,moveEnd+.31);
  let time=Math.max(0,elapsed-.44);
  for(const leg of legs){
    const ratio=Math.min(1,time/leg.duration);
    player.pos.lerpVectors(leg.from,leg.to,ratio);
    if(leg.from.distanceToSquared(leg.to)>.0004){
      player.obj.rotation.y=Math.atan2(leg.to.x-leg.from.x,leg.to.z-leg.from.z);
    }
    if(ratio<1)break;
    time-=leg.duration;
  }
  return elapsed>=moveEnd+.31;
}

export function lookAtBoarding(camera,boarding,position,adjustCamera){
  const {board,side}=boarding;
  const target=board.door.clone().lerp(position,.60);
  target.y+=1.22;
  camera.position.copy(board.door).addScaledVector(board.outward,4.20)
    .addScaledVector(board.tangent,side>0?-1.88:1.88);
  camera.position.y+=2.89;
  adjustCamera(camera.position,target);
  camera.lookAt(target);
  camera.updateMatrixWorld();
}
