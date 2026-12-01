import * as THREE from 'three';
import {resolveCompanionChoice} from './worlds/npc-companion-activities.js';

export const GALLERY_SLOTS = Object.freeze([
  {world:'wizard',label:'호그와트',color:'#d2b0f2',z:-4.55},
  {world:'mario',label:'버섯 왕국',color:'#ffd087',z:-2.15},
  {world:'frozen',label:'아렌델',color:'#a6e6fd',z:0.25},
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

/** Three framed, physically located memory displays on a free right-wall bay.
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
  function refresh(force=false){
    const data=source();
    const summary=memoryGallerySummary(data);
    const next=JSON.stringify(summary);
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
    nearest(pos){const dist=Math.hypot(pos.x-21.7,pos.z+2.15);
      return dist<=3.25 ? dist : null;},
    summary:()=>memoryGallerySummary(source()),
    data:()=>source(),
    dispose(){root.removeFromParent();for(const {frame,texture} of frames){
      frame.traverse(object=>{if(object.isMesh){object.geometry.dispose();object.material.dispose();}});
      texture.dispose();
    }},
  };
}
