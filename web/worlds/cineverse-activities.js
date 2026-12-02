import * as THREE from 'three';
import { featureOn } from '../developer-features.js';
import { hasGear } from './world-economy.js';
import { placeNearby,clearPoint } from './adventure-spatial.js';

// Three actual in-world 3D interactions, rather than a static question panel.
// Wizards: mouse-target practice. Mario: move to collect physical 3D coins.
// Frozen: rotate ice crystals to match the spatial orientation of a reference.
const LABELS={wizard:'마법 표적 연습',frozen:'얼음 조각 공방'};
const TOTAL={wizard:6,frozen:4};
const LIMIT={wizard:30,frozen:42};
let sequence=0;
const clamp=THREE.MathUtils.clamp;
const degrees=(x)=>Math.round(x*180/Math.PI);
const shortAngle=x=>Math.atan2(Math.sin(x),Math.cos(x));

function button(text,handler){
  const b=document.createElement('button');b.type='button';b.textContent=text;
  b.addEventListener('click',handler);return b;
}
function dispose(root){
  root?.traverse(obj=>{
    if(obj.isMesh){obj.geometry?.dispose?.();
      for(const mat of (Array.isArray(obj.material)?obj.material:[obj.material]))mat?.dispose?.();}
  });
  root?.removeFromParent();
}
export function createCineverseActivities({scene,camera,renderer,player,portalTravel}){
  const styles=document.createElement('style');styles.textContent=`
    #cine-mini-launch{white-space:nowrap}
    #cine-mini-panel[hidden],#cine-mini-launch[hidden]{display:none!important}
    #cine-mini-launch{position:fixed;right:14px;bottom:22px;z-index:40;
      border:1px solid #ecd2a0;border-radius:12px;background:#25374bec;
      color:#fff0d3;padding:10px 14px;font:700 12px system-ui;
      box-shadow:0 7px 22px #060e1980;cursor:pointer}
    body.mw-menu-open #cine-mini-launch,body.cine-activity-playing #cine-mini-launch,
    body.movie-photo-active #cine-mini-launch,#world-tools-overlay:not([hidden])~#cine-mini-launch{visibility:hidden!important;pointer-events:none!important}
    #cine-mini-panel{position:fixed;z-index:109;left:50%;bottom:clamp(20px,7vh,82px);
      transform:translateX(-50%);width:min(560px,calc(100vw - 24px));box-sizing:border-box;
      background:#142438ed;border:1px solid #ebd8af;border-radius:17px;padding:13px 16px;
      color:#fff1df;font:600 13px/1.5 system-ui,'Malgun Gothic',sans-serif;
      box-shadow:0 12px 42px #08111caf;backdrop-filter:blur(5px);text-align:center}
    #cine-mini-panel .cm-head{display:flex;justify-content:space-between;gap:8px;align-items:center}
    #cine-mini-panel button{border:1px solid #f1d4a8;background:#3b506a;color:white;
      padding:8px 15px;border-radius:9px;min-height:37px;cursor:pointer;font:650 13px system-ui}
    #cine-mini-panel button:hover,#cine-mini-panel button:focus-visible{background:#637993;outline:2px solid #f9d998}
    #cine-mini-panel .cm-actions{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:9px}
    #cine-mini-panel progress{width:100%;accent-color:#d1a36c;height:8px;margin-top:7px}
    #cine-mini-panel strong{font-size:16px}
    #cine-mini-panel #cine-mini-message{color:#e8ddcb;min-height:22px;margin:6px 0 0}
    body.cine-activity-playing #world-tools-dock,body.cine-activity-playing #movie-progress-hud,
    body.cine-activity-playing .movie-pet-hud{visibility:hidden!important}
    @media(max-width:640px){#cine-mini-panel{bottom:12px;font-size:12px}}
  `;document.head.append(styles);
  const launch=button('🎮 세계 체험',()=>start());launch.id='cine-mini-launch';launch.hidden=true;
  document.body.append(launch);
  const panel=document.createElement('section');panel.id='cine-mini-panel';panel.hidden=true;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label','영화 세계 3D 미니게임');
  panel.innerHTML=`<div class="cm-head"><strong id="cine-mini-title"></strong><button type="button" id="cine-mini-stop">닫기 Esc</button></div>
    <p id="cine-mini-message" role="status"></p><progress id="cine-mini-progress" max="100" value="100"></progress>
    <div class="cm-actions" id="cine-mini-actions"></div>`;
  document.body.append(panel);
  const title=panel.querySelector('#cine-mini-title'),message=panel.querySelector('#cine-mini-message');
  const progress=panel.querySelector('progress'), actions=panel.querySelector('#cine-mini-actions');
  panel.querySelector('#cine-mini-stop').addEventListener('click',()=>stop('체험을 종료했어.'));
  // Cooperative hidden cache: the pet first brings a clue home;
  // the player then opens the physical 3D treasure chest with K.
  const chestHint=document.createElement('button');chestHint.type='button';
  chestHint.id='cine-chest-hint';chestHint.hidden=true;
  chestHint.textContent='🗝️ K · 보물상자 열기';
  chestHint.style.cssText='position:fixed;z-index:92;bottom:148px;left:50%;transform:translateX(-50%);background:#17334be8;color:#ffe9b2;border:1px solid #d4b779;border-radius:12px;padding:9px 17px;font:700 13px system-ui;cursor:pointer';
  document.body.append(chestHint);
  let chest=null;
  let chestDiscovery=null;
  function clearChest(){
    if(!chest)return;
    dispose(chest.root);chest=null;chestDiscovery=null;chestHint.hidden=true;
  }
  function makeSecretChest(world,area){
    clearChest();
    const group=new THREE.Group();group.name=`CINEVERSE pet cooperative secret cache ${world}/${area}`;
    // The recovered clue points back to the *actual* site rather than
    // spawning a chest at the player's feet after the pet returns.
    const clue=chestDiscovery??{};
    const dirX=player.pos.x-(clue.x??player.pos.x),dirZ=player.pos.z-(clue.z??player.pos.z);
    const dist=Math.hypot(dirX,dirZ)||1;
    const offset=1.05;
    const hintX=(clue.x??player.pos.x)+dirX/dist*offset;
    const hintZ=(clue.z??player.pos.z)+dirZ/dist*offset;
    const spot=clearPoint(hintX,hintZ,player.colliders||[],.65)
      ? {x:hintX,z:hintZ}
      : placeNearby({x:clue.x??player.pos.x,z:clue.z??player.pos.z},
          {x:dirX,z:dirZ},portalTravel.petContext.bounds,player.colliders||[],1.6);
    const x=spot.x,z=spot.z;
    const floor=portalTravel.petContext.floorY||0;
    group.position.set(x,floor,z);
    const timber=new THREE.MeshStandardMaterial({color:'#76492b',roughness:.8,metalness:0});
    const brass=new THREE.MeshStandardMaterial({color:'#e0b75b',roughness:.3,metalness:.67});
    const base=new THREE.Mesh(new THREE.BoxGeometry(.9,.50,.60),timber);
    base.position.y=.29;base.castShadow=true;group.add(base);
    const front=new THREE.Mesh(new THREE.BoxGeometry(.93,.13,.63),brass);
    front.position.y=.24;group.add(front);
    const lid=new THREE.Group();lid.position.set(0,.52,.27);
    const lidMesh=new THREE.Mesh(new THREE.BoxGeometry(.98,.19,.67),timber);
    lidMesh.position.z=-.24;lidMesh.castShadow=true;lid.add(lidMesh);
    const strap=new THREE.Mesh(new THREE.BoxGeometry(.15,.22,.71),brass);strap.position.z=-.24;lid.add(strap);
    group.add(lid);
    const lock=new THREE.Mesh(new THREE.BoxGeometry(.15,.22,.07),brass);
    lock.position.set(0,.37,-.33);group.add(lock);
    const sparkle=new THREE.Mesh(new THREE.OctahedronGeometry(.15,0),
      new THREE.MeshBasicMaterial({color:world==='frozen'?'#a0edff':world==='mario'?'#ffca55':'#e5bfff'}));
    sparkle.position.y=1.03;group.add(sparkle);
    scene.add(group);
    chest={root:group,lid,sparkle,world,area,open:false,openedAt:0};
  }
  function openChest(){
    if(!chest||chest.open)return false;
    if(Math.hypot(player.pos.x-chest.root.position.x,player.pos.z-chest.root.position.z)>3.5)return false;
    chest.open=true;chest.openedAt=0;chestHint.hidden=true;
    globalThis.dispatchEvent?.(new CustomEvent('cineverse-secret-chest-opened',{
      detail:{world:chest.world,area:chest.area},
    }));
    return true;
  }
  chestHint.addEventListener('click',openChest);
  globalThis.addEventListener?.('movie-worlds-pet-discovery',event=>{
    const d=event.detail||{};const ctx=portalTravel.petContext;
    if(!portalTravel.inWorld||d.world!==ctx.world||d.area!==ctx.area||ctx.hidden)return;
    if(!TOTAL[d.world])return;
    try{
      const state=JSON.parse(globalThis.localStorage?.getItem('movie-worlds-progress-v1')||'{}');
      if(state.secretCaches?.includes(`${d.world}:${d.area}`))return;
    }catch{/* The chest is still available for this session. */}
    chestDiscovery=d;makeSecretChest(d.world,d.area);
  });
  const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();
  const dir=new THREE.Vector3();
  let game=null;
  let lastWorld='lobby';
  const allRoots=[];
  function item(geo,mat,parent,pos){
    const mesh=new THREE.Mesh(geo,mat);mesh.position.set(...pos);
    mesh.castShadow=false;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function equipment(id){
    try{return hasGear(JSON.parse(globalThis.localStorage?.getItem('movie-worlds-progress-v1')||'{}'),id);}catch{return false;}
  }
  function anchorArena(root, height=1.9, distance=5.3){
    const ctx=portalTravel.petContext;
    const yaw=player.obj.rotation.y;
    const center=placeNearby(player.pos,{x:-Math.sin(yaw),z:-Math.cos(yaw)},ctx.bounds,
      player.colliders?.filter(c=>(c.height??3) > (ctx.floorY??0)+.3) ?? [],distance);
    root.position.set(center.x,(ctx.floorY??0)+height,center.z);
    root.rotation.y=yaw;
    root.userData.anchor={...center,world:ctx.world,area:ctx.area};
    return center;
  }
  function floatingScene(){
    const root=new THREE.Group();root.name='CINEVERSE in-world game apparatus';scene.add(root);allRoots.push(root);
    return root;
  }
  function notice(s){message.textContent=s;}
  function resetActions(){actions.replaceChildren();}
  function stop(why=''){
    if(!game)return;
    for(const root of allRoots.splice(0))dispose(root);
    if(why)notice(why);
    game=null;panel.hidden=true;
    document.body.classList.remove('cine-activity-playing');
    globalThis.dispatchEvent?.(new Event('blur'));
  }
  function finish(){
    if(!game)return;
    const {world,hits,max,session}=game;
    const score=Math.round(100*hits/max);
    if(hits>0){
      globalThis.dispatchEvent?.(new CustomEvent('cineverse-minigame-finished',{
        detail:{world,score,session},
      }));
    }
    const summary=hits>0?`${hits}/${max} 성공 · ${score}점! 코인과 XP를 획득했어.`:'이번엔 성공하지 못했어. 다시 연습해 보자.';
    stop();
    const toast=document.createElement('div');toast.textContent=summary;
    toast.style.cssText='position:fixed;top:110px;left:50%;transform:translateX(-50%);z-index:110;max-width:90vw;padding:12px 16px;border-radius:13px;color:#fff0c7;background:#192e46f0;border:1px solid #e6cfac;font:700 14px system-ui;pointer-events:none';
    document.body.append(toast);setTimeout(()=>toast.remove(),3200);
  }
  function beginWizard(){
    const root=floatingScene();game.root=root;
    anchorArena(root,2.7,6);
    const shapes=[];
    for(let i=0;i<6;i++){
      const c=i%3,r=Math.floor(i/3);
      const mat=new THREE.MeshPhysicalMaterial({color:['#80bdfb','#f9cc76','#bda5fc'][c],roughness:.18,metalness:.3,
        emissive:['#163957','#553617','#30204c'][c],emissiveIntensity:.42,clearcoat:1});
      const m=item(new THREE.IcosahedronGeometry(.37,1),mat,root,[(c-1)*1.45,(r-.5)*1.35,0]);
      m.userData.gameTarget=true;m.userData.originX=m.position.x;m.userData.originY=m.position.y;
      shapes.push(m);
    }
    game.targets=shapes;game.anchored=true;
    notice('수정 표적은 실제 마법 연습장 공간에 고정되어 있어. 카메라를 돌려 조준하고 마우스로 맞혀 봐.');
  }
  function beginMario(){
    const root=floatingScene();game.root=root;
    const pos=player.pos;const baseY=(portalTravel.petContext.floorY??pos.y)+.78;
    const context=portalTravel.petContext;
    const roadRay=new THREE.Raycaster();
    const roadDown=new THREE.Vector3(0,-1,0);
    const coins=[];
    for(let i=0;i<8;i++){
      const a=i*Math.PI*2/8+.28;
      const radius=context.area==='rainbow'?1.2+i*.45:2.3+(i%3)*.72;
      let x=clamp(pos.x+Math.sin(a)*radius,-(context.bounds?.[0]||35)/2+1,(context.bounds?.[0]||35)/2-1);
      let z=clamp(pos.z+Math.cos(a)*radius,-(context.bounds?.[1]||35)/2+1,(context.bounds?.[1]||35)/2-1);
      if(context.area==='rainbow'){
        // Coin checkpoints must be on the physical track, not in empty sky.
        const ray=new THREE.Raycaster();ray.far=25;
        let found=false;
        for(let t=0;t<6;t++){
          const fraction=t/5;
          const cx=pos.x+(x-pos.x)*(1-fraction),cz=pos.z+(z-pos.z)*(1-fraction);
          ray.set(new THREE.Vector3(cx,pos.y+12,cz),new THREE.Vector3(0,-1,0));
          context.rainbowSurface?.updateWorldMatrix(true,false);
          if(context.rainbowSurface&&ray.intersectObject(context.rainbowSurface,false)
              .some(hit=>Math.abs(hit.point.y-pos.y)<3.5)){
            x=cx;z=cz;found=true;break;
          }
        }
        if(!found){x=pos.x;z=pos.z;}
      }else if(!clearPoint(x,z,player.colliders||[],.6)){
        const spot=placeNearby(pos,{x:Math.sin(a),z:Math.cos(a)},context.bounds,player.colliders||[],2.1);
        x=spot.x;z=spot.z;
      }
      let floorForCoin=baseY;
      if(context.world==='mario'&&context.area==='rainbow'&&context.rainbowSurface){
        context.rainbowSurface.updateWorldMatrix(true,false);
        roadRay.set(new THREE.Vector3(x,Math.max(pos.y,0)+12,z),roadDown);
        roadRay.far=36;
        const nearby=roadRay.intersectObject(context.rainbowSurface,false)
          .find(hit=>Math.abs(hit.point.y-pos.y)<5);
        if(nearby)floorForCoin=nearby.point.y+.77;
      }
      const mesh=item(new THREE.TorusGeometry(.36,.105,10,24),
        new THREE.MeshPhysicalMaterial({color:'#ffcf4b',metalness:.8,roughness:.18,emissive:'#624100',emissiveIntensity:.36}),root,[x,floorForCoin,z]);
      mesh.userData.baseY=floorForCoin;
      coins.push(mesh);
    }
    game.coins=coins;game.moving=true;game.coinMagnet=equipment('coinMagnet');
    notice('WASD로 이동하면서 실제 3D 코인 8개를 모아 봐! 자석 장비가 있으면 가까운 코인이 빨려와.');
  }
  function beginFrozen(){
    const root=floatingScene();game.root=root;game.anchored=true;
    anchorArena(root,2.15,5.4);
    const ref=item(new THREE.OctahedronGeometry(.78,1),new THREE.MeshPhysicalMaterial({
      color:'#c1f3ff',roughness:.11,transmission:.23,thickness:.45,ior:1.31,
      clearcoat:1,metalness:0,emissive:'#135478',emissiveIntensity:.2}),root,[-1.25,0,0]);
    const mine=item(new THREE.OctahedronGeometry(.78,1),new THREE.MeshPhysicalMaterial({
      color:'#a4daff',roughness:.12,transmission:.23,thickness:.55,ior:1.31,
      clearcoat:.95,metalness:0,emissive:'#08263b',emissiveIntensity:.2}),root,[1.25,0,0]);
    // Visible asymmetric marker distinguishes rotational orientation of a symmetric crystal.
    for(const crystal of [ref,mine]){
      item(new THREE.TetrahedronGeometry(.24),new THREE.MeshStandardMaterial({color:'#fff0ba',emissive:'#8c6930'}),crystal,[.72,.26,.05]);
    }
    game.reference=ref;game.mine=mine;game.round=0;game.angle=0;
    game.angles=[.78,-1.37,2.18,-2.42];game.reference.rotation.z=game.angles[0];
    const rot=(dx)=>{if(!game||game.world!=='frozen')return;game.angle=shortAngle(game.angle+dx);game.mine.rotation.z=game.angle;};
    const check=()=>{
      if(!game||game.world!=='frozen')return;
      const delta=Math.abs(shortAngle(game.angle-game.reference.rotation.z));
      if(delta<.19){game.hits++;notice(`결정 정렬 성공! ${game.hits}/${game.max}`);}
      else notice(`각도가 ${degrees(delta)}° 달라. 더 돌려서 다시 맞혀 봐.`);
      if(delta<.19){game.round++;game.angle=0;game.mine.rotation.z=0;
        if(game.round>=4)finish();else game.reference.rotation.z=game.angles[game.round];}
    };
    game.rotate=rot;game.check=check;
    actions.append(button('↶ 왼쪽 회전',()=>rot(-.13)),button('↷ 오른쪽 회전',()=>rot(.13)),button('❄️ 결정 고정',check));
    notice('왼쪽 수정과 오른쪽 수정의 표시가 같은 방향이 되도록 회전하고 고정해 봐! ← → 키 가능');
  }
  function start(){
    if(game || !featureOn('optionalChallenges'))return;
    const ctx=portalTravel.petContext;
    if(!portalTravel.inWorld||ctx.hidden||portalTravel.controlsLocked)return;
    const world=ctx.world;
    if(!TOTAL[world])return;
    const overlay=document.getElementById('world-tools-overlay');
    if(overlay&&!overlay.hidden)return;
    game={world,area:ctx.area,max:TOTAL[world],hits:0,remaining:LIMIT[world],
      session:`cine-${++sequence}-${Date.now().toString(36)}`,moving:false,floating:false};
    title.textContent=`🎮 ${LABELS[world]} · 0/${game.max}`;
    progress.max=100;progress.value=100;resetActions();panel.hidden=false;
    document.body.classList.add('cine-activity-playing');
    if(world==='wizard')beginWizard();
    else if(world==='mario')beginMario();
    else beginFrozen();
    globalThis.dispatchEvent?.(new Event('blur'));
  }
  function handleKey(event){
    if(!game && event.code==='KeyK' && openChest()){event.preventDefault();return true;}
    if(!game)return false;
    if(event.code==='Escape'){event.preventDefault();stop();return true;}
    if(game.world==='frozen'){
      if(event.code==='ArrowLeft'){event.preventDefault();game.rotate(-.13);return true;}
      if(event.code==='ArrowRight'){event.preventDefault();game.rotate(.13);return true;}
      if(event.code==='Enter'||event.code==='Space'){event.preventDefault();game.check();return true;}
    }
    // Mario keeps its normal walking controls.
    return game.world!=='mario';
  }
  function onPointer(event){
    if(!game||game.world!=='wizard'||event.button!==0)return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(game.targets,false).find(h=>h.object.visible);
    if(!hit)return;
    event.preventDefault();event.stopImmediatePropagation();
    hit.object.visible=false;
    game.hits++;
    notice(`수정 명중! ${game.hits}/${game.max}`);
    if(game.hits===game.max)finish();
  }
  renderer.domElement.addEventListener('pointerdown',onPointer,true);
  let refresh=0;
  function update(dt,context){
    if(chest){
      if(context?.world!==chest.world||context?.area!==chest.area||!portalTravel.inWorld){
        clearChest();
      }else{
        const near=Math.hypot(player.pos.x-chest.root.position.x,player.pos.z-chest.root.position.z)<3.5;
        chestHint.hidden=chest.open||!!game||context.hidden||document.body.classList.contains('mw-menu-open');
        if(!chestHint.hidden)chestHint.textContent=near?'🗝️ K · 보물상자 열기':
          `🐾 보물상자까지 ${Math.ceil(Math.hypot(player.pos.x-chest.root.position.x,player.pos.z-chest.root.position.z))}m · 따라가 봐`;
        chest.sparkle.rotation.y+=dt*1.9;
        chest.sparkle.position.y=1.03+.10*Math.sin(performance.now()/440);
        if(chest.open){
          chest.openedAt+=dt;
          chest.lid.rotation.x=-Math.min(Math.PI*.57,chest.openedAt*2.2);
          if(chest.openedAt>4)clearChest();
        }
      }
    }
    refresh+=dt;
    if(refresh>.4){
      refresh=0;
      launch.hidden=!featureOn('optionalChallenges')||!portalTravel.inWorld||context?.hidden||!!game||!TOTAL[context?.world];
      if(!launch.hidden)launch.textContent=`🎮 ${LABELS[context.world]||'세계 체험'}`;
    }
    if(!game)return;
    if(!portalTravel.inWorld||context.world!==game.world||context.area!==game.area||context.hidden){stop();return;}
    const g=game;
    g.remaining=Math.max(0,g.remaining-dt);
    progress.value=100*g.remaining/LIMIT[g.world];
    title.textContent=`🎮 ${LABELS[g.world]} · ${g.hits}/${g.max} · ${Math.ceil(g.remaining)}초`;
    if(g.anchored){
      if(g.world==='wizard')for(let i=0;i<g.targets.length;i++){
        const m=g.targets[i];m.position.x=m.userData.originX+Math.sin((LIMIT.wizard-g.remaining)*1.2+i)*.18;
        m.position.y=m.userData.originY+Math.cos((LIMIT.wizard-g.remaining)*1.6+i)*.15;
        m.rotation.y+=dt*1.6;
      }
      if(g.world==='frozen'){
        g.reference.rotation.y+=dt*.24;g.mine.rotation.y+=dt*.24;
      }
    }else if(g.world==='mario'){
      const magnet=g.coinMagnet;
      for(const coin of g.coins){
        if(!coin.visible)continue;
        coin.rotation.y+=dt*2.2;
        coin.position.y=coin.userData.baseY+.13*Math.sin(g.remaining*3+coin.position.x);
        const distance=Math.hypot(coin.position.x-player.pos.x,coin.position.z-player.pos.z);
        if(distance<(magnet?2.7:.85) && Math.abs(coin.position.y-player.pos.y)<2.4){
          coin.visible=false;g.hits++;notice(`3D 코인 수집 ${g.hits}/${g.max} · ${magnet?'자석 효과 발동!':'계속 움직여 봐!'}`);
          if(g.hits===g.max){finish();return;}
        }
      }
    }
    if(g.remaining<=0)finish();
  }
  return {update,handleKey,start,stop,get openNow(){return Boolean(game);},get locksMovement(){return !!game && game.world!=='mario';}};
}
