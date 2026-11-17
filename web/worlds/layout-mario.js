import * as THREE from 'three';
import { area, end, layout, link, stop } from './layout-model.js';
import { archFrame, archShape, carpet, propMarker, round } from './architecture.js';
import { barrel, contactShade, emblem, flag, mushroomCrown, ribbonStar, waterfall } from './mario-props.js';
import { buildRainbowTrack } from './mario-kart.js';

const white='#fff1cf';
const stone='#f3dfb4';
const coral='#df5261';
const forest='#38875b';
const warmGold='#f0b54c';
const grass='#79bb60';

function blocks(ctx,width,depth,x,z,palette){
  const cells=palette.map(()=>[]);
  for(let i=0;i<width;i++)for(let j=0;j<depth;j++){
    const px=x+(i-(width-1)/2)*.97,pz=z+(j-(depth-1)/2)*.91;
    cells[(3*i+j*2+(i*j)%3)%palette.length].push([px,.018,pz]);
  }
  cells.forEach((row,i)=>{if(row.length)ctx.s.repeatBoxes(palette[i],[.953,.031,.896],row);});
}

function turret(ctx,root,x,y,z,r,h,roofColor=coral){
  const {s}=ctx;
  s.column(stone,x,y+h*.45,z,r,h*.90,root);
  s.column('#dfbd97',x,y+.184,z,r*1.09,.368,root);
  s.column(white,x,y+h*.84,z,r*1.12,.205,root);
  s.column(stone,x,y+h*.924,z,r*1.13,.245,root);
  const roof=s.mesh(new THREE.LatheGeometry([
    [0,0],[r*1.142,0],[r,.21],[r*.623,h*.24],[r*.24,h*.48],[.035,h*.67],
  ].map(([x,y])=>new THREE.Vector2(x,y)),30),s.paint(roofColor),x,y+h*.98,z,1,1,1,root);
  roof.material.roughness=.52;
  s.column('#ffcf75',x,y+h*1.65,z,.049,.61,root);
  flag(s,root,x,y+h*1.70+.42,z,'#dc587c',r*.96);
  s.box('#6d658b',x,y+h*.59,z+r*.989,.256,.72,.047,root);
  s.box(white,x,y+h*.598,z+r*1.007,.04,.70,.053,root);
}

function castleFront(ctx){
  const {s}=ctx;
  const root=new THREE.Group();
  root.name='Peach Castle facade';
  root.position.set(0,0,-17.15);
  s.group.add(root);
  for(const side of [-1,1]){
    s.box(stone,side*6.28,2.21,-.29,7.42,4.42,2.12,root);
    s.solid(side*6.28,-17.44,7.42,2.12,4.42);
    s.box('#eac49f',side*6.28,.395,.81,7.49,.79,.178,root);
    s.box('#fff0cc',side*6.28,4.51,.69,7.47,.36,.43,root);
    for(const x of [4.1,6,8.16]){
      const window=s.mesh(archShape(.79,1.56),s.paint('#63a5d7',true),side*x,2.66,.795,1,1,1,root);
      window.castShadow=false;
      s.box(white,side*x,3.24,.821,.068,1.17,.073,root);
    }
    turret(ctx,root,side*9.84,0,.72,1.41,5.84);
    turret(ctx,root,side*5.96,4.43,-.60,.995,3.39,'#e26b75');
  }
  s.box(stone,0,5.96,-.38,6.18,3.18,2.20,root);
  s.box(white,0,7.71,.57,6.47,.33,.45,root);
  s.roof('#de5463',0,8.702,-.60,6.82,2.2,3.87,root);
  s.column('#f6c75a',0,10.12,-.70,.104,.57,root);
  const crest=emblem(s,root,'♛','#c85584',0,6.07,.79,1.02);
  crest.name='Peach Castle crest';
  const arch=new THREE.Group();
  arch.position.set(0,.01,.978);
  root.add(arch);
  archFrame(ctx,arch,4.69,4.81,'#fff1ce',.23);
  for(const side of [-1,1]){
    s.column(warmGold,side*3.03,.42,1.78,.208,.84,root);
    s.glow('#ffe7b2',side*3.03,1.04,1.78,.222,root);
  }
  propMarker(ctx,'피치 성 정문',0,-16.84,'#ffc1d9');
}

function cottage(ctx,x,z,accent,spots,yaw){
  const {s}=ctx;
  const root=new THREE.Group();
  root.name='Mushroom house';
  root.position.set(x,0,z);
  root.rotation.y=yaw;
  s.group.add(root);
  s.solid(x,z,3.66,3.58,2.8);
  contactShade(root,.13,.039,.24,5.0,4.65);
  s.ball('#ecdabd',0,.933,0,1.83,1.66,1.6,root);
  s.column('#d5a875',0,.135,0,1.60,.27,root);
  mushroomCrown(s,root,0,2.1,-.04,2.32,1.65,accent,spots);
  const door=s.mesh(archShape(.79,1.38),s.paint('#a7654e'),0,.12,1.548,1,1,1,root);
  door.castShadow=false;
  const surround=new THREE.Group();
  surround.position.set(0,.12,1.55);
  root.add(surround);
  archFrame(ctx,surround,.80,1.28,'#d6a56e',.115);
  s.ball('#e4b04f',.212,.59,1.588,.050,.059,.028,root);
  for(const side of [-1,1]){
    s.ball('#f0be7d',side*1.07,1.14,1.236,.44,.43,.13,root);
    s.ball('#80cde3',side*1.07,1.14,1.328,.309,.290,.046,root);
    s.box('#fff4ce',side*1.07,1.14,1.373,.044,.51,.042,root);
  }
  return root;
}

function aerialLandscape(ctx){
  const {s}=ctx;
  for(const [i,x,y,z,scale] of [
    [0,-26,2,-24,3.3],[1,24,4,-28,4.0],[2,-15,3,-36,2.9],
    [3,14,8,-48,3.72],[4,-34,7,-43,3.7],[5,34,2,-22,3.9],
  ]){
    const island=new THREE.Group();
    island.position.set(x,y,z);
    s.group.add(island);
    const sides=['#a1b28e','#a4ba9d','#8baf81'];
    s.ball(sides[i%3],0,-scale*.56,0,scale,scale*.95,scale*.84,island);
    s.ball('#a3cf73',0,.015,0,scale*1.05,scale*.224,scale*.85,island);
    s.column('#ead7b0',-.11,scale*.56,0,scale*.15,scale*.82,island);
    mushroomCrown(s,island,0,scale*.97,0,scale*.53,scale*.50,i%2?'#f69e69':'#ed7785','#fef0c6');
    if(i<4)waterfall(s,x+scale*.56,y-scale*.75,z+scale*.68,scale*.31,scale*2.03);
  }
  for(const [i,x,y,z] of [[0,8,14,-31],[1,-16,16,-34],[2,-28,10,-20],[3,28,15,-39]]){
    const puffs=new THREE.Group();
    puffs.position.set(x,y,z);
    s.group.add(puffs);
    for(let j=0;j<5;j++){
      s.ball('#f8f1df',(j-2)*1.13,Math.sin(j*.93)*.61,0,1.77,.75+Math.sin(j)*.14,1.05,puffs).castShadow=false;
    }
    s.effects.push(t=>{puffs.position.x=x+Math.sin(t*.25+i)*.86;});
  }
}

function flowerBeds(ctx){
  const {s}=ctx;
  for(const side of [-1,1]){
    for(const z of [5.0,-3.6,-8.65]){
      const x=side*6.83;
      s.column('#bc9b72',x,.19,z,.92,.38);
      s.column('#eac9a1',x,.40,z,.98,.08);
      s.ball('#69aa57',x,.57,z,.83,.35,.79);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,gx=x+Math.sin(a)*.61,gz=z+Math.cos(a)*.61;
        s.glow(['#ffdc78','#ff9cb6','#fcf3c3'][i%3],gx,.76,gz,.112).castShadow=false;
      }
    }
  }
}

function village(ctx){
  const {s}=ctx;
  aerialLandscape(ctx);
  blocks(ctx,8,39,0,-.15,['#e8c68f','#f2d59b','#e5b67c','#efd0a0']);
  blocks(ctx,38,4,0,3.65,['#e9bf85','#ebd19b','#eed49d']);
  castleFront(ctx);
  cottage(ctx,-12.73,7.4,'#e45055','#ffe8bb',.65);
  cottage(ctx,12.14,8.46,'#4e88e9','#fff2d3',-.84);
  cottage(ctx,-13.3,-5.25,'#f4aa3c','#fff1cd',1.25);
  cottage(ctx,13.77,-6.64,'#b777d9','#fff2c7',-.96);
  cottage(ctx,-16.35,-11.18,'#e98067','#ffe5bb',.91);
  for(const [x,z,color] of [[-17.6,11.0,'#fb814e'],[17.0,11.6,'#e95d76'],[17.5,-10.4,'#f2b75a']]){
    s.column('#e2d3ae',x,1.12,z,.41,2.24);
    mushroomCrown(s,s.group,x,2.27,z,1.51,1.22,color,'#fff0cb');
    s.solid(x,z,.88,.88,2.24);
  }
  flowerBeds(ctx);
  round(ctx,'#bc824e',-6.12,.391,6.80,1.39,.78,.77,.12);
  s.solid(-6.12,6.80,1.39,.77,.782);
  const x=9.55,z=-.46;
  s.column('#c59576',x,.235,z,2.04,.47);
  s.column('#edce8e',x,.508,z,1.98,.10);
  s.column('#5ecbd9',x,.572,z,1.84,.038).material=s.paint('#73d8e6',true);
  s.ball('#80d4e4',x,.947,z,.88,.06,.88).material=s.paint('#a0edee',true);
  s.column('#e6b98a',x,.89,z,.35,.64);
  s.glow('#d4fcf5',x,1.35,z,.16);
  s.solid(x,z,4.04,4.04,.84);
  s.particles({color:'#d5fff6',count:35,size:.115,opacity:.7,origin:[x,.64,z],span:[1.75,1.21,1.31],speed:.83});
  propMarker(ctx,'버섯 마을 분수',x,z,'#86e6ed');
  for(const side of [-1,1]){
    for(const z of [9.93,-3.06]){
      const postX=side*(8.0+(z<0?1.44:0));
      s.column('#bc8c68',postX,1.26,z,.099,2.52);
      s.glow('#fff1ae',postX,2.59,z,.103);
      flag(s,s.group,postX,2.83,z,side<0?'#e95665':'#f2b554',.78);
    }
  }
}

function throneRoom(ctx){
  const {s}=ctx;
  for(const side of [-1,1]){
    for(const z of [-8.22,-3.58,1.18,6.0]){
      s.column('#e4bfa2',side*10.45,2.97,z,.403,5.95);
      s.column(white,side*10.45,.24,z,.632,.48);
      s.column('#e9d093',side*10.45,5.86,z,.621,.232);
      s.solid(side*10.45,z,1.24,1.24,5.95);
      const pane=new THREE.Group();
      pane.position.set(side*13.12,2.0,z);
      pane.rotation.y=-side*Math.PI/2;
      s.group.add(pane);
      archFrame(ctx,pane,2.6,4.6,'#fff0b9',.18);
      s.mesh(archShape(2.6,4.62),s.paint('#81caec',true),0,0,.021,1,1,1,pane);
      for(const stripe of [-.84,0,.84])s.box('#fff1d7',stripe,1.83,.036,.075,3.64,.053,pane);
      ribbonStar(s,0,3.28,.081,.50,'#fff1a6',pane);
      s.box('#e795be',side*12.5,6.85,z,.36,2.1,2.78);
    }
  }
  carpet(ctx,0,1.03,4.1,21.2,'#d46495','#ffce81');
  s.box('#f0daaf',0,.11,-9.69,7.65,.22,4.64);
  s.box('#d7998e',0,.26,-10.43,6.36,.30,3.46);
  for(const x of [-2.46,2.46]){
    s.column('#dab277',x,.93,-10.43,.13,1.15);
    s.glow('#ffe7a0',x,1.68,-10.43,.22);
  }
  const throne=s.group;
  s.box('#da9e60',0,1.25,-10.87,2.07,1.08,1.40,throne);
  round(ctx,'#e586ae',0,2.31,-11.31,1.68,2.44,.34,.24);
  round(ctx,'#ffbdcf',0,1.48,-10.65,1.64,.31,1.18,.12);
  ribbonStar(s,0,3.01,-11.121,.44,'#fff1b8',throne);
  s.solid(0,-10.88,2.11,1.38,3.53);
  s.label('피치 성 알현실',0,4.9,-12.78,7.1,'#fff0d1');
  propMarker(ctx,'피치의 왕좌',0,-10.7,'#edabd4');
}

function jungle(ctx){
  const {s}=ctx;
  blocks(ctx,6,34,0,1,['#bd845b','#d6a475','#bc885f','#e6b987']);
  for(let i=0;i<11;i++){
    const x=-27+i*5.45,z=-24-i%3*3.3,h=5.2+(i*2.6)%6.4;
    s.ball(i%2?'#619864':'#58916a',x,2.8,z,5.8,h,4.6).castShadow=false;
    s.ball('#77b779',x-1.71,1.22+h*.84,z+.6,3.4,2.28,2.8).castShadow=false;
  }
  for(const [x,z,h] of [[-15,-4,8.15],[-14,9,6.62],[14,-6.4,7.4],[14.3,8.4,8.91],[-11.7,-12.45,8.3],[10.9,-12.45,9.2]]){
    s.column('#805234',x,h/2,z,.73,h);
    const crown=s.ball('#3d8c56',x,h-.35,z,3.12,2.28,2.46);
    crown.castShadow=false;
    s.ball('#8ebd57',x+.84,h+.66,z+.6,2.25,1.53,1.88).castShadow=false;
    for(const side of [-1,1]){
      const root=s.box('#9b6e43',x+side*.94,.24,z,1.92,.45,.47);
      root.rotation.y=side*.35;
    }
    s.solid(x,z,1.47,1.47,h);
  }
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      const x=side*(8.9+i%3*1.1),z=-13+i*3.2;
      const bush=s.ball(i%2?'#61af62':forest,x,.43,z,1.21,.67,1.00);
      bush.castShadow=false;
      s.ball('#e8bf54',x+.43,.75,z+.42,.17,.254,.17);
    }
  }
  const span=13.0,depth=10.2;
  s.box('#a36541',0,-.019,-3.1,span,.056,depth);
  blocks(ctx,13,11,0,-3.0,['#dfb07f','#e4bd86','#d8a66f','#ebb78c']);
  for(const side of [-1,1]){
    for(const z of [-7.47,1.66]){
      s.column('#85593b',side*6.9,2.08,z,.35,4.2);
      s.column('#deb179',side*6.9,3.18,z,.4,.27);
      s.solid(side*6.9,z,.78,.78,4.2);
      flag(s,s.group,side*6.9,4.48,z,side<0?'#e26259':'#eeae60',1.11);
    }
    for(const z of [4.44,5.63,6.69])barrel(s,s.group,side*5.24,.49,z,.47);
    for(let tier=0;tier<4;tier++){
      const x=side*(8.56+tier*.76),h=.43+tier*.43;
      s.box('#885f44',x,h*.5,-3.99,.78,h,8.92);
      s.box('#be8a58',x,h+.054,-3.99,.82,.108,8.99);
    }
    s.solid(side*9.7,-3.99,3.08,8.99,1.9);
  }
  s.box('#6f563f',0,4.24,-7.55,14.23,.581,.75);
  emblem(s,s.group,'DK','#853731',0,4.10,-7.12,1.42);
  for(const x of [-14.5,14.52]){
    s.box('#777f63',x,2.69,-15.69,5.03,5.38,3.58);
    waterfall(s,x,3.56,-13.80,3.23,6.90);
    s.ball('#73bcb5',x,.11,-11.65,2.60,.18,1.45);
  }
  propMarker(ctx,'콩 왕국 경기장',0,-2.1,'#f0c17c');
}

function rainbow(ctx){
  const {s}=ctx;
  buildRainbowTrack(ctx);
  s.box('#372d60',0,-.062,26.55,13.55,.216,18.45);
  blocks(ctx,13,17,0,27.8,['#7a6cc1','#8070c7','#6e61af','#877ac7']);
  for(const side of [-1,1]){
    for(const z of [18.40,21.76,25.12,28.49,31.9]){
      s.column('#d3b3ef',side*6.43,.43,z,.085,.86);
      s.glow('#f2ddfc',side*6.43,.93,z,.147);
    }
  }
  for(const [i,x,y,z,r] of [[0,-35,7,-26,7.8],[1,34,13,-33,5.6],[2,-33,17,-45,4.6],[3,25,14,22,3.5]]){
    const planet=s.ball(['#9463d4','#f093ae','#667fd9','#7ec5e8'][i],x,y,z,r,r,r);
    planet.material=s.paint(['#925ad3','#f2a2c2','#7387e1','#6cbad9'][i],true);
    planet.castShadow=false;
    if(i===0||i===1){
      const ring=s.mesh(new THREE.RingGeometry(r*1.21,r*1.61,64),new THREE.MeshBasicMaterial({
        color:i===0?'#d6aafb':'#ffe1b5',transparent:true,opacity:.64,side:THREE.DoubleSide,
      }),x,y,z,1,1,1);
      ring.rotation.set(1.14,i?.69:-.4,.31);
      ring.castShadow=false;
    }
  }
  const points=[];
  for(let i=0;i<200;i++){
    const a=i*2.399963+Math.sin(i)*.16,radius=32+(i*.59)%41;
    points.push(Math.sin(a)*radius,-7+i*.613%36,Math.cos(a)*radius);
  }
  const stars=new THREE.BufferGeometry();
  stars.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const starField=new THREE.Points(stars,new THREE.PointsMaterial({color:'#f6e8ff',size:.162}));
  s.group.add(starField);
}

function darkLands(ctx){
  const {s}=ctx;
  const lava=new THREE.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 coord;
      void main(){
        float wave=sin(coord.x*35.+coord.y*18.+time*1.6);
        float n=cos(coord.y*31.-time*1.8+wave*1.7);
        float hot=pow(max(0.,1.-abs(wave*.63+n*.46)*2.6),3.);
        gl_FragColor=vec4(mix(vec3(.52,.046,.034),vec3(1.,.56,.055),hot*.83),1.);
        #include <colorspace_fragment>
      }`,
    side:THREE.DoubleSide,
  });
  const pool=s.mesh(new THREE.PlaneGeometry(38,30.9),lava,0,.007,0,1,1,1);
  pool.rotation.x=-Math.PI/2;
  pool.castShadow=false;
  s.effects.push(t=>{lava.uniforms.time.value=t;});
  for(const side of [-1,1]){
    s.solid(side*11.88,0,14.32,31,0);
    s.box('#523e53',side*4.8,.34,0,.89,.67,31);
    for(let i=0;i<9;i++){
      const x=side*(6.7+(i%3)*4.05),z=-13.8+i*3.44,h=1.6+(i*1.8)%3.56;
      const rock=s.mesh(new THREE.CylinderGeometry(.73,1.0,h,6),s.paint('#513e54'),x,h*.49,z,1.27,1,1.47);
      rock.rotation.y=i*.72;
      s.glow('#ff9b59',side*5.26,.69,z,.115);
    }
  }
  blocks(ctx,9,34,0,0,['#786373','#88717b','#6c5367','#936c70']);
  const black='#45334a',red='#9d4450';
  for(const x of [-5.94,5.94]){
    s.column(black,x,2.61,-13.36,2.44,5.24);
    s.column(red,x,5.25,-13.36,2.60,.504);
    s.cone('#583149',x,6.88,-13.36,2.35,2.8);
    s.glow('#ff9159',x,5.49,-12.35,.247);
    s.box(black,x,1.4,-12.74,4.71,2.86,2.02);
  }
  s.box(black,0,4.67,-14.55,9.08,3.34,1.4);
  s.mesh(archShape(6.23,3.18),s.paint('#2d2837'),0,0,-13.71,1,1,1);
  for(const x of [-2.35,-1.22,1.22,2.35])s.cone('#f1cb99',x,3.80,-13.67,.30,.74).rotation.z=Math.PI;
  s.particles({color:'#ffae77',count:76,size:.122,opacity:.65,origin:[0,.45,1.3],span:[24,4.5,25],up:true,speed:.38});
  propMarker(ctx,'쿠파의 요새',0,-12.46,'#ffa275');
}

const pipe={style:'pipe',mode:'ride',effect:'pipe',width:3.05};

export const marioLayout=layout('mushroom',[
  area('mushroom','버섯 왕국 · 피치 성 앞 광장',[42,36],[1,1],'marioMeadow',village,{
    spawn:[0,8.72],framing:{pitch:.145,distance:9.05},camera:[0,5.8,13.2],cameraLook:[0,4.4,-12],cast:{
      toad:[stop(2.05,7.78,'greet',0),stop(2.05,4.95,'greet')],
      mario:[stop(-2.16,5.05,'look',0),stop(-2.16,2.78,'greet')],
    },
  }),
  area('peachCastle','피치 성 알현실',[27,26],[1,0],'marioCastle',throneRoom,{
    indoor:true,ceiling:10.8,spawn:[0,8.83],entryInset:4.15,framing:{pitch:.14,distance:7.45},cast:{
      peach:[stop(1.98,-6.36,'greet',0),stop(2.08,-8.12,'write',0)],
    },
  }),
  area('jungle','정글 왕국 · 콩 경기장',[36,34],[2,1],'marioJungle',jungle,{
    spawn:[0,10.94],cast:{
      dk:[stop(1.79,.16,'greet',0),stop(2.55,1.82,'look',0)],
    },
  }),
  area('rainbow','레인보우 로드',[92,72],[3,0],'marioSpace',rainbow,{
    spawn:[.14,27.50],platform:[13.6,24,0,25],walkBounds:{x:[-6.24,6.24],z:[13.86,35.77]},
    cast:{pitToad:[stop(-3.23,21.70,'trade',0),stop(-3.23,23.8,'look',0)]},
  }),
  area('darklands','다크 랜드 · 쿠파 요새',[38,31],[3,2],'marioVolcano',darkLands,{
    spawn:[0,9.63],cast:{
      bowser:[stop(0,-6.57,'argue',0),stop(0,-8.68,'look',0)],
      koopa:[stop(-2.34,1.25,'carry',0),stop(-2.34,5.66,'look',Math.PI)],
      luigi:[stop(2.35,-1.75,'look',0),stop(2.35,1.94,'greet',0)],
    },
  }),
],[
  link(end('mushroom','N'),end('peachCastle','S'),{width:5.24,style:'gate'}),
  link(end('mushroom','E',3.65),end('jungle','W',7.25),pipe),
  link(end('jungle','S',4.35),end('rainbow','S'),pipe),
  link(end('jungle','E',.95),end('darklands','S'),pipe),
]);
