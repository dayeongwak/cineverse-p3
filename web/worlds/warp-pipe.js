import * as THREE from 'three';

const pipeGeometry=new THREE.LatheGeometry([
  [1.18,-.98],[1.23,-.94],[1.23,.49],[1.41,.51],[1.43,.88],[1.38,.94],
  [1.07,.94],[1.015,.88],[1.015,-.95],
].map(([x,y])=>new THREE.Vector2(x,y)),40);
const coverGeometry=new THREE.CircleGeometry(1.014,36);

export function placePipe(s,gate){
  const root=new THREE.Group();
  root.name='Warp pipe to '+gate.target;
  root.position.set(gate.x-gate.dx*.71,1.42,gate.z-gate.dz*.71);
  root.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),
    new THREE.Vector3(-gate.dx,0,-gate.dz));
  s.group.add(root);
  const body=s.mesh(pipeGeometry,new THREE.MeshStandardMaterial({
    color:'#36b66b',roughness:.3,metalness:.16,emissive:'#003015',emissiveIntensity:.25,
    side:THREE.DoubleSide,
  }),0,0,0,1,1,1,root);
  body.name='Green warp pipe';
  const hole=s.mesh(coverGeometry,new THREE.MeshBasicMaterial({color:'#102a25'}),0,-.77,0,1,1,1,root);
  hole.rotation.x=-Math.PI/2;
  hole.castShadow=false;
  const rim=s.mesh(new THREE.TorusGeometry(1.07,.043,8,42),s.paint('#a1ff88',true),0,.91,0,1,1,1,root);
  rim.rotation.x=Math.PI/2;
  rim.castShadow=false;
  s.effects.push(t=>{rim.scale.setScalar(1+.011*Math.sin(t*2.6));});
}
