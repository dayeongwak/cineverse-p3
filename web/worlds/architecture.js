import { addFilmLocationEnhancements } from './film-location-enhancements.js';
import { addFilmSignatureDetails } from './film-signature-details.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage } from './stage.js';
import { floorFinish, wallFinish, finishMaterial } from './film-surfaces.js';
import { createFilmLighting } from './film-lighting.js';
import { decorateFilm } from './film-design.js';
import { decorateCinematicDetails } from './cinematic-polish.js';
import { decorateHeroLandmarks } from './hero-landmarks.js';
import { decorateFilmSetpieces } from './film-setpieces.js';
import { animatedWater } from './world-effects.js';
import { createTrainBoards, collectTrainRoutes } from './train-boarding.js';
import { placePipe } from './warp-pipe.js';
import { addEdgeContinuity } from './edge-continuity.js';
import { isAbstractPeachCastleGate } from './peach-castle-entry.js';
import { addFilmSkyDetails } from './film-sky-details.js';
import { shouldBuildAutomaticDoor } from './automatic-door-policy.js';

const palette = (sky, ground, wall, trim, wood, lamp, fog, brightness, sheet) =>
  ({ sky, ground, wall, trim, wood, lamp, fog, brightness, sheet });

export const THEMES = {
  london: palette('#a7b0b8','#716762','#84736c','#ae9581','#65524b','#ffd8ab',.023,1.42,'brick'),
  alley: palette('#9c9baf','#726863','#88776e','#b19476','#634a43','#efc998',.023,1.32,'brick'),
  train: palette('#9da5ad','#8e8176','#675c62','#b09276','#553e42','#ffd8a5',.022,1.52,'brick'),
  school: palette('#515968','#81786e','#887968','#b8a182','#665143','#ffdda8',.019,1.25,'stone'),
  library: palette('#514257','#826b5e','#796256','#af9271','#5c3d33','#ffcf96',.025,1.16,'wood'),
  dungeon: palette('#444552','#645d58','#66636a','#8f806c','#51434d','#eecea6',.028,1.12,'stone'),
  forest: palette('#435258','#556953','#52634f','#78846c','#6a5542','#f1c875',.025,1.1,'stone'),
  lake: palette('#2d4156','#61706c','#6b7480','#ac9782','#60544e','#f3ce91',.021,1.13,'stone'),
  spiritRoad: palette('#8e8275','#837659','#96755f','#c49b75','#87594b','#ffd49c',.023,1.31,'stone'),
  spiritNight: palette('#403c54','#746052','#894c3e','#bd875f','#604551','#ffbc82',.021,1.16,'wood'),
  spiritInside: palette('#665564','#9a755e','#935d48','#d4b58b','#643f37','#ffca87',.022,1.26,'wood'),
  spiritBoiler: palette('#4a3d45','#755449','#6e4d46','#b68662','#594448','#ff9b54',.030,1.05,'brick'),
  spiritMarsh: palette('#938598','#8a8c7c','#8d786a','#cab291','#605963','#ffceaa',.026,1.21,'wood'),
  inside: palette('#a28cbe','#c8bcdd','#9986b6','#e2d1e9','#a584b0','#fdedce',.016,1.42,'smooth'),
  mind: palette('#947eb3','#b3a3d0','#8e7ca5','#e3c4e8','#9673a9','#fce0a5',.017,1.43,'smooth'),
  darkMind: palette('#655e7a','#8c7d9f','#655f80','#ada0c2','#766285','#d6a4d2',.027,1.08,'smooth'),
  marioMeadow: palette('#75c8f4','#42b653','#f5bbcf','#ffe8bf','#b47356','#fff8ed',.003,1.26,'smooth'),
  marioCastle: palette('#edd7ec','#f8e4d7','#efb6c6','#fff2e0','#c28a78','#ffe0ac',.010,1.41,'stone'),
  marioJungle: palette('#79c9dc','#64a46c','#689668','#e6d69c','#816246','#fff3d8',.010,1.40,'wood'),
  marioSpace: palette('#29265d','#514682','#685483','#d5c0fb','#7a61b0','#ffeab1',.005,1.36,'smooth'),
  marioVolcano: palette('#70354b','#4d3448','#564152','#d2876d','#594151','#ffc36e',.015,1.47,'stone'),
  arendelle: palette('#a5d2e7','#b5c8bb','#b9a393','#e1c8a3','#82695a','#ffe6bd',.013,1.48,'wood'),
  royals: palette('#b5ced9','#ab9682','#bbae9e','#e3d0b2','#786165','#ffe0a8',.014,1.42,'stone'),
  snow: palette('#bad9eb','#e4f0f5','#a8c9de','#f1fcff','#94b4c5','#f4fbff',.018,1.49,'stone'),
  ice: palette('#9cd3f3','#bedef0','#8dc9ee','#e7faff','#8dc7e4','#effdff',.011,1.48,'smooth'),
  oaken: palette('#a0b6bf','#9b785c','#916a54','#d2ac83','#694e41','#ffcc91',.022,1.37,'wood'),
};

const faceGeometry = new THREE.PlaneGeometry(1,1);
const archCache = new Map();
const wetGlass = new THREE.MeshPhysicalMaterial({
  color:'#a1c5d5', metalness:.19, roughness:.28, clearcoat:.72, side:THREE.DoubleSide,
});

export function surfaceMaterial(ctx,color,size,kind=ctx.theme.sheet) {
  return kind==='smooth'?ctx.s.paint(color):finishMaterial(color,size,kind);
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
  center.material=finishMaterial(color,[w,d],'fabric');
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
  // The Peach Castle's visible entrance is built inside the mushroom plaza.
  // The northern map-edge gate is a logical transition for E/the world map,
  // NOT a second door behind the castle; it must never draw a ghost arch.
  if (isAbstractPeachCastleGate('mario', ctx.area.id, gate)) return null;
  // These two are the SAME solid-looking magical pillar, not hinged arches.
  // Their real E/walk-through transition remains the existing gate trigger.
  if ((ctx.area.id === 'kingsCross' && gate.target === 'platform') ||
      (ctx.area.id === 'platform' && gate.target === 'kingsCross')) return null;
  const wallStyle = ctx.area.indoor || ['brick','ice','gate','lift','rail','boat','trap'].includes(gate.style);
  const { s, theme } = ctx;
  if(gate.style==='pipe'){
    const pipe=placePipe(s,gate);
    const label=s.label(gate.label,gate.x-gate.dx*.99,3.24,gate.z-gate.dz*.99,4.37,'#e6ffca');
    label.rotation.y=Math.atan2(-gate.dx,-gate.dz);
    return pipe;
  }
  // A clear luminous threshold helps players locate valid doors without
  // expensive point lights or per-frame animations. It has no collider.
  const stripeColor = gate.effect === 'train' ? '#aedcf7' :
    gate.mode === 'ride' ? '#ffdd9b' : '#a5e8ce';
  const stripe = s.box(stripeColor,
    gate.x-gate.dx*.48, gate.floorY+.052, gate.z-gate.dz*.48,
    gate.dz ? Math.max(.28,gate.width-.42) : .23, .044,
    gate.dx ? Math.max(.28,gate.width-.42) : .23);
  stripe.material = s.paint(stripeColor, true);
  stripe.castShadow = stripe.receiveShadow = false;
  const center = new THREE.Group();
  center.position.set(gate.x - gate.dx*.05,gate.floorY,gate.z - gate.dz*.05);
  center.rotation.y = Math.atan2(-gate.dx,-gate.dz);
  s.group.add(center);
  if (wallStyle && gate.style !== 'open') {
    if (gate.style==='lift' || gate.style==='rail' || gate.style==='boat') {
      for(const side of [-1,1]) s.box(theme.trim,side*(gate.width*.5+.15),1.54,0,.27,3.08,.34,center);
      s.box(theme.trim,0,3.1,0,gate.width+.45,.30,.34,center);
      const movingPanel=new THREE.Group();
      movingPanel.name='Automatic sliding door';
      center.add(movingPanel);
      const door=s.box(gate.style==='lift'?'#77574b':theme.wood,0,1.46,-.025,gate.width-.15,2.87,.12,movingPanel);
      for(let i=1;i<5;i++)s.box(theme.trim,-gate.width*.5+i*gate.width/5,1.46,.06,.048,2.87,.047,movingPanel);
      door.name=gate.label;
      if (shouldBuildAutomaticDoor(gate,ctx.area)) {
        (s.group.userData.autoDoors??=[]).push({gate,kind:'slide',panel:movingPanel,open:0});
      }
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
      if (shouldBuildAutomaticDoor(gate,ctx.area)) {
        const width=Math.min(3.2,Math.max(1.25,gate.width-.32));
        const doorHeight=Math.min(2.72,Math.max(2.45,height-.42));
        const half=width*.5;
        const hinges=[];
        for(const side of [-1,1]) {
          const hinge=new THREE.Group();
          hinge.position.set(side*half,0,.045);
          hinge.name='Automatic door hinge';
          center.add(hinge);
          const panel=s.box(theme.wood,-side*half*.5,doorHeight*.5,0,
            half-.018,doorHeight,.10,hinge);
          panel.name='Automatic door leaf';
          panel.material=surfaceMaterial(ctx,theme.wood,[half,doorHeight],'wood');
          const rail=s.box(theme.trim,-side*half*.5,.74,.073,
            half*.76,.044,.015,hinge);
          rail.castShadow=false;
          hinges.push(hinge);
        }
        (s.group.userData.autoDoors??=[]).push({gate,kind:'hinge',hinges,open:0});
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
      // Station railway portal apertures are real holes in the wall AND its
      // collision boundary, not an overlapping decorative tunnel mesh.
      const railSlots = area.railOpenings?.[side] ?? [];
      const openings = [
        ...gates.map(g => [g.offset - g.width / 2, g.offset + g.width / 2]),
        ...railSlots.map(slot => [slot.offset - slot.width / 2, slot.offset + slot.width / 2]),
      ].sort((a, b) => a[0] - b[0]);
      const segments=[];
      let low=-span/2-.29;
      for(const [from,to] of openings) {
        if(from>low) segments.push([low,from]);
        low=Math.max(low,to);
      }
      segments.push([low,span/2+.29]);
      if ((area.id === 'kingsCross' || area.id === 'platform') && railSlots.length) {
        for (const slot of railSlots) {
          const xEdge = isZ ? slot.offset : dir * limit;
          const zEdge = isZ ? dir * limit : slot.offset;
          const lintel = s.box('#ac9078', xEdge, 6.55, zEdge,
            isZ ? slot.width + .30 : .62, .36,
            isZ ? .62 : slot.width + .30);
          lintel.name = 'Train tunnel open arch lintel';
          lintel.castShadow = false;
        }
      }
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
            : surfaceMaterial(ctx,theme.wall,[length,height],wallFinish(area.theme,theme.sheet));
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
  path.material=finishMaterial(color,[width,depth],floorFinish(ctx.area.theme));
}

export function house(ctx,x,z,w,d,h,palette={}) {
  const {s,theme}=ctx;
  const wall=palette.wall??theme.wall, roof=palette.roof??theme.wood;
  const base=s.wall(wall,x,h/2,z,w,h,d);
  if(palette.texture) base.material=surfaceMaterial(ctx,wall,[w,h],palette.texture);
  if (palette.gable) {
    const eave=w*.57, ridge=h*.42, span=d*1.15;
    const slope=Math.hypot(eave,ridge), tile=finishMaterial(roof,[slope,span],'shingle');
    for (const side of [-1,1]) {
      const slopeMesh=s.box(roof,x+side*eave*.5,h+ridge*.5,z,slope,.12,span);
      slopeMesh.rotation.z=-side*Math.atan2(ridge,eave);
      slopeMesh.material=tile;
    }
    const end=new THREE.Shape();
    end.moveTo(-eave,0);
    end.lineTo(0,ridge);
    end.lineTo(eave,0);
    end.closePath();
    const triangle=new THREE.ShapeGeometry(end);
    for (const side of [-1,1]) {
      const gable=s.mesh(triangle,s.paint(wall),x,h,z+side*d*.51,1,1,1);
      gable.rotation.y=side>0?0:Math.PI;
    }
  } else s.roof(roof,x,h+h*.226,z,w*1.14,h*.51,d*1.125);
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
  const sea=finishMaterial(color,[w,d],'water');
  ctx.s.effects.push(t=>{sea.map.offset.set(t*.011,t*.007);});
  if(ctx.area.theme.startsWith('spirit'))animatedWater(ctx.s,sea,x,z,w,d);
  else {
    const shape=ctx.s.mesh(faceGeometry,sea,x,.025,z,w,d,1);
    shape.rotation.x=-Math.PI/2;
    shape.castShadow=false;
  }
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
  const s=createStage(group,colliders,THEMES[spec.theme]);
  const theme=THEMES[spec.theme];
  const ctx={ area:spec, theme, s, features:[], interactables:[], stairs:null, screen:null, trainBodies:[] };
  // Floor used to overhang each room by 0.15 m on every edge. Once actual
  // neighbouring 3D rooms are shown together this causes coplanar overlap and
  // flickering (Z-fighting) at their shared doorway. Exact footprints meet
  // edge-to-edge; the separate scenic approach fills distant unloaded views.
  const [width,depth,x=0,z=0]=spec.platform??[spec.width,spec.depth];
  const floor=s.box(theme.ground,x,(spec.groundY??0)-.123,z,width,.245,depth);
  floor.castShadow=false;
  floor.material=finishMaterial(theme.ground,[width,depth],floorFinish(spec.theme));
  const lighting=createFilmLighting(group,spec,theme);
  group.userData.filmLighting=lighting;
  roomBoundary(ctx);
  spec.build(ctx);
  // Every outdoor doorway retains a short scenic continuation even before its
  // neighbouring room has been streamed. The actual neighbour replaces this
  // decorative fallback near the gate (room-vista.js).
  if (!spec.indoor) addEdgeContinuity(ctx,world);
  const trainBoards=createTrainBoards(ctx,world);
  decorateFilm(ctx,world);
  addFilmSkyDetails(ctx,world);
  // Removed optional art-detail stack to stabilize FPS and visual clarity.
  decorateHeroLandmarks(ctx,world);
  decorateFilmSetpieces(ctx,world);
  addFilmLocationEnhancements(ctx,world);
  addFilmSignatureDetails(ctx,world);
  const trainRoutes=collectTrainRoutes(trainBoards,ctx.trainBodies);
  return { ...ctx, group, colliders, lighting, trainBoards, trainRoutes };
}
