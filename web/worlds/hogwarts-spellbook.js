import * as THREE from 'three';
import { HOGWARTS_SPELLS, validWizardSpells, learnWizardSpell, teacherSpells } from './hogwarts-spellbook-data.js';

const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const lightMaterial = (color, opacity = .9) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, depthWrite: false, toneMapped: false,
  blending: THREE.AdditiveBlending,
});

function createUI() {
  const style = document.createElement('style');
  style.id = 'hogwarts-spellbook-style';
  style.textContent = `
    #hw-spell-hud{position:fixed;z-index:22;bottom:14px;right:14px;min-width:178px;max-width:250px;
      color:#fff1d7;background:#151d2ee8;border:1px solid #d9be82a6;border-radius:13px;
      padding:8px 12px;box-shadow:0 8px 22px #0006;font:600 12px/1.45 system-ui,'Malgun Gothic',sans-serif;
      pointer-events:auto}#hw-spell-hud[hidden]{display:none!important}
    #hw-spell-hud strong{color:#ffe5a8}
    #hw-spell-hud:focus-within{border-color:#ffe5a8;outline:2px solid #ffe5a8;outline-offset:2px}
    #hw-spell-hud button{display:block;margin:5px 0 0;background:#564770;color:#fff0d2;border:1px solid #d1bb8d;border-radius:8px;padding:4px 9px;font:700 11px system-ui;cursor:pointer}
    #hw-spellbook-backdrop{position:fixed;inset:0;z-index:79;background:#0b1122a8;backdrop-filter:blur(3px)}
    #hw-spellbook-backdrop[hidden]{display:none!important}
    #hw-spellbook{position:fixed;z-index:80;right:16px;bottom:16px;width:min(350px,calc(100vw - 32px));
      max-height:min(70vh,560px);overflow:auto;padding:16px;box-sizing:border-box;
      border-radius:17px;background:linear-gradient(155deg,#29324df8,#151a2afa);color:#fff2dd;
      box-shadow:0 22px 65px #0009;border:1px solid #d6b67f8c;
      font:500 13px/1.55 system-ui,'Malgun Gothic',sans-serif}
    #hw-spellbook[hidden]{display:none!important}
    #hw-spellbook h2{margin:0 0 3px;font-size:19px;color:#ffe5ac}
    #hw-spellbook p{margin:0 0 11px;font-size:12px;color:#e7deca}
    #hw-spellbook .hw-spell-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
    #hw-spellbook .hw-spell-close{background:#394358;color:white;padding:5px 10px;border:1px solid #ffffff65;border-radius:8px}
    #hw-spellbook button{cursor:pointer}
    #hw-spellbook .hw-spell-entry{display:flex;justify-content:space-between;gap:10px;align-items:center;width:100%;
      padding:9px 10px;margin:6px 0;border:1px solid #7b8da0a0;border-radius:10px;
      background:#34425b;color:#fff1da;text-align:left}
    #hw-spellbook .hw-spell-entry[disabled]{opacity:.62;cursor:default;background:#252e3e}
    #hw-spellbook .hw-spell-entry.selected{background:#5e5277;border-color:#ffe4b1}
    #hw-spellbook button:focus-visible{outline:2px solid #ffe8bd;outline-offset:2px}
    #hw-spellbook .hw-spell-entry{min-height:50px}
    #hw-spellbook .hw-spell-entry small{font-size:10px;opacity:.8;display:block}
    #hw-spellbook .hw-spell-help{margin:12px 0 0;color:#f7dda5;font-size:11px}
    body.guided-story-active #hw-spell-hud,body.frozen-story-open #hw-spell-hud{visibility:hidden!important}
    body.hw-spellbook-open :is(#hw-spell-hud,#hud,#movie-clock,#movie-progress-hud,.movie-pet-hud,
      .held-item-panel,.story-objective,.mission-panel,.mission-notice,.world-map-compact,
      .world-places,.cinema-wardrobe-button,#world-tools-dock){visibility:hidden!important}
    body:has(.world-dialogue:not([hidden])) #hw-spell-hud,
    body:has(.world-map-backdrop:not([hidden])) #hw-spell-hud,
    body:has(.wardrobe-backdrop:not([hidden])) #hw-spell-hud{visibility:hidden!important}
    @media(max-width:640px){#hw-spell-hud{font-size:11px;padding:6px 9px;min-width:0;max-width:190px}
      #hw-spellbook{left:10px;right:10px;bottom:max(10px,env(safe-area-inset-bottom));
        width:auto;max-height:min(82dvh,560px);padding:13px}}
    @media(prefers-reduced-motion:reduce){#hw-spellbook-backdrop{backdrop-filter:none}}
  `;
  document.head.append(style);
  const hud = document.createElement('aside');
  hud.id = 'hw-spell-hud';hud.hidden = true;
  hud.setAttribute('aria-live','polite');document.body.append(hud);
  const backdrop = document.createElement('div');
  backdrop.id='hw-spellbook-backdrop';backdrop.hidden=true;
  backdrop.setAttribute('aria-hidden','true');document.body.append(backdrop);
  const book = document.createElement('section');
  book.id = 'hw-spellbook';book.hidden = true;
  book.setAttribute('role','dialog');book.setAttribute('aria-modal','true');
  book.setAttribute('aria-label','호그와트 주문 목록');
  document.body.append(book);
  return { hud, book, backdrop };
}

/** One persistent controller across all Hogwarts rooms. Effects are mounted
 * only in the current room; no extra distant rooms, light rigs or colliders. */
export function createHogwartsSpellbook({ player, avatar, progress, context, notify }) {
  const ui = createUI();
  const state = progress.state;
  state.wizardSpells = validWizardSpells(state.wizardSpells);
  // Players who already finished the previous three-spell charms lesson
  // should not have to replay the entire Hogwarts storyline to keep them.
  if ((state.guidedStory?.wizard ?? 0) >= 6) {
    const before = state.wizardSpells.length;
    for (const spell of ['lumos','leviosa','protego'])
      state.wizardSpells = learnWizardSpell(state.wizardSpells,spell);
    if (state.wizardSpells.length !== before) progress.save();
  }
  let selected = state.wizardSpells[0] ?? null;
  let focusBeforeBook = null;
  let room = null;
  let world = null;
  let casting = null;
  let time = 0;
  const root = new THREE.Group();
  root.name = 'Learned Hogwarts magic - current room only';
  const wand = new THREE.Group();
  wand.name = 'Wandering wizard wand';
  const wood = new THREE.MeshPhysicalMaterial({ color:'#49302a', roughness:.69 });
  const metal = new THREE.MeshStandardMaterial({ color:'#c49c68', metalness:.25, roughness:.5 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.010,.019,.43,8),wood);
  stem.position.set(0,-.16,.10);stem.rotation.x = -.23;wand.add(stem);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.028,.031,.14,8),metal);
  grip.position.set(0,-.36,.14);grip.rotation.x = -.23;wand.add(grip);
  wand.visible = false;
  // Lightweight wand in the teacher's real hand during the first half of
  // each lesson. Reuses the same geometry and materials as the player's wand.
  const teacherWand = new THREE.Group();
  teacherWand.name = '교수의 지팡이';
  const teachingStem = new THREE.Mesh(stem.geometry,wood);
  teachingStem.position.copy(stem.position);teachingStem.rotation.x=stem.rotation.x;
  const teachingGrip = new THREE.Mesh(grip.geometry,metal);
  teachingGrip.position.copy(grip.position);teachingGrip.rotation.x=grip.rotation.x;
  teacherWand.add(teachingStem);teacherWand.add(teachingGrip);
  teacherWand.visible=false;

  const glow = new THREE.Mesh(new THREE.SphereGeometry(.16,12,9),lightMaterial('#ffe8ac'));
  glow.visible=false;root.add(glow);
  const dynamicLamp = new THREE.PointLight('#ffe8a6',.7,4.7,2);
  dynamicLamp.castShadow = false;dynamicLamp.visible=false;root.add(dynamicLamp);
  const beamMat = lightMaterial('#bcd5ff', .45);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.032,.014,1,7), beamMat);
  beam.visible=false;root.add(beam);
  const impact = new THREE.Mesh(new THREE.TorusGeometry(.43,.028,6,32),lightMaterial('#bcd5ff',.9));
  impact.visible=false;root.add(impact);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.27,18,12),
    new THREE.MeshPhysicalMaterial({color:'#9cdeff',transparent:true,opacity:.19,roughness:.18,
      side:THREE.DoubleSide,depthWrite:false,metalness:.05,emissive:'#57b6e1',emissiveIntensity:.12}));
  shield.visible=false;root.add(shield);
  const feather = new THREE.Group();
  const featherBody = new THREE.Mesh(new THREE.ConeGeometry(.10,.72,7),new THREE.MeshStandardMaterial({color:'#f5f2e5',roughness:.78,side:THREE.DoubleSide}));
  featherBody.rotation.z=-.28;feather.add(featherBody);
  const featherQuill = new THREE.Mesh(new THREE.CylinderGeometry(.013,.014,.93,6),new THREE.MeshStandardMaterial({color:'#d2c8ad'}));
  featherQuill.rotation.z=-.28;feather.add(featherQuill);feather.visible=false;root.add(feather);
  const paper = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({color:'#d9cdb5',roughness:.9});
  const pages = [];
  for(let i=0;i<5;i++){
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.25,.075,.39),paperMat);
    paper.add(mesh);pages.push(mesh);
  }
  paper.visible=false;root.add(paper);
  const dummy = new THREE.Group();
  const dummyMat = new THREE.MeshStandardMaterial({color:'#8b6c57',roughness:.85});
  const targetBody = new THREE.Mesh(new THREE.CylinderGeometry(.27,.42,1.2,8),dummyMat);
  targetBody.position.y=.6;dummy.add(targetBody);
  const targetHead = new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),dummyMat);
  targetHead.position.y=1.35;dummy.add(targetHead);
  const droppedWand = new THREE.Mesh(new THREE.CylinderGeometry(.012,.018,.56,6),wood);
  droppedWand.position.set(.45,.95,.08);dummy.add(droppedWand);
  dummy.visible=false;root.add(dummy);

  const origin = new THREE.Vector3();
  const target = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const midpoint = new THREE.Vector3();
  const front = new THREE.Vector3(0,0,-1);
  const up = new THREE.Vector3(0,1,0);
  let markers = [];
  let markerTexture = null;
  function makeMarkerTexture(){
    if(markerTexture)return markerTexture;
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=144;
    const c=canvas.getContext('2d');
    c.fillStyle='#372941';c.beginPath();c.arc(64,64,42,0,Math.PI*2);c.fill();
    c.lineWidth=5;c.strokeStyle='#ffe0a1';c.stroke();
    c.fillStyle='#ffe5ad';c.font='65px system-ui';c.textAlign='center';
    c.fillText('✦',64,85);
    markerTexture=new THREE.CanvasTexture(canvas);
    markerTexture.colorSpace=THREE.SRGBColorSpace;
    return markerTexture;
  }
  function clearMarkers(){
    for(const {sprite} of markers){sprite.removeFromParent();sprite.material.dispose();}
    markers=[];
  }
  function refreshMarkers(){
    for(const {actor,sprite} of markers){
      sprite.visible=teacherSpells('wizard',room?.area?.id,actor.id).some(spell=>!learned(spell.id));
    }
  }
  function setMarkers(){
    clearMarkers();
    if(!inWizard())return;
    for(const actor of room.cast?.actors??[]){
      if(!teacherSpells('wizard',room.area.id,actor.id).length)continue;
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:makeMarkerTexture(),transparent:true,depthWrite:false}));
      sprite.name='아직 배우지 않은 지팡이 주문';
      sprite.position.set(0,(actor.height||1.9)+.22,0);
      sprite.scale.set(.55,.65,1);
      actor.model.add(sprite);
      markers.push({actor,sprite});
    }
    refreshMarkers();
  }

  function inWizard(){ return world==='wizard' && !!room; }
  function learned(spell){return state.wizardSpells.includes(spell);}
  function unlock(spell,announce=true){
    const next=learnWizardSpell(state.wizardSpells,spell);
    if(next.length===state.wizardSpells.length)return false;
    state.wizardSpells=next;
    selected=spell;
    wand.visible=inWizard();
    progress.save();
    if(announce)notify?.(`🪄 ${HOGWARTS_SPELLS.find(item=>item.id===spell)?.label} 습득! U 마법책 · Q 시전`);
    renderMenu();renderHud();refreshMarkers();return true;
  }
  function renderHud(){
    ui.hud.hidden=!inWizard();
    if(!inWizard())return;
    const item=HOGWARTS_SPELLS.find(s=>s.id===selected && learned(s.id));
    ui.hud.textContent='';
    const title=document.createElement('strong');
    title.textContent=item ? `${item.icon} ${item.label}`:'🪄 아직 배운 주문 없음';
    ui.hud.append(title);
    const info=document.createElement('div');
    info.textContent=item?'Q 시전 · 마법책에서 변경':'교수에게 E로 대화해 배우기';
    ui.hud.append(info);
    const open=document.createElement('button');
    open.type='button';open.textContent='U · 마법책 열기';
    open.addEventListener('click',()=>toggle(true));
    ui.hud.append(open);
  }
  function renderMenu(){
    ui.book.replaceChildren();
    const top=document.createElement('div');top.className='hw-spell-top';
    const header=document.createElement('div');
    const h=document.createElement('h2');h.textContent='📖 호그와트 마법책';
    const p=document.createElement('p');p.textContent=`습득 ${state.wizardSpells.length} / ${HOGWARTS_SPELLS.length} · 배운 주문은 장소를 옮겨도 사용 가능`;
    header.append(h,p);
    const close=document.createElement('button');close.className='hw-spell-close';close.textContent='닫기 ✕';
    close.type='button';close.addEventListener('click',()=>toggle(false));
    top.append(header,close);ui.book.append(top);
    for (const [index,s] of HOGWARTS_SPELLS.entries()) {
      const owned=learned(s.id);
      const button=document.createElement('button');button.type='button';button.className='hw-spell-entry';
      if(selected===s.id)button.classList.add('selected');
      button.disabled=!owned;
      const left=document.createElement('span');
      left.textContent=`${index+1}. ${s.icon} ${s.label}`;
      const detail=document.createElement('small');detail.textContent=owned?s.description:`🔒 ${s.areaName} · ${s.teacherName}에게 배우기`;
      left.append(detail);
      const indicator=document.createElement('span');indicator.textContent=owned?(selected===s.id?'사용 중':'선택'):'잠김';
      button.append(left,indicator);
      button.addEventListener('click',()=>{selected=s.id;toggle(false);renderHud();});
      ui.book.append(button);
    }
    const help=document.createElement('p');help.className='hw-spell-help';
    help.textContent='U: 마법책 · 숫자 1~5: 주문 선택(목록에서) · Q: 시전 · Esc: 닫기';
    ui.book.append(help);
  }
  function closeBook(restoreFocus=true){
    const wasOpen=!ui.book.hidden;
    ui.book.hidden=true;
    ui.backdrop.hidden=true;
    document.body.classList.remove('hw-spellbook-open');
    if(wasOpen && restoreFocus)focusBeforeBook?.focus?.({preventScroll:true});
    focusBeforeBook=null;
  }
  function toggle(force){
    if(!inWizard() || casting?.lesson || (force!==false && context?.()?.blocked))return false;
    const open=typeof force==='boolean'?force:ui.book.hidden;
    if(!open){closeBook();return true;}
    if(!ui.book.hidden)return true;
    focusBeforeBook=document.activeElement;
    renderMenu();
    ui.book.hidden=false;
    ui.backdrop.hidden=false;
    document.body.classList.add('hw-spellbook-open');
    ui.book.querySelector?.('.hw-spell-close')?.focus?.({preventScroll:true});
    return true;
  }
  ui.backdrop.addEventListener('click',()=>toggle(false));
  function hideEffects(){
    glow.visible=dynamicLamp.visible=beam.visible=impact.visible=shield.visible=false;
    feather.visible=paper.visible=dummy.visible=false;
  }
  function cancel(){
    if(casting)avatar?.action(null);
    casting=null;hideEffects();
    teacherWand.visible=false;teacherWand.removeFromParent();
    wand.visible=inWizard() && state.wizardSpells.length>0;
    closeBook(false);
  }
  function enter(nextWorld,nextRoom){
    cancel();
    clearMarkers();
    world=nextWorld;
    room=nextWorld==='wizard'?nextRoom:null;
    root.removeFromParent();
    if(room)room.group.add(root);
    wand.removeFromParent();
    if(room && avatar?.hand)avatar.hand.add(wand);
    wand.visible=!!room && state.wizardSpells.length>0;
    setMarkers();
    renderHud();
  }
  function leave(){enter(null,null);}
  function tip(){
    if(!room)return origin.set(0,1,0);
    root.updateWorldMatrix(true,false);
    if(avatar?.hand){
      avatar.hand.updateWorldMatrix(true,false);
      origin.set(0,-.26,.13);
      avatar.hand.localToWorld(origin);
      root.worldToLocal(origin);
    }else origin.copy(player.pos).add(new THREE.Vector3(0,1.4,0));
    return origin;
  }
  function ahead(distance=3.2){
    front.set(0,0,-1);
    if(player.obj?.quaternion)front.applyQuaternion(player.obj.quaternion);
    front.y=0;front.normalize();
    target.copy(player.pos).addScaledVector(front,distance);
    target.y=(player.pos.y||0)+1.1;
    return target;
  }
  function colorize(spell){
    const color=HOGWARTS_SPELLS.find(s=>s.id===spell)?.color??'#fff1b5';
    glow.material.color.set(color);beamMat.color.set(color);impact.material.color.set(color);
  }
  function begin(spell,{lesson=false,teacher=null}={}){
    if(!inWizard() || casting || !HOGWARTS_SPELLS.some(s=>s.id===spell) || (!lesson&&!learned(spell)))return false;
    if(lesson && (!teacher || !room.cast?.actors?.includes(teacher)))return false;
    closeBook(false);
    const spec=HOGWARTS_SPELLS.find(s=>s.id===spell);
    casting={spell,elapsed:0,duration:lesson?4.5:spec.duration,lesson,teacher};
    if(lesson && teacher?.handSocket){
      teacher.handSocket.add(teacherWand);
      teacherWand.visible=true;
    }
    colorize(spell);
    hideEffects();
    if(!lesson) {
      avatar?.action('wand');
      // Context NPCs witness a real player cast; story/lesson scripts remain authoritative.
      if(typeof CustomEvent !== 'undefined' && typeof globalThis.dispatchEvent === 'function')
        globalThis.dispatchEvent(new CustomEvent('cineverse-spell-cast', { detail: { spell } }));
    }
    if(lesson)notify?.(`${spec.teacherName}가 지팡이 시범을 보여 줘. 이어서 내 차례야!`);
    return true;
  }
  function learnFrom(actor,spell){
    if(!inWizard() || !teacherSpells(world,room.area.id,actor.id).some(s=>s.id===spell))return false;
    if(learned(spell)){selected=spell;renderHud();notify?.(`${HOGWARTS_SPELLS.find(s=>s.id===spell).label} 선택! Q로 사용해 봐.`);return true;}
    return begin(spell,{lesson:true,teacher:actor});
  }
  function teacherOptions(actor){
    if(!inWizard() || !actor || casting)return [];
    return teacherSpells(world,room.area.id,actor.id).map(item=>[
      learned(item.id)?`${item.icon} ${item.label} 다시 선택하기`:`🪄 ${item.label} 배우기 · ${actor.name}`,
      ()=>learnFrom(actor,item.id),
    ]);
  }
  function cast(){
    if(context?.()?.blocked)return false;
    if(!selected || !learned(selected)){
      notify?.('먼저 호그와트 교수나 친구들에게 주문을 배워 봐. U에서 배울 장소를 확인할 수 있어.');
      return false;
    }
    return begin(selected);
  }
  function key(event){
    if(!inWizard())return false;
    if(casting?.lesson){
      if(event.code==='Escape'&&!event.repeat){cancel();notify?.('마법 연습을 중단했어. 다시 대화하면 배울 수 있어.');}
      return true;
    }
    if(!ui.book.hidden){
      if(event.code==='Escape'||event.code==='KeyU'){if(!event.repeat)toggle(false);return true;}
      if(event.code==='Tab'){
        const elements=Array.from(ui.book.querySelectorAll('button:not([disabled])'));
        if(elements.length){
          const i=elements.indexOf(document.activeElement);
          const d=event.shiftKey?-1:1;
          elements[(i+d+elements.length)%elements.length].focus({preventScroll:true});
        }
        return true;
      }
      const number=/^(?:Digit|Numpad)([1-5])$/.exec(event.code);
      if(number){
        if(!event.repeat){const spell=HOGWARTS_SPELLS[Number(number[1])-1];if(learned(spell.id)){selected=spell.id;toggle(false);renderHud();}}
        return true;
      }
      return true;
    }
    if(event.code==='KeyU'){if(!event.repeat)toggle(true);return true;}
    if(event.code==='KeyQ'){
      if(!event.repeat)cast();
      return true;
    }
    return false;
  }
  function update(dt,seconds){
    time=seconds;
    if(!inWizard() || !casting)return;
    const c=casting;
    c.elapsed=Math.min(c.duration,c.elapsed+Math.max(0,Math.min(.075,dt)));
    const t=c.elapsed;
    const demo=c.lesson && t<1.8 && !!c.teacher?.handSocket;
    if(c.lesson){
      teacherWand.visible=demo;
      if(!demo && t>=1.8)wand.visible=true;
      if(!demo && t>=1.8 && t<1.9)avatar?.action('wand');
    }
    if(demo){
      const actor=c.teacher;
      actor.pose?.(dt,'wand',(seconds||0)+(actor.phase||0),0,false,'excited');
      actor.handSocket.updateWorldMatrix(true,false);
      origin.set(0,-.26,.13);actor.handSocket.localToWorld(origin);
      root.worldToLocal(origin);
    }else tip();
    const progressTime=c.lesson?Math.max(0,t-1.8):t;
    const k=ease(progressTime/.9);
    glow.visible=true;
    glow.position.copy(origin);glow.scale.setScalar(.65+.55*Math.sin((seconds||0)*8)**2);
    glow.material.opacity=.75+.22*Math.sin((seconds||0)*6)**2;
    dynamicLamp.visible=c.spell==='lumos';
    if(dynamicLamp.visible){dynamicLamp.position.copy(origin);dynamicLamp.intensity=.35+.2*Math.sin(seconds*5)**2;}
    const targetPosition=ahead(c.spell==='protego'?1.3:3.2);
    if(c.spell==='lumos'){
      beam.visible=impact.visible=shield.visible=feather.visible=paper.visible=dummy.visible=false;
    }else{
      beam.visible=progressTime>.18 && progressTime<(c.lesson?2.2:3.1);
      impact.visible=beam.visible;
      if(beam.visible){
        direction.subVectors(targetPosition,origin);
        const length=Math.max(.01,direction.length());
        beam.position.copy(midpoint.addVectors(origin,targetPosition).multiplyScalar(.5));
        beam.scale.set(1,length,1);
        beam.quaternion.setFromUnitVectors(up,direction.normalize());
        impact.position.copy(targetPosition);impact.rotation.z=seconds*1.2;
        impact.scale.setScalar(.25+1.2*k);
        impact.material.opacity=.55*(1-ease((progressTime-2.5)/.7));
      }
      feather.visible=c.spell==='leviosa';
      if(feather.visible){feather.position.copy(targetPosition);feather.position.y=(player.pos.y||0)+.7+2.0*k+Math.sin(seconds*3)*.11;feather.rotation.y=seconds*1.4;}
      paper.visible=c.spell==='reparo';
      if(paper.visible){
        paper.position.copy(targetPosition);paper.rotation.y=.2;
        pages.forEach((part,index)=>{
          const angle=index*Math.PI*2/5;
          part.position.set(Math.cos(angle)*(1-k)*.9,(index-2)*.07+Math.sin(angle)*(1-k)*.4,Math.sin(angle)*(1-k)*.5);
          part.rotation.set((1-k)*.5*index,(1-k)*index*.3,0);
        });
      }
      shield.visible=c.spell==='protego';
      if(shield.visible){shield.position.copy(player.pos);shield.position.y+=(player.cameraHeight||1.5)*.65;shield.scale.setScalar(.20+1.02*k);shield.material.opacity=.14+.10*Math.sin(seconds*4)**2;}
      dummy.visible=c.spell==='expelliarmus';
      if(dummy.visible){
        dummy.position.copy(targetPosition);dummy.position.y=(player.pos.y||0)+.1;
        dummy.rotation.z=-.23*k;
        droppedWand.position.set(.45+.85*k,.95- .84*k,.08);
        droppedWand.rotation.z=.8*k;
      }
    }
    if(t>=c.duration){
      const newlyLearned=c.lesson&&!learned(c.spell);
      const spell=c.spell;
      cancel();
      if(newlyLearned)unlock(spell);
      else if(c.lesson)notify?.('주문을 다시 연습했어. U 마법책에서 선택할 수 있어.');
      else avatar?.action(null);
    }
  }
  // starts hidden; the controller attaches to a room only during active play.
  return { enter,leave,key,update,teacherOptions,learnFrom,unlock,cast,cancel,
    get openNow(){return !ui.book.hidden;},
    get busy(){return !!casting?.lesson;},
    get spells(){return [...state.wizardSpells];},
    get selected(){return selected;},
  };
}
