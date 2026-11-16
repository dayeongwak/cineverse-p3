import * as THREE from 'three';

const UP=new THREE.Vector3(0,1,0);
const PRISM=new THREE.OctahedronGeometry(1,0);
const LATHE=new THREE.LatheGeometry([
  new THREE.Vector2(0,0),new THREE.Vector2(.37,0),new THREE.Vector2(.47,.15),
  new THREE.Vector2(.48,.41),new THREE.Vector2(.37,.62),new THREE.Vector2(.21,.76),
  new THREE.Vector2(.185,.98),new THREE.Vector2(.239,1),new THREE.Vector2(.18,1.06),
],14);
const glowMap=(()=>{
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dist=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1);
    const index=(y*size+x)*4;
    data[index]=data[index+1]=data[index+2]=255;
    data[index+3]=Math.round(255*Math.max(0,1-dist)**3.4);
  }
  const texture=new THREE.DataTexture(data,size,size);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
})();

export function beam(s,a,b,width,color,parent=s.group,depth=width) {
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
  const middle=new THREE.Vector3().lerpVectors(from,to,.5);
  const direction=to.sub(from);
  const piece=s.box(color,middle.x,middle.y,middle.z,width,direction.length(),depth,parent);
  piece.quaternion.setFromUnitVectors(UP,direction.normalize());
  return piece;
}

export function softGlow(s,color,x,y,z,size,opacity=.5,parent=s.group){
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({
    map:glowMap,color,transparent:true,opacity,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false,
  }));
  halo.position.set(x,y,z);
  halo.scale.set(size,size,1);
  parent.add(halo);
  return halo;
}

export function candle(s,x,y,z,height,phase=0,parent=s.group,halo=false){
  s.column('#e5d0ae',x,y+height*.5,z,height*.105,height,parent);
  const wick=s.column('#675b54',x,y+height+.013,z,.008,.034,parent);
  wick.castShadow=false;
  const flame=s.glow('#ffbf73',x,y+height+.085,z,.062,parent);
  const aura=halo?softGlow(s,'#ffb95f',x,y+height+.085,z,.65,.40,parent):null;
  s.effects.push(t=>{
    const f=Math.sin(t*6.1+phase)*.25+Math.sin(t*3.4+phase*2)*.17;
    flame.scale.set(.044*(1+f),.082*(1+f*.70),.044*(1+f));
    flame.position.x=x+Math.sin(t*4+phase)*.012;
    if(aura)aura.material.opacity=.39+f*.13;
  });
}

export function lantern(s,x,y,z,size,{paper='#ed9d62',frame='#673b38',glow='#ff9a51',light=0,parent=s.group}={}){
  const top=s.column(frame,x,y+size*.60,z,size*.30,size*.13,parent);
  top.castShadow=false;
  const shade=s.ball(paper,x,y,z,size*.44,size*.58,size*.44,parent);
  shade.material=s.paint(paper,true);
  shade.castShadow=false;
  for(const h of [-.38,-.19,0,.19,.38]){
    const radius=Math.sqrt(1-(h/.59)**2)*size*.447;
    const rib=s.mesh(new THREE.TorusGeometry(radius,size*.016,5,18),s.paint(frame),
      x,y+h*size,z,1,1,1,parent);
    rib.rotation.x=Math.PI*.5;
    rib.castShadow=false;
  }
  s.column(frame,x,y-size*.60,z,size*.24,size*.075,parent);
  s.column('#ad584e',x,y-size*.73,z,size*.044,size*.24,parent);
  softGlow(s,glow,x,y,z,size*2.88,.49,parent);
  if(light)s.cylinderLight(x,y,z,glow,light,6.8);
}

export function bottle(s,x,y,z,scale,color='#66948a',parent=s.group){
  const glass=new THREE.MeshPhysicalMaterial({
    color,roughness:.19,metalness:.10,clearcoat:.84,transparent:true,opacity:.87,
  });
  const mesh=s.mesh(LATHE,glass,x,y,z,scale,scale,scale,parent);
  mesh.castShadow=false;
  s.column('#a78a67',x,y+1.08*scale,z,scale*.16,scale*.14,parent);
  return mesh;
}

export function crystalFacet(s,x,y,z,w,h,d,color,parent=s.group){
  const material=new THREE.MeshPhysicalMaterial({
    color,metalness:.12,roughness:.13,clearcoat:.91,clearcoatRoughness:.12,
    emissive:color,emissiveIntensity:.20,transparent:true,opacity:.82,
  });
  const gem=s.mesh(PRISM,material,x,y,z,w,h,d,parent);
  gem.castShadow=false;
  return gem;
}
