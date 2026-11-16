import * as THREE from 'three';
import { makeModel } from './people.js';
import { CAST } from './cast.js';
import { pet, suitcase } from './journey-props.js';
import { finishMaterial } from './film-surfaces.js';
import { softGlow } from './film-props.js';

const TRAIN={
  wizardTrain:['#913241','#4b404a','#9b604b','#aa6866','#d5b386','#ffd39b'],
  spiritTrain:['#9c594f','#53515e','#8e695d','#977968','#dbc4a3','#f4bc95'],
  thoughtTrain:['#b284b8','#817496','#d09ab9','#b2a0c1','#e1c3dc','#f5d2e4'],
  animalTrain:['#6d9b9d','#536b75','#a8bbb1','#729693','#d0d6c2','#ebdabb'],
};

export function rider(s,parent,film,id,position,yaw,alternate,action='look'){
  const role=CAST[film].find(entry=>entry[0]===id);
  const [species,colors,height,traits]=role?[role[3],role[4],role[5],role[9]]:alternate;
  const actor=makeModel(s,id,species,colors,height,traits);
  actor.root.name='Passenger-'+id;
  actor.root.position.set(...position);
  actor.root.rotation.y=yaw;
  parent.add(actor.root);
  s.effects.push((time,dt=1/60)=>actor.pose(dt,action,time+position[0],time));
  actor.pose(1,action,0,0);
  return actor.root;
}

function wheel(s,parent,x,y,z,radius,color){
  const hub=new THREE.Group();
  hub.position.set(x,y,z);
  parent.add(hub);
  s.column('#3f414a',0,0,0,radius,.165,hub).rotation.z=Math.PI/2;
  s.column(color,Math.sign(x)*.09,0,0,radius*.81,.047,hub).rotation.z=Math.PI/2;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const ray=s.box('#c69176',Math.sign(x)*.117,Math.cos(a)*radius*.48,Math.sin(a)*radius*.48,
      .022,radius*.629,.037,hub);
    ray.rotation.x=a;
  }
  return hub;
}

function cabin(s,parent,z,colors,full,wheels){
  const [paint,roof,wood,seat,brass,lamp]=colors;
  const carriage=new THREE.Group();
  carriage.position.z=z;
  parent.add(carriage);
  const w=full?3.91:3.50,d=7.82;
  s.box(roof,0,.21,0,w,.32,d,carriage);
  s.box(wood,0,.61,0,w-.03,.24,d,carriage);
  s.box(roof,0,3.09,0,w+.24,.24,d+.24,carriage);
  s.box(roof,0,3.21,0,w-.28,.13,d+.18,carriage);
  // Each bay has its own solid door post and open, glazed window.
  const window=new THREE.MeshPhysicalMaterial({color:'#a5c4d5',transparent:true,opacity:.13,
    roughness:.15,metalness:.04,depthWrite:false,side:THREE.DoubleSide});
  for(const sign of [-1,1]){
    const x=sign*w/2;
    s.box(paint,x,1.02,0,.132,.76,d,carriage);
    s.box(paint,x,2.78,0,.146,.44,d,carriage);
    s.box(brass,x,.92,0,.151,.08,d+.01,carriage);
    s.box(brass,x,2.49,0,.14,.065,d+.02,carriage);
    for(let i=0;i<=5;i++){
      s.box(wood,x,1.99,-d*.5+i*d/5,.16,1.17,.152,carriage);
      if(i!==5)s.box('#abc3cc',x,1.97,-d*.4+i*d/5,.074,1.09,d/5-.183,carriage).material=window;
    }
  }
  for(const end of [-1,1]){
    s.box(wood,0,2.86,end*d/2,w,.35,.133,carriage);
    for(const side of [-1,1])s.box(paint,side*w*.355,1.75,end*d/2,w*.29,2.14,.13,carriage);
  }
  if(full){
    const upholstery=finishMaterial(seat,[1.20,1.20],'fabric');
    for(const side of [-1,1])for(const z of [-2.70,-.31,2.11]){
      s.box(seat,side*1.27,.91,z,1.08,.34,1.20,carriage).material=upholstery;
      s.box(seat,side*1.70,1.43,z,.26,1.20,1.20,carriage).material=upholstery;
      s.box(brass,side*1.45,2.61,z,.74,.09,1.37,carriage);
      s.glow(lamp,side*1.65,2.42,z,.12,carriage);
    }
    for(const z of [-2.55,0,2.55]) {
      s.glow(lamp,0,2.93,z,.14,carriage);
      softGlow(s,lamp,0,2.90,z,.88,.45,carriage);
    }
  } else {
    s.box(wood,0,1.78,-d/2+.02,w*.41,2.08,.15,carriage);
    s.box(wood,0,1.78,d/2-.02,w*.41,2.08,.15,carriage);
  }
  for(const x of [-w*.48,w*.48])for(const off of [-2.73,2.73])
    wheels.push({node:wheel(s,carriage,x,.28,off,.29,wood),radius:.29});
  return carriage;
}

function boilerEngine(s,parent,z,colors,wheels){
  const [paint,roof,wood,,brass,lamp]=colors;
  const engine=new THREE.Group();
  engine.position.z=z;
  parent.add(engine);
  s.box(paint,0,.52,0,3.24,.49,7.33,engine);
  s.box('#403c46',0,1.87,1.71,2.96,2.68,2.61,engine);
  s.box(roof,0,3.20,1.7,3.19,.27,2.87,engine);
  for(const x of [-1.49,1.49])s.box('#aa9690',x,2.05,1.74,.089,.78,1.08,engine);
  s.column(paint,0,1.61,-1.16,1.10,4.52,engine).rotation.x=Math.PI/2;
  s.column('#463e46',0,1.61,-3.51,1.096,.20,engine).rotation.x=Math.PI/2;
  s.column(brass,0,1.45,-3.65,.641,.132,engine).rotation.x=Math.PI/2;
  s.box('#ad504e',0,.68,-3.79,3.13,.26,.45,engine);
  s.column('#443f49',0,2.94,-2.26,.27,.98,engine);
  s.column('#524852',0,3.43,-2.26,.38,.15,engine);
  s.glow(lamp,0,2.10,-3.67,.232,engine);
  for(const sign of [-1,1])for(const off of [-2.38,-.80,.91,2.44])
    wheels.push({node:wheel(s,engine,sign*1.39,.47,off,.49,paint),radius:.49});
  const puffs=[];
  const puffy=new THREE.SphereGeometry(1,12,8);
  for(let i=0;i<15;i++){
    const m=new THREE.MeshBasicMaterial({
      color:'#e4e1de',transparent:true,opacity:.15,depthWrite:false,
    });
    puffs.push(s.mesh(puffy,m,0,0,0,.2,.2,.2,engine));
  }
  s.effects.push((time,dt,v)=>{
    for(const [i,puff] of puffs.entries()){
      const f=(time*.49+i/puffs.length)%1;
      const extent=.22+1.69*f;
      puff.position.set(.57*f*Math.sin(i*3+time),3.50+f*(1.07+f*1.16),-2.27+f*(.67+v*.22));
      puff.scale.setScalar(extent);
      puff.material.opacity=.24*(1-f);
    }
  });
}

function trainPassengers(s,car,kind) {
  if(kind==='wizardTrain'){
    rider(s,car,'wizard','harry',[-1.29,.53,-2.6],Math.PI*.53,null,'ride');
    rider(s,car,'wizard','ron',[1.28,.55,-2.71],-Math.PI*.48,null,'ride');
    rider(s,car,'wizard','hermione',[-1.31,.54,-.73],Math.PI*.53,null,'ride');
    rider(s,car,'wizard','train-trolley',[.76,.73,-.28],Math.PI*.97,
      ['human',['#9c6e69','#d9ae8e','#805f4b'],1.94,{coat:true,bun:true}],'trade');
    pet(s,'owl',car,-1.44,2.66,-2.70,.55);
    pet(s,'toad',car,-1.23,1.095,.20,.52);
    suitcase(s,car,1.43,2.565,-2.51,'#82624f',.45);
    suitcase(s,car,-1.40,2.56,1.70,'#6c5959',.41);
    const kiosk=s.box('#a68063',.82,1.01,-.98,.68,.12,.62,car);
    kiosk.name='과자 카트';
    for(let i=0;i<5;i++)s.ball(['#c39078','#e4b573','#ad6f6e'][i%3],.59+i*.117,1.12,-.96,.065,.06,.10,car);
  }else if(kind==='spiritTrain'){
    rider(s,car,'spirit','chihiro',[-1.33,.55,-2.57],Math.PI*.54,null,'ride');
    rider(s,car,'spirit','noface',[1.27,.60,-2.52],-Math.PI*.51,null,'ride');
    for(let i=0;i<4;i++)
      rider(s,car,'spirit','shadow-passenger-'+i,[i%2?1.28:-1.32,.56,-.62+Math.floor(i/2)*2.44],
        i%2?-Math.PI/2:Math.PI/2,['shadow',['#594d61','#746477','#61536a'],1.53+i*.12,{}],'ride');
    pet(s,'mouse',car,-1.22,1.10,-2.02,.61);
    pet(s,'bird',car,-.98,1.10,-2.01,.53);
  }else if(kind==='thoughtTrain'){
    rider(s,car,'emotion','joy',[-1.33,.55,-2.60],Math.PI*.48,null,'ride');
    rider(s,car,'emotion','sadness',[1.37,.64,-2.68],-Math.PI*.48,null,'ride');
    rider(s,car,'emotion','memoryworker',[1.24,.54,-.47],-Math.PI*.44,null,'memory');
    for(let i=0;i<8;i++)
      s.glow(['#dfb986','#d29bbf','#8fb0d5','#a0c498'][i%4],1.32+(i%2)*.24,1.07,1.30+i*.178,.103,car);
  }else{
    rider(s,car,'animal','judy',[-1.26,.68,-2.59],Math.PI*.53,null,'ride');
    rider(s,car,'animal','savanna-mouse',[-1.31,1.123,-.78],Math.PI*.48,
      ['mouse',['#b086a3','#c1abb3','#f0e0cf'],.62,{}],'look');
    rider(s,car,'animal','savanna-bear',[1.25,.51,-2.42],-Math.PI*.51,
      ['bear',['#70828d','#a98c74','#d8bd9d'],2.54,{}],'ride');
    rider(s,car,'animal','savanna-sheep',[1.34,.55,.44],-Math.PI*.48,
      ['sheep',['#9a7879','#c0aa96','#e9dacc'],1.70,{}],'ride');
    suitcase(s,car,-1.48,.73,2.57,'#a77e65',.63);
  }
}

function train(s,kind){
  const root=new THREE.Group();
  root.name='Moving Train';
  s.group.add(root);
  const wheelNodes=[];
  const colors=TRAIN[kind];
  const carriage=cabin(s,root,0,colors,true,wheelNodes);
  cabin(s,root,8.06,colors,false,wheelNodes);
  cabin(s,root,-8.06,colors,false,wheelNodes);
  if(kind==='wizardTrain')boilerEngine(s,root,-16.26,colors,wheelNodes);
  else {
    for(const side of [-1,1])s.glow(colors.at(-1),side*1.11,1.01,-12.08,.22,root);
  }
  trainPassengers(s,carriage,kind);
  return {root,offset:[.08,.73,1.29],wheelNodes};
}

function rowingBoat(s,parent,x,z,w,d,color){
  const root=new THREE.Group();
  root.position.set(x,0,z);
  parent.add(root);
  const hull=new THREE.Shape();
  hull.moveTo(0,-d*.53).quadraticCurveTo(w*.60,-d*.32,w*.55,0).quadraticCurveTo(w*.48,d*.37,0,d*.51);
  hull.quadraticCurveTo(-w*.48,d*.37,-w*.55,0).quadraticCurveTo(-w*.60,-d*.32,0,-d*.53);
  const shell=new THREE.ExtrudeGeometry(hull,{steps:1,depth:.16,bevelEnabled:true,bevelSegments:2,
    bevelThickness:.085,bevelSize:.105});
  shell.rotateX(-Math.PI/2);
  s.mesh(shell,s.paint(color),0,.01,0,1,1,1,root);
  for(let i=0;i<12;i++){
    const u=i/12*Math.PI*2,a=(i+1)/12*Math.PI*2;
    const A=new THREE.Vector3(Math.sin(u)*w*.50,.39,Math.cos(u)*d*.49);
    const B=new THREE.Vector3(Math.sin(a)*w*.50,.39,Math.cos(a)*d*.49);
    const m=A.clone().lerp(B,.5);
    const rail=s.box(i%2?'#8f715c':'#937761',m.x,m.y,m.z,.15,.20,A.distanceTo(B)+.08,root);
    rail.rotation.y=Math.atan2(B.x-A.x,B.z-A.z);
  }
  for(const z of [-d*.29,0,d*.26])s.box('#997b65',0,.39,z,w*.81,.15,.36,root);
  for(const side of [-1,1]){
    const oar=new THREE.Group();
    oar.position.set(side*w*.51,.44,.14);
    oar.rotation.y=side*-1.13;
    root.add(oar);
    s.box('#8d725c',0,0,-.68,.071,.065,1.99,oar);
    s.box('#9c846c',0,-.01,-1.66,.25,.078,.53,oar);
    s.effects.push(t=>{oar.rotation.y=side*(-1.04+.34*Math.sin(t*1.96+z*.22));oar.rotation.x=-.19+.21*Math.cos(t*1.96);});
  }
  s.column('#876b58',0,.65,-d*.36,.046,.75,root);
  s.glow('#f4c58c',0,1.08,-d*.36,.163,root);
  const wake=s.box('#afc1d0',0,-.177,d*.94,.23,.012,d*.62,root);
  wake.material=new THREE.MeshBasicMaterial({color:'#b3c7df',transparent:true,opacity:.23,depthWrite:false});
  wake.castShadow=false;
  s.effects.push(t=>{wake.scale.x=.23+.08*Math.sin(t*2+z);});
  return root;
}

function boats(s,kind){
  const root=new THREE.Group();
  root.name='Moving boats';
  s.group.add(root);
  const main=rowingBoat(s,root,0,0,2.9,5.85,'#73564d');
  if(kind==='wizardBoat'){
    rider(s,main,'wizard','harry',[-.70,.27,-.70],Math.PI,null,'ride');
    rider(s,main,'wizard','hermione',[.63,.27,-.80],Math.PI,null,'ride');
    rider(s,main,'wizard','ron',[-.68,.28,1.37],Math.PI,null,'ride');
    const guide=rowingBoat(s,root,-3.60,-5.95,3.25,6.83,'#795d50');
    rider(s,guide,'wizard','hagrid',[.01,.23,-.44],Math.PI,
      ['human',['#76584a','#bc9277','#45372f'],3.17,{wide:true,coat:true,beard:true,longHair:true,lantern:true}],'greet');
    for(let i=0;i<3;i++){
      const side=i%2?1:-1;
      const other=rowingBoat(s,root,side*(4.28+(i%2)*.84),4.39+i*4.72,2.41,4.4,'#725b51');
      for(let j=0;j<3;j++)rider(s,other,'wizard','recruit-'+i+'-'+j,[j%2?.49:-.49,.29,-1.02+j*.91],Math.PI,
        ['human',['#43434d',['#dfa991','#b98b76','#e3b994'][j],'#61514a'],1.49+j*.09,
          {cloak:true,scarf:i%2?'#9a5b5a':'#8b875e'}],'ride');
    }
  }else{
    rider(s,main,'frozen','sailor',[0,.21,-1.21],Math.PI,null,'look');
    rider(s,main,'frozen','ferry-visitor',[-.69,.21,.72],Math.PI,
      ['human',['#a78072','#d6aa98','#7d5c49'],1.71,{coat:true,beanie:true}],'ride');
    suitcase(s,main,1.04,.20,.96,'#9b7965',.61);
  }
  return {root,offset:[.35,.23,.68],wheelNodes:[]};
}

function sleigh(s) {
  const root=new THREE.Group();
  root.name='Sven and sled';
  s.group.add(root);
  s.box('#8e6254',0,.45,0,2.49,.23,3.72,root);
  for(const side of [-1,1]){
    s.box('#80584d',side*1.16,.77,0,.16,.62,3.79,root);
    s.box('#634e4f',side*1.19,.08,.02,.113,.14,4.31,root);
    const tip=s.mesh(new THREE.TorusGeometry(.30,.059,7,18,Math.PI*.67),s.paint('#664c4c'),
      side*1.19,.32,-2.00,1,1,1,root);
    tip.rotation.y=Math.PI/2;
    tip.rotation.z=-2.4;
    const shaft=s.box('#947968',side*.56,.65,-2.61,.068,.058,2.42,root);
    shaft.rotation.x=.045;
  }
  s.box('#b29178',0,.83,1.38,2.31,.26,.35,root);
  s.box('#9e7966',0,.81,-.41,2.28,.19,.40,root);
  rider(s,root,'frozen','kristoff',[.22,.44,-.55],Math.PI,null,'ride');
  rider(s,root,'frozen','anna',[-.73,.46,.95],Math.PI,null,'ride');
  const reindeer=rider(s,root,'frozen','sven',[0,.13,-4.00],Math.PI,null,'haul');
  s.effects.push((t,dt,v)=>{reindeer.position.y=.076+Math.abs(Math.sin(t*(4+v*.12)))*.116;reindeer.rotation.x=.065*Math.sin(t*6);});
  const harness=s.box('#946a5f',0,.81,-3.80,.76,.13,.22,root);
  harness.rotation.x=.13;
  return {root,offset:[.48,.56,.84],wheelNodes:[]};
}

function gondola(s){
  const root=new THREE.Group();
  root.name='Rainforest cable car';
  s.group.add(root);
  const [paint,trim,lining,lamp]=['#af8d77','#55686d','#96acaa','#f0dca7'];
  s.box(paint,0,.25,0,3.32,.47,3.96,root);
  s.box(paint,0,2.41,0,3.37,.30,3.97,root);
  s.box(trim,0,3.03,0,.17,1.10,.27,root);
  s.box(trim,0,3.58,0,1.55,.13,.32,root);
  for(const x of [-1.61,1.61]){
    for(const z of [-1.91,0,1.91])s.box(trim,x,1.36,z,.13,2.10,.132,root);
    s.box(trim,x,.52,0,.12,.13,3.95,root);
    const glass=s.box(lining,x,1.51,0,.065,1.93,3.84,root);
    glass.material=new THREE.MeshPhysicalMaterial({color:lining,transparent:true,opacity:.19,depthWrite:false,roughness:.13});
  }
  for(const z of [-1.91,1.91])s.box(trim,0,2.33,z,3.38,.13,.14,root);
  s.glow(lamp,0,2.24,0,.15,root);
  rider(s,root,'animal','rainforestworker',[-.66,.48,-.33],.15,null,'look');
  rider(s,root,'animal','woodland-commuter',[.85,.49,-.87],-.33,
    ['fox',['#81917d','#be8e6b','#e1c4a0'],1.87,{}],'look');
  return {root,offset:[.16,.49,.65],wheelNodes:[]};
}

export function makeVehicle(s,kind){
  if(TRAIN[kind])return train(s,kind);
  if(kind==='sleigh')return sleigh(s);
  if(kind==='gondola')return gondola(s);
  return boats(s,kind);
}
