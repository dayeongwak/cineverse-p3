import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage } from './stage.js';
import { createTrainBoards } from './train-boarding.js';

const palette = (sky, ground, wall, trim, wood, lamp, fog, brightness, sheet) =>
  ({ sky, ground, wall, trim, wood, lamp, fog, brightness, sheet });

export const THEMES = {
  london: palette('#a7b0b8','#716762','#84736c','#ae9581','#65524b','#ffd8ab',.023,1.42,'brick'),
  alley: palette('#9c9baf','#726863','#88776e','#b19476','#634a43','#efc998',.023,1.32,'brick'),
  train: palette('#9da5ad','#8e8176','#675c62','#b09276','#553e42','#ffd8a5',.022,1.52,'brick'),
  school: palette('#3e4357','#776e61','#827568','#a99578','#59463b','#ffd6a1',.024,1.22,'stone'),
  library: palette('#514257','#826b5e','#796256','#af9271','#5c3d33','#ffcf96',.025,1.16,'wood'),
  dungeon: palette('#444552','#645d58','#66636a','#8f806c','#51434d','#eecea6',.028,1.12,'stone'),
  forest: palette('#435258','#556953','#52634f','#78846c','#6a5542','#f1c875',.025,1.1,'stone'),
  lake: palette('#2d4156','#61706c','#6b7480','#ac9782','#60544e','#f3ce91',.021,1.13,'stone'),
  spiritRoad: palette('#8e8275','#837659','#96755f','#c49b75','#87594b','#ffd49c',.025,1.28,'stone'),
  spiritNight: palette('#403c54','#746052','#894c3e','#bd875f','#604551','#ffbc82',.024,1.10,'wood'),
  spiritInside: palette('#665564','#9a755e','#935d48','#d4b58b','#643f37','#ffca87',.025,1.21,'wood'),
  spiritBoiler: palette('#4a3d45','#755449','#6e4d46','#b68662','#594448','#ff9b54',.035,.96,'brick'),
  spiritMarsh: palette('#938598','#8a8c7c','#8d786a','#cab291','#605963','#ffceaa',.026,1.21,'wood'),
  inside: palette('#a28cbe','#c8bcdd','#9986b6','#e2d1e9','#a584b0','#fdedce',.016,1.42,'smooth'),
  mind: palette('#947eb3','#b3a3d0','#8e7ca5','#e3c4e8','#9673a9','#fce0a5',.017,1.43,'smooth'),
  darkMind: palette('#655e7a','#8c7d9f','#655f80','#ada0c2','#766285','#d6a4d2',.027,1.08,'smooth'),
  savanna: palette('#93bec6','#98a29b','#b5ac98','#d4cab0','#6c7777','#ffe6c2',.016,1.68,'stone'),
  civic: palette('#98b4bd','#aea79a','#9e9c8e','#d7c9ad','#746c63','#f9e3a9',.018,1.51,'stone'),
  farm: palette('#a9c8bf','#849b65','#b49a79','#dec09b','#81664d','#f6da9a',.018,1.59,'wood'),
  oasis: palette('#c6a79e','#ba9f73','#c5aa84','#e6c9a0','#897c60','#ffe1ad',.021,1.57,'stone'),
  rain: palette('#628b88','#667861','#6a8071','#aaba9b','#69624d','#e7c58b',.026,1.30,'wood'),
  snowCity: palette('#9eb8c7','#bdc9cf','#a9bcc8','#d0e2e9','#8e9ca7','#f6dbb5',.020,1.48,'stone'),
  arendelle: palette('#96b9c6','#adc0bf','#a79785','#d5bc97','#796655','#ffe5b5',.017,1.55,'wood'),
  royals: palette('#a6bbc4','#a78e7b','#b6a38e','#dbc9aa','#715558','#ffd897',.019,1.46,'stone'),
  snow: palette('#96b7cc','#c3dae3','#9ebbd0','#e2eff1','#8a9eaa','#f4f6ed',.023,1.55,'stone'),
  ice: palette('#80abc7','#a2c8dc','#80b1d1','#d5effa','#75a8cb','#e2faff',.020,1.56,'smooth'),
  oaken: palette('#a0b6bf','#9b785c','#916a54','#d2ac83','#694e41','#ffcc91',.022,1.37,'wood'),
};

const faceGeometry = new THREE.PlaneGeometry(1,1);
const archCache = new Map();
const texturedWall = new Map();
const wetGlass = new THREE.MeshPhysicalMaterial({
  color:'#a1c5d5', metalness:.19, roughness:.28, clearcoat:.72, side:THREE.DoubleSide,
});

function wallPattern(kind) {
  if (texturedWall.has(kind)) return texturedWall.get(kind);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const r = canvas.getContext('2d');
  r.fillStyle = '#f8f7f3';
  r.fillRect(0,0,256,256);
  if (kind === 'wood') {
    for (let i=0;i<56;i++) {
      const x=i*13.151%256;
      r.fillStyle = i%8===0 ? '#c1b9a8' : i%2===0 ? '#ded7c9' : '#ece4d5';
      r.fillRect(x,0,.58+(i%4)*.49,256);
    }
    for(let x=0;x<256;x+=51.2) {
      r.fillStyle='#b8ad99';
      r.fillRect(x,0,1.4,256);
    }
  } else if (kind === 'brick' || kind === 'stone') {
    const height=kind==='brick'?32:51.2;
    for(let row=0;row*height<256;row++) {
      r.fillStyle='#c0b9af';
      r.fillRect(0,row*height,256,1.1);
      for(let column=-1;column<5;column++){
        const span=kind==='brick'?64:85.33;
        const x=(column+.5*(row%2))*span;
        r.fillStyle=(column+row)%3===0?'#e7e3db':'#f1ece5';
        r.fillRect(x+1,row*height+1.15,span-2,height-1.55);
        r.fillStyle='#c8c2b7';
        r.fillRect(x,row*height,1.12,height);
      }
    }
  } else if(kind==='wallpaper') {
    r.fillStyle='#b4a9a2';
    r.fillRect(0,0,256,256);
    r.strokeStyle='#ede2cf';
    r.fillStyle='#e6d9c4';
    r.lineWidth=2.5;
    for(const y of [64,192])for(const x of [64,192]){
      r.beginPath();
      r.moveTo(x,y+52);
      r.bezierCurveTo(x-13,y+19,x+15,y-13,x,y-48);
      r.stroke();
      for(const side of [-1,1])for(const level of [-23,9,34]){
        r.beginPath();
        r.moveTo(x,y+level);
        r.bezierCurveTo(x+side*15,y+level-23,x+side*29,y+level-19,x+side*35,y+level-12);
        r.bezierCurveTo(x+side*25,y+level-7,x+side*16,y+level+1,x,y+level);
        r.fill();
      }
      r.beginPath();
      r.arc(x,y-47,6,0,Math.PI*2);
      r.fill();
    }
  }
  for(let i=0;i<1900;i++){
    const x=(i*137.508)%256, y=(i*91.317)%256;
    r.fillStyle=i%3===0?'#beb7ae24':'#ffffff24';
    r.fillRect(x,y,1+(i%3)*.77,1.35);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texturedWall.set(kind,texture);
  return texture;
}

export function surfaceMaterial(ctx,color,size,kind=ctx.theme.sheet) {
  if(kind==='smooth') return ctx.s.paint(color);
  const map=wallPattern(kind).clone();
  map.repeat.set(Math.max(1,size[0]/(kind==='wood'?2.8:4.0)),Math.max(1,size[1]/3.45));
  return new THREE.MeshStandardMaterial({ color, map, roughness:.88 });
}

export function planks(ctx, color=ctx.theme.ground, width=ctx.area.width - .6, depth=ctx.area.depth - .6) {
  const panel=ctx.s.box(color,0,.003,0,width,.035,depth);
  panel.material=surfaceMaterial(ctx,color,[width,depth],'wood');
  panel.castShadow=false;
  return panel;
}

export function carpet(ctx,x,z,w,d,color,border='#c9ad7d') {
  const {s}=ctx;
  const outer=s.box(border,x,.035,z,w,.031,d);
  const center=s.box(color,x,.054,z,w-.20,.021,d-.20);
  outer.castShadow=center.castShadow=false;
}

export function panel(ctx,{ x=0, y=3.3, z=0, w=3, h=4.6, face=0, view=false, color=ctx.theme.trim }) {
  const {s}=ctx;
  const hinge = new THREE.Group();
  hinge.position.set(x,y,z);
  hinge.rotation.y=face;
  s.group.add(hinge);
  s.box(color,0,0,0,w+.18,h+.19,.095,hinge);
  const center = s.box(color,0,0,.065,w,h,.055,hinge);
  center.material=view?wetGlass:s.paint(color);
  for (const shift of [-w*.24, w*.24]) {
    s.box(color,shift,0,.113,.048,h,.049,hinge);
  }
  for (const shift of [-h*.245, h*.245]) {
    s.box(color,0,shift,.116,w,.053,.043,hinge);
  }
  return hinge;
}

export function archShape(w,h) {
  const key=w+'x'+h;
  if (archCache.has(key)) return archCache.get(key);
  const r=w/2;
  const spring=h-r;
  const shape=new THREE.Shape().moveTo(-r,0).lineTo(r,0).lineTo(r,spring)
    .absarc(0,spring,r,0,Math.PI,false).lineTo(-r,0).closePath();
  const geom=new THREE.ShapeGeometry(shape,24);
  archCache.set(key,geom);
  return geom;
}

export function archFrame(ctx,parent,w,h,color,depth=.18) {
  const {s}=ctx;
  const r=w/2;
  const spring=h-r;
  for(const side of [-1,1]) s.box(color,side*(r+.105),spring/2,0,.22,spring,depth,parent);
  const crown=s.mesh(new THREE.TorusGeometry(r+.10,.115,8,36,Math.PI),
    s.paint(color),0,spring,0,1,1,depth*4,parent);
  crown.castShadow=false;
  s.box(color,0,spring+r+.23,0,w+.68,.205,depth*1.18,parent);
}

export function gateFrame(ctx, gate) {
  const wallStyle = ctx.area.indoor || ['brick','ice','gate','lift','rail','boat','trap'].includes(gate.style);
  const { s, theme } = ctx;
  const center = new THREE.Group();
  center.position.set(gate.x - gate.dx*.05,gate.floorY,gate.z - gate.dz*.05);
  center.rotation.y = Math.atan2(-gate.dx,-gate.dz);
  s.group.add(center);
  if (wallStyle && gate.style !== 'open') {
    if (gate.style==='lift' || gate.style==='rail' || gate.style==='boat') {
      for(const side of [-1,1]) s.box(theme.trim,side*(gate.width*.5+.15),1.54,0,.27,3.08,.34,center);
      s.box(theme.trim,0,3.1,0,gate.width+.45,.30,.34,center);
      const door=s.box(gate.style==='lift'?'#77574b':theme.wood,0,1.46,-.025,gate.width-.15,2.87,.12,center);
      for(let i=1;i<5;i++)s.box(theme.trim,-gate.width*.5+i*gate.width/5,1.46,.06,.048,2.87,.047,center);
      door.name=gate.label;
    } else {
      const height = gate.h ?? Math.max(3.13,gate.width*.64+1.74);
      archFrame(ctx,center,gate.width,height,theme.trim);
      if(gate.style==='brick') {
        const brick=s.mesh(archShape(gate.width,height),surfaceMaterial(ctx,theme.wall,[gate.width,height],'brick'),
          0,0,.032,1,1,1,center);
        brick.name='3D 철도 승강장 벽';
        s.box(theme.trim,0,height+.33,.13,gate.width*.61,.29,.06,center);
      }
      if(gate.style==='trap') {
        const lid=s.box(theme.wood,0,.07,1.1,gate.width*.81,.17,2.14,center);
        lid.rotation.y=.06;
        s.box(theme.trim,0,.18,1.1,gate.width*.60,.053,.075,center);
      }
    }
  } else {
    for(const side of [-1,1]) pole(ctx,gate.x+gate.dz*side*gate.width*.55-gate.dx*.48,
      gate.z-gate.dx*side*gate.width*.55-gate.dz*.48,1.57);
  }
  if(gate.style!=='brick') {
    s.label(gate.label,gate.x-gate.dx*.31,gate.floorY+(wallStyle?4.29:2.12),gate.z-gate.dz*.31,
      Math.max(3.2,gate.width*.83),'#f3ddbf').name='Entrance label';
  }
  return center;
}

export function roomBoundary(ctx) {
  const { area, theme, s } = ctx;
  const ceiling=area.ceiling ?? 6.35;
  const floors=area.floors ?? [0];
  for(const [level, floorY] of floors.entries()) {
    const height=(floors[level+1] ?? ceiling)-floorY;
    for(const side of ['N','S','E','W']) {
      const isZ=side==='N'||side==='S';
      const dir=side==='N'||side==='W'?-1:1;
      const limit=isZ?area.depth/2:area.width/2;
      const span=isZ?area.width:area.depth;
      const gates=area.gates.filter(g=>g.side===side && g.floor===level
        && !(g.effect==='train'&&area.trainDoors));
      const openings=gates.map(g=>[g.offset-g.width/2,g.offset+g.width/2]).sort((a,b)=>a[0]-b[0]);
      const segments=[];
      let low=-span/2-.29;
      for(const [from,to] of openings) {
        if(from>low) segments.push([low,from]);
        low=Math.max(low,to);
      }
      segments.push([low,span/2+.29]);
      for(const [from,to] of segments) {
        const length=to-from;
        if(length<=0)continue;
        const middle=(from+to)/2;
        const x=isZ?middle:dir*limit;
        const z=isZ?dir*limit:middle;
        const width=isZ?length:.33;
        const depth=isZ?.33:length;
        s.solid(x,z,width,depth,floorY+height);
        s.colliders.at(-1).level=level;
        if(area.indoor && !area.openSides?.includes(side)) {
          const wall=s.box(theme.wall,x,floorY+height/2,z,width,height,depth);
          wall.material=area.theme==='royals'
            ? surfaceMaterial(ctx,'#975966',[length,height],'wallpaper')
            : surfaceMaterial(ctx,theme.wall,[length,height]);
          const foot=s.box(theme.trim,x,floorY+.20,z,width+.06,.30,depth+.08);
          const top=s.box(theme.trim,x,floorY+height-.22,z,width+.07,.20,depth+.10);
          foot.castShadow=top.castShadow=false;
        }
      }
    }
  }
  for(const gate of area.gates) {
    if(gate.effect==='train'&&area.trainDoors)continue;
    if(gate.effect!=='train')gateFrame(ctx,gate);
    if(gate.mode==='ride'){
      const x=gate.x+gate.dx*.14, z=gate.z+gate.dz*.14;
      s.solid(x,z,gate.dx?.29:gate.width,gate.dz?.29:gate.width,gate.floorY+3.47);
      s.colliders.at(-1).level=gate.floor;
    }
  }
  if(area.indoor && !area.openRoof) {
    const roof=s.box(theme.wood,0,ceiling+.075,0,area.width+.42,.15,area.depth+.42);
    roof.castShadow=false;
    roof.receiveShadow=false;
  }
}

export function pole(ctx,x,z,h=2.74,color=ctx.theme.lamp) {
  const {s,theme}=ctx;
  s.column(theme.wood,x,h*.48,z,.079,h*.96);
  s.column(theme.trim,x,.16,z,.156,.28);
  s.box(theme.wood,x,h+.12,z,.31,.12,.31);
  s.glow(color,x,h,z,.133);
}

export function chandelier(ctx,x,y,z,r,color=ctx.theme.lamp) {
  const {s,theme}=ctx;
  const ring=s.mesh(new THREE.TorusGeometry(r,.038,7,24),s.paint(theme.trim),x,y,z,1,1,1);
  ring.rotation.x=Math.PI*.5;
  ring.castShadow=false;
  s.column(theme.wood,x,y+.64,z,.026,1.27);
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7;
    s.glow(color,x+Math.cos(a)*r,y+.11,z+Math.sin(a)*r,.081);
  }
}

export function cabinet(ctx,x,z,width,{ rows=4, books=true, orbs=false, tint=ctx.theme.wood }={}) {
  const {s, theme}=ctx;
  const height=rows*.71+.23;
  const root=new THREE.Group();
  root.position.set(x,0,z);
  s.group.add(root);
  s.solid(x,z,width,.96,height);
  s.box(tint,0,height/2,0,width,height,.46,root);
  for(let i=0;i<rows;i++) {
    const top=.35+i*.71;
    s.box(theme.trim,0,top,.295,width,.055,.31,root);
    for(let j=0;j<Math.floor(width/.43);j++){
      const x1=-width/2+.24+j*.43;
      const color=['#d7ab84','#a6b8bd','#bd9794','#b3b77d','#ae99af'][(i+j)%5];
      if(orbs) s.glow(color,x1,top+.195,.34,.111+(j%3)*.025,root);
      else if(books) s.box(color,x1,top+.19,.33,.199,.32+.061*(j%3),.147,root);
      else s.column(color,x1,top+.21,.37,.097,.34+.056*(j%2),root);
    }
  }
  return root;
}

export function table(ctx,x,z,width,depth,height=.92,base=ctx.theme.wood) {
  const {s}=ctx;
  s.wall(base,x,height-.052,z,width,.135,depth);
  for(const dx of [-.38,.38])for(const dz of [-.34,.34]) {
    s.box(base,x+dx*width,height*.42,z+dz*depth,.15,height*.84,.14);
  }
}

export function paving(ctx,x,z,width,depth,color=ctx.theme.trim) {
  const path=ctx.s.box(color,x,.024,z,width,.039,depth);
  path.castShadow=false;
}

export function house(ctx,x,z,w,d,h,palette={}) {
  const {s,theme}=ctx;
  const wall=palette.wall??theme.wall, roof=palette.roof??theme.wood;
  const base=s.wall(wall,x,h/2,z,w,h,d);
  if(palette.texture) base.material=surfaceMaterial(ctx,wall,[w,h],palette.texture);
  s.roof(roof,x,h+h*.226,z,w*1.14,h*.51,d*1.125);
  for(const dx of [-.26,.26]){
    panel(ctx,{x:x+dx*w,y:h*.58,z:z+d/2+.052,w:w*.18,h:h*.41,view:true,color:theme.trim});
  }
  s.box(theme.wood,x,.88,z+d/2+.06,Math.max(.75,w*.2),1.75,.15);
}

export function facade(ctx, target, opts={}) {
  const gate=ctx.area.gates.find(g=>g.target===target);
  if(!gate) return;
  const {s,theme}=ctx;
  const { width=12, height=7.4, color=theme.wall, roof=theme.wood, levels=2 }=opts;
  const root=new THREE.Group();
  root.position.set(gate.x+gate.dx*.44,0,gate.z+gate.dz*.44);
  root.rotation.y=Math.atan2(-gate.dx,-gate.dz);
  s.group.add(root);
  const gap=gate.width+.29;
  const wing=(width-gap)/2;
  for(const side of [-1,1]) {
    const x=side*(gap+wing)/2;
    const panelWall=s.box(color,x,height/2,0,wing,height,.56,root);
    panelWall.material=surfaceMaterial(ctx,color,[wing,height]);
    for(let level=0;level<levels;level++){
      const y=1.96+level*2.2;
      const window=s.box(theme.lamp,x,y,.325,Math.min(wing*.47,1.38),1.31,.092,root);
      window.material=wetGlass;
      s.box(theme.trim,x,y-.77,.39,Math.min(wing*.55,1.60),.11,.19,root);
      s.box(theme.trim,x,y,.388,.07,1.31,.075,root);
    }
  }
  const lintel=3.20;
  const header=s.box(color,0,lintel+(height-lintel)/2,0,gap,height-lintel,.53,root);
  header.material=surfaceMaterial(ctx,color,[gap,height-lintel]);
  if(gap>4.6) header.position.y+=.52;
  s.box(theme.trim,0,height,0,width+.37,.21,1.02,root);
  s.roof(roof,0,height+.78,0,width*1.05,1.64,2.95,root);
  return root;
}

export function tree(ctx,x,z,size=2,snow=false) {
  const {s}=ctx;
  s.column('#665144',x,size*.67,z,size*.12,size*1.34);
  s.solid(x,z,size*.30,size*.30,size*1.6);
  for(let i=0;i<3;i++){
    const rad=size*(.82-i*.13);
    s.cone(snow?'#567179':'#466653',x,size*(1.03+i*.4),z,rad,size*1.4);
    if(snow)s.cone('#cfe4eb',x,size*(1.19+i*.4),z,rad*.89,size*1.27);
  }
}

export function water(ctx, x,z,w,d, color='#668c9e') {
  const sea=new THREE.MeshPhysicalMaterial({
    color, roughness:.24, metalness:.21, clearcoat:.65,
  });
  const shape=ctx.s.mesh(faceGeometry,sea,x,.025,z,w,d,1);
  shape.rotation.x=-Math.PI/2;
  shape.castShadow=false;
  ctx.s.solid(x,z,w,d,0);
}

export function bridge(ctx, x,z,w,d,height=.1,shade=ctx.theme.wood) {
  const {s,theme}=ctx;
  s.box(shade,x,height-.068,z,w,.15,d);
  for(const side of [-1,1]){
    const rail=x+side*w*.48;
    s.wall(theme.trim,rail,.52+height,z,.12,.91,d);
    s.box(theme.wood,rail,.96+height,z,.21,.14,d+.14);
  }
  if(d>5) {
    const list=Array.from({length:Math.floor(d/.66)},(_,i)=>[x,height+.013,z-d*.5+.44+i*.66]);
    s.repeatBoxes(shade,[w-.17,.035,.616],list,true);
  }
}

export function round(ctx, color, x,y,z, w,h,d, radius=.18) {
  const geom = new RoundedBoxGeometry(w,h,d,3,radius);
  return ctx.s.mesh(geom,ctx.s.paint(color),x,y,z,1,1,1);
}

export function propMarker(ctx,label,x,z,color=ctx.theme.lamp) {
  ctx.features.push({ label,x,z,color });
}

export function createLocation(group, spec, world) {
  const colliders=[];
  const s=createStage(group,colliders);
  const theme=THEMES[spec.theme];
  const ctx={ area:spec, theme, s, features:[], interactables:[], stairs:null, screen:null };
  const floor=s.box(theme.ground,0,(spec.groundY??0)-.123,0,spec.width+.3,.245,spec.depth+.3);
  floor.castShadow=false;
  if(spec.indoor)floor.material=surfaceMaterial(ctx,theme.ground,[spec.width,spec.depth],
    spec.theme==='spiritInside'||spec.theme==='oaken'?'wood':(theme.sheet==='smooth'?'smooth':'stone'));
  const hemisphere=new THREE.HemisphereLight(theme.lamp,theme.ground,theme.brightness);
  const sun=new THREE.DirectionalLight(theme.lamp,theme.brightness*(spec.indoor?.61:.83));
  sun.position.set(-8,13,7);
  group.add(hemisphere,sun);
  roomBoundary(ctx);
  spec.build(ctx);
  const trainBoards=createTrainBoards(ctx,world);
  return { ...ctx, group, colliders, sun, hemisphere, trainBoards };
}
