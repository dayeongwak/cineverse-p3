import * as THREE from 'three';

/** Single-instanced, no-shadow ambient glints around the *current* camera focus.
 * Existing authored snowfall/candles stay untouched.
 */
export function ambienceFor(world, area) {
  if (world === 'wizard' && ['great','library','charms'].includes(area))
    return { color: 0xffd8a3, count: 15, height: 2.4 };
  if (world === 'mario' && ['mushroom','peachCastle'].includes(area))
    return { color: 0xffe49e, count: 11, height: 1.8 };
  if (world === 'frozen' && ['iceHall','mountain','icefield'].includes(area))
    return { color: 0xb4eeff, count: 18, height: 2.6 };
  return null;
}
export function createFilmAmbientSparkles(scene) {
  const maximum=18;
  const geometry=new THREE.TetrahedronGeometry(.043,0);
  const material=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,
    opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false});
  const mesh=new THREE.InstancedMesh(geometry,material,maximum);
  mesh.name='CINEVERSE atmospheric glints';
  mesh.frustumCulled=false;
  mesh.castShadow=false;
  mesh.count=0;
  scene.add(mesh);
  const dummy=new THREE.Object3D();
  const tint=new THREE.Color();
  let phase=0, previousKey='';
  function update(dt,context,player,mode='auto') {
    const option=ambienceFor(context?.world,context?.area);
    const key=`${context?.world}:${context?.area}`;
    if(key!==previousKey){phase=0;previousKey=key;}
    mesh.visible=Boolean(option) && !context?.hidden && mode!=='performance';
    if(!mesh.visible){mesh.count=0;return;}
    phase += Math.max(0,Math.min(dt,.07));
    mesh.count=Math.min(maximum,mode==='quality'?option.count:Math.ceil(option.count*.7));
    tint.setHex(option.color);
    for(let i=0;i<mesh.count;i++){
      const seed=i*2.3999632;
      const ring=.8+Math.sqrt((i+1)/maximum)*3;
      const shift=(i%4)*.8;
      dummy.position.set(
        player.x+Math.cos(seed+Math.sin(phase*.23+seed)*.18)*ring,
        player.y+.8+((shift+phase*(.18+.035*(i%3)))%option.height),
        player.z+Math.sin(seed+Math.cos(phase*.25+seed)*.16)*ring
      );
      const scale=.55+.38*(.5+.5*Math.sin(phase*2.1+i));
      dummy.scale.setScalar(scale);
      dummy.rotation.set(phase*.35+i,phase*.22+i,phase*.15);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,tint);
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  return {update,mesh,dispose(){scene.remove(mesh);geometry.dispose();material.dispose();}};
}
