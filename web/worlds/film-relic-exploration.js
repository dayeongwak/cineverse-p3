import * as THREE from 'three';
import { hasGear } from './world-economy.js';
import { placeNearby } from './adventure-spatial.js';

const LABELS={wizard:'고대 마법 룬',mario:'왕국의 숨은 코인 코어',frozen:'얼음 속의 기억 결정'};
const COLORS={wizard:'#ddbd84',mario:'#ffda67',frozen:'#b0efff'};
function readState(){try{return JSON.parse(globalThis.localStorage?.getItem('movie-worlds-progress-v1')||'{}');}catch{return {};}}
function sceneMaterial(world){return new THREE.MeshPhysicalMaterial({color:COLORS[world],metalness:world==='frozen'?0:.48,
  roughness:world==='frozen'?.18:.33,clearcoat:.78,clearcoatRoughness:.1,
  transmission:world==='frozen'?.23:0,ior:world==='frozen'?1.31:1.45,
  thickness:.42,emissive:COLORS[world],emissiveIntensity:.09});}
export function createFilmRelicExploration({scene,player,portalTravel}){
  const label=document.createElement('button');label.type='button';label.id='cine-relic-guide';label.hidden=true;
  label.setAttribute('aria-label','숨겨진 3D 영화 유물 탐색');
  label.style.cssText='position:fixed;left:50%;top:clamp(78px,11vh,130px);transform:translateX(-50%);z-index:84;border-radius:12px;padding:9px 13px;border:1px solid #e4d0b1;color:#fff0d4;background:#17283eea;box-shadow:0 9px 25px #0007;cursor:pointer;font:700 12px system-ui;max-width:calc(100vw - 20px)';
  document.body.append(label);
  let scope='',root=null,artifact=null,ring=null,glow=null,scanEnd=0,elapsed=0,completed=false,hintUntil=0;
  let owned=readState();
  globalThis.addEventListener?.('movie-worlds-progress-changed',()=>{owned=readState();});
  const clear=()=>{
    if(root){root.traverse(o=>{if(o.isMesh){o.geometry?.dispose?.();
      const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m?.dispose?.());}});
      root.removeFromParent();root=null;}
    artifact=null;ring=null;glow=null;label.hidden=true;
  };
  function build(context){
    clear();
    const world=context.world,area=context.area;
    if(!LABELS[world]||area==='rainbow')return;
    completed=(owned.filmRelics||[]).includes(`${world}:${area}`);
    if(completed)return;
    const length=(String(area).length*7)%10,angle=(length/10)*Math.PI*2;
    const position=placeNearby({x:0,z:0},{x:Math.sin(angle),z:Math.cos(angle)},context.bounds,
      player.colliders||[],5.5);
    root=new THREE.Group();root.name=`Hidden film relic / ${world}/${area}`;
    root.position.set(position.x,(context.floorY??0)+.14,position.z);
    const stone=new THREE.MeshStandardMaterial({color:world==='wizard'?'#695c52':world==='mario'?'#ae8070':'#a5dce9',roughness:.82});
    const metal=new THREE.MeshStandardMaterial({color:'#bda676',metalness:.75,roughness:.32});
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.50,.64,.24,12),stone);
    base.position.y=-.03;base.receiveShadow=true;root.add(base);
    const gild=new THREE.Mesh(new THREE.TorusGeometry(.48,.045,8,24),metal);
    gild.rotation.x=Math.PI/2;gild.position.y=.10;root.add(gild);
    artifact=new THREE.Group();artifact.position.y=.72;root.add(artifact);
    const mat=sceneMaterial(world);
    let shape;
    if(world==='wizard') shape=new THREE.DodecahedronGeometry(.38,1);
    else if(world==='mario') shape=new THREE.BoxGeometry(.61,.61,.61,2,2,2);
    else shape=new THREE.IcosahedronGeometry(.42,1);
    const crystal=new THREE.Mesh(shape,mat);crystal.castShadow=true;artifact.add(crystal);
    if(world==='mario'){
      for(const face of [-1,1]){
        const star=new THREE.Mesh(new THREE.OctahedronGeometry(.17,0),metal);
        star.position.z=face*.37;artifact.add(star);
      }
    }
    ring=new THREE.Mesh(new THREE.TorusGeometry(.52,.035,7,42),new THREE.MeshBasicMaterial({
      color:COLORS[world],transparent:true,opacity:.55,depthWrite:false}));ring.rotation.x=.2;artifact.add(ring);
    glow=new THREE.PointLight(COLORS[world],0,3.4,2);glow.position.y=1;root.add(glow);
    root.visible=false;scene.add(root);
  }
  function interact(){
    hintUntil=elapsed+3.5;
    if(!root||completed||!portalTravel.inWorld||portalTravel.petContext.hidden)return false;
    if(!hasGear(owned,'treasureLens')){label.textContent='🔒 상점에서 비밀 탐색 렌즈를 구매·장착해';return false;}
    const dist=Math.hypot(player.pos.x-root.position.x,player.pos.z-root.position.z);
    if(scanEnd<=elapsed){scanEnd=elapsed+18;label.textContent='🔎 렌즈 활성화 · 빛나는 유물을 찾아가';return true;}
    if(dist>2.35){label.textContent=`🔎 숨은 유물까지 약 ${Math.ceil(dist)}m`;return true;}
    completed=true;root.visible=false;label.hidden=true;
    const ctx=portalTravel.petContext;
    globalThis.dispatchEvent?.(new CustomEvent('cineverse-film-relic-discovered',{detail:{world:ctx.world,area:ctx.area}}));
    return true;
  }
  label.addEventListener('click',interact);
  function handleKey(event){
    if(event.code!=='KeyY'||event.repeat)return false;
    const tag=event.target?.tagName;
    if(['INPUT','TEXTAREA','SELECT'].includes(tag)||event.target?.isContentEditable)return false;
    if(!portalTravel.inWorld||portalTravel.controlsLocked||
      document.body.classList.contains('mw-menu-open')||
      document.body.classList.contains('cine-activity-playing')||
      document.body.classList.contains('movie-photo-active')||
      document.querySelector('#world-tools-overlay:not([hidden])')||
      document.querySelector('#world-map-overlay:not([hidden])'))return false;
    event.preventDefault();interact();return true;
  }
  function update(dt,ctx){
    elapsed+=dt;
    const area=ctx?.world&&ctx?.area?`${ctx.world}/${ctx.area}`:'lobby';
    if(scope!==area){scope=area;scanEnd=0;hintUntil=elapsed+3.0;build(ctx||{});}
    if(!root||completed||ctx.hidden){if(root)root.visible=false;label.hidden=true;return;}
    const hasLens=hasGear(owned,'treasureLens');
    const distance=Math.hypot(player.pos.x-root.position.x,player.pos.z-root.position.z);
    const active=hasLens&&scanEnd>elapsed;
    root.visible=active;
    if(active){
      artifact.rotation.y+=dt*.85;artifact.rotation.z=Math.sin(elapsed*.55)*.09;
      artifact.position.y=.72+Math.sin(elapsed*2)*.10;
      ring.rotation.z+=dt*.42;
      glow.intensity=1.0+.35*Math.sin(elapsed*3);
    }
    label.hidden=elapsed>hintUntil||ctx.world==='lobby'||distance>12||document.body.classList.contains('mw-menu-open')||
      document.body.classList.contains('cine-activity-playing')||!!document.querySelector('#world-tools-overlay:not([hidden])');
    if(!label.hidden){label.textContent=!hasLens?'🔒 숨은 유물 · 비밀 탐색 렌즈 필요':
      !active?'🔎 Y · 렌즈로 숨은 유물 찾기':distance<2.35?'✨ Y · 유물 조사하기':
      `🔎 Y · 유물까지 ${Math.ceil(distance)}m`;}
  }
  return {update,handleKey,dispose(){clear();label.remove();}};
}
