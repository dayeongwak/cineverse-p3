import * as THREE from 'three';

/** Real geometry, not a screen-space wipe. Appears only when the 3D film ends. */
export function createCinemaFilmVortex(scene) {
  const root=new THREE.Group();
  root.name='3D cinema film immersion vortex';
  root.position.set(0,3.18,-14.2);
  root.visible=false;scene.add(root);
  const rings=[];
  for(let i=0;i<7;i++){
    const mat=new THREE.MeshBasicMaterial({color:'#b6b3ff',side:THREE.DoubleSide,
      transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    const mesh=new THREE.Mesh(new THREE.TorusGeometry(1.0+i*.29,.032+i*.007,8,80),mat);
    mesh.name='Cinema film vortex circular depth ring';
    mesh.position.z=.12+i*.65;root.add(mesh);rings.push(mesh);
  }
  const spiralMeshes=[];
  for(const side of [-1,1]){
    const positions=[];
    for(let j=0;j<=180;j++){
      const u=j/180;
      const radius=2.8*(1-u)+.16;
      const angle=u*Math.PI*7*side;
      positions.push(Math.cos(angle)*radius,Math.sin(angle)*radius,3.0-u*3.2);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    const mat=new THREE.LineBasicMaterial({color:side>0?'#70e8ff':'#ef8bc2',
      transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    const line=new THREE.Line(g,mat);line.name='Spiraling cinematic light trail';root.add(line);spiralMeshes.push(line);
  }
  // Streaking dimensional dust; InstancedMesh keeps the tunnel detailed
  // without drawing a hundred individual meshes on lower-end machines.
  const dustCount=92;
  const dust=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1),
    new THREE.MeshBasicMaterial({color:'#b3d6ff',transparent:true,opacity:0,
      blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),dustCount);
  dust.name='92 light crystals rushing through film vortex';
  dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage);dust.frustumCulled=false;
  root.add(dust);
  const sparkle=new THREE.Object3D();
  const seeded=n=>{const x=Math.sin(n*117.3)*51783.1;return x-Math.floor(x);};
  // A gentle soft-coloured light in the film tunnel helps convey depth.
  const light=new THREE.PointLight('#b2d6ff',0,7,2);
  light.position.z=1.1;root.add(light);
  function start(color='#b6b3ff'){
    root.visible=true;
    for(const [i,ring] of rings.entries()){
      ring.material.color.set(color);
      ring.material.opacity=0;
      ring.scale.setScalar(1);
      ring.rotation.z=i*.16;
    }
    for(const spiral of spiralMeshes)spiral.material.opacity=0;
    light.color.set(color);
    dust.material.color.set(color);
  }
  function update(time,progress){
    const k=THREE.MathUtils.clamp(progress,0,1);
    root.visible=k>0&&k<.999;
    const strength=Math.sin(Math.PI*Math.min(1,k*1.02))**.4;
    rings.forEach((ring,i)=>{
      ring.rotation.z=time*(i%2?-.82:.68)+i*.2;
      ring.scale.setScalar((.47+i*.1)*(1+.65*k));
      ring.material.opacity=(.15+i*.042)*strength;
    });
    spiralMeshes.forEach((spiral,i)=>{
      spiral.rotation.z=time*(i?-.61:.76);
      spiral.material.opacity=.65*strength;
    });
    light.intensity=3.2*strength;
    dust.visible=k>.008;
    dust.material.opacity=.57*strength;
    if(dust.visible){
      for(let i=0;i<dustCount;i++){
        const angle=seeded(i*4.9)*Math.PI*2+time*(i%2?.87:-.63);
        const progress=(seeded(i*7.2)+k*2.1)%1;
        const radius=.16+2.7*progress;
        sparkle.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,
          .1+3.3*(1-progress));
        sparkle.rotation.set(time*.72+i,time*.52+i,0);
        const sz=(.025+seeded(i*1.4)*.07)*strength;
        sparkle.scale.set(sz,sz*.8,sz*1.8);
        sparkle.updateMatrix();dust.setMatrixAt(i,sparkle.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
    }
  }
  function reset(){root.visible=false;light.intensity=0;}
  function dispose(){
    root.traverse(o=>{if(o.isMesh||o.isLine){o.geometry.dispose();o.material.dispose();}});
    root.removeFromParent();
  }
  return {root,start,update,reset,dispose};
}
