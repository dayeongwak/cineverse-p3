import * as THREE from 'three';

/** Lightweight, authored geometry unique to each film family. Never adds
 * invisible colliders or blocks room gates; all added objects are scenic. */
const STYLE = {
  wizard: {dark:'#4f5064', trim:'#c6ad80', light:'#ffe3a0'},
  mario: {dark:'#dc6582', trim:'#ffe4aa', light:'#fff7b0'},
  frozen:{dark:'#6ea9d1', trim:'#c8f2ff', light:'#e9fcff'},
};
const HOGWARTS_LIBRARY = new Set(['library','requirement','wands','charms','astronomy']);
const ROYAL = new Set(['mushroom','peachCastle','peachGallery','peachTraining','peachKitchen','powerupGarden']);
const ICY = new Set(['mountain','iceHall','balcony','iceCavern','ahtohallan','ravine','icefield']);

export function addFilmLocationEnhancements(ctx, world) {
  const style = STYLE[world];
  if (!style) return;
  const {s,area} = ctx;
  const w = area.width, d = area.depth;
  if (w < 9 || d < 9) return;
  const sideX = Math.min(w*.40, w/2-.75);
  const edgeZ = Math.min(d*.38,d/2-.80);
  // Predictable mirrored placements keep the center lane and doorways open.
  // Geometry is intentionally not included in the movement collider list.
  if (world === 'wizard') {
    for (const side of [-1,1]) {
      const x = side * sideX;
      for (const z of [-edgeZ*.58,edgeZ*.58]) {
        s.column(style.dark,x,1.52,z,.22,2.94).castShadow=false;
        s.column(style.trim,x,3.07,z,.31,.19).castShadow=false;
        s.glow(style.light,x,3.31,z,.090);
      }
      if (HOGWARTS_LIBRARY.has(area.id)) {
        const spine = s.box('#634a3e',x,1.40,0,.23,2.15,1.8);
        spine.castShadow=false;
        for (let i=0;i<7;i++) {
          const book=s.box(i%2?'#a87c64':'#5b7594',x-side*.19, .55+i*.27, -.61+i*.17,
            .16,.24,.17);
          book.castShadow=false;
        }
      } else {
        const pane=s.mesh(new THREE.ShapeGeometry((()=>{
          const shape=new THREE.Shape();
          shape.moveTo(-.42,-.72);shape.lineTo(.42,-.72);
          shape.lineTo(.42,.22);shape.absarc(0,.22,.42,0,Math.PI,false);
          return shape;
        })()),new THREE.MeshStandardMaterial({color:'#6e8fa6',emissive:'#406384',emissiveIntensity:.24,
          side:THREE.DoubleSide}),x,2.47,0,1,1,1);
        pane.rotation.y=side*Math.PI/2;
        pane.castShadow=false;
      }
    }
    if (['great','entry','hogsmeadeVillage','station'].includes(area.id)) {
      for (const x of [-1.25,1.25]) {
        const candle=s.column('#efe3ca',x,3.45,0,.055,.39);
        candle.castShadow=false;
        s.glow('#ffe7af',x,3.68,0,.075);
      }
    }
  } else if (world === 'mario') {
    for (const side of [-1,1]) {
      const x=side*sideX;
      for (const z of [-edgeZ*.60,edgeZ*.60]) {
        const col=s.box(ROYAL.has(area.id)?'#f3bed0':'#b7dba2',x,.62,z,1.0,1.14,1.0);
        col.castShadow=false;
        const top=s.box(style.dark,x,1.23,z,1.24,.16,1.24);
        top.castShadow=false;
        s.ball('#fff3d0',x,1.44,z,.20,.18,.20).castShadow=false;
      }
      const question = s.box('#f4c757',x,3.36,0,.98,.98,.98);
      question.castShadow=false;
      for(const dz of [-.501,.501]) {
        const mark=s.box('#fff4c4',x,3.42,dz,.22,.30,.012);
        mark.castShadow=false;
      }
      const coin=s.mesh(new THREE.TorusGeometry(.25,.072,6,18),
        new THREE.MeshStandardMaterial({color:'#ffe17c',metalness:.6,roughness:.26}),
        x,4.30,0,1,1,1);
      coin.castShadow=false;
    }
    if (['peachTraining','powerupGarden','peachGallery'].includes(area.id)) {
      for (const z of [-edgeZ*.55,edgeZ*.55]) {
        const ring=s.mesh(new THREE.TorusGeometry(.78,.105,8,24),
          new THREE.MeshStandardMaterial({color:'#f5d585',metalness:.45,roughness:.28}),
          0,2.6,z,1,1,1);
        ring.castShadow=false;
        s.glow('#fff0b1',0,2.6,z,.19);
      }
    }
  } else if (world === 'frozen') {
    const ice = new THREE.MeshPhysicalMaterial({color:'#9fdef7',metalness:0,
      roughness:.14,clearcoat:.92,transmission:.17,thickness:.45,
      transparent:true,opacity:.87,depthWrite:false,side:THREE.DoubleSide});
    for(const side of [-1,1]) {
      const x=side*sideX;
      for (const z of [-edgeZ*.65,edgeZ*.65]) {
        const crystal=s.mesh(new THREE.OctahedronGeometry(.74,0),ice,
          x,1.35,z, .64,2.05,.64);
        crystal.castShadow=false;
        const base=s.column('#85b5cd',x,.23,z,.56,.45);
        base.castShadow=false;
      }
      const spire=s.mesh(new THREE.ConeGeometry(.30,1.48,6),ice,
        x,3.35,0,1,1,1);
      spire.castShadow=false;
      s.glow('#dcf9ff',x,4.22,0,.10);
    }
    if (ICY.has(area.id)) {
      for (let i=0;i<6;i++) {
        const x=(i-2.5)*.72;
        const shard=s.mesh(new THREE.OctahedronGeometry(.23,0),ice,
          x,3.45+(i%3)*.25,-edgeZ*.48,1,1+(i%3)*.7,1);
        shard.castShadow=false;
      }
    }
  }
}
