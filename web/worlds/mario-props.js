import * as THREE from 'three';

const canopy=new THREE.SphereGeometry(1,28,16,0,Math.PI*2,0,Math.PI*.58);
const topSpot=new THREE.SphereGeometry(1.008,17,9,0,Math.PI*2,0,.325);
const sideSpot=new THREE.SphereGeometry(1.008,15,8,0,Math.PI*2,0,.255);
const yAxis=new THREE.Vector3(0,1,0);
const rafters=new THREE.CylinderGeometry(.71,1,1,24);
const marks=new Map();
const shadowPlane=new THREE.PlaneGeometry(1,1);
const shadowSize=32;
const shadowPixels=new Uint8Array(shadowSize*shadowSize*4);
for(let y=0;y<shadowSize;y++)for(let x=0;x<shadowSize;x++){
  const radius=Math.hypot(2*x/(shadowSize-1)-1,2*y/(shadowSize-1)-1);
  const index=(y*shadowSize+x)*4;
  shadowPixels.set([55,35,38,Math.round(118*Math.max(0,1-radius)**1.7)],index);
}
const shadowMap=new THREE.DataTexture(shadowPixels,shadowSize,shadowSize);
shadowMap.magFilter=shadowMap.minFilter=THREE.LinearFilter;
shadowMap.colorSpace=THREE.SRGBColorSpace;
shadowMap.needsUpdate=true;
const shadowInk=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});

export function contactShade(parent,x,y,z,width,depth){
  const shadow=new THREE.Mesh(shadowPlane,shadowInk);
  shadow.position.set(x,y,z);
  shadow.scale.set(width,depth,1);
  shadow.rotation.x=-Math.PI/2;
  shadow.renderOrder=1;
  parent.add(shadow);
  return shadow;
}

export function mushroomCrown(s,parent,x,y,z,radius,height,color,spots){
  const root=new THREE.Group();
  root.position.set(x,y,z);
  root.scale.set(radius,height,radius);
  parent.add(root);
  s.mesh(canopy,s.paint(color),0,0,0,1,1,1,root);
  s.ball(color,0,-.205,0,.961,.102,.961,root).castShadow=false;
  s.mesh(topSpot,s.paint(spots),0,0,0,1,1,1,root).castShadow=false;
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5+.26;
    const direction=new THREE.Vector3(Math.cos(a)*.91,.28,Math.sin(a)*.91).normalize();
    const patch=s.mesh(sideSpot,s.paint(spots),0,0,0,1,1,1,root);
    patch.quaternion.setFromUnitVectors(yAxis,direction);
    patch.castShadow=false;
  }
  return root;
}

export function ribbonStar(s,x,y,z,radius,color,parent=s.group){
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI*.2;
    const r=i%2?.51:1;
    shape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);
  }
  shape.closePath();
  return s.mesh(new THREE.ShapeGeometry(shape),s.paint(color,true),x,y,z,radius,radius,1,parent);
}

export function emblem(s,parent,char,color,x,y,z,diameter){
  const key=char+':'+color;
  if(!marks.has(key)){
    const canvas=document.createElement('canvas');
    canvas.width=128;
    canvas.height=128;
    const ink=canvas.getContext('2d');
    ink.beginPath();
    ink.arc(64,64,60,0,Math.PI*2);
    ink.fillStyle='#fff5e0';
    ink.fill();
    ink.font='900 82px system-ui, sans-serif';
    ink.textAlign='center';
    ink.textBaseline='middle';
    ink.fillStyle=color;
    ink.fillText(char,64,67);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    marks.set(key,map);
  }
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(diameter,diameter),
    new THREE.MeshBasicMaterial({map:marks.get(key),transparent:true,depthWrite:false,toneMapped:false}));
  sign.position.set(x,y,z);
  parent.add(sign);
  return sign;
}

export function barrel(s,parent,x,y,z,radius=.43){
  const root=new THREE.Group();
  root.position.set(x,y,z);
  root.scale.setScalar(radius);
  parent.add(root);
  s.ball('#ab6737',0,0,0,.95,1.13,.95,root);
  for(const h of [-.62,.62]){
    s.column('#433051',0,h,0,.79,.19,root);
    s.column('#e4a64e',0,h+.119,0,.77,.048,root);
  }
  s.mesh(rafters,s.paint('#935633'),0,.91,0,.53,.16,.53,root);
  s.mesh(rafters,s.paint('#935633'),0,-.91,0,.53,.16,.53,root);
  return root;
}

export function flag(s,parent,x,y,z,color,length=2.05){
  const pivot=new THREE.Group();
  pivot.position.set(x,y,z);
  parent.add(pivot);
  s.column('#f6cf67',0,-.025,0,.044,1.57,pivot);
  s.glow('#ffe29c',0,.805,0,.094,pivot);
  const pennant=new THREE.Shape().moveTo(0,.66).lineTo(1,.45).lineTo(.84,.21).lineTo(1,.01).lineTo(0,.19);
  const cloth=s.mesh(new THREE.ShapeGeometry(pennant),new THREE.MeshStandardMaterial({
    color,side:THREE.DoubleSide,roughness:.85,
  }),.04,0,0,length,1,1,pivot);
  const crest=ribbonStar(s,length*.29,.385,.009,.15,'#fff2ae',pivot);
  crest.material.side=THREE.DoubleSide;
  s.effects.push(t=>{pivot.rotation.y=.34*Math.sin(t*1.8+x)-.2;});
  return cloth;
}

export function waterfall(s,x,y,z,width,height){
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 coord;
      void main(){
        float line=sin(coord.x*72.+sin(coord.y*7.+time*2.2)*.78);
        float drops=pow(max(0.,sin(coord.y*47.+time*10.+coord.x*39.)),5.);
        vec3 blue=mix(vec3(.03,.5,.7),vec3(.57,.91,.98),.47+.29*line+.21*drops);
        float edge=smoothstep(0.,.12,coord.x)*(1.-smoothstep(.85,1.,coord.x));
        gl_FragColor=vec4(blue,.88*edge);
        #include <colorspace_fragment>
      }`,
  });
  const water=s.mesh(new THREE.PlaneGeometry(width,height),material,x,y,z,1,1,1);
  water.castShadow=water.receiveShadow=false;
  s.effects.push(t=>{material.uniforms.time.value=t;});
}
