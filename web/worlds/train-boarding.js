import * as THREE from 'three';
import { pushOut } from '../physics.js';

const PALETTES={
  wizard:['#913241','#4b404a','#c49c69','#895958','#e8b984'],
  spirit:['#9b584d','#5d535b','#ac8569','#957665','#ffd295'],
  emotion:['#b68cbd','#826f98','#c9acd1','#b694bd','#eed1e9'],
  animal:['#769b9a','#506671','#bcbaa4','#839793','#f5deb5'],
};

const DOOR_WIDTH=1.43;
const FLOOR=.52;
const BOARD_RANGE=2.75;
const WALK_RADIUS=.35;
const OPEN_TIME=.45;

function footprint(x,z,w,d){
  return {x,z,halfX:w*.5,halfZ:d*.5};
}

export function trainBody(ctx,x,z,w,d){
  ctx.trainBodies.push(footprint(x,z,w,d));
}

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
    s.box(trim,middle,.68,z+.071,span,.022,.032,root);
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
  const bodyShape=footprint(root.position.x,root.position.z,
    custom||gate.dx===0?length:depth,custom||gate.dx===0?depth:length);
  return {gate,door,tangent,outward,clearWidth:DOOR_WIDTH,setOpen,root,bodyShape};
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

export function collectTrainRoutes(boards,otherBodies){
  const routes=new Map();
  for(const board of boards){
    const key=board.gate.key;
    if(!routes.has(key))routes.set(key,{gate:board.gate,boards:[],bodies:[]});
    const route=routes.get(key);
    route.boards.push(board);
    route.bodies.push(board.bodyShape);
  }
  if(routes.size===1)routes.values().next().value.bodies.push(...otherBodies);
  return [...routes.values()];
}

export function nearbyTrain(routes,position,floor){
  let nearest=null;
  let closest=BOARD_RANGE;
  for(const route of routes){
    if(route.gate.floor!==floor)continue;
    for(const body of route.bodies){
      const dx=Math.max(0,Math.abs(position.x-body.x)-body.halfX);
      const dz=Math.max(0,Math.abs(position.z-body.z)-body.halfZ);
      const gap=Math.hypot(dx,dz);
      if(gap<closest){closest=gap;nearest=route;}
    }
  }
  return nearest;
}

function walkable(point,colliders,probe,radius){
  probe.copy(point);
  pushOut(probe,radius,colliders);
  return Math.hypot(point.x-probe.x,point.z-probe.z)<.012;
}

function clearSegment(from,to,colliders,probe,radius){
  const length=from.distanceTo(to);
  const steps=Math.max(1,Math.ceil(length/.22));
  const sample=new THREE.Vector3();
  for(let i=1;i<=steps;i++){
    sample.lerpVectors(from,to,i/steps);
    if(!walkable(sample,colliders,probe,radius))return false;
  }
  return true;
}

function routeAround(from,to,area,colliders,probe,radius){
  const cell=.46;
  const margin=radius+.05;
  const x0=-area.width*.5+margin,z0=-area.depth*.5+margin;
  const width=Math.floor((area.width-2*margin)/cell)+1;
  const height=Math.floor((area.depth-2*margin)/cell)+1;
  const count=width*height;
  const parent=new Int32Array(count).fill(-1);
  const blocked=new Uint8Array(count);
  const cursor=new THREE.Vector3();
  const neighborPoint=new THREE.Vector3();

  function point(index,output){
    return output.set(x0+(index%width)*cell,from.y,z0+Math.floor(index/width)*cell);
  }

  const queue=[];
  const ix=Math.round((from.x-x0)/cell),iz=Math.round((from.z-z0)/cell);
  for(let z=Math.max(0,iz-1);z<=Math.min(height-1,iz+1);z++){
    for(let x=Math.max(0,ix-1);x<=Math.min(width-1,ix+1);x++){
      const index=z*width+x;
      if(!clearSegment(from,point(index,cursor),colliders,probe,radius))continue;
      parent[index]=index;
      queue.push(index);
    }
  }

  for(let i=0;i<queue.length;i++){
    const id=queue[i],x=id%width,z=Math.floor(id/width);
    const here=point(id,cursor);
    if(here.distanceToSquared(to)<1.0&&clearSegment(here,to,colliders,probe,radius)){
      const path=[to];
      let node=id;
      while(parent[node]!==node){
        path.push(point(node,new THREE.Vector3()));
        node=parent[node];
      }
      path.push(point(node,new THREE.Vector3()));
      path.reverse();
      // Skip grid corners where a swept straight segment stays on the platform.
      const smooth=[];
      let origin=from;
      for(let j=0;j<path.length;){
        let k=path.length-1;
        while(k>j&&!clearSegment(origin,path[k],colliders,probe,radius))k--;
        origin=path[k];
        smooth.push(origin);
        j=k+1;
      }
      return smooth;
    }
    const neighbors=[x>0?id-1:-1,x<width-1?id+1:-1,z>0?id-width:-1,z<height-1?id+width:-1];
    for(const next of neighbors){
      if(next<0||parent[next]!==-1||blocked[next])continue;
      const toCell=point(next,neighborPoint);
      if(!walkable(toCell,colliders,probe,radius)){blocked[next]=1;continue;}
      if(!clearSegment(here,toCell,colliders,probe,radius))continue;
      parent[next]=id;
      queue.push(next);
    }
  }
  return null;
}

export function planTrainBoarding(route,position,area,colliders,radius=WALK_RADIUS){
  const probe=new THREE.Vector3();
  const plans=route.boards.map(board=>{
    const goal=board.door.clone().addScaledVector(board.outward,.82);
    return {board,goal,distance:goal.distanceTo(position)};
  }).sort((a,b)=>a.distance-b.distance);

  let planned=null;
  let shortest=Infinity;
  for(const {goal,board,distance} of plans){
    if(distance>=shortest)break;
    const path=clearSegment(position,goal,colliders,probe,radius)
      ?[goal]:routeAround(position,goal,area,colliders,probe,radius);
    if(!path)continue;
    const length=path.reduce((sum,p,i)=>sum+p.distanceTo(path[i-1]??position),0);
    if(length<shortest){shortest=length;planned={board,path};}
  }
  return planned;
}

export function createBoarding(plan,position){
  const {board,path}=plan;
  const start=position.clone();
  const approach=path.map((to,i)=>{
    const from=path[i-1]??start;
    return {from,to,duration:from.distanceTo(to)/2.64};
  }).filter(leg=>leg.duration>.015);
  const stepPoints=[
    path.at(-1),
    board.door.clone().addScaledVector(board.outward,.25).add(new THREE.Vector3(0,.23,0)),
    board.door.clone().addScaledVector(board.outward,-.12).add(new THREE.Vector3(0,FLOOR,0)),
    board.door.clone().addScaledVector(board.outward,-.98).add(new THREE.Vector3(0,FLOOR,0)),
  ];
  const steps=stepPoints.slice(1).map((to,i)=>{
    const from=stepPoints[i];
    return {from,to,duration:Math.max(.14,from.distanceTo(to)/1.88)};
  });
  const openAt=approach.reduce((sum,leg)=>sum+leg.duration,0);
  const moveEnd=openAt+OPEN_TIME+steps.reduce((sum,leg)=>sum+leg.duration,0);
  const side=start.clone().sub(board.door).dot(board.tangent);
  return {board,start,approach,steps,openAt,moveEnd,side,elapsed:0,moving:false,fade:0};
}

function moveThrough(legs,player,time){
  for(const leg of legs){
    const ratio=Math.min(1,time/leg.duration);
    player.pos.lerpVectors(leg.from,leg.to,ratio);
    player.obj.rotation.y=Math.atan2(leg.to.x-leg.from.x,leg.to.z-leg.from.z);
    if(ratio<1)break;
    time-=leg.duration;
  }
}

export function advanceBoarding(boarding,player,dt){
  boarding.elapsed+=dt;
  const {elapsed,board,openAt,moveEnd,approach,steps}=boarding;
  const sinceDoor=elapsed-openAt;
  board.setOpen(THREE.MathUtils.smoothstep(sinceDoor,.02,OPEN_TIME-.03));
  boarding.moving=sinceDoor<0||(sinceDoor>=OPEN_TIME&&elapsed<moveEnd);
  boarding.fade=THREE.MathUtils.smoothstep(elapsed,moveEnd+.10,moveEnd+.33);
  if(sinceDoor<0)moveThrough(approach,player,elapsed);
  else moveThrough(steps,player,Math.max(0,sinceDoor-OPEN_TIME));
  return elapsed>=moveEnd+.33;
}

export function lookAtBoarding(camera,boarding,position,adjustCamera){
  const {board,side,elapsed,openAt}=boarding;
  const focus=THREE.MathUtils.smoothstep(elapsed,openAt-.65,openAt);
  const direction=position.clone().sub(board.door).dot(board.outward);
  const front=THREE.MathUtils.smoothstep(direction,-2.15,.35);
  const target=position.clone().lerp(board.door,focus*.40);
  target.y+=1.22;
  camera.position.copy(position).lerp(board.door,focus)
    .addScaledVector(board.outward,THREE.MathUtils.lerp((front*2-1)*3.25,4.20,focus))
    .addScaledVector(board.tangent,side>0?-1.88:1.88);
  camera.position.y+=THREE.MathUtils.lerp(2.66,2.89,focus);
  adjustCamera(camera.position,target);
  camera.lookAt(target);
  camera.updateMatrixWorld();
}
