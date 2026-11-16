import * as THREE from 'three';
import { finishMaterial } from './film-surfaces.js';

const boxGeometry=new THREE.BoxGeometry(1,1,1);
const sphere=new THREE.SphereGeometry(1,20,12);
const arch=new THREE.TorusGeometry(1,.12,6,20,Math.PI);

function worldPoint(curve,t,offset=0,yOffset=0) {
  const p=curve.getPointAt(THREE.MathUtils.clamp(t,0,1));
  const tangent=curve.getTangentAt(THREE.MathUtils.clamp(t,0,1));
  const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
  return p.addScaledVector(side,offset).add(new THREE.Vector3(0,yOffset,0));
}

function snowyTree(s,x,y,z,size,snow=true) {
  s.column('#60544f',x,y+size*.51,z,size*.075,size*1.02);
  for(let i=0;i<3;i++){
    const rad=size*(.54-i*.07);
    s.cone(snow?'#536b6d':'#517663',x,y+size*(.86+i*.21),z,rad,size*.84);
    if(snow)s.cone('#d0dee2',x,y+size*(.97+i*.21),z,rad*.83,size*.73);
  }
}

function hills(s,x,y,z,xSize,height,zSize,colors){
  const rock=s.mesh(sphere,s.paint(colors[0]),x,y,z,xSize,height,zSize);
  rock.castShadow=false;
  const cap=s.mesh(sphere,s.paint(colors[1]),x,y+height*.43,z,xSize*.88,height*.67,zSize*.87);
  cap.castShadow=false;
}

function water(s,color,x,z,w,d,y=-.22) {
  const material=finishMaterial(color,[w,d],'water');
  const sheet=s.mesh(boxGeometry,material,x,y,z,w,.16,d);
  sheet.castShadow=false;
  s.effects.push(t=>material.map.offset.set(t*.014,-t*.008));
  return sheet;
}

function stars(s,x,y,z,color,count=100){
  const positions=[];
  for(let i=0;i<count;i++)positions.push(x+((i*.7548)%1-.5)*203,y+(i*.61803%1)*40,z+(i*.38197%1-.5)*76);
  const points=new THREE.BufferGeometry();
  points.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const mesh=new THREE.Points(points,new THREE.PointsMaterial({color,size:.23,sizeAttenuation:true,opacity:.85,transparent:true}));
  s.group.add(mesh);
}

function railway(s,curve,kind){
  const w=kind==='mind'?.94:.88;
  const bed=kind==='mind'?'#a777ae':kind==='sea'?'#777880':'#746865';
  const chunks=kind==='mind'?[]:null;
  const steps=Math.ceil(curve.getLength()/1.33);
  const transforms=new THREE.Object3D();
  const batch=chunks?null:new THREE.InstancedMesh(boxGeometry,s.paint(bed),steps+1);
  const ballast=kind==='stone'||kind==='metal'
    ?new THREE.InstancedMesh(boxGeometry,s.paint(kind==='stone'?'#968783':'#849694'),steps+1):null;
  let supportCount=0;
  if(batch)s.group.add(batch);
  if(ballast)s.group.add(ballast);
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    const p=worldPoint(curve,t,0,-.19);
    const v=curve.getTangentAt(t);
    const yaw=Math.atan2(-v.x,-v.z);
    if(chunks){
      const tie=s.box('#c396c6',p.x,p.y,p.z,2.63,.185,.47);
      tie.rotation.y=yaw;
      const beam=s.box('#ddbadc',p.x,p.y+.14,p.z,1.97,.070,.12);
      beam.rotation.y=yaw;
      chunks.push([tie,beam,t]);
    } else {
      transforms.position.copy(p);
      transforms.rotation.y=yaw;
      transforms.scale.set(2.73,.142,.52);
      transforms.updateMatrix();
      batch.setMatrixAt(i,transforms.matrix);
      if(ballast && (kind!=='stone'||t<.45||t>.612)){
        const base=kind==='stone'?-2.09:-1.39;
        const top=p.y-.035;
        transforms.position.y=(base+top)/2;
        transforms.scale.set(3.48,top-base,1.40);
        transforms.updateMatrix();
        ballast.setMatrixAt(supportCount++,transforms.matrix);
      }
    }
  }
  if(batch)batch.instanceMatrix.needsUpdate=true;
  if(ballast){ballast.count=supportCount;ballast.instanceMatrix.needsUpdate=true;}
  for(const side of [-1,1]){
    if(chunks){
      for(let i=0;i<steps;i++){
        const a=worldPoint(curve,i/steps,w*side,-.07),b=worldPoint(curve,(i+1)/steps,w*side,-.07);
        const rail=s.box('#e6cee0',...a.clone().lerp(b,.5).toArray(),.072,.071,a.distanceTo(b)+.04);
        rail.rotation.y=Math.atan2(-(b.x-a.x),-(b.z-a.z));
        (chunks[i][3]??=[]).push(rail);
      }
    }else{
      const line=new THREE.CatmullRomCurve3(Array.from({length:42},(_,i)=>worldPoint(curve,i/41,side*w,-.08)));
      s.mesh(new THREE.TubeGeometry(line,steps*2,.057,5,false),s.paint('#aaabad'),0,0,0,1,1,1);
    }
  }
  return chunks;
}

function platform(s,x,y,z,long,style){
  const [wall,roof,light]=style;
  s.box('#91877c',x,y-.21,z,4.45,.37,long);
  s.box('#d4c6a9',x-sideToTrack(x)*2.05,y-.04,z,.13,.09,long);
  s.box(wall,x+sideToTrack(x)*1.08,y+1.58,z,1.7,3.19,long*.82);
  s.roof(roof,x+sideToTrack(x)*.73,y+3.81,z,4.56,1.09,long*.93);
  for(const off of [-long*.35,0,long*.35]){
    s.column(roof,x-sideToTrack(x)*1.77,y+1.71,z+off,.10,3.32);
    s.glow(light,x-sideToTrack(x)*1.73,y+2.44,z+off,.16);
  }
}

function sideToTrack(x){return Math.sign(x)||1;}

function wizardRail(s,curve){
  s.box('#acbac1',0,-2.25,-118,220,.34,325).castShadow=false;
  // Stone cutting near London, open snowy fields, a curved viaduct, then the highland station.
  for(const sign of [-1,1]){
    platform(s,sign*4.10,0,-7,19,['#8d7062','#625756','#ffdbb3']);
    for(let i=0;i<16;i++) {
      const p=worldPoint(curve,.048+i*.009,sign*3.6,-.44);
      s.box(i%2?'#9b8b83':'#8d7f79',p.x,p.y+1.65,p.z,.48,3.3,2.64);
      if(i%4===0)s.glow('#efc69e',p.x-sign*.29,p.y+2.31,p.z,.105);
    }
    for(let i=0;i<22;i++){
      const t=.17+i*.035;
      const p=worldPoint(curve,t,sign*(8+(i%6)*3.7),-1.72);
      snowyTree(s,p.x,p.y-.02,p.z,2.2+(i%4)*.56);
      if(i%3===0){
        const q=worldPoint(curve,t,sign*(26+(i%4)*9.2),-3.5);
        hills(s,q.x,q.y,q.z,12+(i%3)*4,4.5+i%6,17+(i%3)*4,['#83a0ad','#c2d4dd']);
      }
    }
    for(let i=0;i<7;i++){
      const p=worldPoint(curve,.25+i*.021,sign*(9.8+(i%3)*5.8),-1.12);
      s.box('#836e65',p.x,p.y+.81,p.z,2.83,1.70,2.41);
      s.roof('#b7cbd3',p.x,p.y+2,p.z,3.28,.87,2.92);
      s.glow('#d3b383',p.x,p.y+1.11,p.z+1.215,.128);
    }
  }
  const valley=worldPoint(curve,.56);
  water(s,'#69899d',valley.x-1,valley.z,71,24,-1.85);
  for(let i=0;i<17;i++){
    const t=.458+i*.0092;
    const p=worldPoint(curve,t,0,-.25);
    const v=curve.getTangentAt(t);
    const pier=s.box('#93857b',p.x,-.75,p.z,3.9,3.0,.69);
    pier.rotation.y=Math.atan2(-v.x,-v.z);
    if(i<16)for(const side of [-1,1]){
      const q=worldPoint(curve,t+.0044,side*1.86,-.25);
      const portal=s.mesh(arch,s.paint('#a8998c'),q.x,q.y-.94,q.z,1.24,.93,.94);
      portal.rotation.y=Math.atan2(-v.x,-v.z)+Math.PI/2;
    }
    s.box('#a7978c',p.x,p.y-.21,p.z,4.10,.37,2.48).rotation.y=pier.rotation.y;
  }
  const end=worldPoint(curve,.978);
  platform(s,end.x+4.54,end.y,end.z,18,['#77685d','#53636f','#ffcf8b']);
  for(const side of [-1,1])for(let i=0;i<7;i++){
    snowyTree(s,end.x+side*(7+(i*2.4)%12),-.3,end.z-(i-3)*3.41,2.35+(i%3)*.64);
  }
  s.particles({color:'#edf5fa',count:260,size:.11,opacity:.72,origin:[5,.1,-116],span:[96,17,250],speed:.09});
}

function castle(s,x,z,scale=1){
  const towers=[
    [-11,3,3.7,11],[-6,-1,2.4,14],[1,-8,3.15,23],[6,1,2.8,17],[12,0,3.15,12],
    [-9,-10,2.2,13], [8,-11,2.12,12], [15,-8,1.7,9],
  ];
  const y=5.3;
  for(let i=0;i<15;i++){
    const dx=(i-7)*scale*2.35, dz=(1-i%3)*scale*2.15;
    const rubble=s.mesh(new THREE.DodecahedronGeometry(1,0),s.paint(i%3?'#5e5865':'#655f69'),
      x+dx,y-3.55,z+3.6+dz,scale*(2.3+i%3*.57),2.85+i%4,scale*4.25);
    rubble.rotation.y=i*1.19;
    rubble.castShadow=false;
  }
  s.box('#726b70',x,y-1.35,z-2.9,31*scale,5.54,11*scale);
  s.box('#9b8b80',x,y+4.2*scale,z,24.7*scale,9.6*scale,12.1*scale);
  s.roof('#5b6579',x,y+9.05*scale,z,26.7*scale,4.0*scale,13.6*scale);
  s.roof('#b2c7d1',x,y+9.85*scale,z,24.2*scale,3.0*scale,12.3*scale);
  for(const [dx,dz,r,h] of towers) {
    const tx=x+dx*scale,tz=z+dz*scale;
    s.column('#98877d',tx,y+h*.5*scale,tz,r*scale,h*scale);
    s.cone('#57627c',tx,y+h*scale+1.85*scale,tz,r*1.2*scale,4.0*scale);
    s.cone('#b0c5d1',tx,y+h*scale+2.42*scale,tz,r*1.04*scale,3.4*scale);
    for(let row=0;row<3;row++)for(let j=0;j<3;j++){
      const a=(j-1)*.64;
      s.box('#ebc28c',tx+Math.sin(a)*r*scale,y+(2.4+row*2.5)*scale,tz+Math.cos(a)*r*scale,
        .40*scale,.81*scale,.097*scale).material=s.paint('#e6b879',true);
    }
  }
}
function wizardLake(s,curve){
  water(s,'#3e5876',0,-50,245,175);
  stars(s,0,26,-109,'#e4eaf9');
  s.glow('#ebebdf',-23,33,-127,4.4).castShadow=false;
  for(const sign of [-1,1])for(let i=0;i<13;i++){
    const t=.04+i*.075;
    const p=worldPoint(curve,t,sign*(19+(i%4)*3.7),-.7);
    hills(s,p.x,p.y,p.z,7.5+(i%5)*2,2.3+(i%4)*1.3,8+(i%4)*2,['#515d70','#a2b9c6']);
    snowyTree(s,p.x-2,p.y+2.26,p.z,2.1+(i%3)*.44);
  }
  const end=worldPoint(curve,1);
  castle(s,end.x-2.5,end.z-26,1.28);
  for(const t of [0,1]){
    const a=worldPoint(curve,t);
    s.box('#615955',a.x,0,a.z+(t? -4:5),5.9,.27,8);
    for(const dx of [-2.6,2.6])s.glow('#e7b77d',a.x+dx,1.37,a.z,.23);
  }
  const ripples=Array.from({length:112},(_,i)=>[(i*.617%1-.5)*102,-.122,-(i*.387%1)*105+3]);
  s.repeatBoxes('#7b8eac',[.81,.009,.058],ripples,true);
  s.particles({color:'#e4edf5',count:120,size:.089,opacity:.65,origin:[0,.14,-40],span:[74,10,100],speed:.09});
}

function spiritRail(s,curve){
  water(s,'#688b9b',0,-82,246,232);
  for(const sign of [-1,1]){
    for(let i=0;i<9;i++){
      const p=worldPoint(curve,.10+i*.092,sign*(6+i%4*4.44),-.23);
      s.column('#685a5a',p.x,1.19,p.z,.054,2.65);
      s.box('#877671',p.x,2.49,p.z,.82,.052,.057);
      if(i%3===0)s.glow('#e9ac8a',p.x,1.34,p.z,.115);
    }
  }
  for(const [t,side,w] of [[.19,-1,3.6],[.39,1,5.4],[.67,-1,3.9]]) {
    const p=worldPoint(curve,t,side*23,-.12);
    s.ball('#7c8b80',p.x,-.24,p.z,w*1.8,.34,w);
    s.box('#a38877',p.x,.84,p.z,w,1.69,w*.69);
    s.roof('#7b646a',p.x,2.18,p.z,w*1.19,1.01,w*.87);
    for(const dx of [-.92,.92])s.glow('#efc392',p.x+dx,1.07,p.z+w*.345,.15);
    snowyTree(s,p.x+w*1.12,.03,p.z,2.66,false);
  }
  for(const t of [.04,.48,.957]){
    const p=worldPoint(curve,t,4.5);
    platform(s,p.x,p.y,p.z,10,['#7f6c68','#6e616e','#ffd1a0']);
  }
  // Low colour bands on the water delineate the shrinking dusk horizon.
  for(let i=0;i<30;i++){
    const x=(i*.614%1-.5)*132,z=-16-(i*.389%1)*140;
    s.box(['#a7a3af','#9d9ca9','#c0a9af'][i%3],x,-.131,z,1.7+i%6*.7,.008,.091);
  }
  s.glow('#f5cdad',-34,13,-170,6).castShadow=false;
}

function mindRail(s,curve){
  s.box('#7e739e',0,-7,-68,191,.24,209).castShadow=false;
  const colors=['#c398c9','#9cb7ce','#d2a282','#b1c49d','#c7a2a9'];
  for(const sign of [-1,1])for(let i=0;i<32;i++){
    const t=.02+i*.030;
    const p=worldPoint(curve,t,sign*(5.8+(i%7)*3.1),-2.6-(i%4)*.48);
    const color=colors[i%5];
    s.cone('#80739e',p.x,p.y-1.83,p.z,1.78+(i%5)*.49,3.92).rotation.x=Math.PI;
    s.column(color,p.x,p.y,p.z,1.83+(i%5)*.51,.57);
    if(i%3===0){
      for(let n=0;n<4;n++){
        const x=p.x+(n-1.5)*.74;
        s.column('#8b79a4',x,p.y+.91,p.z,.31,1.73);
        for(let y=0;y<3;y++)s.glow(colors[(n+y+i)%5],x,p.y+.58+y*.42,p.z+.26,.13);
      }
    }else{
      s.cone(color,p.x,p.y+1.4,p.z,.9,2.10);
      s.glow('#efd9b4',p.x,.72+p.y,p.z+.74,.30);
    }
  }
  stars(s,0,7,-100,'#e9cce4',77);
  const end=worldPoint(curve,1);
  s.ball('#c7a7cb',end.x,1.05,end.z-6.2,6.22,4.8,4.86);
}

const BIOMES={
  farm:{ground:'#a4ae79',wall:'#a28364',top:'#b58f69',trees:'#719570'},
  tundra:{ground:'#b9d1db',wall:'#86a7bc',top:'#c6dfeb',trees:'#708da5'},
  desert:{ground:'#c6a47c',wall:'#b99373',top:'#dbc49a',trees:'#869067'},
  rainforest:{ground:'#84988a',wall:'#628b81',top:'#89a481',trees:'#5a8876'},
  city:{ground:'#9aaea9',wall:'#8fa5a7',top:'#b9c9bf',trees:'#84a28c'},
};

function district(s,p,kind,i,sign){
  const b=BIOMES[kind];
  if(kind==='tundra'){
    hills(s,p.x,-1.4,p.z,6.3+i%3,3+i%4,6,['#91aabc','#cedee2']);
    snowyTree(s,p.x-sign*1.19,.24,p.z+1.2,2.25+i%3*.49);
  }else if(kind==='rainforest'){
    const h=6.4+i%5*.78;
    s.column('#786858',p.x,h/2-.35,p.z,.39,h);
    for(const dx of [-1.45,0,1.45])s.ball(b.trees,p.x+dx,h-.18+i%3*.28,p.z,1.80,1.10,1.59);
    s.box('#967c68',p.x,3.08,p.z-.71,3.23,.16,3.77);
  }else if(kind==='desert'){
    const h=2.2+i%5*.55;
    s.column('#967654',p.x,h/2,p.z,.15,h);
    for(let a=0;a<5;a++){
      const angle=a*Math.PI*.4;
      const leaf=s.ball(b.trees,p.x+Math.cos(angle)*.60,h,p.z+Math.sin(angle)*.61,1.1,.11,.24);
      leaf.rotation.y=-angle;
    }
    if(i%2===0)hills(s,p.x+sign*4.44,-.38,p.z+2.4,5.4,2.5,4.1,[b.wall,b.top]);
  }else{
    const h=kind==='farm'?2.04+i%3*.35:4.1+(i*5)%10;
    const base=kind==='farm'?3.62:3.49+i%3*.51;
    s.box(b.wall,p.x,h/2-.27,p.z,base,h,base*.88);
    if(kind==='farm')s.roof('#826f63',p.x,h+.49,p.z,base*1.1,1.28,base);
    else s.box(b.top,p.x,h-.11,p.z,base*1.1,.35,base*.94);
    const windows=[];
    for(let j=0;j<Math.floor(h/1.3);j++)for(let k=0;k<3;k++)
      windows.push([p.x+(k-1)*base*.27,.56+j*1.25,p.z+base*.443]);
    if(windows.length)s.repeatBoxes('#c6d2c5',[.43,.50,.06],windows);
  }
}

function animalRail(s,curve,source,destination,cable){
  const pairs=['farm','tundra','desert','rainforest','city'];
  const routeKey=destination==='terminal'?source:destination;
  const order=routeKey==='gondola'||routeKey==='ward'?['rainforest','rainforest','city']
    :[pairs.includes(routeKey)?routeKey:'farm',routeKey==='farm'?'rainforest':routeKey,'city'];
  for(let segment=0;segment<3;segment++){
    const k=order[segment];
    const mid=worldPoint(curve,(segment+.5)/3,-.8,-1.5);
    s.box(BIOMES[k].ground,mid.x,mid.y,mid.z,102,.32,72).castShadow=false;
    for(const sign of [-1,1])for(let i=0;i<22;i++){
      const p=worldPoint(curve,(segment+(i+.4)/22)/3,sign*(5.9+(i%7)*3.15));
      district(s,p,k,i,sign);
    }
    if(k==='rainforest'){
      const p=worldPoint(curve,(segment+.54)/3,-15,-1.3);
      water(s,'#6d9694',p.x,p.z,14,15,p.y+.22);
    }
  }
  if(cable){
    for(const side of [-1,1]){
      const cable=new THREE.CatmullRomCurve3(Array.from({length:26},(_,i)=>worldPoint(curve,i/25,side*.53,3.60)));
      s.mesh(new THREE.TubeGeometry(cable,132,.039,5,false),s.paint('#596971'),0,0,0,1,1,1);
    }
    for(const t of [.01,.24,.54,.79,.99]){
      const p=worldPoint(curve,t,3.0);
      s.column('#728280',p.x,(p.y+2.25)/2,p.z,.40,5.12+p.y);
      s.box('#596e72',p.x-1.76,p.y+3.64,p.z,3.80,.27,.38);
    }
  }else{
    for(const t of [.01,.98]){
      const p=worldPoint(curve,t,4.47);
      platform(s,p.x,p.y,p.z,14,['#9aa8a0','#667f82','#efe1ad']);
    }
  }
}

function snowRoad(s,curve){
  const vertices=[],indices=[];
  const offsets=[-7.4,-2.91,2.91,7.4];
  const divisions=96;
  for(let i=0;i<=divisions;i++){
    for(const [j,offset] of offsets.entries()){
      const p=worldPoint(curve,i/divisions,offset,-.016);
      if(j===0||j===3)p.y=-.645;
      vertices.push(p.x,p.y,p.z);
    }
    if(i!==divisions)for(let lane=0;lane<3;lane++){
      const a=i*4+lane,b=a+1,c=a+4,d=c+1;
      indices.push(a,b,c,b,d,c);
    }
  }
  const road=new THREE.BufferGeometry();
  road.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  road.setIndex(indices);
  road.computeVertexNormals();
  s.mesh(road,s.paint('#c2d8e2'),0,0,0,1,1,1).castShadow=false;
}

function frozenTrail(s,curve,harbor=false){
  if(harbor)water(s,'#7199ac',0,-69,176,183);
  else {
    s.box('#b8d3df',0,-.78,-69,165,.24,184).castShadow=false;
    snowRoad(s,curve);
  }
  for(const sign of [-1,1])for(let i=0;i<39;i++){
    const t=.012+i*.023;
    const p=worldPoint(curve,t,sign*(6.9+(i%7)*2.15),-.36);
    if(harbor&&i<19){
      hills(s,p.x+sign*9.31,-1.32,p.z,4.38+i%4,2.18+i%5*.53,5.23,['#839dad','#b5c9d0']);
      if(i%3===0)s.box('#9e7e69',p.x+sign*1.78,p.y-.12,p.z,3.2,.19,4.22);
    }else if(i%4===0&&i>23){
      hills(s,p.x+sign*6.4,p.y-.47,p.z,4.4,4+i%5,6.5,['#839daf','#bbd2e1']);
    }else snowyTree(s,p.x,p.y,p.z,2.0+i%5*.60);
  }
  for(const t of [.19,.43,.76]){
    const p=worldPoint(curve,t,0,-.7);
    s.box('#a7c3d6',p.x,p.y,p.z,31,.14,8).castShadow=false;
  }
  const high=worldPoint(curve,.99,0);
  if(harbor){
    for(const t of [.038,.96]){
      const shore=worldPoint(curve,t,-5.10,-.10);
      s.box('#977960',shore.x,shore.y,shore.z,4.76,.30,11.2);
      for(const z of [-5,-2,1,4]){
        s.column('#795f55',shore.x+2.18,.22,shore.z+z,.149,.8);
      }
    }
    for(let i=0;i<9;i++){
      const a=worldPoint(curve,.66+i*.028,-12.3-(i%3)*1.34,-1.34);
      const palette=['#b18b75','#b97e73','#a4a894','#b7a17e'];
      s.box(palette[i%4],a.x,1.19,a.z,3.17,3.18,2.43);
      s.roof('#766a78',a.x,3.42,a.z,3.75,1.9,2.98);
      for(const x of [-.75,.75])s.glow('#e6bc83',a.x+x,1.67,a.z+1.25,.144);
    }
    const fjord=worldPoint(curve,.958,15.3);
    s.box('#afa093',fjord.x,2.8,fjord.z-3.7,13.3,6.7,8.7);
    s.roof('#776c78',fjord.x,8.2,fjord.z-3.72,13.5,5.32,9.64);
    for(const x of [-7.2,0,7.2]){
      s.column('#a8a1a4',fjord.x+x,5.47,fjord.z-4.6,1.62,11.8);
      s.cone('#7b7483',fjord.x+x,12.25,fjord.z-4.6,1.89,3.59);
    }
  }
  if(!harbor)for(let i=0;i<8;i++){
    const h=6+(i*.621%1)*7.9;
    s.cone(i%2?'#b1d5e9':'#93bbd8',high.x+(i-3.5)*1.76,h*.5,high.z-10-i%2*2.21,1.72,h);
  }
  s.particles({color:'#eff7fa',count:185,size:.105,opacity:.71,origin:[0,.1,-59],span:[71,15,139],speed:.083});
}

export function makeLandscape(s,kind,curve,source,destination){
  switch(kind){
    case 'wizardTrain': wizardRail(s,curve);return railway(s,curve,'stone');
    case 'wizardBoat': wizardLake(s,curve);break;
    case 'spiritTrain': spiritRail(s,curve);return railway(s,curve,'sea');
    case 'thoughtTrain': mindRail(s,curve);return railway(s,curve,'mind');
    case 'animalTrain': animalRail(s,curve,source,destination,false);return railway(s,curve,'metal');
    case 'gondola': animalRail(s,curve,source,destination,true);break;
    case 'sleigh': frozenTrail(s,curve);break;
    case 'fjord': frozenTrail(s,curve,true);break;
  }
  return null;
}
