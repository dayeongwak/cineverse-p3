import * as THREE from 'three';

// The Sorting Hat is an original procedural mesh and an animated piece of the
// Great Hall set. Dialogue is displayed locally instead of using movie audio.
const FABRIC = new THREE.MeshStandardMaterial({color:'#553824',roughness:.94,side:THREE.DoubleSide});
const DARK = new THREE.MeshStandardMaterial({color:'#271b1b',roughness:.97,side:THREE.DoubleSide});
const SEAM = new THREE.MeshStandardMaterial({color:'#8a623c',roughness:.96,side:THREE.DoubleSide});
const EYE = new THREE.MeshStandardMaterial({color:'#211a17',roughness:.98});

function seam(parent, points, radius=.015, material=SEAM) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const shape = new THREE.Mesh(new THREE.TubeGeometry(curve,16,radius,6,false),material);
  shape.castShadow = false;
  parent.add(shape);
  return shape;
}

function speechBubble() {
  if (typeof document === 'undefined') return null;
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=176;
  const brush=canvas.getContext('2d');
  if (!brush) return null;
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=THREE.LinearFilter;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
    map:texture,transparent:true,depthWrite:false,depthTest:true
  }));
  sprite.name='Sorting Hat speaking subtitle';
  sprite.position.set(0,2.10,.09);
  sprite.scale.set(4.35,1.0,1);
  function say(message) {
    brush.clearRect(0,0,canvas.width,canvas.height);
    brush.fillStyle='rgba(29,22,21,0.88)';
    brush.beginPath();
    brush.roundRect(16,22,736,132,35);
    brush.fill();
    brush.lineWidth=5;
    brush.strokeStyle='#c3a478';
    brush.stroke();
    brush.fillStyle='#f8e9c9';
    brush.font='bold 36px "Malgun Gothic",sans-serif';
    brush.textAlign='center';
    brush.textBaseline='middle';
    brush.fillText(message,384,91,710);
    texture.needsUpdate=true;
  }
  return {sprite,say,texture};
}

export function addTalkingSortingHat(ctx) {
  const {s}=ctx;
  const figure=new THREE.Group();
  figure.name='Animated speaking Sorting Hat / Great Hall';
  // Position on the head table, away from the player entrance and aisle.
  figure.position.set(0,1.22,-10.18);
  s.group.add(figure);

  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.53,.57,.085,36),FABRIC);
  brim.scale.z=.88;
  brim.position.y=.10;
  figure.add(brim);

  const silhouette=new THREE.LatheGeometry([
    new THREE.Vector2(0,.16),new THREE.Vector2(.32,.19),
    new THREE.Vector2(.40,.28),new THREE.Vector2(.34,.38),
    new THREE.Vector2(.37,.58),new THREE.Vector2(.30,.77),
    new THREE.Vector2(.23,.94),new THREE.Vector2(.16,1.10),
    new THREE.Vector2(.035,1.18)
  ],32);
  const crown=new THREE.Mesh(silhouette,FABRIC);
  crown.name='Sorting Hat asymmetric folded fabric';
  crown.castShadow=true;
  figure.add(crown);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.14,.30,18),FABRIC);
  tip.position.set(-.10,1.19,0);
  tip.rotation.z=.60;
  figure.add(tip);

  // A deep mouth with two fabric lips and furrowed eyebrows is readable even
  // at the scale of the hall. Both mouth and brows change while it speaks.
  const mouth=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),DARK);
  mouth.name='Sorting Hat animated mouth opening';
  mouth.position.set(0,.385,.321);
  mouth.scale.set(.20,.065,.03);
  figure.add(mouth);
  seam(figure,[[-.24,.43,.31],[0,.46,.35],[.24,.43,.31]],.018);
  seam(figure,[[-.23,.32,.31],[0,.32,.34],[.23,.32,.31]],.015);
  const eyeMeshes=[];
  const browMeshes=[];
  for (const side of [-1,1]) {
    const eye=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),EYE);
    eye.position.set(side*.155,.695,.312);
    eye.scale.set(.064,.028,.025);
    figure.add(eye);
    eyeMeshes.push(eye);
    const brow=seam(figure,[[side*.07,.76,.306],[side*.155,.80,.32],[side*.26,.74,.285]],.023);
    browMeshes.push(brow);
    seam(figure,[[side*.23,.56,.295],[side*.33,.48,.23]],.014);
  }
  for (const side of [-1,1]) {
    seam(figure,[[side*.31,.26,.22],[side*.42,.21,.11],[side*.38,.15,0]],.013);
  }
  seam(figure,[[-.22,.98,.13],[-.04,1.06,.15],[.12,.98,.14]],.016);

  const words=[
    '음, 너에게는 용기가 보이는군!',
    '지혜와 호기심도 아주 뛰어나!',
    '어떤 기숙사가 어울릴까?',
    '마음이 향하는 곳을 잘 생각해 보렴!'
  ];
  const bubble=speechBubble();
  if (bubble) figure.add(bubble.sprite);
  let last=-1;
  s.effects.push(time => {
    const tick=Number.isFinite(time)?time:0;
    const idx=Math.floor(tick/6)%words.length;
    if (idx!==last) {last=idx;bubble?.say(words[idx]);}
    const phase=tick%6;
    const speaking=phase<4.2;
    mouth.scale.y=speaking ? .075+.070*Math.abs(Math.sin(tick*8.3)) : .035;
    mouth.scale.x=speaking ? .205-.025*Math.cos(tick*5.5) : .17;
    // Separate expression poses: curious, delighted, thoughtful, encouraging.
    const expression=[.04,.14,-.13,.08][idx];
    browMeshes.forEach((brow,i) => {
      brow.rotation.z=(i ? -1 : 1)*(expression+.035*Math.sin(tick*2.1));
      brow.position.y=expression*.17;
    });
    const blink=tick%4.7<.11 ? .22 : 1;
    eyeMeshes.forEach(eye => {eye.scale.y=.028*blink;});
    figure.rotation.z=.04*Math.sin(tick*.78)+ (speaking ? .024*Math.sin(tick*2.4):0);
    if (bubble) bubble.sprite.material.opacity=speaking?1:.58;
  });
  return figure;
}
