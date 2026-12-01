import * as THREE from 'three';

/**
 * Original authored architecture informed by the visual language of three
 * movie environments. These are not original movie studio models or assets.
 * Static meshes only: no shadows, lights, colliders or per-frame update hooks.
 */
const materialCache = new Map();
const geometry = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 14),
  cone: new THREE.ConeGeometry(1, 1, 16),
  sphere: new THREE.SphereGeometry(1, 14, 10),
  octa: new THREE.OctahedronGeometry(1, 0),
};
const mats = (color, roughness = .77, metalness = 0) => {
  const key = `${color}:${roughness}:${metalness}`;
  if (!materialCache.has(key)) materialCache.set(key,
    new THREE.MeshStandardMaterial({color, roughness, metalness}));
  return materialCache.get(key);
};
function put(parent, shape, color, pos, scale, opts = {}) {
  const mesh = new THREE.Mesh(geometry[shape], mats(color, opts.roughness ?? .74, opts.metalness ?? 0));
  mesh.name = opts.name ?? `Film architecture ${shape}`;
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function torus(parent, color, radius, thickness, pos, rotationX = Math.PI / 2) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 6, 36), mats(color, .55));
  ring.position.set(...pos);
  ring.rotation.x = rotationX;
  ring.castShadow = false;
  parent.add(ring);
  return ring;
}
/** Merge repeated decorative pieces into instanced draw calls. */
function batchStaticMeshes(root) {
  const groups = new Map();
  for (const child of root.children) {
    if (!child.isMesh || child.isInstancedMesh) continue;
    const key = `${child.geometry.uuid}/${child.material.uuid}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(child);
  }
  let merged = 0;
  for (const children of groups.values()) {
    if (children.length < 2) continue;
    const mesh = new THREE.InstancedMesh(children[0].geometry, children[0].material, children.length);
    mesh.name = `Batched film architecture (${children.length} details)`;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    children.forEach((child, index) => {
      child.updateMatrix();
      mesh.setMatrixAt(index, child.matrix);
      root.remove(child);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    merged += children.length - 1;
  }
  root.userData.batchedFilmDrawCalls = merged;
  return merged;
}

function pointedWindow(parent, x, y, z, width = .43, height = 1.28, palette = {}) {
  const frame = palette.frame ?? '#c5baa7';
  const dark = palette.dark ?? '#425366';
  put(parent, 'box', frame, [x,y,z], [width+.20,height+.24,.15]);
  put(parent, 'box', dark, [x,y,z+.084], [width,height,.07]);
  put(parent, 'cone', frame, [x,y+height*.51,z+.055], [width*.68,.40,.20]).rotation.z = 0;
  put(parent, 'box', frame, [x,y,z+.132], [.045,height*.76,.035]);
  put(parent, 'box', frame, [x,y-height*.18,z+.132], [width,.047,.035]);
  put(parent, 'box', '#ebe1c9', [x,y-height*.55,z+.085], [width+.28,.09,.28]);
}
function flyingBanner(parent, x, y, z, color, direction=1) {
  put(parent, 'cylinder', '#e6ba62', [x,y,z], [.055,2.0,.055]);
  const cloth = put(parent, 'box', color, [x+direction*.48,y+.60,z], [.93,.43,.06]);
  cloth.rotation.z = direction*.09;
  put(parent, 'sphere', '#ffe5b4', [x,y+1.05,z], [.085,.085,.085]);
}

// The movie castle reads as a layered, blush-pink silhouette with a tall
// centerpiece, rounded turrets, a royal upper balcony and a ceremonial square.
export function addPeachFilmArchitecture(palace) {
  const root = new THREE.Group();
  root.name = 'Peach castle movie-color architecture pass';
  palace.add(root);

  // Tall central tower emerges above the roof; does not cover the front door.
  put(root,'cylinder','#fff0dc',[0,10.53,-.76],[1.36,3.25,1.36]);
  put(root,'cylinder','#d65c81',[0,11.13,-.76],[1.48,.25,1.48]);
  put(root,'cylinder','#fff8e8',[0,12.11,-.76],[1.51,.26,1.51]);
  put(root,'cone','#dc4d74',[0,13.53,-.76],[1.81,2.70,1.81]);
  put(root,'sphere','#f9d27c',[0,15.02,-.76],[.13,.16,.13]);
  // Tower windows and cornice, front and three secondary angles.
  for (const angle of [0,Math.PI*.5,Math.PI,Math.PI*1.5]) {
    const x=Math.sin(angle)*1.37, z=-.76+Math.cos(angle)*1.37;
    const window=put(root,'box','#567dab',[x,10.73,z],[.36,.73,.055]);
    window.rotation.y=angle;
  }
  torus(root,'#ffdbca',1.47,.07,[0,12.20,-.76]);
  torus(root,'#eec99f',1.45,.07,[0,9.11,-.76]);

  // Peach-colored cornice and vertical pilasters break up flat cream walls.
  for (const side of [-1,1]) {
    for (const x of [4.56, 6.85]) {
      put(root,'box','#d986a1',[side*x,4.44,4.46],[1.24,.15,.22]);
      put(root,'box','#efc1ca',[side*x,1.08,4.48],[1.17,.13,.20]);
    }
    for (const x of [3.68,8.62]) {
      put(root,'box','#f7d5d3',[side*x,2.56,4.42],[.20,3.54,.17]);
    }
    flyingBanner(root,side*3.07,7.48,3.62,side<0?'#d8567c':'#e65d83',side);
    // Small round castle-side medallions (not hovering labels).
    const medallion=put(root,'cylinder','#fff0d8',[side*7.8,3.65,4.56],[.39,.12,.39]);
    medallion.rotation.x=Math.PI/2;
    const inlay=put(root,'cylinder','#d76191',[side*7.8,3.65,4.64],[.25,.04,.25]);
    inlay.rotation.x=Math.PI/2;
  }
  // A pink upper balcony with carved cream railings on the facade, well above
  // the interactive doorway and not obstructing the entrance.
  put(root,'box','#efbfd0',[0,5.15,3.96],[4.30,.23,.58]);
  put(root,'box','#fff0da',[0,5.42,4.27],[4.47,.13,.22]);
  for(const x of [-1.9,-1.14,-.38,.38,1.14,1.9])
    put(root,'cylinder','#fff0db',[x,5.30,4.28],[.073,.37,.073]);

  // The original playable gate/collision logic is not modified.
  root.userData.pureDecoration=true;
  batchStaticMeshes(root);
  return root;
}

// Hogwarts silhouette uses uneven Gothic heights, carved stone windows,
// flying buttresses and steep slate roofs, rather than a symmetrical block.
export function addHogwartsFilmArchitecture(castle) {
  const root=new THREE.Group();
  root.name='Hogwarts gothic film architectural pass';
  castle.add(root);
  put(root,'box','#81756d',[0,7.95,-22.4],[7.5,15.9,6.0]);
  put(root,'cone','#484651',[-.95,17.0,-22.4],[4.35,5.2,3.5]);
  // Tall off-center roofline and narrow clock-tower-like central spire.
  for (const [x,z,r,h] of [[-4.25,-22.25,1.25,18.0],[3.95,-23.8,1.03,14.7],[8.3,-24.9,1.05,15.3]]) {
    put(root,'cylinder','#8b8076',[x,h/2,z],[r,h,r]);
    put(root,'cylinder','#b7a68c',[x,h-.32,z],[r*1.16,.22,r*1.16]);
    put(root,'cone','#464b55',[x,h+2.0,z],[r*1.25,4.4,r*1.25]);
    put(root,'cone','#a89577',[x,h+4.4,z],[.12,.95,.12]);
  }
  for (const y of [4.15,7.4,10.65]) for (const x of [-2.70,-1.35,0,1.35,2.70])
    pointedWindow(root,x,y,-19.33,.45,1.58,
      {frame:'#b7a28c',dark:'#4c5d68'});
  for (const side of [-1,1]) {
    // Flying buttress suggestions seen from the path, outside the walk lane.
    for(const z of [-18.8,-21.0,-23.1]) {
      const piece=put(root,'box','#958779',[side*5.0,6.3,z],[.30,7.3,.35]);
      piece.rotation.z=side*.20;
      put(root,'box','#b5a28a',[side*5.4,2.8,z],[.65,.30,.70]);
    }
  }
  // Stone battlements with small regular gaps read as real masonry from afar.
  for (let i=-6;i<=6;i++) {
    put(root,'box','#b9a992',[i*.53,15.99,-19.22],[.39,.40,.47]);
  }
  root.userData.pureDecoration=true;
  batchStaticMeshes(root);
  return root;
}

// A recognizable Great Hall is architectural warmth + candle constellations,
// not heavy physical point lights. Draw hundreds of wax/embers in 2 calls.
export function addGreatHallFilmArchitecture(scene) {
  const root=new THREE.Group();
  root.name='Hogwarts Great Hall film candle canopy';
  scene.add(root);
  const n=64;
  const candles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.036,.039,.48,5),mats('#fff0d0'),n);
  const flames=new THREE.InstancedMesh(new THREE.ConeGeometry(.069,.17,5),
    new THREE.MeshBasicMaterial({color:'#ffd99a',toneMapped:false}),n);
  const dummy=new THREE.Object3D();
  for(let i=0;i<n;i++){
    const x=-8.7+(i%8)*2.47;
    const z=-10.6+Math.floor(i/8)*2.85;
    const y=6.38+Math.sin(i*2.4)*.55;
    dummy.position.set(x,y,z);dummy.scale.set(1,1,1);dummy.updateMatrix();
    candles.setMatrixAt(i,dummy.matrix);
    dummy.position.y=y+.30;dummy.updateMatrix();
    flames.setMatrixAt(i,dummy.matrix);
  }
  candles.instanceMatrix.needsUpdate=flames.instanceMatrix.needsUpdate=true;
  candles.castShadow=flames.castShadow=false;
  candles.receiveShadow=flames.receiveShadow=false;
  root.add(candles,flames);
  root.userData.pureDecoration=true;
  batchStaticMeshes(root);
  return root;
}

// Arendelle has teal copper roofs, asymmetrical Scandinavian roof silhouettes
// and pale stone above the sea, rather than uniformly dark gray pointed cones.
export function addArendelleFilmArchitecture(scene) {
  const root=new THREE.Group();
  root.name='Arendelle Nordic palace film detail';
  scene.add(root);
  for(const [side,x,h,z] of [[-1,-15.7,11.8,-17.1],[1,15.7,10.7,-17.1]]){
    put(root,'cylinder','#b1aca0',[x,h/2,z],[1.44,h,1.44]);
    put(root,'cylinder','#e2d4b1',[x,h-.28,z],[1.6,.27,1.6]);
    put(root,'cone','#4b978f',[x,h+1.75,z],[1.89,3.4,1.89]);
    put(root,'cone','#eee0b5',[x,h+3.52,z],[.12,.69,.12]);
    for(const y of [4.0,6.4,8.8]){
      pointedWindow(root,x,y,z+1.46,.40,1.18,
        {frame:'#d7c5ae',dark:'#3a6b77'});
    }
    for (const z2 of [-13.45,-15.85]) {
      const rail=put(root,'box','#ded0b7',[side*11.2,6.65,z2],[4.0,.16,.18]);
      rail.rotation.z=side*.018;
    }
  }
  // A pointed great gable behind the current gateway makes a roof focal point.
  put(root,'box','#baad9c',[0,8.80,-17.6],[6.7,4.5,4.0]);
  put(root,'cone','#497e80',[0,12.35,-17.6],[4.15,3.75,3.5]);
  put(root,'cone','#e7d6ab',[0,14.52,-17.6],[.13,.90,.13]);
  for (const x of [-2.0,0,2.0]) pointedWindow(root,x,9.2,-15.52,.47,1.63,
    {frame:'#d7c8b3',dark:'#547989'});
  root.userData.pureDecoration=true;
  batchStaticMeshes(root);
  return root;
}
