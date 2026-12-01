import * as THREE from 'three';

/**
 * Artist-authored meshes for the three featured environments.
 * These pieces are integrated into the world, not floating labels, screen
 * filters or a presentation of graphics terminology. Geometry is static;
 * interactive gates, collision data, story state and controls stay untouched.
 * These are original approximations, not studio production models.
 */
const shared = Object.freeze({
  box: new THREE.BoxGeometry(1, 1, 1),
  hex: new THREE.CylinderGeometry(1, 1, 1, 6, 1),
  sphere: new THREE.SphereGeometry(1, 14, 10),
});
const materialCache = new Map();
function material(color, finish='stone') {
  const key=`${finish}/${color}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const options = {
    stone: { roughness:.86, metalness:0 },
    marble: { roughness:.33, metalness:.02, clearcoat:.30 },
    plaster: { roughness:.74, metalness:0 },
    gold: { roughness:.32, metalness:.68, clearcoat:.30 },
    slate: { roughness:.67, metalness:.02 },
    velvet: { roughness:.92, metalness:0, sheen:.55 },
    ice: { roughness:.11, metalness:.03, clearcoat:.95, clearcoatRoughness:.09,
      transparent:true, opacity:.78, depthWrite:false, side:THREE.DoubleSide },
    frost: { roughness:.20, metalness:.04, clearcoat:.79 },
    glass: { roughness:.10, metalness:.08, transparent:true, opacity:.75,
      side:THREE.DoubleSide, depthWrite:false },
  };
  const m=new THREE.MeshPhysicalMaterial({color, ...(options[finish]||options.stone)});
  materialCache.set(key,m);
  return m;
}
function mesh(parent, geometry, color, pos=[0,0,0], scale=[1,1,1], finish='stone') {
  const item=new THREE.Mesh(geometry,material(color,finish));
  item.position.set(...pos);item.scale.set(...scale);
  // Static detailing should not add shadow-atlas draw calls.
  item.castShadow=false;item.receiveShadow=true;
  parent.add(item);return item;
}
function beam(parent, p1, p2, radius, color, finish='stone', segments=8) {
  const a=new THREE.Vector3(...p1), b=new THREE.Vector3(...p2);
  const cylinder=new THREE.CylinderGeometry(radius,radius,a.distanceTo(b),segments);
  const item=mesh(parent,cylinder,color,a.clone().add(b).multiplyScalar(.5).toArray(),[1,1,1],finish);
  item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());
  return item;
}
function curve(parent,points,radius,color,finish='stone',segments=28) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return mesh(parent,new THREE.TubeGeometry(path,segments,radius,6,false),color,[0,0,0],[1,1,1],finish);
}
function batchDetails(group) {
  const groups=new Map();
  for (const child of group.children) {
    if (!child.isMesh || child.isInstancedMesh) continue;
    const k=`${child.geometry.uuid}/${child.material.uuid}`;
    if (!groups.has(k)) groups.set(k,[]);
    groups.get(k).push(child);
  }
  for (const siblings of groups.values()) {
    if (siblings.length < 3) continue;
    const batch=new THREE.InstancedMesh(siblings[0].geometry,siblings[0].material,siblings.length);
    batch.name=`Static decorative detail (${siblings.length})`;
    siblings.forEach((child,i)=>{child.updateMatrix();batch.setMatrixAt(i,child.matrix);group.remove(child);});
    batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingSphere();
    batch.castShadow=false;batch.receiveShadow=true;
    group.add(batch);
  }
}

function pointedVaultY(t) {
  // Two climbing ribs meet at a pointed Gothic apex rather than a round arch.
  const rise=1-Math.abs(2*t-1);
  return 7.78+2.42*Math.pow(Math.max(0,rise),.62);
}

/** Interior: freestanding arched ribs and a segmented vaulted stone ceiling. */
export function addHogwartsHallDepth(scene) {
  const root=new THREE.Group();root.name='Great Hall architectural depth / vaulted ceiling';
  scene.add(root);
  const nx=28,nz=20;
  const verts=[],uv=[],indices=[];
  for(let j=0;j<=nz;j++){
    const z=-13.18+26.36*j/nz;
    for(let i=0;i<=nx;i++){
      const t=i/nx, x=-10.33+20.66*t;
      verts.push(x,pointedVaultY(t),z);
      uv.push(t*5,j/nz*9);
      if(i<nx&&j<nz){
        const a=j*(nx+1)+i,b=a+nx+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const ceilingGeo=new THREE.BufferGeometry();
  ceilingGeo.setIndex(indices);
  ceilingGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  ceilingGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  ceilingGeo.computeVertexNormals();
  const ceilingMat=material('#655e5a','stone').clone();
  ceilingMat.side=THREE.DoubleSide;
  const ceiling=new THREE.Mesh(ceilingGeo,ceilingMat);
  ceiling.name='Pointed stone vault';ceiling.castShadow=false;ceiling.receiveShadow=true;
  root.add(ceiling);

  // Repeating voussoirs: arches have actual cylindrical thickness and depth.
  // The path never enters the central walking space (minimum y = 7.78).
  for(const z of [-12.1,-8.2,-4.3,-.4,3.5,7.4,11.3]) {
    const samples=Array.from({length:19},(_,i)=>{
      const t=i/18;return [-10.32+20.64*t,pointedVaultY(t)-.07,z];
    });
    curve(root,samples,.117,'#a59a87','stone',54);
    for(const side of [-1,1]){
      mesh(root,shared.box,'#82776f',[side*10.18,6.72,z],[.31,2.19,.42],'stone');
      mesh(root,shared.box,'#c2ac8e',[side*10.18,7.70,z],[.51,.18,.57],'stone');
    }
  }
  for(const x of [-5.5,0,5.5]) {
    const t=(x+10.33)/20.66;
    beam(root,[x,pointedVaultY(t)-.10,-13.0],[x,pointedVaultY(t)-.10,13.0],.062,
      '#a2947f','stone',7);
  }
  // Recessed floor bands give the main aisle perspective without obstructing it.
  for(const x of [-1.52,1.52]) {
    mesh(root,shared.box,'#806750',[x,.044,0],[.075,.014,24.45],'marble');
  }
  for(const z of [-11.7,11.7]) {
    mesh(root,shared.box,'#ae9265',[0,.052,z],[3.12,.016,.09],'marble');
  }
  root.userData.pureDecoration=true;
  batchDetails(root);
  return root;
}

function ogeeRoof(parent,x,z,y,r,h,color) {
  const profile=[
    [0,0],[r,0],[r*.96,h*.07],[r*.84,h*.20],[r*.71,h*.39],
    [r*.48,h*.61],[r*.22,h*.83],[.025,h]
  ].map(([radius,height])=>new THREE.Vector2(radius,height));
  const roof=mesh(parent,new THREE.LatheGeometry(profile,32),color,[x,y,z],[1,1,1],'slate');
  roof.name='Curved high roof with sculpted profile';return roof;
}

/** Outdoor: layered masonry and true depth on the Hogwarts side wings. */
export function addHogwartsExteriorDepth(castle) {
  const root=new THREE.Group();
  root.name='Hogwarts exterior cut-stone arches and flying buttress depth';
  castle.add(root);
  for (const side of [-1, 1]) {
    const wingX=side*10.5;
    const wingHeight=side<0?7.6:9.0;
    // Courses and the roof parapet follow the original massing. No new walls
    // are placed on the navigable courtyard or registered for collision.
    for(const y of [1.65,4.15,wingHeight-.33]) {
      mesh(root,shared.box,y<3?'#a99a85':'#b7a48b',
        [wingX,y,-14.49],[6.34,.13,.19],'stone');
    }
    for(const x of [wingX-1.7,wingX+.0,wingX+1.7]){
      mesh(root,shared.box,'#4e5765',[x,4.05,-14.43],[.48,1.25,.07],'slate');
      for (const sign of [-1,1])
        beam(root,[x+sign*.29,3.37,-14.30],[x+sign*.29,4.62,-14.30],.072,
          '#c0ab92','stone',7);
      const arch=Array.from({length:13},(_,i)=>{
        const t=i/12;return [x-.35+.7*t,4.62+.35*Math.sin(Math.PI*t),-14.29];
      });
      curve(root,arch,.074,'#c2ae94','stone',22);
      mesh(root,shared.box,'#94846f',[x,3.27,-14.19],[.87,.13,.40],'stone');
    }
    // Two gently curving flying buttresses are visible in oblique shots.
    for(const z of [-18.0,-22.2]) {
      const outerX=side*15.6;
      mesh(root,shared.box,'#978a7a',[outerX,2.25,z],[.68,4.5,.72],'stone');
      const archPts=Array.from({length:9},(_,i)=>{
        const u=i/8;
        return [side*(15.6-4.75*u),3.8+2.35*u-.42*Math.sin(Math.PI*u),z];
      });
      curve(root,archPts,.19,'#b7a792','stone',20);
      mesh(root,shared.box,'#b9aa98',[outerX,4.58,z],[.87,.27,.91],'stone');
    }
  }
  root.userData.pureDecoration=true;
  batchDetails(root);
  return root;
}

/** Outdoor: substantial roof and portal depth, preserving the walkable entrance. */
export function addPeachCastleDepth(palace) {
  const root=new THREE.Group();root.name='Peach Castle curved roof and architectural relief';
  palace.add(root);
  // Off-axis curved profiles catch highlights from front, side and rear.
  // This raises the real 3-D silhouette rather than hanging new ornaments.
  for(const side of [-1,1]) {
    // Existing corner towers already have curved caps. Put dormers over the
    // wing roof instead of burying duplicate cones inside those tower roofs.
    for(const z of [-2.5,1.45]) {
      mesh(root,shared.hex,'#f8e6d3',[side*6.15,5.91,z],[.68,.31,.68],'plaster');
      ogeeRoof(root,side*6.15,z,6.08,.83,1.28,'#d94d69');
    }
    for(const z of [4.48,-4.42]) {
      mesh(root,shared.box,'#f9e8d2',[side*5.85,4.47,z],[5.7,.15,.27],'plaster');
    }
    // Vertical corner buttresses follow the facade down to the foundation.
    for(const z of [-4.10,4.12]){
      mesh(root,shared.box,'#fff0dd',[side*8.84,2.50,z],[.24,4.76,.26],'plaster');
      mesh(root,shared.box,'#e7bfa7',[side*8.84,.22,z],[.40,.44,.40],'plaster');
    }
    for(const z of [-2.9,-1.15,.6,2.35]) {
      // Side wall channels emphasize that the castle has real thickness.
      mesh(root,shared.box,'#eec6ce',[side*8.90,3.86,z],[.10,.18,1.15],'plaster');
    }
  }
  // A two-layer ceremonial arch is visible obliquely as well as head-on.
  for(const side of [-1,1]) {
    mesh(root,shared.box,'#fff0dd',[side*2.35,1.67,4.93],[.40,3.18,.48],'plaster');
    mesh(root,shared.box,'#ceac9b',[side*2.35,.24,4.97],[.64,.48,.62],'stone');
  }
  for(const z of [4.92,5.16]) {
    const arch=[];
    for(let i=0;i<=16;i++) {
      const t=i/16;
      arch.push([-2.33+4.66*t,3.14+.97*Math.sin(Math.PI*t),z]);
    }
    curve(root,arch,z<5?.16:.10,z<5?'#fff0dd':'#edc3b5','plaster',36);
  }
  // A sculpted upper cornice and slender balusters create true parallax.
  mesh(root,shared.box,'#f9e9cf',[0,5.31,4.29],[4.68,.19,.49],'marble');
  for(const x of [-1.9,-1.25,-.60,.05,.7,1.35,2.0]) {
    mesh(root,shared.hex,'#fff6e5',[x,5.57,4.43],[.065,.35,.065],'marble');
  }
  // Translucent panes with tinted depth, not emissive blue stickers.
  for(const x of [-6.9,-4.66,4.66,6.9]) {
    mesh(root,shared.box,'#b8d7f0',[x,2.6,4.59],[.43,1.08,.045],'glass');
  }
  root.userData.pureDecoration=true;
  batchDetails(root);
  return root;
}

/** Indoor: bevelled ice ribs and suspended prismatic facets form an ice nave. */
export function addIceHallDepth(scene) {
  const root=new THREE.Group();root.name='Ice Palace prismatic nave and refraction facets';
  scene.add(root);
  const vaultSections=[-8.65,-4.35,0,4.35,8.65];
  const y=10.05;
  for(const z of vaultSections){
    const left=Array.from({length:13},(_,i)=>{
      const t=i/12;return [-9.7+9.7*t,6.55+3.35*Math.sin(t*Math.PI*.5),z];
    });
    const right=left.map(p=>[-p[0],p[1],z]).reverse();
    curve(root,left,.105,'#d9f8ff','frost',26);
    curve(root,right,.105,'#b8e8f9','frost',26);
    for(const side of [-1,1]) {
      const facet=mesh(root,shared.hex,'#a2d5ef',[side*9.6,6.98,z],[.29,4.2,.35],'ice');
      facet.rotation.y=Math.PI/6;
    }
  }
  beam(root,[0,y,-10.8],[0,y,10.8],.090,'#e7ffff','frost');
  // A sparse crystalline fan, attached to the ceiling far above head height.
  for(const z of [-6.8,0,6.8]){
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const x=side*(1.3+i*1.4);
        const facet=mesh(root,new THREE.OctahedronGeometry(1,0),
          i%2?'#b9e6f6':'#e0f9ff',[x,9.35-i*.14,z],[.18,.46+i*.19,.22],'ice');
        facet.rotation.z=side*.17;
      }
    }
  }
  // Diamond inlays remain flush with the floor, no path blockers.
  for(let r=0;r<2;r++){
    const size=1.55+r*1.05;
    const outline=new THREE.Mesh(new THREE.TorusGeometry(size,.034,5,56),material('#b9eeff','frost'));
    outline.rotation.x=Math.PI/2;outline.position.set(0,.053+r*.006,.4);
    outline.castShadow=false;root.add(outline);
  }
  root.userData.pureDecoration=true;
  batchDetails(root);
  return root;
}

export function addArendelleCourtyardDepth(scene) {
  const root=new THREE.Group();root.name='Arendelle Nordic cornice and arched window depth';
  scene.add(root);
  for(const side of [-1,1]) {
    for(const z of [-12.05,-14.25,-16.45]){
      // Mouldings and deep window recess on the angled wings.
      const x=side*10.95;
      mesh(root,shared.box,'#e1d4c5',[x,5.25,z],[1.66,.12,.18],'stone');
      mesh(root,shared.box,'#b7cbd1',[x,3.7,z+.14],[.55,1.07,.14],'glass');
      mesh(root,shared.box,'#ecdfce',[x,3.03,z+.19],[.82,.11,.26],'marble');
    }
    // Ridge finials anchored to actual roofline, rather than floating particles.
    const cap=mesh(root,shared.hex,'#d3b57d',[side*14.75,13.75,-16.15],[.1,.55,.1],'gold');
    cap.name='Nordic roof finial';
  }
  root.userData.pureDecoration=true;
  batchDetails(root);
  return root;
}
