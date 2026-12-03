import { readFrozenStep, elsaLocationForStep, elsaLocationText } from './frozen-sisters-story-data.js';

const FONT='system-ui, "Malgun Gothic", sans-serif';
const OUTLINE='#aeb1bd96';
const INK='#e8e7ef';
const NPC_INK='#ffd384';

function element(tag,className,content) {
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(content)el.textContent=content;
  return el;
}

function makeCanvas(width,height,label) {
  const canvas=element('canvas');
  const ratio=typeof window==='undefined'?1:window.devicePixelRatio||1;
  const dpr=Math.max(1,Math.min(2,ratio));
  canvas.width=Math.round(width*dpr);
  canvas.height=Math.round(height*dpr);
  // Keep the backing store sharp, but let CSS size the visible canvas.
  // Inline pixel sizes here would desync the clickable labels from the map.
  canvas.dataset.logicalWidth=String(width);
  canvas.dataset.logicalHeight=String(height);
  canvas.dataset.dpr=String(dpr);
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',label);
  return canvas;
}

function canvasMetrics(canvas){
  return {
    w:Number(canvas.dataset.logicalWidth)||canvas.width,
    h:Number(canvas.dataset.logicalHeight)||canvas.height,
    dpr:Number(canvas.dataset.dpr)||1,
  };
}

function line(ctx,x1,y1,x2,y2) {
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.stroke();
}

function dot(ctx,x,y,radius,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.fill();
}

function text(ctx,label,x,y,maxWidth,size,color,weight=500) {
  ctx.font=weight+' '+size+'px '+FONT;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.lineWidth=Math.max(2,size*.2);
  ctx.strokeStyle='rgba(12, 15, 25, 0.92)';
  ctx.strokeText(label,x,y,maxWidth);
  ctx.fillStyle=color;
  ctx.fillText(label,x,y,maxWidth);
}

function grid(ctx,w,h,spacing=25) {
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#171d28';
  ctx.fillRect(0,0,w,h);
  ctx.lineWidth=1;
  ctx.strokeStyle='#a8b3c913';
  for(let x=spacing/2;x<w;x+=spacing)line(ctx,x,0,x,h);
  for(let y=spacing/2;y<h;y+=spacing)line(ctx,0,y,w,y);
}

/** Resolve Elsa from story progression, not her generic repeating work schedule.
 * The latter keeps a ballroom record for all times, even after she leaves. */
export function mapResidents(world, areaId, elsaStep = null) {
  if (!world) return [];
  const residents = world.majorByArea.get(areaId) ?? [];
  if (world.id !== 'frozen') return residents;
  const step = elsaStep ?? readFrozenStep();
  const location = elsaLocationForStep(step);
  const visible = residents.filter(npc => npc.id !== 'elsa' && npc.id !== 'elsa-icehall');
  if (areaId === location) visible.push({
    id: location === 'iceHall' ? 'elsa-icehall' : 'elsa',
    name: '❄ 엘사',
    activity: location === 'ballroom' ? '대관식에서 이야기 시작'
      : location === 'mountain' ? '얼음 성 건설 중' : '완성된 얼음 성에 있어요',
  });
  return visible;
}

export function getFloorName(area,floor) {
  return area.floorLabels?.[floor] ?? area.floorLabel ?? '';
}

function drawPlan(canvas,room,floor,player,accent,detailed,major) {
  const ctx=canvas.getContext('2d');
  const {w,h,dpr}=canvasMetrics(canvas);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const {area}=room;
  grid(ctx,w,h,detailed?24:19);
  const padding=detailed?40:12;
  const scale=Math.min((w-padding*2)/area.width,(h-padding*2)/area.depth);
  const point=(x,z)=>[w/2+x*scale,h/2+z*scale];
  const [left,top]=point(-area.width/2,-area.depth/2);
  ctx.fillStyle=room.theme.ground+'88';
  const [groundWidth,groundDepth,gx=0,gz=0]=area.platform??[area.width,area.depth];
  ctx.fillRect(...point(gx-groundWidth/2,gz-groundDepth/2),groundWidth*scale,groundDepth*scale);
  ctx.strokeStyle=OUTLINE;
  ctx.lineWidth=detailed?2:1;
  ctx.strokeRect(left,top,area.width*scale,area.depth*scale);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left,top,area.width*scale,area.depth*scale);
  ctx.clip();
  ctx.fillStyle='#14182488';
  for(const c of room.colliders){
    if((c.level??0)!==floor)continue;
    const [x,z]=point(...c.lo);
    ctx.fillRect(x,z,(c.hi[0]-c.lo[0])*scale,(c.hi[1]-c.lo[1])*scale);
  }
  const stairs=room.stairs;
  if(stairs){
    ctx.strokeStyle='#e3ca9777';
    ctx.lineWidth=Math.max(2,scale*1.42);
    for(const stair of stairs.links) {
      if(stair.from!==floor && stair.to!==floor)continue;
      const from=point(stair.x,stair.z);
      const to=point(stair.x-Math.sin(stair.yaw)*stair.length,stair.z-Math.cos(stair.yaw)*stair.length);
      line(ctx,...from,...to);
    }
  }
  for(const feature of room.features){
    if((feature.floor??0)!==floor||feature.enabled?.()===false)continue;
    const [x,y]=point(feature.x,feature.z);
    dot(ctx,x,y,detailed?3.8:2,feature.color);
    if(detailed && area.width*scale>=139)text(ctx,feature.label,x,y-13,154,12,'#fcf0d9',700);
  }
  ctx.restore();
  if(room.kart){
    ctx.strokeStyle='#c5a4f1';
    ctx.lineWidth=Math.max(2,scale*4.3);
    ctx.beginPath();
    for(const [index,coord] of room.kart.mapPoints.entries()){
      if(index===0)ctx.moveTo(...point(...coord));
      else ctx.lineTo(...point(...coord));
    }
    ctx.closePath();
    ctx.stroke();
  }
  const railKeys=new Set();
  for(const board of room.trainBoards??[]){
    if(board.gate.floor!==floor)continue;
    railKeys.add(board.gate.key);
    const [x,y]=point(board.door.x,board.door.z);
    ctx.strokeStyle='#e9c195';
    ctx.lineWidth=detailed?5:3;
    const {x:tx,z:tz}=board.tangent;
    const half=board.clearWidth*scale*.5;
    line(ctx,x-tx*half,y-tz*half,x+tx*half,y+tz*half);
    if(detailed)text(ctx,'열차 문',x,y-11,66,10,'#f1ede5',650);
  }
  for(const gate of area.gates){
    if(gate.floor!==floor || railKeys.has(gate.key))continue;
    const [x,y]=point(gate.x,gate.z);
    const len=gate.width*scale/2;
    ctx.strokeStyle=gate.mode==='ride'?'#e9c195':accent;
    ctx.lineWidth=detailed?5:3;
    line(ctx,x-gate.dz*len,y-gate.dx*len,x+gate.dz*len,y+gate.dx*len);
    if(detailed){
      const labelX=x+(gate.dx?gate.dx*20:0);
      const limitX=Math.min(w-54,Math.max(54,labelX));
      text(ctx,gate.label,limitX,y+(gate.dz===1?15:-14),124,12,'#f7f0e4',700);
    }
  }
  const ids=new Set(major.map(npc=>npc.id));
  const pins=[];
  for(const actor of room.cast?.actors??[]){
    const storyTarget=actor.model?.userData?.storyTarget === true;
    if((!ids.has(actor.id)&&!storyTarget)||(actor.floor??0)!==floor||!actor.model.visible)continue;
    const {x,z}=actor.model.position;
    const [mx,my]=point(x,z);
    dot(ctx,mx,my,storyTarget?(detailed?8:6):(detailed?5.4:3.4),'#25202c');
    dot(ctx,mx,my,storyTarget?(detailed?6.2:4.2):(detailed?3.9:2.3),storyTarget?'#ffe298':NPC_INK);
    if(detailed)pins.push({x:mx,y:my,name:storyTarget?`❗ ${actor.name}`:actor.name});
  }
  const [px,py]=point(player.pos.x,player.pos.z);
  const labels=[];
  for(const pin of pins){
    const x=Math.min(w-53,Math.max(53,pin.x));
    const y=[17,-17,34,-34,51,-51,68,-68].map(offset=>pin.y+offset).find(y=>
      y>13&&y<h-13
      &&!pins.some(other=>Math.abs(x-other.x)<48&&Math.abs(y-other.y)<13)
      &&!(Math.abs(x-px)<50&&Math.abs(y-py)<16)
      &&!labels.some(other=>Math.abs(x-other.x)<92&&Math.abs(y-other.y)<16));
    if(y===undefined)continue;
    labels.push({x,y});
    ctx.strokeStyle='#ffd38482';
    ctx.lineWidth=1;
    line(ctx,pin.x,pin.y,x,y-Math.sign(y-pin.y)*7);
    ctx.fillStyle='#20232cee';
    ctx.fillRect(x-44,y-7,88,14);
    text(ctx,pin.name,x,y,92,11,NPC_INK,700);
  }
  const size=detailed?9:5;
  ctx.save();
  ctx.translate(px,py);
  ctx.rotate(-player.obj.rotation.y+Math.PI);
  ctx.fillStyle='#fff8e6';
  ctx.strokeStyle='#171b25';
  ctx.lineWidth=1.5;
  ctx.beginPath();
  ctx.moveTo(0,-size*1.35);
  ctx.lineTo(size*.72,size*.76);
  ctx.lineTo(0,size*.39);
  ctx.lineTo(-size*.72,size*.76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  text(ctx,'N',w-(detailed?18:12),detailed?17:12,24,detailed?11:9,INK,650);
}

function drawRoutes(canvas,world,activeId,seen) {
  const ctx=canvas.getContext('2d');
  const {w,h,dpr}=canvasMetrics(canvas);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  grid(ctx,w,h,26);
  const {areas,byId,links}=world.layout;
  const maxX=Math.max(...areas.map(a=>a.map[0]));
  const maxZ=Math.max(...areas.map(a=>a.map[1]));
  const pos=a=>[78+a.map[0]*(w-156)/Math.max(maxX,1),45+a.map[1]*(h-150)/Math.max(maxZ,1)];
  for(const {a,b,mode,effect} of links){
    const [x1,y1]=pos(byId[a.areaId]);
    const [x2,y2]=pos(byId[b.areaId]);
    ctx.strokeStyle=effect==='pipe'?'#9edaab':mode==='ride'?'#e6c595a6':'#96a2b99e';
    ctx.lineWidth=2.3;
    ctx.setLineDash(mode==='ride'?[7,5]:[]);
    line(ctx,x1,y1,x2,y2);
  }
  ctx.setLineDash([]);
  const labelWidth=Math.min(144,Math.max(110,(w-148)/Math.max(maxX,1)-12));
  const marks=[];
  for(const area of areas){
    const [x,y]=pos(area);
    const current=area.id===activeId;
    const visited=seen.has(area.id);
    const questTarget=typeof document!=='undefined' && document.body?.dataset?.storyTargetArea===area.id;
    if(questTarget)dot(ctx,x,y,13,'#ffe39c');
    dot(ctx,x,y,current?9.2:6.3,current?world.color:visited?'#d8dde8':'#8b96ab');
    if(current)dot(ctx,x,y,3,'#252d3c');
    const cast=mapResidents(world,area.id);
    const elsaHere=world.id==='frozen' && elsaLocationForStep(readFrozenStep())===area.id;
    if(elsaHere) {
      dot(ctx,x,y,14,'#9be5ff77');
      text(ctx,'❄',x,y-15,30,18,'#dcf8ff',800);
    }
    if(cast?.length){
      dot(ctx,x+12,y-7,5.8,'#25202c');
      dot(ctx,x+12,y-7,4.2,NPC_INK);
    }
    // Destination names are rendered by matching HTML buttons on top of
    // the canvas: they stay sharp at every resolution and browser zoom.
    marks.push({area,x:x/w*100,y:y/h*100,width:labelWidth/w*100,current});
  }
  return marks;
}

export function createWorldMap(canOpen,goTo) {
  const compact=element('button','world-map-compact');
  compact.type='button';
  compact.id='world-map-small';
  compact.setAttribute('aria-label','미니맵 크게 보기');
  compact.setAttribute('aria-expanded','false');
  compact.hidden=true;
  const location=element('span','world-map-location');
  const small=makeCanvas(216,132,'현재 장소 평면도');
  compact.append(location,small);

  const overlay=element('div','world-map-backdrop');
  overlay.id='world-map-overlay';
  overlay.hidden=true;
  const dialog=element('section','world-map-dialog');
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-labelledby','world-map-title');
  const header=element('header','world-map-header');
  const heading=element('h2','','세계 지도');
  heading.id='world-map-title';
  const closeButton=element('button','world-map-close','×');
  closeButton.id='world-map-close';
  closeButton.type='button';
  closeButton.setAttribute('aria-label','미니맵 접기');
  header.append(heading,closeButton);

  const content=element('div','world-map-content');
  const grids=element('div','world-map-grids');
  const routePane=element('section','world-map-pane');
  const overview=makeCanvas(1280,560,'영화 세계의 장소 연결 지도');
  const routeScroll=element('div','world-map-route-scroll');
  const routeLayer=element('div','world-map-route-layer');
  const buttons=element('div','world-map-destinations');
  routeLayer.append(overview,buttons);
  routeScroll.append(routeLayer);
  const routeLegend=element('p','world-map-legend');
  const allPlaces=element('details','world-map-all-places');
  allPlaces.append(element('summary','','전체 장소 목록'));
  const placeGrid=element('div','world-map-place-list');
  allPlaces.append(placeGrid);
  routePane.append(element('h3','','전체 동선'),routeScroll,routeLegend,allPlaces);
  const localPane=element('section','world-map-pane');
  const floorTitle=element('h3');
  const plan=makeCanvas(520,400,'현재 층 평면도');
  const legend=element('p','world-map-legend','흰색 화살표는 내 위치 · 금색은 주요 NPC · 민트색은 활동');
  localPane.append(floorTitle,plan,legend);
  grids.append(routePane,localPane);
  const routes=element('p','world-map-nearby');
  const roster=element('section','world-map-npcs');
  roster.setAttribute('aria-label','주요 NPC 위치');
  const rosterList=element('div','world-map-npc-list');
  roster.append(element('h3','','주요 NPC의 위치와 활동'),rosterList);
  content.append(grids,routes,roster);
  dialog.append(header,content);
  overlay.append(dialog);
  document.body.append(compact,overlay);

  let world,room,floor,player;
  let lastDraw=-Infinity;
  let lastRoom;
  let lastFrozenStep;
  let rosterStep;
  let lastRosterVersion;
  const status = element('p', 'world-map-legend');
  status.style.color = '#ffcb9d';
  status.setAttribute('role', 'status');
  status.hidden = true;
  routePane.append(status);

  function navigateTo(id) {
    try {
      const accepted = goTo(id);
      if (accepted) {
        status.hidden = true;
        close();
        return;
      }
      status.textContent = '지금은 해당 장소로 이동할 수 없어. 이동·대화가 끝난 뒤 다시 시도해 줘.';
    } catch (error) {
      console.error('[Movie Worlds] 지도 버튼 이동 오류', error);
      status.textContent = '장소 이동 중 오류가 발생했어. Esc로 지도를 닫거나 R키로 로비로 돌아갈 수 있어.';
    }
    status.hidden = false;
  }

  function close() {
    if(overlay.hidden)return;
    overlay.hidden=true;
    compact.setAttribute('aria-expanded','false');
    if(!compact.hidden)compact.focus();
  }

  function draw(t) {
    if(t-lastDraw<.075 || !room)return;
    lastDraw=t;
    const major=mapResidents(world,room.area.id);
    drawPlan(small,room,floor,player,world.color,false,major);
    if(!overlay.hidden)drawPlan(plan,room,floor,player,world.color,true,major);
  }

  function renderDestinations(){
    const marks=drawRoutes(overview,world,room.area.id,world.seen);
    for(const [index,{area,x,y,width,current}] of marks.entries()){
      let button=buttons.children[index];
      if(button?.dataset.location!==area.id){
        const next=element('button','world-map-destination');
        next.type='button';
        next.dataset.location=area.id;
        next.setAttribute('aria-label',area.name+'으로 순간이동');
        next.textContent=area.name;
        next.addEventListener('click',()=>navigateTo(area.id));
        if(button)button.replaceWith(next);
        else buttons.append(next);
        button=next;
      }
      button.textContent=area.name;
      const residents=mapResidents(world,area.id).map(npc=>npc.name).join(', ');
      const guided=typeof document!=='undefined' && document.body?.dataset?.storyTargetArea===area.id;
      const elsaHere=world.id==='frozen' && elsaLocationForStep(readFrozenStep())===area.id;
      button.textContent=area.name;
      button.title=(guided?'❗ 다음 스토리 장소 · ':'')+(elsaHere?'❄ 엘사 위치 · ':'') + (residents?area.name+' · '+residents:area.name+' (순간이동)');
      button.style.left=x+'%';
      button.style.top=y+'%';
      button.style.width=width+'%';
      if(current)button.setAttribute('aria-current','location');
      else button.removeAttribute('aria-current');
    }
    while(buttons.children.length>marks.length)buttons.lastElementChild.remove();
    const placeButtons=[];
    for (const {area,current} of marks) {
      const row=element('button','world-map-place-name',area.name);
      row.type='button';
      row.title=area.name;
      if(current)row.setAttribute('aria-current','location');
      row.addEventListener('click',()=>navigateTo(area.id));
      placeButtons.push(row);
    }
    placeGrid.replaceChildren(...placeButtons);
    renderRoster();
    lastRosterVersion=world.routines.version;
    rosterStep=world.id==='frozen' ? readFrozenStep() : null;
  }

  function renderRoster(){
    const focused=rosterList.contains(document.activeElement)?document.activeElement.dataset.location:null;
    const locations=[];
    for(const area of world.layout.areas){
      const id=area.id;
      const npcs=mapResidents(world,id);
      if(!npcs.length)continue;
      const button=element('button','world-map-npc-location');
      button.type='button';
      button.dataset.location=id;
      const details=npcs.map(npc=>npc.activity?npc.name+' · '+npc.activity:npc.name);
      button.append(element('strong','',area.name),element('span','',details.join('\n')));
      button.addEventListener('click',()=>navigateTo(id));
      locations.push(button);
    }
    rosterList.replaceChildren(...locations);
    if(focused)(locations.find(button=>button.dataset.location===focused)??closeButton).focus({preventScroll:true});
  }

  function stepFocus(direction){
    const elements=[closeButton,...buttons.children,...rosterList.children];
    const index=elements.indexOf(document.activeElement);
    elements[(index+direction+elements.length)%elements.length].focus();
  }

  function open() {
    if(!world || !canOpen())return;
    overlay.hidden=false;
    status.hidden=true;
    compact.setAttribute('aria-expanded','true');
    renderDestinations();
    drawPlan(plan,room,floor,player,world.color,true,mapResidents(world,room.area.id));
    closeButton.focus();
  }

  compact.addEventListener('click',open);
  closeButton.addEventListener('click',close);
  overlay.addEventListener('click',event=>{if(event.target===overlay)close();});

  function show(nextWorld,nextRoom,nextFloor,avatar,t) {
    world=nextWorld;
    room=nextRoom;
    floor=nextFloor;
    player=avatar;
    compact.hidden=false;
    const key=world.id+'/'+room.area.id+'/'+floor;
    if(lastRoom!==key){
      lastRoom=key;
      lastDraw=-Infinity;
      const level=getFloorName(room.area,floor);
      const current=room.area.name+(level && !room.area.name.includes(level)?' · '+level:'');
      compact.style.setProperty('--map-accent',world.color);
      location.textContent=current;
      heading.textContent=world.label+' 지도';
      floorTitle.textContent=current;
      routeLegend.textContent=world.id==='frozen'
        ? '❄ 엘사: '+elsaLocationText(readFrozenStep())+' · 장소 이름을 누르면 이동'
        : '장소 이름을 누르면 순간이동 · '+(world.id==='mario'?'녹색 점선은 파이프':'점선은 탑승 경로')+' · 금색 점은 주요 NPC';
      const exits=room.area.gates.filter(g=>g.floor===floor);
      routes.textContent=exits.length
        ? '이 층에서 이어지는 곳 · '+exits.map(g=>world.layout.byId[g.target].name+(g.mode==='ride'?' (E)':'')).join(' / ')
        : '계단을 이용해 다른 층으로 갈 수 있어.';
      lastRosterVersion=undefined;
    }
    const frozenStep=world.id==='frozen' ? readFrozenStep() : null;
    if(world.id==='frozen' && lastFrozenStep!==frozenStep) {
      lastFrozenStep=frozenStep;
      routeLegend.textContent='❄ 엘사: '+elsaLocationText(frozenStep)+' · 장소 이름을 누르면 이동';
    }
    if(!overlay.hidden&&(lastRosterVersion!==world.routines.version ||
        (world.id==='frozen' && rosterStep!==frozenStep))) renderDestinations();
    draw(t);
  }

  function hide(){
    compact.hidden=true;
    close();
    world=room=null;
    lastRoom=undefined;
  }
  return {show,hide,open,close,stepFocus,get openNow(){return !overlay.hidden;}};
}
