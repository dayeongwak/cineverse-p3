import * as THREE from 'three';

/**
 * Theatre art direction: understated art-deco geometry while the film is flat,
 * followed by a physically layered, film-specific 3D light show. No images,
 * movie stills, downloaded textures or screen-space tricks are required.
 * Every decoration is optional and does not affect collision or game logic.
 */
const THEMES=Object.freeze({
  wizard:{accent:'#d9a5e9',highlight:'#ffdb91',shadow:'#37294c'},
  mario:{accent:'#ffbe8f',highlight:'#ffe18c',shadow:'#3d617c'},
  frozen:{accent:'#9ee7ff',highlight:'#e6fbff',shadow:'#28567e'},
});
const clamp=THREE.MathUtils.clamp;
const smooth=(v,a,b)=>THREE.MathUtils.smoothstep(v,a,b);
const seeded=i=>{const k=Math.sin(i*82.716+38.37)*52948.492;return k-Math.floor(k);};
const glowing=(color,alpha=.85)=>new THREE.MeshBasicMaterial({
  color,transparent:true,opacity:alpha,depthWrite:false,
  blending:THREE.AdditiveBlending,toneMapped:false,
});
function object(parent,name,geometry,material,position,scale=[1,1,1]){
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(...position);
  mesh.scale.set(...scale);parent.add(mesh);return mesh;
}

/** Permanent fine detail: real 3D ceiling constellations, lighting and upholstery. */
export function upgradeCinemaAuditorium(root){
  const group=new THREE.Group();group.name='Premium art-deco auditorium detailing';root.add(group);
  const brass=new THREE.MeshStandardMaterial({color:'#caa46f',metalness:.72,roughness:.28});
  const rose=new THREE.MeshStandardMaterial({color:'#713044',roughness:.88,metalness:.04});
  const piping=new THREE.MeshStandardMaterial({color:'#a75b69',roughness:.56,metalness:.10});
  const matte=new THREE.MeshStandardMaterial({color:'#211c30',metalness:.24,roughness:.71});
  const guide=glowing('#ffcf90',.83);
  const box=new THREE.BoxGeometry(1,1,1);
  const sphere=new THREE.SphereGeometry(1,8,6);
  // 50 distinctly padded chair backs and seats: soft embroidery seams,
  // theatre upholstery piping and the gold rivet on each armrest.
  const parts={head:[],backPiping:[],seatEdge:[],button:[]};
  for(let r=0;r<5;r++)for(const side of [-1,1])for(let i=0;i<5;i++){
    const x=side*(1.75+i*1.86),z=-4.5+r*3.18,y=.25+r*.075;
    parts.head.push([x,y+1.52,z+.67,1.22,.20,.22]);
    parts.backPiping.push([x,y+1.0,z+.348,1.16,.055,.034]);
    parts.seatEdge.push([x,y+.44,z-.45,1.16,.065,.07]);
    parts.button.push([x+.47,y+.89,z+.341,.045,.045,.024], [x-.47,y+.89,z+.341,.045,.045,.024]);
  }
  function instances(name,geo,mat,list){
    const inst=new THREE.InstancedMesh(geo,mat,list.length);
    inst.name=name;const dummy=new THREE.Object3D();
    list.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);});
    inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();group.add(inst);return inst;
  }
  instances('50 quilted theatre headrests',box,rose,parts.head);
  instances('50 seat back embroidery seams',box,piping,parts.backPiping);
  instances('50 seat cushion piping details',box,piping,parts.seatEdge);
  instances('100 brass upholstered buttons',sphere,brass,parts.button);
  // Warm footlights line the aisle, but never add costly dynamic lights.
  const steps=[];
  for(let r=0;r<5;r++)for(const x of [-1.07,1.07]){
    const z=-4.5+r*3.18+.78;
    steps.push([x,.14,z,.11,.045,.24]);
  }
  instances('Warm inset aisle footlights',box,guide,steps);
  // Atmospheric ceiling coffer: deeply recessed rectangle and tiny star lamps.
  for(const z of [-14,-7,0,7,12]){
    object(group,'Art deco ceiling coffer horizontal',box,brass,[0,8.86,z],[18,.055,.065]);
  }
  for(const x of [-9,9])object(group,'Art deco ceiling coffer side',box,brass,[x,8.85,-2.5],[.065,.05,30]);
  const starPositions=[];
  for(let i=0;i<112;i++){
    const x=(seeded(i*7.1)-.5)*18;
    const z=-15+seeded(i*19.4)*29;
    if(Math.abs(x)<1.5&&z>0)continue;
    const size=.035+seeded(i*2.3)*.08;
    starPositions.push([x,8.77,z,size,.012,size]);
  }
  instances('Art deco ceiling constellation 100 warm stars',sphere,glowing('#ffe2b7',.83),starPositions);
  // Curtain fluting and tassel beads at the physical screen proscenium.
  const folds=[],tieBands=[];
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=side*(9.0+i*.13);
    folds.push([x,4.48,-17.79,.085,8.24,.13]);
    if(i%2===0)tieBands.push([x,3.36,-17.66,.095,.11,.23]);
  }
  instances('Deep red velvet curtain folds',box,matte,folds);
  instances('Golden curtain tieback embroidery',box,brass,tieBands);
  // A tasteful gold fan motif on side walls, repeated sparingly.
  const leaf=new THREE.ConeGeometry(.065,.83,5);
  for(const side of [-1,1])for(const z of [-13,-.1,12]){
    const fan=new THREE.Group();fan.name='Wall art deco golden fan';fan.position.set(side*11.16,6.7,z);
    fan.rotation.y=side*Math.PI/2;
    for(let k=-3;k<=3;k++){
      const stalk=new THREE.Mesh(leaf,brass);stalk.position.set(k*.14,.15,0);
      stalk.rotation.z=-k*.22;fan.add(stalk);
    }
    group.add(fan);
  }
  return group;
}

/**
 * Film-specific luminous depth cues, genuine 3D objects moving around the
 * physical PBR model; the tiny drifting motifs are InstancedMesh for speed.
 */
export function createCinema3DSpectacle(scene){
  const root=new THREE.Group();root.name='Film-specific premium cinematic 3D ambience';scene.add(root);
  const particles=new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1,0),
    glowing('#f5cfab',.9),180);
  particles.name='180 moving magical 3D glints';particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particles.frustumCulled=false;root.add(particles);
  const dust=new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(1),
    glowing('#fceace',.52),95);
  dust.name='95 fine floating cinematic light flecks';dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dust.frustumCulled=false;root.add(dust);
  const rings=[];
  for(let j=0;j<3;j++){
    const ring=object(root,'Dimensional cinema halo '+(j+1),
      new THREE.TorusGeometry(4.8+j*.45,.028+j*.01,6,100),
      glowing('#fff0c8',.50),[0,4.15,-15.45+j*.75]);
    ring.scale.set(1,.49+j*.07,1);rings.push(ring);
  }
  const beamMaterials=[];
  for(let i=0;i<6;i++){
    const m=glowing('#edc9ff',.032);m.side=THREE.DoubleSide;
    const beam=object(root,'Airy volumetric spotlight fan',
      new THREE.ConeGeometry(.42,11,12,1,true),m,
      [Math.sin(i*2.4)*4,7.0,-14.9]);
    beam.rotation.z=(i-2.5)*.10;beam.rotation.x=.17+i*.06;beamMaterials.push(m);
  }
  const dummy=new THREE.Object3D();
  let film='wizard';let phase=0;
  function setFilm(id){
    film=THEMES[id]?id:'wizard';const theme=THEMES[film];
    particles.material.color.set(theme.accent);
    dust.material.color.set(theme.highlight);
    rings.forEach(r=>r.material.color.set(theme.highlight));
    beamMaterials.forEach(m=>m.color.set(theme.accent));
  }
  function update(t,reveal,entering=false){
    const alpha=smooth(reveal,.22,.94);
    root.visible=alpha>.005&&!entering;
    if(!root.visible)return;
    phase=t;
    particles.material.opacity=.9*alpha;
    dust.material.opacity=.48*alpha;
    rings.forEach((ring,j)=>{
      ring.rotation.z=t*(j%2?-.13:.17);
      ring.rotation.y=.08*Math.sin(t*.6+j);
      ring.material.opacity=(.12+.14*Math.sin(t*.85+j)**2)*alpha;
    });
    beamMaterials.forEach((m,j)=>{m.opacity=(.016+.02*Math.sin(t*.76+j)**2)*alpha;});
    for(let i=0;i<180;i++){
      const u=seeded(i*1.3),v=seeded(i*2.7),w=seeded(i*7.11);
      const speed=.25+seeded(i*13.1)*.8;
      const angle=t*.09*(i%2?1:-1)+u*Math.PI*2;
      const radius=2.0+v*4.6;
      dummy.position.set(Math.cos(angle)*radius,1.6+((w+t*speed*.19)%1)*6.7,
        -15.1+Math.sin(angle)*Math.min(3.1,radius*.4));
      const r=.035+(i%13===0?.095:.018)*(.78+.22*Math.sin(t*2+i));
      dummy.scale.setScalar(r*alpha);dummy.rotation.set(t*.17+i,t*.24+i,0);
      dummy.updateMatrix();particles.setMatrixAt(i,dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate=true;
    for(let i=0;i<95;i++){
      const x=(seeded(i*13.2)-.5)*13.1;
      const y=1.1+((seeded(i*4.7)+t*(.012+i%6*.003))%1)*6.4;
      const z=-17.0+seeded(i*9.3)*6.2;
      dummy.position.set(x,y,z);dummy.rotation.set(t*.15+i,t*.12+i,0);
      dummy.scale.setScalar((.025+seeded(i*.9)*.038)*alpha);
      dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
    }
    dust.instanceMatrix.needsUpdate=true;
  }
  setFilm('wizard');root.visible=false;
  return {root,particles,dust,rings,setFilm,update,get film(){return film;}};
}

/** Bring the existing three film miniature models closer to feature-film art. */
export function addCinemaMiniatureSetDressing(group,id){
  const details=new THREE.Group();details.name=`Premium ${id} miniature set dressing`;group.add(details);
  const sphere=new THREE.SphereGeometry(1,12,10);
  const cylinder=new THREE.CylinderGeometry(1,1,1,10);
  const box=new THREE.BoxGeometry(1,1,1);
  const accent=THEMES[id]??THEMES.wizard;
  const metal=new THREE.MeshStandardMaterial({color:accent.highlight,metalness:.74,roughness:.23});
  const emissive=new THREE.MeshStandardMaterial({color:accent.highlight,metalness:.24,roughness:.25,emissive:accent.accent,emissiveIntensity:.65});
  const pale=new THREE.MeshStandardMaterial({color:accent.accent,metalness:.17,roughness:.29,emissive:accent.shadow,emissiveIntensity:.25});
  const animations=[];
  if(id==='wizard'){
    // Floating lanterns, antique stair lanterns, warm highlights in the stone.
    for(let i=0;i<14;i++){
      const x=-4.8+(i%7)*1.58,z=-2.28+Math.floor(i/7)*4.75;
      const chain=object(details,'Floating brass lantern support',cylinder,metal,[x,2.2,z],[.017,.66,.017]);
      const lantern=object(details,'Golden magical lantern',sphere,emissive,[x,1.92,z],[.11,.19,.11]);
      animations.push({node:lantern,base:1.92,phase:i*.82,kind:'float'});
    }
    const pathway=new THREE.MeshStandardMaterial({color:'#716878',roughness:.9});
    for(let i=0;i<11;i++)object(details,'Stone entrance path mosaic',box,pathway,
      [-1.25+(i%3)*.82,.185,.87+Math.floor(i/3)*.47],[.70,.028,.42]);
  } else if(id==='mario'){
    const jewel=new THREE.MeshStandardMaterial({color:'#ffda63',roughness:.16,metalness:.61,emissive:'#b37c23',emissiveIntensity:.25});
    for(let i=0;i<12;i++){
      const x=-4.5+(i%6)*1.8,z=.65+Math.floor(i/6)*1.55;
      const coin=object(details,'Spinning cinematic gold coin',new THREE.TorusGeometry(.18,.065,6,16),jewel,[x,1.35+(i%4)*.16,z]);
      animations.push({node:coin,base:coin.position.y,phase:i*.51,kind:'spin'});
    }
    const moss=new THREE.MeshStandardMaterial({color:'#4f9b65',roughness:.85});
    for(let i=0;i<16;i++){
      const x=-4.65+(i%8)*1.29,z=i<8?-2.3:2.2;
      object(details,'Mushroom Kingdom cheerful round hedge',sphere,moss,[x,.38,z],[.27,.3,.27]);
      object(details,'Gold lit hedge flower',sphere,emissive,[x,.70,z],[.075,.08,.075]);
    }
  } else {
    const crystal=new THREE.OctahedronGeometry(1,0);
    const sapphire=new THREE.MeshPhysicalMaterial({color:'#92dff9',roughness:.11,metalness:.13,
      transmission:.07,clearcoat:1,clearcoatRoughness:.06,emissive:'#29668a',emissiveIntensity:.12});
    for(let i=0;i<23;i++){
      const x=-5+(i%12)*.88,z=i<12?-2.25:2.18;
      const height=.45+seeded(i*6.2)*1.18;
      const shard=object(details,'Faceted glittering ice cluster',crystal,i%4===0?emissive:sapphire,
        [x,height*.5+.13,z+(seeded(i*4.3)-.5)*.55],[.14+seeded(i)*.22,height,.14+seeded(i*3.4)*.24]);
      animations.push({node:shard,base:shard.scale.y,phase:i*.8,kind:'glow'});
    }
    const ridge=new THREE.TorusGeometry(3.5,.028,5,60);
    const ring=object(details,'Frosted floating ice aureole',ridge,glowing('#d9faff',.35),[0,3.4,-.4]);
    ring.scale.y=.34;animations.push({node:ring,base:3.4,phase:0,kind:'orbit'});
  }
  return {
    group:details,
    update(time){
      for(const a of animations){
        if(a.kind==='float')a.node.position.y=a.base+Math.sin(time*1.2+a.phase)*.15;
        else if(a.kind==='spin'){
          a.node.rotation.y=time*2.2+a.phase;
          a.node.position.y=a.base+Math.sin(time*1.9+a.phase)*.13;
        }else if(a.kind==='glow')a.node.rotation.y=.24*Math.sin(time*.7+a.phase);
        else if(a.kind==='orbit'){a.node.rotation.z=time*.09;a.node.position.y=a.base+.05*Math.sin(time*.8);}
      }
    }
  };
}
