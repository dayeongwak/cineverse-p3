import { addIceHallCraftPass } from './film-hero-craft-pass.js';
import * as THREE from 'three';
import { createElsaIcePalace } from './elsa-ice-palace.js';
import { addArendelleFilmArchitecture } from './film-reference-architecture.js';
import { addArendelleCourtyardDepth, addIceHallDepth } from './cinematic-geometry-pass.js';
import { addIceHallHeroDetails } from './hero-scene-detail-pass.js';
import { addIceHallFilmMaterialPass } from './film-hero-material-pass.js';
import { area, end as gate, link, layout, stop } from './layout-model.js';
import { archFrame, bridge, cabinet, carpet, chandelier, facade, house, panel,
  paving, planks, pole, propMarker, round, table, tree, water } from './architecture.js';

const copper='#5b918e';
const gold='#d9ba89';
const pine='#63836a';
const turquoise='#8fc3d0';
const violet='#9b88af';

function woodenBoat(s,x,z,length,color) {
  const hull=s.ball(color,x,.36,z,.87,.32,length*.5);
  hull.castShadow=false;
  s.column('#b08c71',x,1.4,z,.075,2.63);
  const sail=new THREE.Shape();
  sail.moveTo(0,0);
  sail.lineTo(0,1.8);
  sail.quadraticCurveTo(1.67,.61,1.85,0);
  sail.closePath();
  s.mesh(new THREE.ShapeGeometry(sail),new THREE.MeshStandardMaterial({
    color:'#dbcdba',side:THREE.DoubleSide,
  }),x+.05,1.1,z,1,1,1).rotation.y=Math.PI/2;
}

function fjordRidge(s,x,z,scale,shade){
  const ridge=new THREE.DodecahedronGeometry(1,0);
  const rock=s.mesh(ridge,s.paint(shade),x,scale*.34,z,scale*.83,scale,scale*.71);
  rock.rotation.y=x;
  const peak=s.mesh(ridge,s.paint('#c1d8e1'),x,scale*.73,z,scale*.54,scale*.63,scale*.57);
  peak.rotation.copy(rock.rotation);
  rock.castShadow=peak.castShadow=false;
}

function market(ctx) {
  const {s,area}=ctx;
  water(ctx,13.1,0,10.12,area.depth,'#7eacbd');
  paving(ctx,0,-.5,5.52,area.depth,'#b8aa8d');
  // The town square physically meets the stone causeway at its north edge.
  // Same width, profile and shade on both sides of the map-room seam.
  bridge(ctx,0,-11.50,6.2,6.0,.105,'#adaba1');
  for(const [i,z] of [-10.7,-4.1,2.6,9.4].entries()){
    house(ctx,-8.44,z,4.82,4.45,5.28-i*.17,{wall:['#b17c6e','#d0ad83','#8aa699','#8b9aa9'][i],roof:copper,texture:'wood',gable:true});
    pole(ctx,-3.77,z,3.13);
    if(i%2)continue;
    table(ctx,4.50,z,2.75,1.17,1.02,'#9b785e');
    s.box('#a2736a',4.50,2.09,z,3.22,.09,1.44);
    for(const x of [3.1,5.9])s.column('#957662',x,1.12,z,.067,2.22);
  }
  woodenBoat(s,12.15,-6.1,5.8,'#876b63');
  woodenBoat(s,16.35,5.6,7.6,'#977b66');
  // The ferry map gate is on the WEST shore, whereas the original bay only
  // existed on the east. Give the ferry a visible timber landing and fjord on
  // the west too. Keep the water decorative: blocking this gate would strand
  // the player before the existing E/boat journey interaction.
  const westWater=s.mesh(new THREE.PlaneGeometry(13.0,22.0),
    new THREE.MeshStandardMaterial({color:'#7eacbd',roughness:.30,metalness:.07,
      side:THREE.DoubleSide}),-23.6,.011,10.95,1,1,1);
  westWater.rotation.x=-Math.PI/2;
  westWater.castShadow=false;
  westWater.name='Arendelle west-side ferry fjord';
  const jetty=s.box('#815f54',-16.2,.075,11.58,5.0,.14,3.55);
  jetty.castShadow=false;
  jetty.name='West ferry boarding pier';
  for(const x of [-17.8,-15.7,-13.8]) {
    s.box('#b19680',x,.155,9.91,.055,.022,.18).castShadow=false;
    s.box('#b19680',x,.155,13.26,.055,.022,.18).castShadow=false;
  }
  const basin=s.box('#80a5bd',31.7,-.16,-4,31,.12,48);
  basin.castShadow=false;
  for(const [x,z,size] of [[25,-17,8.34],[32,-13,9.51],[30,-24,12.8],[37,-3,8.4],[39,-24,15.37]])
    fjordRidge(s,x,z,size,'#8fabb9');
  propMarker(ctx,'아렌델 시장과 항구',3.5,-2.6);
}

function causeway(ctx) {
  const {s,area}=ctx;
  for(const side of [-1,1]){
    water(ctx,side*9.25,0,12.37,area.depth,'#78a6bc');
    s.box('#96bac8',side*8.68,.041,-8.55,3.9,.081,1.21);
  }
  bridge(ctx,0,0,6.2,area.depth,.105,'#adaba1');
  for(const z of [-9.65,-3.2,3.3,9.67]) {
    pole(ctx,-3.20,z,2.7,'#f0d8aa');
    pole(ctx,3.2,z,2.7,'#f0d8aa');
  }
  propMarker(ctx,'피오르를 건너는 성 다리',0,0);
}

function courtyard(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,8.30,25.6,'#beb3a2');
  // Continue the same stone bridge through the southern castle landing.
  bridge(ctx,0,12.20,6.2,3.60,.105,'#adaba1');
  // The docks connect to the west approach, not to a blank castle wall.
  paving(ctx,-10.45,4.11,13.36,4.82,'#b1a398');
  // A wooden dock threshold meets the incoming deck at the same elevation.
  // The stone approach changes into timber before the side entrance instead
  // of switching colours across the streamed room boundary.
  s.box('#815f54',-15.30,.083,4.11,3.40,.086,4.82);
  for(let x=-16.80;x<=-13.95;x+=.66) {
    s.box('#ad907e',x,.135,4.11,.038,.014,4.58).castShadow=false;
  }
  for(const side of [-1,1]){
    const x=side*10.3;
    s.column('#aa9b8e',x,3.749,-9.54,2.18,7.5);
    s.solid(x,-9.54,4.36,4.36,7.5);
    s.cone('#518d8c',x,8.89,-9.54,2.38,2.92);
    s.column(gold,x,10.54,-9.54,.071,.6);
    if (side === -1) {
      // Leave a real visible gap at the side entrance to the docks.
      for(const [zStart,zEnd] of [[-9.71,1.98],[6.24,10.89]]) {
        s.box('#ab9b8d',side*13.7,2.35,(zStart+zEnd)/2,
          1.33,4.70,zEnd-zStart);
      }
    } else {
      s.box('#ab9b8d',side*13.7,2.35,.59,1.33,4.70,20.60);
    }
    for(const z of [-4.60,4.70]) {
      s.column('#828b77',side*5.56,.3,z,1.77,.6);
      s.ball(pine,side*5.56,.67,z,1.65,.22,1.65);
    }
  }
  // Arendelle's central keep is backed by full-depth wings and an asymmetric
  // turret line. The building no longer reads as an isolated facade.
  for(const side of [-1,1]){
    const wingHeight=side<0?8.2:7.35;
    s.box('#b2a49a',side*10.95,wingHeight*.5,-14.9,6.55,wingHeight,5.3,undefined,'stone');
    s.box('#e5d4ba',side*10.95,wingHeight+.10,-14.9,6.72,.20,5.4,undefined,'stone');
    s.roof('#4d8e87',side*10.95,wingHeight+1.18,-14.9,6.9,2.32,5.65);
    const r=side<0?1.67:1.37;
    const towerX=side*14.75;
    const towerH=side<0?11.7:10.6;
    s.column('#afa39c',towerX,towerH*.5,-16.15,r,towerH,undefined,'stone');
    s.cone('#518e8d',towerX,towerH+1.78,-16.15,r*1.15,3.55);
    for(const y of [3.4,5.65]){
      const window=s.box('#87a9bf',side*10.95,y,-12.17,.66,1.12,.09,undefined,'glass');
      window.castShadow=false;
      s.box('#e1d0b1',side*10.95,y,-12.10,.075,1.16,.07).castShadow=false;
    }
  }
  const front=facade(ctx,'foyer',{width:17.5,height:9.2,color:'#ab9b91',roof:'#756f83',levels:3});
  s.roof('#497d81',0,10.82,0,18.1,2.52,4.8,front);
  addArendelleFilmArchitecture(s.group);
  addArendelleCourtyardDepth(s.group);
  s.label('아렌델 성',0,6.07,-12.8,2.96);
  propMarker(ctx,'성 정문',0,-12.55);
}

function foyer(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.8,5.95,16.88,'#956a75',gold);
  for(const x of [-7.8,7.8])for(const z of [-6.71,-1.8,4.1,7.72]) {
    s.column('#bdad9b',x,3.74,z,.37,7.48);
    s.box('#dbb995',x,7.28,z,.98,.29,.97);
  }
  for(const x of [-1.5,1.5]) {
    s.wall('#a08f83',x,.19,-5.66,2.56,.38,2.6);
    s.box('#b7a397',x,.421,-5.66,2.60,.082,2.62);
  }
  chandelier(ctx,0,6.45,.45,2.07,'#ffe2b0');
  propMarker(ctx,'성 중앙 현관',0,0);
}

function chapel(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.47,3.82,16.75,'#a16c77','#c7ac82');
  for(const side of [-1,1])for(const z of [-3.6,-.6,2.39,5.38,8.16]){
    s.wall('#886d5d',side*5.56,.48,z,4.21,.89,.73);
    s.box('#7b6260',side*5.56,1.03,z+.29,4.21,.46,.19);
  }
  s.wall('#b49b92',0,.38,-7.75,7.98,.76,3.46);
  table(ctx,0,-8.05,3.45,1.32,1.23,'#8d7164');
  panel(ctx,{x:0,z:-10.88,y:4.37,w:4.58,h:5.9,view:true,color:'#caad90'});
  s.box('#9b806d',0,4.65,-10.6,.125,3.17,.123);
  s.box('#9b806d',0,5.18,-10.6,1.71,.125,.123);
  for(const z of [-4.55,4.55])chandelier(ctx,0,5.82,z,1.49,'#ffe2b0');
  propMarker(ctx,'대관식 제단',0,-8.05);
}

function ballroom(ctx) {
  const {s}=ctx;
  planks(ctx,'#ad8d78');
  carpet(ctx,0,1.5,10.81,13.67,'#93697a',gold);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const motif=s.box('#b5918d',Math.cos(a)*3.31,.065,1.5+Math.sin(a)*3.31,.57,.022,.17);
    motif.rotation.y=-a;
  }
  for(const x of [-10.85,10.85])for(const z of [-6.30,-1.1,4.22,9.3]) {
    panel(ctx,{x,z,y:4.21,w:2.67,h:5.46,face:-Math.sign(x)*Math.PI/2,view:true,color:'#d4b69a'});
    s.box('#a77d86',x-Math.sign(x)*.14,4.4,z+1.45,.16,5.60,.25);
  }
  for(const z of [-6.3,1.1,7.3])chandelier(ctx,0,6.42,z,1.79,'#ffe1b2');
  table(ctx,-7.3,-7.02,3.19,1.32,1.05,'#94736f');
  propMarker(ctx,'대관식 연회장',0,1.5);
}

function gallery(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.35,3.63,12.89,'#987173',gold);
  for(const side of [-1,1])for(const [i,z] of [-5.2,.1,5.36].entries()) {
    panel(ctx,{x:side*6.87,z,y:3.44,w:2.82,h:3.44,face:-side*Math.PI/2,view:false,color:gold});
    const color=['#a98c86','#959bac','#b29586'][i];
    s.ball(color,side*6.48,3.34,z,.07,.72,.47);
    s.ball('#d1b39c',side*6.47,4,z,.07,.34,.31);
  }
  chandelier(ctx,0,5.04,0,1.25);
}

function bedroom(ctx) {
  const {s}=ctx;
  carpet(ctx,0,1.42,6.8,8.87,'#8a8276',gold);
  s.wall('#9b7d70',-3.82,.54,-5.28,3.39,1.07,3.2);
  round(ctx,'#b8bdac',-3.82,1.12,-5.28,3.26,.23,3.0,.111);
  round(ctx,'#ddcbbb',-3.82,1.26,-6.08,2.44,.21,.57,.083);
  table(ctx,4.13,-4.88,2.62,1.32,1.13,'#967065');
  panel(ctx,{x:0,z:-7.54,y:3.93,w:3.71,h:4.69,view:true});
  cabinet(ctx,4.28,-6.75,3.10,{rows:4});
}

function docks(ctx) {
  const {s,area}=ctx;
  water(ctx,-8.44,0,12.12,area.depth,'#7e9bae');
  water(ctx,8.44,0,12.12,area.depth,'#7e9bae');
  bridge(ctx,0,0,4.82,area.depth,.125,'#815f54');
  woodenBoat(s,-5.25,3.6,6.36,'#82665f');
  woodenBoat(s,8.45,-4.9,8.3,'#856f69');
  for(const side of [-1,1])for(const z of [-7.10,3.10])pole(ctx,side*2.25,z,2.56);
  propMarker(ctx,'성 전용 선착장',0,0);
}


function snowForest(ctx) {
  const {s,area}=ctx;
  paving(ctx,0,0,5.2,area.depth,'#cadde4');
  for(const side of [-1,1])for(let i=0;i<12;i++){
    const z=-12.7+(i*4.17)%25.5;
    const x=side*(5.0+(i*2.17)%10.21);
    tree(ctx,x,z,1.42+(i%4)*.36,true);
    s.ball('#c1d6de',side*(3.92+i%3),.19,z-.85,1.42,.27,.98);
  }
  propMarker(ctx,'눈 덮인 숲길',0,-2.4);
}

function tradingPost(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,4.63,19,'#ccd5d6');
  const front=facade(ctx,'shop',{width:14.6,height:6.47,color:'#a17b63',roof:'#745d56',levels:1});
  s.box('#f5faff',0,7.21,.05,14.85,.20,2.64,front);
  for (let i=-3;i<=3;i++) s.ball('#f7fcff',i*1.84,7.37,.06,.95,.14,1.02,front).castShadow=false;
  for(const x of [-8.06,8.06])tree(ctx,x,0,2.19,true);
  pole(ctx,-2.26,2.92,3.02,'#edbf8d');
  s.label('WANDERING OAKEN’S',0,4.73,-9.36,4.27,'#ffe5bb');
}

function shop(ctx) {
  const {s}=ctx;
  planks(ctx,'#ad8969');
  carpet(ctx,0,2.7,4.7,6.52,'#917067',gold);
  s.wall('#9f785f',0,.63,-3.65,7.58,1.25,1.36);
  cabinet(ctx,0,-7.08,8.38,{rows:5,books:false,tint:'#8d6856'});
  panel(ctx,{x:7.31,z:2.9,y:3.33,w:3.37,h:3.91,face:-Math.PI/2,view:true});
  const stove=s.column('#594f50',-5.92,1.0,-.89,.73,1.98);
  stove.name='오큰의 난로';
  s.solid(-5.92,-.89,1.46,1.43,2.14);
  s.box('#eb9663',-5.92,1.02,-.16,.54,.45,.096).material=s.paint('#eb9663',true);
  s.column('#6e5955',-5.92,2.8,-.89,.13,1.74);
  s.cylinderLight(-5.9,1.39,-.08,'#f8a367',6.5,6.4);
  chandelier(ctx,0,4.50,1.6,1.06,'#ffd397');
  propMarker(ctx,'산장 상점 난로와 카운터',0,-3.65);
}

function iceField(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,ctx.area.width-1.2,ctx.area.depth-.5,'#a7c9dc');
  for(const x of [-7.5,7.5])for(const z of [-6,0,6.5]) {
    const ice=s.wall('#93bed5',x,.42,z,2.67,.84,1.65);
    ice.material=new THREE.MeshPhysicalMaterial({color:'#9abed2',metalness:.08,roughness:.20,clearcoat:.75});
    const cap=s.box('#cbdde7',x,.88,z,2.37,.079,1.39);
    if(x===7.5&&z===0)ctx.levitation={x,z,parts:[ice,cap]};
  }
  const sledge=s.wall('#8d6d68',-3.83,.24,5.24,1.35,.45,3.36);
  sledge.name='얼음 운반 썰매';
  for(const side of [-1,1])s.box('#675b64',-3.83+side*.66,.085,5.24,.103,.104,3.75);
  propMarker(ctx,'얼음 채집 자국',7.5,0);
}

function trollValley(ctx) {
  const {s}=ctx;
  for(let i=0;i<26;i++){
    const a=i*.2417,r=6.70+i%5*1.16;
    const x=Math.cos(a)*r,z=Math.sin(a)*r*.95;
    const rock=s.mesh(new THREE.DodecahedronGeometry(1,0),s.paint(i%3?'#87938f':'#a6ada5'),x,.52+i%6*.22,z,.90+i%4*.25,.79+i%3*.31,1);
    rock.rotation.y=a;
    s.solid(x,z,1.62+i%4*.27,1.69,1.73);
  }
  paving(ctx,0,.49,4.9,22,'#b6c2bb');
  propMarker(ctx,'트롤 바위 원',0,-2.15);
}

function iceMaterial(color) {
  return new THREE.MeshPhysicalMaterial({color, roughness:.24, metalness:.16,
    clearcoat:.85, clearcoatRoughness:.14, transparent:true, opacity:.78, depthWrite:false});
}

function crystal(ctx,x,y,z,r,h,color=turquoise) {
  const ge=new THREE.CylinderGeometry(r*.46,r,h,6,1);
  const form=ctx.s.mesh(ge,iceMaterial(color),x,y,z,1,1,1);
  form.castShadow=false;
  return form;
}

function northMountain(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,5.7,ctx.area.depth,'#c2d7e1');
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const x=side*(5.9+i%3*3.05),z=9.4-i*3.71;
      const mass=s.mesh(new THREE.DodecahedronGeometry(1,0),s.paint(i%2?'#a2becd':'#b4cbd8'),x,2+i*.35,z,2.48,2.54+i*.44,2.12);
      mass.rotation.y=i*.53;
      s.solid(x,z,4.0,3.45,5+i*.5);
      if(i%2)crystal(ctx,x,4.3+i*.75,z,1.38,3.6,violet).rotation.z=side*.15;
    }
  }
  const palace=facade(ctx,'iceHall',{width:18,height:10.4,levels:3,color:'#a1c9e0',roof:'#83b5d4'});
  for(const [i,x] of [-7.2,-4.9,-2.4,0,2.4,4.9,7.2].entries()){
    const h=9.3+Math.sin(i*Math.PI/6)*6.0;
    const shard=s.cone(i%2?'#a0c1e1':'#84bad8',x,h*.5+.44,.23,1.6,h,palace);
    shard.material=iceMaterial(i%2?'#c6d5ee':'#9ecbe4');
    shard.castShadow=false;
  }
  // Live castle-building show, triggered by talking with Elsa outside.
  // The old gate remains accessible throughout the construction.
  ctx.elsaCastle = createElsaIcePalace({ s, facade: palace });
  s.label('눈꽃 마법의 북쪽 산 · 엘사의 이야기', -1.85, 2.75, 4.7, 4.7, '#d7f5ff');
  propMarker(ctx,'얼음궁전 정문',0,-13.27);
}

function snowflake(ctx,y=.021,z=0,radius=4.27) {
  const {s}=ctx;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const arm=s.box('#e4f5f9',Math.sin(a)*radius*.5,y,z+Math.cos(a)*radius*.5,.119,.024,radius);
    arm.rotation.y=a;
    for(const side of [-1,1])for(const f of [.56,.81]){
      const branch=s.box('#d6ebf1',Math.sin(a)*radius*f+.33*Math.sin(a+side*1.2),
        y+.007,z+Math.cos(a)*radius*f+.33*Math.cos(a+side*1.2),.10,.026,.72);
      branch.rotation.y=a+side*1.20;
    }
  }
}

function iceHall(ctx) {
  const {s}=ctx;
  snowflake(ctx,.031,1.16);
  for(const side of [-1,1]) {
    for(const z of [-10.2,-5.11,0,5.14,10.10]) {
      crystal(ctx,side*9.32,3.89,z,.81,7.80,side<0?'#5abce7':'#998bcc');
      panel(ctx,{x:side*11.53,z,y:4.22,w:2.50,h:6.9,face:-side*Math.PI/2,view:true,color:'#8ac9ea'});
    }
  }
  const stairs=[];
  const rise=ctx.area.floors[1];
  for(const side of [-1,1]) {
    const x=side*6.04,z=-2.14;
    const vector=new THREE.Vector2(side*2.22-x,-10.37-z);
    const length=vector.length(),yaw=Math.atan2(-vector.x,-vector.y),steps=14;
    const root=new THREE.Group();
    root.position.set(x,0,z);
    root.rotation.y=yaw;
    s.group.add(root);
    for(let i=0;i<steps;i++){
      const y=(i+1)*rise/steps;
      const stepZ=-(i+.5)*length/steps;
      s.box(i%2?'#84c2e1':'#9ad6ef',0,y-.09,stepZ,2.55,.18,length/steps+.026,root);
      for(const dx of [-1.26,1.26])s.column('#c5f2ff',dx,y+.42,stepZ,.056,.83,root);
    }
    for(const dx of [-1.26,1.26]) {
      const rail=s.box('#b5eafd',dx,rise/2+.86,-length/2,.09,.10,Math.hypot(length,rise),root);
      rail.rotation.x=Math.atan(rise/length);
    }
    stairs.push({from:0,to:1,x,z,yaw,length,steps,swing:0,root});
  }
  s.box('#79bee3',0,rise-.115,-10.75,16.5,.23,2.50);
  s.box('#c3efff',0,rise+.43,-9.50,1.38,.87,.16);
  for(const side of [-1,1])s.box('#8ec6e8',side*6.17,rise+.43,-9.50,3.91,.87,.16);
  ctx.stairs={floors:ctx.area.floors,links:stairs,decks:[null,{x:[-8.12,8.12],z:[-11.99,-9.55]}]};

  const arch=new THREE.Group();
  arch.position.set(0,rise,-11.04);
  s.group.add(arch);
  archFrame(ctx,arch,6.14,6,'#8ec9ec',.37);
  chandelier(ctx,0,8.09,.74,2.81,'#b0eaff');
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    const dx=Math.cos(angle),dz=Math.sin(angle);
    const branch=s.box('#b4e8fb',dx*1.55,7.87,.74+dz*1.55,2.22,.11,.13);
    branch.rotation.y=-angle;
    crystal(ctx,dx*2.32,7.60,.74+dz*2.32,.19,1.02,'#a2b6f0');
    crystal(ctx,dx*1.41,7.83,.74+dz*1.41,.16,.63,'#7ec9ee');
  }
  crystal(ctx,0,7.53,.74,.30,1.51,'#afd2fd');

  addIceHallDepth(s.group);
  addIceHallHeroDetails(s.group, s.effects);
  addIceHallFilmMaterialPass(s.group);
  addIceHallCraftPass(s.group);
  propMarker(ctx,'눈꽃 바닥과 양쪽 얼음 계단',0,1.2);
}

function balcony(ctx) {
  const {s}=ctx;
  snowflake(ctx,.031,-.45,3.1);
  for(const side of [-1,1]){
    for(const z of [-5.88,0,5.88]){
      crystal(ctx,side*6.2,2.85,z,.74,5.7,violet);
      s.solid(side*6.2,z,1.29,1.29,5.65);
    }
    s.wall('#adc8dc',side*4.6,.47,-7.18,6.45,.94,.17);
  }
  s.box('#b5d6e6',0,.48,-7.17,3.13,.96,.18);
  s.box('#658aa7',0,-3.9,-28,68,.4,39).castShadow=false;
  for(const [i,x] of [-28,-20,-12,-3,12,21,29].entries()){
    fjordRidge(s,x,-29-(i%3)*4.91,7.3+(i%4)*1.35,'#789aad');
  }
  for(const x of [-6.35,6.35])crystal(ctx,x,2.91,-7.9,.84,6.12,'#afc5dd');
  propMarker(ctx,'얼음궁전 위층 발코니',0,-6.25);
}

function ravine(ctx) {
  const {s}=ctx;
  paving(ctx,0,0,4.81,19.7,'#bacfdb');
  for(const side of [-1,1])for(const z of [-7,-2,2.8,7.6]) {
    const stone=s.mesh(new THREE.DodecahedronGeometry(1,0),s.paint('#7f9ab0'),side*7,3.95,z,3.2,5.69,2.73);
    stone.rotation.z=.25*side;
    s.solid(side*7,z,4.46,4.46,7.92);
  }
  s.ball('#b3c9d7',-3.94,.59,2.06,1.06,.63,.83);
  s.ball('#c1d8e4',-4.11,1.52,2.04,.91,.67,.77);
  s.ball('#adcadb',-4.1,2.42,2.03,.63,.55,.51);
}

export const frozenLayout=layout('market',[
  area('market','아렌델 시장과 항구',[35,29],[2,4],'arendelle',market,{spawn:[0,8.7],camera:[0,4,10]}),
  area('causeway','성으로 가는 다리',[31,26],[2,3],'arendelle',causeway),
  area('court','아렌델 성 안뜰',[34,28],[2,2],'royals',courtyard,{cast:{
    anna:[stop(2.8,1.9,'greet'),stop(4.5,-1.7,'look')],
    hans:[stop(4.8,2.4,'greet'),stop(5.7,-1.7,'look')],
  }}),
  area('foyer','아렌델 성 중앙 현관',[22,22],[2,1],'royals',foyer,{indoor:true,ceiling:8.4,floorLabel:'1층'}),
  area('chapel','대관식 예배당',[19,23],[1,1],'royals',chapel,{indoor:true,ceiling:8.4,floorLabel:'1층'}),
  area('ballroom','대관식 연회장',[23,24],[3,1],'royals',ballroom,{indoor:true,ceiling:8.6,floorLabel:'1층',cast:{
    elsa:[stop(-2.6,-1.9,'look'),stop(-2.2,-2.7,'look')],
    anna:[stop(2.91,2.54,'greet'),stop(2.91,-4.43,'look')],
    hans:[stop(3.6,-2.1,'greet'),stop(3.9,-1.3,'look')],
  }}),
  area('gallery','위층 초상화 복도',[15,18],[2,0],'royals',gallery,{indoor:true,floorLabel:'2층'}),
  area('bedroom','안나의 방',[16,16],[1,0],'royals',bedroom,{indoor:true,floorLabel:'2층'}),
  area('docks','성의 선착장',[30,25],[1,2],'arendelle',docks,{cast:{
    sailor:[stop(.87,4.77,'carry'),stop(.87,-5.96,'look')],
  }}),
  area('forest','눈 덮인 숲',[34,31],[3,4],'snow',snowForest,{cast:{
    olaf:[stop(-1.2,3.63,'greet'),stop(-1.2,-4.15)],
  }}),
  area('post','오큰의 산장 앞',[23,21],[4,4],'snow',tradingPost),
  area('shop','오큰의 산장 상점',[15,16],[4,5],'oaken',shop,{indoor:true,cast:{
    oaken:[stop(1.53,-4.95,'trade'),stop(-1.36,-4.95,'carry')],
  }}),
  area('icefield','얼음 채집 호수',[29,25],[4,3],'snow',iceField,{cast:{
    kristoff:[stop(4.25,5.0,'carry'),stop(4.25,-3.84,'trade')],
    sven:[stop(-4.37,3.21,'graze'),stop(-4.37,-3.95,'haul')],
    lakeworker:[stop(2.04,-5.29,'scrub'),stop(2.04,-.81)],
  }}),
  area('trolls','트롤의 바위 골짜기',[29,25],[3,3],'snow',trollValley),
  area('mountain','북쪽 산과 얼음궁전',[35,29],[5,3],'ice',northMountain,{cast:{
    elsa:[stop(-1.8,4.9,'ice',Math.PI,8),stop(-2.6,3.4,'ice',Math.PI,7)],
  }}),
  area('iceHall','얼음궁전 눈꽃 홀',[24,24],[5,2],'ice',iceHall,{indoor:true,ceiling:10.9,floors:[0,3.02],floorLabels:['1층','2층'],cast:{
    elsa:[stop(-1.98,-3.19,'ice'),stop(-1.98,3.83,'ice')],
  }}),
  area('balcony','얼음궁전 위층 발코니',[16,17],[5,1],'ice',balcony,{indoor:true,openRoof:true,openSides:['N'],ceiling:7.1,floorLabel:'2층'}),
  area('ravine','얼음궁전 아래 협곡',[26,22],[6,2],'snow',ravine),
],[
  link(gate('market','N'),gate('causeway','S'),{width:4.77}),
  link(gate('causeway','N'),gate('court','S'),{style:'gate',width:4.69}),
  link(gate('court','N'),gate('foyer','S'),{style:'gate',width:4.10}),
  link(gate('foyer','W',3.39),gate('chapel','S'),{style:'gate',width:3.65}),
  link(gate('foyer','E',3.39),gate('ballroom','S'),{style:'gate',width:3.65}),
  link(gate('foyer','N'),gate('gallery','S'),{style:'lift',mode:'ride',effect:'lift',label:'성의 위층 계단'}),
  link(gate('gallery','W',-3.78),gate('bedroom','S'),{style:'gate',width:2.58}),
  link(gate('court','W',4.11),gate('docks','N'),{style:'gate',width:3.55}),
  link(gate('market','W',11.58),gate('docks','S'),{width:3.25,mode:'ride',style:'boat',effect:'boat',label:'아렌델 피오르의 배'}),
  link(gate('market','S',3.47),gate('forest','S'),{width:3.81}),
  link(gate('forest','E',5.13),gate('post','S'),{width:3.71}),
  link(gate('post','N'),gate('shop','S'),{style:'gate',width:3.35}),
  link(gate('forest','N'),gate('icefield','S'),{width:4.30}),
  link(gate('icefield','W',2.23),gate('trolls','S'),{width:3.43}),
  link(gate('icefield','E',2.23),gate('mountain','S'),{width:4.18,mode:'ride',style:'open',effect:'sled',label:'스벤의 썰매 타기'}),
  link(gate('post','E',-3.8),gate('mountain','W',4.21),{width:3.6,mode:'ride',style:'open',effect:'sled',label:'크리스토프와 스벤의 썰매'}),
  link(gate('mountain','N'),gate('iceHall','S'),{style:'ice',width:4.52}),
  link(gate('iceHall','N',0,{floor:1,floorY:3.02}),gate('balcony','S'),{style:'ice',width:3.49}),
  link(gate('iceHall','E',6.35),gate('ravine','S'),{style:'ice',width:3.25}),
]);
