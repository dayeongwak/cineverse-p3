import * as THREE from 'three';
import { makeModel } from './worlds/people.js';
import { createStage } from './worlds/stage.js';
import { defaultLook } from './worlds/avatar-style.js';
import { disposeAvatar } from './worlds/player-avatar.js';
import { GLASSES_SEQUENCE } from './cinema-glasses-flow.js';

// A real 3D player model, posed on the auditorium seat. Its appearance is
// derived from the SAME saved lobby character configuration as gameplay.
const SEAT = Object.freeze({ x: -1.75, y: .60, z: 1.86 });

function make3DGlasses() {
  const glasses = new THREE.Group();
  glasses.name = 'Cinema anaglyph 3D glasses';
  const frame = new THREE.MeshStandardMaterial({color:'#171923',roughness:.30,metalness:.15});
  const red = new THREE.MeshPhysicalMaterial({color:'#d8344c',transparent:true,opacity:.60,roughness:.11,
    metalness:0,depthWrite:false,side:THREE.DoubleSide,clearcoat:.45});
  const cyan = new THREE.MeshPhysicalMaterial({color:'#40c6eb',transparent:true,opacity:.56,roughness:.10,
    metalness:0,depthWrite:false,side:THREE.DoubleSide,clearcoat:.45});
  for (const side of [-1,1]) {
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.094,32), side===-1?red:cyan);
    lens.name = side===-1 ? 'Red left 3D lens' : 'Cyan right 3D lens';
    lens.position.set(side*.112,0,.008);lens.scale.y=.77;glasses.add(lens);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.094,.011,9,32),frame);
    rim.name='Black cinema glasses frame';rim.position.set(side*.112,0,.017);rim.scale.y=.77;
    glasses.add(rim);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.13,.018,.018),frame);
    arm.position.set(side*.253,.015,-.018);arm.rotation.y=side*.26;glasses.add(arm);
  }
  const bridge=new THREE.Mesh(new THREE.BoxGeometry(.055,.021,.024),frame);
  bridge.position.set(0,.016,.016);glasses.add(bridge);
  glasses.userData.ownedMaterials=[frame,red,cyan];
  return glasses;
}

export function createCinemaSeatedAvatar(scene, appearance = {}) {
  const style={...defaultLook('lobby'), ...appearance, appearanceMode:'costume', character:null};
  const stage=createStage(new THREE.Group(), []);
  const model=makeModel(stage,'player-lobby','human',
    [style.outfitColor,style.skin,style.hairColor],1.77,
    {style,playerAvatar:true,cuteAvatar:true,scarf:style.accessory==='scarf'?'#e1cbbb':null});
  const root=model.root;
  root.name='Seated player watching the 2D film';
  root.position.set(SEAT.x,SEAT.y,SEAT.z);
  // All authored faces point towards +Z; the cinema screen is at -Z.
  root.rotation.y=Math.PI;
  scene.add(root);

  const head=root.getObjectByName('Unified smooth face')?.parent;
  const wornGlasses=make3DGlasses();
  const handGlasses=make3DGlasses();
  if(head) head.add(wornGlasses);
  if(model.handSocket) model.handSocket.add(handGlasses);
  handGlasses.scale.setScalar(.83);
  handGlasses.position.set(.08,.04,.12);
  handGlasses.rotation.set(.18,-.34,.08);
  wornGlasses.visible=false;

  function update(dt, t, glassesProgress=0) {
    const p=THREE.MathUtils.clamp(glassesProgress,0,1);
    const walk=THREE.MathUtils.smoothstep(t,0,GLASSES_SEQUENCE.seatingSeconds*.67);
    const sitting=THREE.MathUtils.smoothstep(t,GLASSES_SEQUENCE.seatingSeconds*.67,GLASSES_SEQUENCE.seatingSeconds);
    // Walk from the central aisle to the reserved chair, then bend the knees
    // and lower onto the cushion before the flat 2D projection begins.
    root.position.set(THREE.MathUtils.lerp(-.82,SEAT.x,walk),
      THREE.MathUtils.lerp(0,SEAT.y,sitting),
      THREE.MathUtils.lerp(3.02,SEAT.z,walk));
    const wearing=p>.001&&p<.999;
    const action=sitting<.05?'walk':wearing?'screening-glasses':'screening-seat';
    model.pose(Math.max(.001,dt), action,t,t*1.1,false,'calm');
    handGlasses.visible=p<.55;
    wornGlasses.visible=p>.15&&!!head;
    if(head) {
      const k=THREE.MathUtils.smoothstep(p,.14,.95);
      wornGlasses.position.set(0,.13+.23*(1-k),.315+.10*(1-k));
      wornGlasses.rotation.set(-.22*(1-k),0,.19*(1-k));
      wornGlasses.scale.setScalar(.96);
    }
  }
  function dispose(){
    wornGlasses.removeFromParent();handGlasses.removeFromParent();
    for(const g of [wornGlasses,handGlasses]) {
      g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      for(const m of g.userData.ownedMaterials)m.dispose();
    }
    disposeAvatar(model);
  }
  update(.016,0,0);
  return {root,model,update,dispose,seat:SEAT,
    get glassesVisible(){return wornGlasses.visible;},
    get holdingGlasses(){return handGlasses.visible;}};
}
