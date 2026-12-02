import * as THREE from 'three';
import {resolveCompanionChoice} from './worlds/npc-companion-activities.js';

export const GALLERY_SLOTS = Object.freeze([
  {world:'wizard',label:'호그와트',color:'#d2b0f2',z:8.30},
  {world:'mario',label:'버섯 왕국',color:'#ffd087',z:11.60},
  {world:'frozen',label:'아렌델',color:'#a6e6fd',z:14.90},
]);

/** Only existing album memories are displayed. Empty frames remain unlit. */
export function memoryGallerySummary(data) {
  return GALLERY_SLOTS.map(({world,label})=>({
    world,label,
    visits:(data?.visits??[]).filter(item=>item.world===world).length,
    moments:(data?.activities??[]).filter(item=>item.world===world).length,
    photos:(data?.photos??[]).filter(item=>item.world===world).length,
  }));
}

/** Three framed, physically located memory displays on a clear right-wall bay beside the poster zone.
 * No new floor collider or light: the cinema aisle and portals stay clear.
 * Only refresh canvas textures when counts change. */
export function createCinemaMemoryGallery(lobby) {
  const root=new THREE.Group();root.name='CINEVERSE Memory Gallery';lobby.add(root);
  let source=()=>null;
  let stamp='';
  const frames=[];
  for(const slot of GALLERY_SLOTS){
    const frame=new THREE.Group();frame.position.set(23.03,3.24,slot.z);
    frame.rotation.y=-Math.PI/2;frame.name=`Memory frame ${slot.world}`;
    const back=new THREE.Mesh(new THREE.BoxGeometry(1.88,2.48,.10),
      new THREE.MeshStandardMaterial({color:'#ae8d60',metalness:.48,roughness:.38}));frame.add(back);
    const inset=new THREE.Mesh(new THREE.BoxGeometry(1.73,2.33,.11),
      new THREE.MeshStandardMaterial({color:'#1b1d28',roughness:.67}));inset.position.z=.032;frame.add(inset);
    const canvas=document.createElement('canvas');canvas.width=320;canvas.height=448;
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const surface=new THREE.Mesh(new THREE.PlaneGeometry(1.64,2.24),
      new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide}));
    surface.position.z=.103;frame.add(surface);
    root.add(frame);frames.push({slot,canvas,texture,frame});
  }
  // Actual 3D collectibles above wall-mounted plinths, not flat posters.
  // The gallery reuses its existing free right-wall bay. No navigation
  // colliders or additional dynamic lights are created.
  const dioramas=[];
  const gold=new THREE.MeshStandardMaterial({color:'#d8bb79',metalness:.66,roughness:.29});
  const stone=new THREE.MeshStandardMaterial({color:'#8e7d71',metalness:.06,roughness:.84});
  const marioPink=new THREE.MeshPhysicalMaterial({color:'#dc94a9',roughness:.59,clearcoat:.23});
  const ice=new THREE.MeshPhysicalMaterial({color:'#b9efff',roughness:.12,transmission:.34,thickness:.55,
    ior:1.31,metalness:0,clearcoat:1,side:THREE.DoubleSide});
  const domeGold=new THREE.MeshStandardMaterial({color:'#ffdc73',metalness:.76,roughness:.23});
  function mesh(group,g,m,x,y,z){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);
    o.castShadow=false;o.receiveShadow=true;group.add(o);return o;}
  for(const slot of GALLERY_SLOTS){
    const diorama=new THREE.Group();diorama.name=`3D crafted film set ${slot.world}`;
    // Slightly protruding from the wall, below its existing flat photo frame.
    diorama.position.set(22.18,1.25,slot.z);
    diorama.rotation.y=-Math.PI/2;
    mesh(diorama,new THREE.CylinderGeometry(.78,.9,.14,24),stone,0,-.20,0);
    mesh(diorama,new THREE.CylinderGeometry(.69,.72,.06,24),gold,0,-.10,0);
    const exhibit=new THREE.Group();exhibit.name=`Crafted ${slot.world} miniature`;
    diorama.add(exhibit);
    if(slot.world==='wizard'){
      const castle=new THREE.MeshStandardMaterial({color:'#797b85',roughness:.94});
      mesh(exhibit,new THREE.BoxGeometry(.95,.50,.43),castle,0,.2,0);
      for(const [x,h] of [[-.41,.87],[0,.98],[.42,.71]]){
        mesh(exhibit,new THREE.CylinderGeometry(.12,.16,h,8),castle,x,h*.5+.13,0);
        mesh(exhibit,new THREE.ConeGeometry(.19,.31,8),domeGold,x,h+.25,0);
      }
      for(const x of [-.29,0,.29])mesh(exhibit,new THREE.BoxGeometry(.075,.12,.03),domeGold,x,.38,-.23);
    }else if(slot.world==='mario'){
      mesh(exhibit,new THREE.BoxGeometry(.96,.55,.51),marioPink,0,.2,0);
      for(const x of [-.4,.4]){
        mesh(exhibit,new THREE.CylinderGeometry(.16,.18,.83,12),marioPink,x,.42,0);
        mesh(exhibit,new THREE.ConeGeometry(.24,.36,12),domeGold,x,1.01,0);
      }
      mesh(exhibit,new THREE.CylinderGeometry(.21,.21,.04,24),domeGold,0,.76,0);
      mesh(exhibit,new THREE.BoxGeometry(.20,.36,.04),stone,0,.15,-.27);
    }else{
      for(const [x,h] of [[-.45,.75],[-.12,1.05],[.22,.87],[.47,.68]]){
        const t=mesh(exhibit,new THREE.OctahedronGeometry(.21,0),ice,x,h*.58,0);
        t.scale.set(.8,h*2.2,1.04);
      }
      mesh(exhibit,new THREE.SphereGeometry(.23,12,8),domeGold,.02,.52,0);
    }
    const titleCanvas=document.createElement('canvas');titleCanvas.width=256;titleCanvas.height=64;
    const ctx=titleCanvas.getContext('2d');ctx.fillStyle='#15202d';ctx.fillRect(0,0,256,64);
    ctx.fillStyle='#f6dfa9';ctx.font='bold 23px sans-serif';ctx.textAlign='center';
    ctx.fillText(slot.label,128,41);
    const titleMap=new THREE.CanvasTexture(titleCanvas);titleMap.colorSpace=THREE.SRGBColorSpace;
    const label=mesh(diorama,new THREE.PlaneGeometry(.81,.20),
      new THREE.MeshBasicMaterial({map:titleMap,toneMapped:false,side:THREE.DoubleSide}),0,-.43,-.03);
    // Buildable showcase upgrades. All details are real local 3D meshes;
    // no collision geometry is added to the cinema walkway.
    const levels=[new THREE.Group(),new THREE.Group(),new THREE.Group()];
    levels.forEach((g,i)=>{g.name=`${slot.world} display upgrade level ${i+1}`;exhibit.add(g);g.visible=false;});
    const glow=new THREE.MeshBasicMaterial({color:slot.color});
    const gemstone=new THREE.MeshPhysicalMaterial({color:slot.color,metalness:.12,roughness:.16,
      clearcoat:.84,transmission:slot.world==='frozen'?.25:0,thickness:.33});
    if(slot.world==='wizard'){
      for(let i=0;i<5;i++){
        const x=(i-2)*.19;
        mesh(levels[0],new THREE.CylinderGeometry(.025,.027,.23,8),stone,x,.62,.33);
        mesh(levels[0],new THREE.ConeGeometry(.055,.12,8),glow,x,.81,.33);
      }
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7;
        mesh(levels[1],new THREE.OctahedronGeometry(.055,0),glow,Math.sin(a)*.55,1.15+Math.cos(a)*.12,Math.cos(a)*.30);
      }
      for(let i=0;i<4;i++){
        const stair=mesh(levels[2],new THREE.BoxGeometry(.23,.045,.19),stone,.65+i*.12,.23+i*.12,-.23+i*.14);
        stair.rotation.y=.17*i;
      }
    }else if(slot.world==='mario'){
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5;
        const coin=mesh(levels[0],new THREE.TorusGeometry(.075,.022,7,16),gold,Math.sin(a)*.55,.69+i*.035,Math.cos(a)*.27);
        coin.rotation.y=i*.75;
      }
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.38;
        mesh(levels[1],new THREE.CylinderGeometry(.07,.08,.22,12),stone,x,.20,.39);
        mesh(levels[1],new THREE.SphereGeometry(.16,12,8),marioPink,x,.38,.39);
      }
      mesh(levels[2],new THREE.OctahedronGeometry(.30,0),glow,0,1.45,0);
    }else{
      for(let i=0;i<6;i++){
        const a=i*2*Math.PI/6;
        const shard=mesh(levels[0],new THREE.OctahedronGeometry(.12,0),gemstone,Math.sin(a)*.52,.48,Math.cos(a)*.25);
        shard.scale.y=1.8;
      }
      for(const x of [-.55,.55]){
        const column=mesh(levels[1],new THREE.CylinderGeometry(.11,.18,.82,6),gemstone,x,.52,.18);
        column.rotation.y=x;
      }
      mesh(levels[1],new THREE.BoxGeometry(1.18,.10,.23),gemstone,0,.95,.18);
      for(let i=0;i<8;i++){
        const a=i*Math.PI*2/8;
        mesh(levels[2],new THREE.OctahedronGeometry(.08,0),glow,
          Math.sin(a)*.48,1.21+Math.cos(a)*.25,Math.cos(a)*.24);
      }
    }
    const galleryLight=new THREE.PointLight(slot.color,0,2.5,2);
    galleryLight.position.set(0,.95,.15);diorama.add(galleryLight);
    root.add(diorama);dioramas.push({slot,diorama,exhibit,titleMap,levels,glow,gemstone,galleryLight});
    diorama.visible=false;
  }
  function readShowcase(){
    try{return JSON.parse(globalThis.localStorage?.getItem('movie-worlds-progress-v1')||'{}');}
    catch{return {};}
  }
  function refresh(force=false){
    const data=source();
    const summary=memoryGallerySummary(data);
    const showcase=readShowcase();
    const built=showcase.dioramas??{};
    const progression=showcase.dioramaDecor??{};
    const mood=showcase.dioramaLight??{};
    const time=(globalThis.performance?.now?.()??0)/1000;
    for(const d of dioramas){
      const world=d.slot.world, level=Math.min(3,Math.max(0,progression[world]||0));
      d.diorama.visible=built[world]===true;
      d.levels.forEach((g,i)=>{g.visible=d.diorama.visible && level>i;});
      if(d.diorama.visible){
        d.exhibit.rotation.y=Math.sin(time*.3)*.22;
        for(const [i,g] of d.levels.entries()){
          g.rotation.y=(i===2?time*.25:Math.sin(time*.45+i)*.08);
          g.position.y=i===2?.04*Math.sin(time*1.3):0;
        }
        const tone=mood[world]||'classic';
        d.galleryLight.color.set(tone==='warm'?'#ffd5a0':tone==='frost'?'#a9e5ff':d.slot.color);
        d.galleryLight.intensity=level>0?.28+level*.12:0;
      }else d.galleryLight.intensity=0;
    }
    const next=JSON.stringify({summary,built,progression,mood});
    if(!force && next===stamp)return summary;
    stamp=next;
    for(const {slot,canvas,texture} of frames){
      const item=summary.find(v=>v.world===slot.world);
      const last=(data?.activities??[]).filter(a=>a.world===slot.world).at(-1);
      const caption=last?resolveCompanionChoice(slot.world,last.id)?.memory:'아직 비어 있는 액자';
      const ctx=canvas.getContext('2d');if(!ctx)continue;
      ctx.fillStyle='#171a26';ctx.fillRect(0,0,320,448);
      ctx.strokeStyle=slot.color;ctx.lineWidth=5;ctx.strokeRect(17,17,286,414);
      ctx.fillStyle=slot.color;ctx.textAlign='center';ctx.font='bold 22px sans-serif';
      ctx.fillText('CINEVERSE',160,62);
      ctx.font='bold 34px "Malgun Gothic",sans-serif';ctx.fillText(slot.label,160,125,284);
      ctx.font='bold 68px sans-serif';
      ctx.fillText(item.moments ? '✦' : '◇',160,240);
      ctx.font='21px "Malgun Gothic",sans-serif';ctx.fillStyle='#f7eee4';
      ctx.fillText(`추억 ${item.moments} / 4`,160,309);
      ctx.font='19px "Malgun Gothic",sans-serif';
      ctx.fillText(`방문 ${item.visits} · 사진 ${item.photos}`,160,352);
      ctx.fillStyle='#aeafbc';ctx.font='15px "Malgun Gothic",sans-serif';
      ctx.fillText(caption??'MEMORY ARCHIVE',160,393,280);
      texture.needsUpdate=true;
    }
    return summary;
  }
  refresh(true);
  return {
    setSource(fn){source=typeof fn==='function'?fn:()=>null;refresh(true);},
    refresh,
    nearest(pos){const dist=Math.hypot(pos.x-21.7,pos.z-11.60);
      return dist<=3.25 ? dist : null;},
    summary:()=>memoryGallerySummary(source()),
    data:()=>source(),
    dispose(){root.removeFromParent();for(const {frame,texture} of frames){
      frame.traverse(object=>{if(object.isMesh){object.geometry.dispose();object.material.dispose();}});
      texture.dispose();
    }
      for(const d of dioramas){d.diorama.removeFromParent();d.diorama.traverse(o=>{
        if(o.isMesh)o.geometry.dispose();});
        d.glow.dispose();d.gemstone.dispose();d.titleMap.dispose();}
      for(const m of [gold,stone,marioPink,ice,domeGold])m.dispose();
    },
  };
}
