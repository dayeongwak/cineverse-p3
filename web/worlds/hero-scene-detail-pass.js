import * as THREE from 'three';

/**
 * Three hero-scene visual passes (Great Hall / Peach Castle / Ice Palace).
 * Decorative-only: never adds solid colliders, interactables or story triggers.
 * The game already provides a PMREM HDR environment, a shadow-map key light
 * and per-room film lighting. Metallic and clear-coat surfaces reuse these.
 * No extra planar reflection render pass or realtime shadow atlas is allocated.
 */
const BOX = new THREE.BoxGeometry(1, 1, 1);
const PEARL = new THREE.SphereGeometry(1, 12, 9);
const COLUMN = new THREE.CylinderGeometry(1, 1, 1, 10);
const DIAMOND = new THREE.OctahedronGeometry(1, 0);
const MAT = new Map();

export const HERO_SCENE_BUDGETS = Object.freeze({
  great: Object.freeze({ accentLights: 2, contactShadows: 4, tablePlaceSettings: 48 }),
  peachCastle: Object.freeze({ accentLights: 2, contactShadows: 2, facadeRosettes: 16 }),
  iceHall: Object.freeze({ accentLights: 2, contactShadows: 2, crystallineFacets: 18 }),
});

function finish(color, kind='stone') {
  const key = `${kind}|${color}`;
  if (MAT.has(key)) return MAT.get(key);
  const properties = {
    stone: {roughness:.81, metalness:.015},
    porcelain: {roughness:.23, metalness:.045, clearcoat:.85, clearcoatRoughness:.12},
    brass: {roughness:.27, metalness:.74, clearcoat:.43},
    rose: {roughness:.35, metalness:.28, clearcoat:.84, clearcoatRoughness:.17},
    opal: {roughness:.11, metalness:.08, clearcoat:1, clearcoatRoughness:.06,
      iridescence:.58, iridescenceIOR:1.35, iridescenceThicknessRange:[130,400]},
    frost: {roughness:.21, metalness:.10, clearcoat:.89, clearcoatRoughness:.13},
    glass: {roughness:.075, metalness:.08, clearcoat:1, transparent:true,
      opacity:.72, depthWrite:false, side:THREE.DoubleSide},
  };
  const m = new THREE.MeshPhysicalMaterial({ color, ...properties[kind] });
  MAT.set(key, m);
  return m;
}

function piece(parent, geometry, material, position, scale=[1,1,1], name='3D sculpted detail') {
  const item = new THREE.Mesh(geometry, material);
  item.name = name;
  item.position.set(...position);
  item.scale.set(...scale);
  item.castShadow = false;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function instance(parent, name, geometry, material, placements) {
  const result = new THREE.InstancedMesh(geometry, material, placements.length);
  result.name = name;
  const dummy = new THREE.Object3D();
  placements.forEach((p, i) => {
    dummy.position.set(...p.p);
    dummy.scale.set(...(p.s || [1,1,1]));
    dummy.rotation.set(...(p.r || [0,0,0]));
    dummy.updateMatrix();
    result.setMatrixAt(i, dummy.matrix);
  });
  result.instanceMatrix.needsUpdate = true;
  result.computeBoundingSphere();
  result.castShadow = false;
  result.receiveShadow = true;
  parent.add(result);
  return result;
}

function shadowTexture() {
  const N=48, bytes=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
    const dx=(x+0.5-N/2)/(N/2), dy=(y+0.5-N/2)/(N/2);
    const r=Math.hypot(dx,dy);
    const a=Math.max(0,1-r);
    const i=(y*N+x)*4;
    bytes[i]=30;bytes[i+1]=31;bytes[i+2]=42;
    bytes[i+3]=Math.round(122*a*a);
  }
  const texture=new THREE.DataTexture(bytes,N,N,THREE.RGBAFormat);
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
const contactMaterial = new THREE.MeshBasicMaterial({
  map:shadowTexture(), transparent:true, depthWrite:false,
  opacity:.68, polygonOffset:true, polygonOffsetFactor:-1,
});
const contactPlane = new THREE.PlaneGeometry(1,1);
function contact(parent,x,z,width,length,y=.066) {
  const mesh=piece(parent,contactPlane,contactMaterial,[x,y,z],[width,length,1],
    'Soft contact-occlusion decal');
  mesh.rotation.x=-Math.PI/2;
  mesh.receiveShadow=false;
  mesh.renderOrder=3;
  return mesh;
}

function light(root, position, color, intensity, distance, effects, phase=0) {
  const lamp=new THREE.PointLight(color,intensity,distance,2);
  lamp.position.set(...position);
  lamp.castShadow=false; // existing directional sun owns the shadow atlas
  lamp.name='Local cinematic PBR accent light (unshadowed)';
  root.add(lamp);
  if (Array.isArray(effects)) {
    effects.push(t => { lamp.intensity = intensity*(.95+.05*Math.sin(t*.95+phase)); });
  }
  return lamp;
}

function flatDiamondGeometry(radius=.16) {
  const shape = new THREE.Shape();
  shape.moveTo(0,radius);
  shape.lineTo(radius*.65,0);
  shape.lineTo(0,-radius);
  shape.lineTo(-radius*.65,0);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{
    depth:.012, bevelEnabled:true, bevelThickness:.006,
    bevelSize:.008, bevelSegments:1, steps:1,
  });
}

/** Hogwarts: metal/ceramic banquet settings, rib details, floor inlays, warm fill. */
export function addGreatHallHeroDetails(group, effects=[]) {
  const root=new THREE.Group();
  root.name='Great Hall hero pass / 3D tableware, stone, PBR, soft lighting';
  group.add(root);
  const gobletPositions=[];
  for(const x of [-7.1,-3.55,3.55,7.1]) {
    contact(root,x,-.28,2.15,17.1);
    for(let i=0;i<12;i++) {
      const z=-6.76+i*1.18;
      gobletPositions.push({p:[x+.36,.99,z],s:[.058,.016,.058]});
    }
  }
  // Reuse the same transforms for the goblet bases, stems and cups: three
  // instanced draw calls for 48 separate sculpted place settings.
  instance(root,'Great Hall goblet bases (instanced)',COLUMN,finish('#b99a5d','brass'),gobletPositions);
  instance(root,'Great Hall goblet stems (instanced)',COLUMN,finish('#a98754','brass'),
    gobletPositions.map(v=>({p:[v.p[0],1.06,v.p[2]],s:[.019,.12,.019]})));
  instance(root,'Great Hall gold cup bowls (instanced)',
    new THREE.CylinderGeometry(.097,.043,.14,10,1,true),finish('#d6b779','brass'),
    gobletPositions.map(v=>({p:[v.p[0],1.17,v.p[2]]})));

  // The center aisle remains fully traversable; raised relief is < 2 cm.
  const aisle=flatDiamondGeometry(.19);
  const inlays=[];
  for(let z=-10.9;z<=10.9;z+=1.24) {
    inlays.push({p:[0,.061,z],r:[-Math.PI/2,0,0]});
  }
  instance(root,'Great Hall bevelled floor marquetry',aisle,
    finish('#c5a06b','brass'),inlays);
  for(const x of [-1.67,1.67]) {
    piece(root,BOX,finish('#584938','stone'),[x,.042,0],[.035,.016,24],
      'Aisle border with depth');
  }
  // Keystones emphasize the ceiling vault actually meeting the pillars.
  const keystones=[];
  for (const z of [-12.1,-8.2,-4.3,-.4,3.5,7.4,11.3]) {
    keystones.push({p:[0,10.08,z],s:[.39,.24,.29]});
    for(const side of [-1,1]) {
      keystones.push({p:[side*9.86,7.77,z],s:[.31,.32,.36]});
    }
  }
  instance(root,'Great Hall arch keystone relief',BOX,
    finish('#c6ae8b','stone'),keystones);
  light(root,[-7.7,5.35,-2.8],'#ffd3a0',1.07,15,effects,.6);
  light(root,[7.7,5.35,4.7],'#ffd7ad',.93,15,effects,2.6);
  root.userData.pureDecoration=true;
  return root;
}

function starExtrusion(outer=.50,inner=.22,points=5) {
  const shape=new THREE.Shape();
  for(let i=0;i<points*2;i++) {
    const a=Math.PI*.5+i*Math.PI/points;
    const radius=i%2?inner:outer;
    const x=Math.cos(a)*radius, y=Math.sin(a)*radius;
    if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{
    depth:.10, bevelEnabled:true, bevelThickness:.045,
    bevelSize:.035, bevelSegments:2, curveSegments:8,
  });
}

/** Peach plaza: carved relief, reflective enamel, real beveled crest geometry. */
export function addPeachCastleHeroDetails(palace, effects=[]) {
  const root=new THREE.Group();
  root.name='Peach Castle hero pass / sculpted facade, enamel, royal reflections';
  palace.add(root);
  const rosettes=[];
  for(const side of [-1,1]) for(let i=0;i<8;i++) {
    const x=side*(4.15+i*.63);
    rosettes.push({p:[x,4.61,4.64],s:[.115,.115,.087],r:[Math.PI/2,0,0]});
  }
  instance(root,'Peach facade raised rosettes (instanced)',
    new THREE.TorusGeometry(1,.25,5,10),finish('#ffe2af','brass'),rosettes);
  // Bevelled 3D star plaques are placed over the side door jambs (not inside
  // the passage), which makes parallax visible in the approach shot.
  const star=starExtrusion();
  for(const side of [-1,1]) {
    const plate=piece(root,new THREE.CylinderGeometry(.53,.53,.08,32),
      finish('#ffe7d2','porcelain'),[side*3.15,4.34,4.87],[1,1,1],
      'Raised Peach crest plaque');
    plate.rotation.x=Math.PI/2;
    const crest=piece(root,star,finish('#da628b','rose'),
      [side*3.15,4.34,4.93],[.64,.64,.35],
      'Bevelled royal star crest');
    crest.rotation.z=side*.09;
    piece(root,PEARL,finish('#fff7c6','opal'),
      [side*3.15,4.34,5.01],[.073,.073,.053],
      'Reflective star central jewel');
    contact(root,side*3.15,5.3,1.40,1.55,.076);
  }
  // Enamel shingles accent existing roof silhouette without changing roof
  // surfaces/collision and only two instanced draw calls.
  const ridge=[];
  for(const side of [-1,1]) for(let i=0;i<15;i++) {
    ridge.push({p:[side*5.85,5.88,-3.48+i*.51],s:[.20,.105,.15]});
  }
  instance(root,'Peach roof ridge jewel caps',DIAMOND,
    finish('#ffe6ad','brass'),ridge);
  const enamel=[];
  for(const side of [-1,1]) for(let i=0;i<12;i++) {
    enamel.push({p:[side*6.88,5.47,-3.19+i*.60],s:[.095,.055,.12]});
  }
  instance(root,'Peach curved-roof enamel details',PEARL,
    finish('#fbc0cf','rose'),enamel);
  // No light at ground level: illumination stays around the high doorway.
  light(root,[-3.15,4.00,5.10],'#ffd1af',.76,8,effects,.9);
  light(root,[3.15,4.00,5.10],'#ffd3b5',.76,8,effects,2.4);
  root.userData.pureDecoration=true;
  return root;
}

/** Ice Palace: env-lit PBR specular facets, floor glints, edge lighting. */
export function addIceHallHeroDetails(group, effects=[]) {
  const root=new THREE.Group();
  root.name='Ice Palace hero pass / iridescence, specular facets, volumetric geometry';
  group.add(root);
  const prism=DIAMOND;
  const crystals=[];
  for(const side of [-1,1]) for(let i=0;i<9;i++) {
    const z=-9.4+i*2.35;
    crystals.push({p:[side*9.18,3.55+(i%3)*.37,z],
      s:[.22+(i%3)*.06,.66+(i%4)*.15,.26] ,r:[0,i*.24,side*.13]});
  }
  instance(root,'Ice Palace physically-based iridescent facets',prism,
    finish('#bdeeff','opal'),crystals);

  const floorPanes=[];
  for(const side of [-1,1]) for(let i=0;i<8;i++) {
    floorPanes.push({p:[side*8.54,.057,-8.5+i*2.42],
      s:[.66,.018,1.93]});
  }
  // These are environment-map specular highlights, NOT a planar reflection of
  // live actors. The HDR PMREM is already installed by main.js.
  instance(root,'Ice Palace polished floor specular panes',BOX,
    finish('#c8f2ff','opal'),floorPanes);
  for (const x of [-8.5,8.5]) contact(root,x,-.2,1.8,16.4,.051);
  const facetCaps=[];
  for(let i=0;i<10;i++) {
    facetCaps.push({p:[-4.5+i,9.46,-.32+Math.sin(i*1.61)*.36],
      s:[.14,.24+(i%3)*.10,.15],r:[0,i*.48,0]});
  }
  instance(root,'Ice Palace overhead prism refraction silhouette',
    prism,finish('#edfdff','glass'),facetCaps);
  // Detail a small shared focal sculpture, above the existing chandelier.
  const jewel=piece(root,prism,finish('#ddfaff','opal'),[0,8.65,.74],
    [.55,.82,.55],'Ice Palace central chandelier focal gem');
  if (Array.isArray(effects)) effects.push(t=>{
    jewel.rotation.y=.16*Math.sin(t*.40);
    jewel.position.y=8.65+.048*Math.sin(t*.64);
  });
  light(root,[-5.6,6.12,-2],'#9eeaff',1.02,13,effects,1.2);
  light(root,[5.6,6.12,2.2],'#d4c5ff',.88,13,effects,3.0);
  root.userData.pureDecoration=true;
  return root;
}
