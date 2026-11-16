import * as THREE from 'three';
import { pushOut } from '../physics.js';
import { ITEMS, itemModel } from './item-models.js';

const {smoothstep,clamp}=THREE.MathUtils;

export function createPlayerItems(player,avatar,progress,notify){
  const items=new Map();
  const {state}=progress;
  let context=null,action=null,flight=null;
  const panel=document.createElement('div');
  panel.className='held-item-panel';
  panel.hidden=true;
  panel.setAttribute('aria-label','손에 든 소품');
  const text=document.createElement('span');
  const useButton=document.createElement('button');
  useButton.type='button';
  useButton.addEventListener('click',use);
  const dropButton=document.createElement('button');
  dropButton.type='button';
  dropButton.textContent='내려놓기 G';
  dropButton.addEventListener('click',drop);
  panel.append(text,useButton,dropButton);
  document.body.append(panel);

  function visibleInventory(){
    text.textContent=held()?.spec.name??(context?.world==='animal'&&state.parcel?'배송 중인 짐':'손이 비어 있어');
    useButton.hidden=dropButton.hidden=!held();
    if(held())useButton.textContent=held().spec.verb+' F';
  }

  function contextItems(){return [...items.values()].filter(item=>item.spec.world===context?.world);}
  function saved(item){return state.items[item.spec.id];}
  function held(){return contextItems().find(item=>saved(item)?.place==='held');}
  function atHome(spec){return {place:'ground',area:spec.area,x:spec.x,y:spec.y,z:spec.z};}

  function reattach(){
    for(const {root} of items.values())root.removeFromParent();
    if(!avatar||!context)return;
    const itemInHand=held();
    avatar.hold(Boolean(itemInHand));
    for(const item of contextItems()){
      const record=saved(item)??atHome(item.spec);
      if(item===itemInHand){
        avatar.hand.add(item.root);
        const scale=avatar.hand.getWorldScale(new THREE.Vector3());
        item.root.scale.set(.94/scale.x,.94/scale.y,.94/scale.z);
        item.root.position.set(0,.015/scale.y,.105/scale.z);
        item.root.rotation.set(.16,0,0);
      }else if(record.place==='ground'&&record.area===context.area){
        context.group.add(item.root);
        item.root.position.set(record.x,record.y,record.z);
        item.root.scale.setScalar(1);
        item.root.rotation.set(0,0,0);
      }
    }
    visibleInventory();
  }

  function enter(next){
    if(!avatar)return;
    cancel();
    context=next;
    for(const spec of ITEMS){
      if(spec.world===context.world&&!items.has(spec.id)){
        items.set(spec.id,{spec,...itemModel(spec)});
      }
    }
    reattach();
  }

  function closest(){
    if(!context||held()||(context.world==='animal'&&state.parcel))return null;
    let nearest=null,best=1.62;
    for(const item of contextItems()){
      if(item.root.parent!==context.group||flight?.item===item)continue;
      const {x,y,z}=item.root.position;
      const gap=Math.hypot(x-player.pos.x,z-player.pos.z);
      if(gap<best&&Math.abs(y-player.pos.y)<1.40){
        nearest=item;
        best=gap;
      }
    }
    return nearest?{label:'E · '+nearest.spec.name+' 집기',distance:best,run:()=>start('pick',nearest,.76)}:null;
  }

  function start(kind,item,duration){
    if(!item||action)return false;
    action={kind,item,duration,elapsed:0,committed:false};
    if(kind==='pick'){
      const dx=item.root.position.x-player.pos.x,dz=item.root.position.z-player.pos.z;
      if(Math.hypot(dx,dz)>.05)player.obj.rotation.y=Math.atan2(dx,dz);
    }
    player.lookAt=null;
    avatar.action(kind==='use'?item.spec.pose:'reach');
    return true;
  }

  function use(){return start('use',held(),held()?.spec.time);}
  function drop(){return start('drop',held(),.68);}

  function groundNear(){
    const yaw=player.obj.rotation.y;
    const point=new THREE.Vector3(),probe=new THREE.Vector3();
    for(const angle of [0,.78,-.78,1.65,-1.65,Math.PI]){
      point.copy(player.pos);
      point.x+=Math.sin(yaw+angle)*.73;
      point.z+=Math.cos(yaw+angle)*.73;
      pushOut(probe.copy(point),.18,player.colliders);
      const deck=context.deck?.();
      const inside=deck ? point.x>deck.x[0]+.20&&point.x<deck.x[1]-.20
        && point.z>deck.z[0]+.20&&point.z<deck.z[1]-.20
        : Math.abs(point.x)<context.width*.5-.34&&Math.abs(point.z)<context.depth*.5-.34;
      if(inside&&point.distanceToSquared(probe)<.008)return point;
    }
    return null;
  }

  function groundRecord(point){
    return {place:'ground',area:context.area,x:point.x,y:point.y+.053,z:point.z};
  }

  function launch(item){
    const safe=groundNear();
    if(!safe){notify('옆에 빈 공간을 찾아 던져.');return;}
    const release=avatar.hand.getWorldPosition(new THREE.Vector3());
    const yaw=player.obj.rotation.y;
    state.items[item.spec.id]=groundRecord(safe);
    progress.save();
    reattach();
    item.root.position.copy(release);
    flight={item,vy:2.84,dx:Math.sin(yaw)*4.85,dz:Math.cos(yaw)*4.85,floor:safe.y+.053};
  }

  function stepFlight(dt){
    if(!flight)return;
    const {item,floor}=flight;
    const p=item.root.position;
    const previousX=p.x,previousZ=p.z;
    flight.vy-=9.8*dt;
    p.x+=flight.dx*dt;
    p.z+=flight.dz*dt;
    p.y+=flight.vy*dt;
    const check=p.clone();
    pushOut(check,.15,player.colliders);
    p.x=clamp(p.x,-context.width/2+.22,context.width/2-.22);
    p.z=clamp(p.z,-context.depth/2+.22,context.depth/2-.22);
    if(Math.hypot(p.x-check.x,p.z-check.z)>.023){
      flight.dx=flight.dz=0;
      p.x=previousX;
      p.z=previousZ;
    }
    if(p.y<=floor){
      p.y=floor;
      pushOut(check.copy(p),.15,player.colliders);
      if(p.distanceToSquared(check)<.008){
        state.items[item.spec.id]={place:'ground',area:context.area,x:p.x,y:p.y,z:p.z};
      }
      progress.save();
      flight=null;
      reattach();
    }
  }

  function resetMotion(item){
    if(item.cover)item.cover.rotation.z=0;
    if(item.splash)item.splash.visible=false;
    if(item.sparks)item.sparks.visible=false;
    if(item.core)item.core.material.emissiveIntensity=.54;
    if(item.serving)item.serving.scale.setScalar(item.spec.id==='ice-cream'?.123:1);
    if(saved(item)?.place==='held')item.root.rotation.set(.16,0,0);
  }

  function update(dt){
    stepFlight(dt);
    if(!action)return;
    const {kind,item,duration}=action;
    action.elapsed+=dt;
    const phase=Math.min(1,action.elapsed/duration);
    if(!action.committed&&phase>=.51&&kind!=='use'){
      action.committed=true;
      const spot=kind==='drop'?groundNear():null;
      if(kind==='pick'||spot){
        state.items[item.spec.id]=kind==='pick'?{place:'held'}:groundRecord(spot);
        progress.save();
        reattach();
      }else notify('바닥이 비어 있는 쪽에서 내려놓아 줘.');
    }
    if(kind==='use'){
      if(item.cover)item.cover.rotation.z=-Math.PI*.86*smoothstep(phase,.12,.48)*(1-smoothstep(phase,.79,1));
      if(item.sparks){
        item.sparks.visible=phase>.31&&phase<.90;
        item.sparks.rotation.y=phase*9.5;
        item.sparks.scale.setScalar(.55+phase*1.5);
      }
      if(item.splash){
        const tip=smoothstep(phase,.18,.50)*(1-smoothstep(phase,.79,1));
        item.splash.visible=tip>.60;
        item.root.rotation.z=-tip*1.31;
      }
      if(item.core)item.core.material.emissiveIntensity=.54+2.0*Math.sin(Math.PI*phase);
      if(item.serving){
        const bite=1-.93*smoothstep(phase,.42,.91);
        item.serving.scale.setScalar(bite*(item.spec.id==='ice-cream'?.123:1));
      }
      if(item.spec.pose==='drink')item.root.rotation.z=-.77*Math.sin(Math.PI*phase);
      if(item.spec.pose==='throw'&&!action.committed&&phase>.56){
        action.committed=true;
        launch(item);
      }
    }
    if(phase===1){
      if(kind==='use'&&['eat','drink'].includes(item.spec.pose)){
        state.items[item.spec.id]={place:'used'};
        progress.save();
        reattach();
      }
      resetMotion(item);
      avatar.action(null);
      action=null;
    }
  }

  function cancel(){
    if(action){
      resetMotion(action.item);
      avatar.action(null);
    }
    flight=action=null;
    panel.hidden=true;
  }

  function findShot(body,clip){
    const yaw=player.obj.rotation.y;
    const position=player.pos;
    let best=null,score=-Infinity;
    for(const [rank,angle] of [.76,-.76,1.33,-1.33,1.88,-1.88,2.73,-2.73].entries()){
      const eye=new THREE.Vector3(position.x+Math.sin(yaw+angle)*2.54,
        position.y+player.cameraHeight+.61,position.z+Math.cos(yaw+angle)*2.54);
      clip(eye,body);
      const distance=eye.distanceTo(body);
      if(distance<1.45)continue;
      const rating=distance-rank*.085;
      if(rating>score){best=eye;score=rating;}
    }
    return best;
  }

  function cameraPose(camera,clip){
    if(!action)return;
    const {item,elapsed,duration}=action;
    const body=player.pos.clone().add(new THREE.Vector3(0,player.cameraHeight*.77,0));
    if(action.shot===undefined)action.shot=findShot(body,clip);
    if(!action.shot)return;
    const blend=.95*smoothstep(elapsed,0,.25)*(1-smoothstep(elapsed,duration-.26,duration));
    const focus=item.root.getWorldPosition(new THREE.Vector3()).lerp(body,.63);
    const aim=camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(camera.position.distanceTo(body)).add(camera.position);
    const eye=camera.position.clone().lerp(action.shot,blend);
    clip(eye,body);
    if(blend>.45&&eye.distanceToSquared(body)<1.32)eye.copy(action.shot);
    camera.position.copy(eye);
    camera.lookAt(aim.lerp(focus,blend));
  }

  return {
    closest,enter,reattach,update,cancel,cameraPose,use,drop,
    get busy(){return Boolean(action);},get occupied(){return Boolean(held());},
    toggleInventory(){if(avatar){visibleInventory();panel.hidden=!panel.hidden;}},
  };
}
