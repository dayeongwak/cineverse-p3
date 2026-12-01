import * as THREE from 'three';

/**
 * Low-cost, non-collidable approach geometry for the edges of independently
 * streamed rooms. When the real adjoining scene is visible, room-vista.js
 * hides the two fallback aprons to avoid overlapping coplanar polygons.
 */
const SCENES = Object.freeze({
  wizard: {road:'#897d6e', verge:'#5c695c', trim:'#c0a98d'},
  mario: {road:'#d3a88f', verge:'#7ab970', trim:'#ffe5bc'},
  frozen: {road:'#b1a398', verge:'#8facad', trim:'#eee1c9'},
});
const SHARED_FROZEN_BRIDGES = new Set(['causeway:market','causeway:court']);
// Both ends must pick the same road. Deriving the ice/snow look from the
// CURRENT area's theme made ravine <-> Ahtohallan change surface at the seam.
const SHARED_FROZEN_ICE = new Set(['ahtohallan:ravine']);
const JOINT = Object.freeze({
  bridge: {road:'#adaba1', trim:'#d1cac0', verge:'#749eb1', width:6.2},
  quay: {road:'#815f54', trim:'#a98f7e', verge:'#7298ab', width:4.82},
  snow: {road:'#cddde3', trim:'#eef4f4', verge:'#a4c8d8'},
  ice: {road:'#b5e2f0', trim:'#e5f7fa', verge:'#82bad7'},
});

const pairKey = (a,b) => [a,b].sort().join(':');
export function edgeSurfaceProfile(world, area, gate) {
  if (!gate || !SCENES[world]) return null;
  // The real Peach Castle front door is INSIDE the mushroom plaza. The map
  // edge is only a logical gate: a fake road must not protrude through its
  // rear facade or imply a second castle entrance.
  if (world === 'mario' && pairKey(area.id,gate.target) === 'mushroom:peachCastle') return null;
  if (world === 'mario' && pairKey(area.id,gate.target) === 'bowserAirship:darklands') {
    return {kind:'bridge',road:'#584151',trim:'#a37a72',verge:'#703e37',width:4.4};
  }
  if (['pipe','brick','lift','rail','trap'].includes(gate.style) ||
      ['train','magic','pipe','lift'].includes(gate.effect)) return null;
  if (gate.mode === 'ride') {
    return gate.effect === 'boat' ? {kind:'pier', ...JOINT.quay} : null;
  }
  const pair = pairKey(area.id, gate.target);
  if (world === 'frozen') {
    if (SHARED_FROZEN_BRIDGES.has(pair)) return {kind:'bridge',...JOINT.bridge};
    if (SHARED_FROZEN_ICE.has(pair)) return {kind:'ice',...JOINT.ice};
    if (pair === 'court:docks') return {kind:'quay', ...JOINT.quay};
    if (area.theme === 'ice' || gate.target === 'iceHall') return {kind:'ice',...JOINT.ice};
    if (['snow','oaken'].includes(area.theme) ||
        ['forest','icefield','post','trolls','mountain'].includes(gate.target)) {
      return {kind:'snow',...JOINT.snow};
    }
  }
  const base = SCENES[world];
  return {kind:'path',...base};
}

function surface(group, width, height, length, x,y,z, material, name) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,length),material);
  mesh.position.set(x,y,z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name=name;
  group.add(mesh);
  return mesh;
}

const materialCache = new Map();
function material(color, roughness=.83) {
  const key=color+'|'+roughness;
  if (!materialCache.has(key)) materialCache.set(key,new THREE.MeshStandardMaterial({color,roughness,metalness:0}));
  return materialCache.get(key);
}

/**
 * No calls to stage.solid(): this layer never alters collision/quest routes.
 * Local +Z always points outward from the current room, regardless of side.
 */
export function addEdgeContinuity(ctx, world) {
  const aprons = new Map();
  for (const gate of ctx.area.gates ?? []) {
    const profile = edgeSurfaceProfile(world,ctx.area,gate);
    if (!profile) continue;
    const root=new THREE.Group();
    root.name=`Connected scenic approach / ${ctx.area.id} to ${gate.target}`;
    root.userData.pureDecoration=true;
    root.position.set(gate.x,gate.floorY??0,gate.z);
    root.rotation.y=Math.atan2(gate.dx,gate.dz);
    ctx.s.group.add(root);
    const kind=profile.kind;
    const bridge=['bridge','quay','pier'].includes(kind);
    // Fixed-width bridge decks must match on BOTH sides, regardless of the
    // playable doorway opening (which can be a little narrower).
    const width = profile.width ?? (gate.width + .52);
    const length=kind==='pier' ? 7.5 : bridge ? 11.5 : 8.6;
    // Start just OUTSIDE the level boundary. The previous -3m inset laid a
    // second deck over existing bridge/paving and produced shimmering seams.
    const near=.115;
    const far=near+length;
    const center=(near+far)*.5;
    // Explicit height separation from room ground, paving and water avoids
    // Z-fighting at the threshold (without moving the player's collision Y).
    // Match the built-in 0.105m Arendelle stone bridge / 0.125m timber quay;
    // the thin apron touches but doesn't overlap an indoor/outdoor floor.
    const deckTop=kind==='bridge' ? .113 : kind==='quay' || kind==='pier' ? .153 : .092;
    const deckThickness=bridge ? .14 : .07;
    surface(root,width,deckThickness,length,0,
      deckTop-deckThickness/2,center,material(profile.road),
      'Continuous linked route deck');
    for(const side of [-1,1]){
      const x=side*(width/2-.10);
      const railHeight=bridge ? (kind==='bridge' ? .96 : .94) : .045;
      surface(root,bridge?.10:.12,railHeight,length+.03,x,
        deckTop+railHeight/2,center,material(profile.trim),
        bridge?'Bridge safety parapet':'Natural path edge');
      if(bridge) {
        surface(root,.14,.09,length+.06,x,deckTop+railHeight+.02,center,
          material(profile.road),'Continuous bridge handrail');
        // Water surfaces sit below the deck and never overlap the approach paving.
        const water = new THREE.Mesh(
          new THREE.PlaneGeometry(5.8,length+3.2),
          new THREE.MeshStandardMaterial({color:profile.verge,roughness:.26,metalness:.10,
            transparent:true,opacity:.90,side:THREE.DoubleSide,depthWrite:false})
        );
        water.position.set(side*(width/2+2.9),-.13,center+1);
        water.rotation.x=-Math.PI/2;
        water.name='Water continuing beyond crossing';
        root.add(water);
      }
    }
    if (bridge && kind!=='pier') {
      // Sparse plank/stone joints are offset above the deck so the nearby
      // ground remains stable even on GPUs with low depth precision.
      for(let z=near+.72;z<far-.15;z+=1.27) {
        surface(root,width-.30,.017,.045,0,deckTop+.017,z,
          material(profile.trim),'Bridge joint inlay');
      }
    }
    aprons.set(gate.key,root);
  }
  ctx.s.group.userData.edgeAprons=aprons;
  return aprons;
}
