import * as THREE from 'three';

/**
 * A tangible GPU 2D→3D transition: the pixels of the ACTUAL 2D movie
 * are sampled into InstancedMesh voxels, detach from the screen in parallax,
 * acquire depth, spiral toward camera, then reveal real PBR film miniatures.
 * A few separated transparent film planes stress the depth change before the
 * geometry becomes a living cinematic scene.
 */
const COLS=26,ROWS=13,COUNT=COLS*ROWS;
const hash=n=>{const s=Math.sin(n*127.1+78.233)*43758.5453;return s-Math.floor(s);};
const smooth=x=>{const k=THREE.MathUtils.clamp(x,0,1);return k*k*(3-2*k);};
const palette={
  wizard:['#474060','#ceb1b1','#cc748b','#f3dba9','#5a5277'],
  mario:['#6dc3e9','#64bb6d','#ffd368','#ef7793','#4783d1'],
  frozen:['#4d93c8','#bdebf7','#ecfaff','#80c9f4','#c8e5ff'],
};
function pixelColors(canvas,film){
  let data=null,w=canvas?.width??0,h=canvas?.height??0;
  try{data=canvas?.getContext?.('2d')?.getImageData?.(0,0,w,h)?.data??null;}catch{} // safe on restricted/mock canvas
  const colors=[];const defaults=palette[film]??palette.wizard;
  for(let i=0;i<COUNT;i++){
    const col=i%COLS,row=Math.floor(i/COLS);
    const x=Math.min(w-1,Math.floor((col+.5)*w/COLS));
    const y=Math.min(h-1,Math.floor((row+.5)*h/ROWS));
    const j=(y*w+x)*4;
    if(data&&j>=0&&j+3<data.length)colors.push(new THREE.Color(`rgb(${data[j]},${data[j+1]},${data[j+2]})`));
    else colors.push(new THREE.Color(defaults[(row*3+col)%defaults.length]));
  }
  return colors;
}

export function createCinemaPixelMorph(scene){
  const root=new THREE.Group();root.name='2D pixel film physically extrudes into 3D cinema';scene.add(root);
  const cubes=new THREE.InstancedMesh(
    new THREE.BoxGeometry(1,1,1),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.46,metalness:.12,emissive:'#25172d',emissiveIntensity:.34,transparent:true,opacity:1,depthWrite:false,side:THREE.DoubleSide}),
    COUNT,
  );
  cubes.name='Sampled 2D film pixels becoming true 3D voxel cubes';
  cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);cubes.frustumCulled=false;
  root.add(cubes);
  const dummy=new THREE.Object3D();
  const layerMeshes=[];
  for(let layer=0;layer<3;layer++){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(16.4,8.1),
      new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
    m.name=`2D film layer ${layer+1} separating into depth`;
    m.position.set(0,5,-18.33);m.visible=false;
    root.add(m);layerMeshes.push(m);
  }
  const rimMat=new THREE.MeshBasicMaterial({color:'#fff5cb',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  const rim=new THREE.Mesh(new THREE.TorusGeometry(5.5,.045,6,80),rimMat);
  rim.name='Final 3D film stage luminous transformation ring';rim.position.set(0,3.7,-14.9);
  rim.scale.set(1.2,.66,1);root.add(rim);
  const flash=new THREE.PointLight('#fff0d5',0,18,1.9);flash.position.set(0,4,-13.5);root.add(flash);
  // Two travelling rings and a low-cost instanced burst make the very
  // moment of dimensional change read as an event, not a fade between layers.
  const shockwaves=[];
  for(let j=0;j<2;j++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(4.75,.04,6,84),
      new THREE.MeshBasicMaterial({color:j?'#a0eaff':'#ffe2ac',transparent:true,
        opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    ring.name='Expanding dimensional switch light wave';
    ring.position.set(0,4.2,-14.55+j*.55);
    root.add(ring);shockwaves.push(ring);
  }
  const burstCount=96;
  const burst=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1),
    new THREE.MeshBasicMaterial({color:'#fff0cb',transparent:true,opacity:0,
      blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),burstCount);
  burst.name='Dimensional change 96 flying stardust shards';
  burst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);burst.frustumCulled=false;root.add(burst);
  let film='wizard',texture=null;
  const colors=pixelColors(null,film);
  function setFilm(id,canvas,filmTexture){
    film=id;texture=filmTexture;
    pixelColors(canvas,id).forEach((color,i)=>{colors[i]=color;cubes.setColorAt(i,color);});
    cubes.instanceColor.needsUpdate=true;
    for(const layer of layerMeshes){layer.material.map=filmTexture;layer.material.needsUpdate=true;}
    burst.material.color.set(film==='mario'?'#ffe2a2':film==='frozen'?'#d8f8ff':'#ffdfb7');
    reset();
  }
  function reset(){
    root.visible=false;
    cubes.visible=false;
    layerMeshes.forEach(m=>{m.visible=false;m.material.opacity=0;});
    flash.intensity=0;rimMat.opacity=0;
    shockwaves.forEach(r=>{r.visible=false;r.material.opacity=0;});
    burst.visible=false;burst.material.opacity=0;
  }
  function update(time,reveal){
    const k=THREE.MathUtils.clamp(reveal,0,1);
    root.visible=k>.004&&k<.985;
    if(!root.visible){flash.intensity=0;return;}
    // Sampled pixels occupy a genuine 16.4×8.1 projection rectangle at z=-18.3.
    // As the glasses kick in they spring out to z=-12, then shrink/dissolve,
    // leaving the high-resolution lit physical film model behind.
    const extrude=smooth((k-.025)/.80);
    const spread=Math.sin(extrude*Math.PI);
    const dissolve=1-smooth((k-.64)/.34);
    cubes.visible=dissolve>.01;
    cubes.material.opacity=Math.max(.01,dissolve*.93);
    const bend=time*1.7;
    for(let i=0;i<COUNT;i++){
      const col=i%COLS,row=Math.floor(i/COLS);
      const u=(col+.5)/COLS-.5,v=.5-(row+.5)/ROWS;
      const h1=hash(i+47),h2=hash(i*3+26),h3=hash(i*19+1);
      const spin=extrude*2.2+h1*3.1;
      const twist=Math.sin(bend+spin+row*.65)*(.2+.9*spread);
      dummy.position.set(u*16.4 + (h1-.5)*3.1*spread + twist,
        5+v*8.1 + (h2-.5)*2.8*spread+Math.sin(bend+i*.12)*.15*spread,
        -18.25+extrude*(3.2+h3*4.8));
      dummy.rotation.set(h1*extrude*2.3,extrude*(h2-.5)*4,extrude*(h3-.5)*3.3);
      const puff=1+.48*Math.sin(k*14+i*.18);
      const shrink=Math.max(.02,1-smooth((k-.55)/.40));
      dummy.scale.set((16.4/COLS)*.95*puff*shrink,(8.1/ROWS)*.95*puff*shrink,
        Math.max(.04,.04+1.25*extrude*h3)*shrink);
      dummy.updateMatrix();cubes.setMatrixAt(i,dummy.matrix);
    }
    cubes.instanceMatrix.needsUpdate=true;
    for(const [i,layer] of layerMeshes.entries()){
      layer.visible=k<.65;
      layer.position.set((i-1)*spread*.49,5+(1-i)*spread*.15,-18.33+(.35+i*.7)*extrude);
      layer.rotation.y=(i-1)*spread*.065;
      layer.material.opacity=(.23-i*.055)*Math.sin(Math.PI*Math.min(1,k/.65));
    }
    rim.visible=k>.32;
    rim.rotation.z=time*.33;
    rim.scale.setScalar(.45+extrude*.60);
    rim.scale.y*=.62;
    rimMat.opacity=.40*Math.sin(Math.PI*k);
    flash.color.set(film==='mario'?'#ffc389':film==='frozen'?'#b4f2ff':'#f1c8ff');
    flash.intensity=7.6*Math.sin(Math.PI*k)**2;
    shockwaves.forEach((ring,i)=>{
      const life=THREE.MathUtils.clamp((k-.22-i*.12)/.47,0,1);
      ring.visible=life>.002&&life<1;
      ring.scale.set((.23+life*1.5),(.23+life*1.5)*.58,1);
      ring.position.z=-16.8+life*4.1;
      ring.material.opacity=.55*Math.sin(life*Math.PI)*(1-k*.32);
    });
    const bloom=smooth((k-.20)/.18)*(1-smooth((k-.72)/.21));
    burst.visible=bloom>.01;
    burst.material.opacity=.74*bloom;
    if(burst.visible){
      for(let i=0;i<burstCount;i++){
        const a=hash(i*2.2)*Math.PI*2,r=1.0+hash(i*11.3)*5.7;
        const drift=extrude*.7+hash(i*6.3)*.6;
        dummy.position.set(Math.cos(a+time*.2)*r*drift,
          4.3+Math.sin(a+time*.24)*r*.65*drift,
          -17+drift*(4.1+hash(i*17.2)*3.7));
        dummy.rotation.set(time*.7+i,time*.45+i,0);
        dummy.scale.setScalar((.035+hash(i*7.3)*.085)*bloom);
        dummy.updateMatrix();burst.setMatrixAt(i,dummy.matrix);
      }
      burst.instanceMatrix.needsUpdate=true;
    }
  }
  function dispose(){
    cubes.geometry.dispose();cubes.material.dispose();rim.geometry.dispose();rim.material.dispose();
    shockwaves.forEach(r=>{r.geometry.dispose();r.material.dispose();});
    burst.geometry.dispose();burst.material.dispose();
    for(const layer of layerMeshes){layer.geometry.dispose();layer.material.dispose();}
    root.removeFromParent();
  }
  setFilm('wizard',null,null);
  return {root,cubes,setFilm,update,reset,dispose,get film(){return film;},get voxelCount(){return COUNT;}};
}
