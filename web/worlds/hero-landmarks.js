import * as THREE from 'three';

// Additive hand-authored 3D landmarks.  All ornaments are mounted high or near
// walls to preserve the existing camera, NavMesh/walk bounds and mission triggers.
const METALS = {
  gold: new THREE.MeshPhysicalMaterial({color:'#c49b59',metalness:.84,roughness:.22,clearcoat:.20}),
  iron: new THREE.MeshStandardMaterial({color:'#3b353a',metalness:.63,roughness:.39}),
  brass: new THREE.MeshPhysicalMaterial({color:'#a97749',metalness:.7,roughness:.33}),
};
const ICE = new THREE.MeshPhysicalMaterial({color:'#a5e3f9',roughness:.10,metalness:.03,
  transmission:.24,thickness:.3,clearcoat:1,transparent:true,opacity:.91,depthWrite:false,side:THREE.DoubleSide});
const GLASS = new THREE.MeshPhysicalMaterial({color:'#b3d9d5',roughness:.16,metalness:.07,
  transmission:.27,thickness:.2,clearcoat:.8,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide});
const COTTON = new THREE.MeshStandardMaterial({color:'#8e3645',roughness:.92,side:THREE.DoubleSide});

function add(ctx, geometry, material, x,y,z, rotation=null, parent=ctx.s.group) {
  const mesh=ctx.s.mesh(geometry,material,x,y,z,1,1,1,parent);
  if(rotation)mesh.rotation.set(...rotation);
  mesh.castShadow=!material.transparent;
  return mesh;
}
function tube(ctx,points,radius,material) {
  const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  return add(ctx,new THREE.TubeGeometry(curve,Math.max(12,points.length*7),radius,7,false),material,0,0,0);
}
function crystal(ctx,x,y,z,height=.75) {
  const mesh=add(ctx,new THREE.IcosahedronGeometry(.5,1),ICE,x,y,z);
  mesh.scale.set(.52,height,.52);
  return mesh;
}
function pane(ctx,x,y,z,w,h,material=GLASS) {
  return add(ctx,new THREE.PlaneGeometry(w,h),material,x,y,z);
}
function hangingSign(ctx,x,y,z,color,pattern) {
  const cloth=add(ctx,new THREE.PlaneGeometry(.96,1.66),color,x,y,z);
  const emblem=add(ctx,new THREE.OctahedronGeometry(.24,0),pattern,x,y+.18,z+.035);
  cloth.userData.wallBanner=true;
  return {cloth,emblem};
}
function hogwarts(ctx) {
  if(ctx.area.id !== 'great')return 0;
  const {s}=ctx;
  let count=0;
  // Hanging crown chandeliers and ribbed ceiling structure.
  for(const z of [-8,-1,6]) {
    const hoop=add(ctx,new THREE.TorusGeometry(1.05,.062,8,36),METALS.iron,0,7.72,z,[-Math.PI/2,0,0]);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      const x=Math.cos(a)*.99, pz=z+Math.sin(a)*.99;
      tube(ctx,[[x,7.75,pz],[x*.88,9.17,z+(pz-z)*.88],[0,9.5,z]],.016,METALS.iron);
      s.glow('#ffce82',x,7.8,pz,.060);
      count+=2;
    }
    hoop.castShadow=false;
    count++;
  }
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const z=-10.3+i*5.0;
    const banner=add(ctx,new THREE.PlaneGeometry(1.15,2.25),COTTON,
      side*10.38,5.5,z,[0,side*Math.PI/2,0]);
    banner.castShadow=false;
    const band=add(ctx,new THREE.BoxGeometry(.07,2.12,.055),METALS.gold,
      side*10.25,5.48,z,[0,0,0]);
    band.scale.x=1;
    count+=2;
  }
  return count;
}
function bathhouse(ctx) {
  if(ctx.area.id !== 'boiler')return 0;
  const {s}=ctx;
  let count=0;
  // Copper tubes and overhead iron steam manifolds at high elevation.
  const wall=ctx.area.depth/2-.52;
  for(let i=0;i<4;i++){
    const x=-5.8+i*3.7;
    tube(ctx,[[x,1.6,-wall],[x,5.7,-wall],[x+1,6.1,-wall],[x+1,6.1,3]],
      .13,METALS.brass);
    add(ctx,new THREE.TorusGeometry(.21,.043,8,18),METALS.gold,x,4.6,-wall-.11,[Math.PI/2,0,0]);
    s.glow('#efa867',x,6.11,2.95,.09);
    count+=3;
  }
  return count;
}
function headquarters(ctx) {
  if(ctx.area.id !== 'headquarters')return 0;
  const {s}=ctx;
  let count=0;
  for(let i=0;i<7;i++){
    const x=-5.9+i*1.85;
    const z=-8.8;
    // Physical console signal towers: glass shell + luminous emotional core.
    add(ctx,new THREE.CylinderGeometry(.16,.25,2.24,16),GLASS,x,4.0,z);
    const core=s.glow(['#edd26a','#9ed3f9','#e5a5d1','#c3dba6'][i%4],x,4.1,z,.19);
    s.effects.push(time=>{
      core.position.y=4.05+.12*Math.sin(time*1.7+i*.6);
      core.scale.setScalar(.16+.04*Math.sin(time*2.3+i));
    });
    count+=2;
  }
  return count;
}
function marioCastle(ctx) {
  if(ctx.area.id !== 'peachCastle')return 0;
  const {s}=ctx;
  let count=0;
  const z=-ctx.area.depth/2+.9;
  // Peach's raised royal arch and side pennants, no new collisions.
  for(const x of [-4.9,4.9]) {
    add(ctx,new THREE.CylinderGeometry(.23,.25,6.2,14),METALS.gold,x,4.3,z);
    const pearl=s.ball('#fff0da',x,7.53,z,.25,.25,.25);
    const cloth=add(ctx,new THREE.PlaneGeometry(1.4,2.8),new THREE.MeshPhysicalMaterial({
      color:x<0?'#e77598':'#85b6d5',roughness:.84,sheen:.4,side:THREE.DoubleSide}),
      x,5.4,z+.4);
    cloth.castShadow=false;
    count+=3;
  }
  const crown=add(ctx,new THREE.TorusGeometry(4.9,.15,10,48,Math.PI),METALS.gold,0,7.38,z);
  // Upper half of the torus forms the crown's arch, above the throne.
  crown.rotation.z=0;
  for(let i=0;i<7;i++){
    const x=-3.7+i*1.23;
    const jewel=crystal(ctx,x,7.45+Math.sin(i*Math.PI/6)*1.30,z+.22,.18);
    jewel.material=METALS.gold;
    count++;
  }
  count++;
  return count;
}
function frozen(ctx) {
  if(ctx.area.id !== 'iceHall')return 0;
  let count=0;
  // Layered mirrored crystal ceiling vault, above the upper floor.
  for(const x of [-9,-6,6,9]) {
    for(let i=0;i<5;i++){
      const z=-8+i*4;
      const shard=crystal(ctx,x,8.6,z,1.2+(i%3)*.32);
      shard.rotation.y=(i*.51);
      const smaller=crystal(ctx,x+Math.sign(x)*.58,7.8,z+.4,.49);
      smaller.rotation.z=.33*Math.sign(x);
      count+=2;
    }
  }
  return count;
}

export function decorateHeroLandmarks(ctx, world) {
  const handlers={wizard:hogwarts,spirit:bathhouse,emotion:headquarters,mario:marioCastle,frozen};
  const count=handlers[world]?.(ctx)??0;
  ctx.s.group.userData.heroLandmarks={world,area:ctx.area.id,count};
  return count;
}
