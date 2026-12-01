import * as THREE from 'three';
import { playerBottomColor } from './player-beauty-pass.js';

/**
 * Player-only sculpted 3D body. The surface is extracted from blended implicit
 * volumes (rather than overlapping spheres/cylinders), then bound to five
 * bones so the existing poses continue to work without changing collisions.
 * Vertex colours shade the continuous outfit into trouser fabric.
 */
const REST = Object.freeze({
  shoulderX: .257,
  hipX: .108,
  torsoY: .95,
  shoulderY: .43,
  hipY: .80,
});

const smoothStep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function ellipsoid(x, y, z, cx, cy, cz, rx, ry, rz) {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
  const p = Math.hypot(px, py, pz);
  const q = Math.hypot(px / rx, py / ry, pz / rz);
  return q > 0.00001 ? p * (p - 1) / q : -Math.min(rx, ry, rz);
}
function taperedCapsule(x, y, z, ax, ay, az, bx, by, bz, r0, r1) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x-ax)*dx+(y-ay)*dy+(z-az)*dz) / (dx*dx+dy*dy+dz*dz)));
  return Math.hypot(x-ax-dx*t, y-ay-dy*t, z-az-dz*t) - r0 - (r1-r0)*t;
}
function union(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h*h*k*.25;
}

export function tailoredBodyDistance(x, y, z) {
  // Subtle S silhouette: broad shoulders, narrower waist, rounded hips.
  let d = ellipsoid(x,y,z, 0,1.35,.002, .314,.247,.226);
  d = union(d, ellipsoid(x,y,z, 0,1.11,0, .248,.365,.210), .145);
  d = union(d, ellipsoid(x,y,z, 0,.805,-.005, .286,.225,.234), .155);
  for (const side of [-1,1]) {
    // Arms blend smoothly INTO shoulders, not glued on as separate cylinders.
    d = union(d, taperedCapsule(x,y,z,
      side*.286,1.44,0, side*.321,.944,.022, .132,.079), .119);
    // Legs share a unified pelvis and bend smoothly into the hips.
    d = union(d, taperedCapsule(x,y,z,
      side*.144,.815,0, side*.161,.125,.010, .142,.088), .126);
  }
  return d;
}

const GRID = Object.freeze({
  nx: 38, ny: 66, nz: 32,
  min: [-.575,-.04,-.425],
  max: [.575,1.79,.435],
});
const CORNERS = [
  [0,0,0],[1,0,0],[1,1,0],[0,1,0],
  [0,0,1],[1,0,1],[1,1,1],[0,1,1],
];
const TETS = [[0,5,1,6],[0,1,2,6],[0,2,3,6],
  [0,3,7,6],[0,7,4,6],[0,4,5,6]];
let cachedTemplate;

function buildTemplate() {
  const { nx,ny,nz,min,max } = GRID;
  const dx=(max[0]-min[0])/nx, dy=(max[1]-min[1])/ny, dz=(max[2]-min[2])/nz;
  const index = (x,y,z) => ((y*(nz+1)+z)*(nx+1)+x);
  const values=new Float32Array((nx+1)*(ny+1)*(nz+1));
  for(let y=0;y<=ny;y++)for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++)
    values[index(x,y,z)]=tailoredBodyDistance(min[0]+x*dx,min[1]+y*dy,min[2]+z*dz);
  const positions=[];
  const indices=[];
  const edges=new Map();
  const coords = i => {
    const x=i%(nx+1);
    const v=Math.floor(i/(nx+1));
    return [min[0]+x*dx,min[1]+Math.floor(v/(nz+1))*dy,min[2]+v%(nz+1)*dz];
  };
  const crossing=(a,b)=>{
    const key=a<b?`${a}/${b}`:`${b}/${a}`;
    if(edges.has(key))return edges.get(key);
    const v0=values[a],v1=values[b];
    const t=v0/(v0-v1);
    const p0=coords(a),p1=coords(b);
    const out=positions.length/3;
    positions.push(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,p0[2]+(p1[2]-p0[2])*t);
    edges.set(key,out);
    return out;
  };
  const addTriangle=(a,b,c,normal)=>{
    const x0=positions[3*a],y0=positions[3*a+1],z0=positions[3*a+2];
    const u=[positions[3*b]-x0,positions[3*b+1]-y0,positions[3*b+2]-z0];
    const v=[positions[3*c]-x0,positions[3*c+1]-y0,positions[3*c+2]-z0];
    const cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(cr[0]*normal[0]+cr[1]*normal[1]+cr[2]*normal[2]<0)indices.push(a,c,b);
    else indices.push(a,b,c);
  };
  for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
    const cube=CORNERS.map(([ix,iy,iz])=>index(x+ix,y+iy,z+iz));
    const minV=Math.min(...cube.map(i=>values[i]));
    const maxV=Math.max(...cube.map(i=>values[i]));
    if(minV>0||maxV<0)continue;
    for(const tet of TETS){
      const inside=tet.map(i=>cube[i]).filter(i=>values[i]<0);
      if(inside.length===0||inside.length===4)continue;
      const outside=tet.map(i=>cube[i]).filter(i=>values[i]>=0);
      const pi=inside.map(coords),po=outside.map(coords);
      const avg=(p,axis)=>p.reduce((s,c)=>s+c[axis],0)/p.length;
      const normal=[0,1,2].map(k=>avg(po,k)-avg(pi,k));
      if(inside.length===1){
        addTriangle(crossing(inside[0],outside[0]),crossing(inside[0],outside[1]),crossing(inside[0],outside[2]),normal);
      } else if(inside.length===3){
        addTriangle(crossing(outside[0],inside[0]),crossing(outside[0],inside[1]),crossing(outside[0],inside[2]),normal);
      } else {
        const a=crossing(inside[0],outside[0]),b=crossing(inside[0],outside[1]);
        const c=crossing(inside[1],outside[1]),d=crossing(inside[1],outside[0]);
        addTriangle(a,b,c,normal);addTriangle(a,c,d,normal);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const skinIndices=[];
  const skinWeights=[];
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1];
    const leg=(1-smoothStep(.72,1.045,y)) * smoothStep(.025,.115,Math.abs(x));
    const arm=smoothStep(.215,.365,Math.abs(x)) * smoothStep(.95,1.16,y) * (1-smoothStep(1.51,1.67,y));
    const wArm=arm*(1-leg);
    const wLeg=leg;
    const wTorso=1-wArm-wLeg;
    const leftArm=x<0?wArm:0,rightArm=x>=0?wArm:0;
    const leftLeg=x<0?wLeg:0,rightLeg=x>=0?wLeg:0;
    skinIndices.push(1, x<0?2:3, x<0?4:5, 0);
    skinWeights.push(wTorso,wArm,wLeg,0);
  }
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));
  geo.computeBoundingSphere();
  geo.userData.premiumBody=true;
  return geo;
}

export function createPremiumAvatarBody({ figure, torso, shoulders, legs, outfit, scope = 'lobby', style = null }) {
  if(!figure||!torso||shoulders?.length!==2||legs?.length!==2)return null;
  cachedTemplate??=buildTemplate();
  // Colours must belong to an individual avatar, so only geometry topology is cached.
  const geo=cachedTemplate.clone();
  const base=new THREE.Color(outfit);
  const trouser=new THREE.Color(playerBottomColor(scope, outfit, style));
  const highlight=base.clone().lerp(new THREE.Color('#fff0e5'),.075);
  const colour=[];
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    // Narrow, deliberate garment boundary; no fading onesie over the hips.
    const pantMix=1-smoothStep(.855,.91,y);
    const sideLight=smoothStep(.12,.37,x)*.032 + smoothStep(.15,.36,z)*.025;
    const shade=base.clone().lerp(trouser,pantMix).lerp(highlight,sideLight);
    colour.push(shade.r,shade.g,shade.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colour,3));
  geo.userData.clothingSections={trousersBelow:.855,jacketAbove:.91};
  const fabric=new THREE.MeshPhysicalMaterial({
    color:'#ffffff',vertexColors:true,roughness:.76,metalness:0,
    sheen:.30,sheenColor:new THREE.Color('#e9d9dc'),clearcoat:.025,
  });
  const model=new THREE.SkinnedMesh(geo,fabric);
  model.name='CINEVERSE seamless rigged player silhouette';
  model.userData.visibleTwoPieceOutfit=true;
  model.castShadow=true;
  model.receiveShadow=true;
  model.frustumCulled=false; // animated joints can move beyond the rest-pose bounds
  model.userData.avatarOwnedGeometry=true;
  const root=new THREE.Bone();root.name='bodyRoot';
  const spine=new THREE.Bone();spine.name='bodySpine';spine.position.y=REST.torsoY;root.add(spine);
  const leftArm=new THREE.Bone();leftArm.name='leftSleeve';leftArm.position.set(-REST.shoulderX,REST.shoulderY,0);spine.add(leftArm);
  const rightArm=new THREE.Bone();rightArm.name='rightSleeve';rightArm.position.set(REST.shoulderX,REST.shoulderY,0);spine.add(rightArm);
  const leftLeg=new THREE.Bone();leftLeg.name='leftTrouser';leftLeg.position.set(-REST.hipX,REST.hipY,0);root.add(leftLeg);
  const rightLeg=new THREE.Bone();rightLeg.name='rightTrouser';rightLeg.position.set(REST.hipX,REST.hipY,0);root.add(rightLeg);
  model.add(root);
  figure.add(model);
  model.updateMatrixWorld(true);
  model.bind(new THREE.Skeleton([root,spine,leftArm,rightArm,leftLeg,rightLeg]));
  // The former meshes stay attached to animation joints for item sockets, but
  // their separate body surfaces must not show through the one-piece body.
  const obsolete=new Set(['Tailored costume contour','Seamless tapered sleeve','Continuous tapered trouser']);
  for(const joint of [torso,...shoulders,...legs])joint.traverse(child=>{
    if(child.isMesh&&obsolete.has(child.name))child.visible=false;
  });
  const sync=()=>{
    spine.rotation.copy(torso.rotation);
    leftArm.rotation.copy(shoulders[0].rotation);
    rightArm.rotation.copy(shoulders[1].rotation);
    leftLeg.rotation.copy(legs[0].rotation);
    rightLeg.rotation.copy(legs[1].rotation);
    leftLeg.position.y=legs[0].position.y;
    rightLeg.position.y=legs[1].position.y;
  };
  sync();
  return { model, sync };
}
