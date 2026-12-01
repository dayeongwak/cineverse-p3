import * as THREE from 'three';
import { hogwartsHouseColors } from './hogwarts-house-colors.js';

// Separate house-specific geometry from saved appearance data. Only the wizard
// player's wardrobe receives these meshes; NPCs and other worlds are untouched.
const tube = new THREE.TorusGeometry(1, .058, 9, 28);
const shieldPlane = new THREE.PlaneGeometry(.205, .238);
const cache = new Map();

function makeFabric(color, map = null) {
  return new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : color,
    ...(map ? {map} : {}),
    roughness: .93, metalness: 0, side: THREE.DoubleSide,
  });
}

function add(parent, geometry, material, name, position, scale = [1,1,1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function curve(parent, coords, color, width, name) {
  const geometry = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(coords.map(p => new THREE.Vector3(...p))),
    coords.length * 7, width, 7, false,
  );
  const mesh = add(parent, geometry, makeFabric(color), name, [0,0,0]);
  mesh.userData.avatarOwnedGeometry = true;
  return mesh;
}

function paintAnimal(ctx, animal, ink) {
  ctx.save();
  ctx.translate(128, 141);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const poly = points => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath();ctx.fill();
  };
  if (animal === 'lion') {
    // Distinct gold mane, nose and upright ears of the Gryffindor lion.
    for (let i=0; i<11; i++) {
      const a=i*2*Math.PI/11;
      poly([[Math.cos(a)*49, Math.sin(a)*47],
        [Math.cos(a+.27)*69,Math.sin(a+.27)*70],
        [Math.cos(a+.53)*48,Math.sin(a+.53)*47]]);
    }
    ctx.beginPath();ctx.ellipse(0,4,43,42,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#45272D';
    ctx.beginPath();ctx.ellipse(-15,-3,5,8,0,0,Math.PI*2);ctx.ellipse(15,-3,5,8,0,0,Math.PI*2);ctx.fill();
    poly([[-9,19],[9,19],[0,31]]);
  } else if (animal === 'serpent') {
    ctx.beginPath();
    ctx.moveTo(-38,55);
    ctx.bezierCurveTo(60,72, -67, -8, 23, -11);
    ctx.bezierCurveTo(74,-17, 39,-72, -13,-62);
    ctx.stroke();
    poly([[-13,-65],[14,-91],[51,-80],[35,-60],[8,-50]]);
    ctx.fillStyle='#163E39';ctx.fillRect(18,-73,5,5);
  } else if (animal === 'raven') {
    // The film costume uses a raven silhouette for Ravenclaw's blue/silver crest.
    poly([[-48,27],[-61,-18],[-41,-62],[-16,-73],[4,-60],[25,-51],
      [37,-63],[32,-45],[57,-32],[27,-29],[35,20],[17,50],[-1,57],[-32,49]]);
    poly([[-22,44],[-37,81],[0,57],[25,82],[18,44]]);
    ctx.fillStyle='#21385C';ctx.fillRect(-28,-43,6,6);
  } else if (animal === 'badger') {
    ctx.beginPath();ctx.ellipse(0,0,48,66,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#26252B';
    poly([[-44,-44],[-18,-55],[-4,37],[-30,28]]);
    poly([[44,-44],[18,-55],[4,37],[30,28]]);
    ctx.beginPath();ctx.ellipse(0,47,12,9,0,0,Math.PI*2);ctx.fill();
    ctx.fillRect(-26,-13,10,7);ctx.fillRect(16,-13,10,7);
  }
  ctx.restore();
}

function crestTexture(palette) {
  const key=palette.id;
  if (cache.has(key)) return cache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=320;
  const ctx=canvas.getContext('2d');
  const border=new Path2D();
  border.moveTo(27,20);border.lineTo(229,20);border.lineTo(229,192);
  border.quadraticCurveTo(221,247,128,296);
  border.quadraticCurveTo(35,247,27,192);border.closePath();
  ctx.fillStyle=palette.secondary;ctx.fill(border);
  const shield=new Path2D();
  shield.moveTo(40,34);shield.lineTo(216,34);shield.lineTo(216,190);
  shield.quadraticCurveTo(210,240,128,279);shield.quadraticCurveTo(46,240,40,190);shield.closePath();
  ctx.fillStyle=palette.primary;ctx.fill(shield);
  ctx.save();ctx.clip(shield);
  ctx.globalAlpha=.12;ctx.fillStyle='#fff';ctx.fillRect(44,40,84,230);
  ctx.restore();
  paintAnimal(ctx,palette.animal,palette.ink);
  ctx.font='bold 25px Georgia,serif';ctx.textAlign='center';
  ctx.fillStyle=palette.secondary;
  ctx.fillText(palette.id.slice(0,1).toUpperCase(),128,251);
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  cache.set(key,tex);
  return tex;
}

function scarfTexture(palette) {
  const key=`scarf:${palette.id}`;
  if (cache.has(key)) return cache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=palette.primary;ctx.fillRect(0,0,128,512);
  for(let y=16;y<512;y+=88) {
    ctx.fillStyle=palette.secondary;ctx.fillRect(0,y,128,25);
    ctx.globalAlpha=.28;ctx.fillStyle='#ffffff';ctx.fillRect(0,y+29,128,3);ctx.globalAlpha=1;
  }
  for(let x=3;x<128;x+=9) {
    ctx.fillStyle='rgba(255,255,255,.045)';ctx.fillRect(x,0,1,512);
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  cache.set(key,tex);
  return tex;
}

/** Add knitted scarf, house-trimmed school jumper, tie, cloak lining and heraldic badge. */
export function addHogwartsHouseUniform(torso, houseId) {
  const house=hogwartsHouseColors(houseId);
  if (!house) return null;
  const dark=makeFabric('#272832');
  const edging=makeFabric(house.secondary);
  const main=makeFabric(house.primary);
  const white=makeFabric('#F1ECE5');

  // Chest jumper respects the tailored torso's curvature, instead of pasting
  // a large opaque square in front of the player's silhouette.
  const shape=new THREE.Shape();
  shape.moveTo(-.203,.52);shape.lineTo(-.010,.345);shape.lineTo(.203,.52);
  shape.lineTo(.211,-.205);shape.quadraticCurveTo(0,-.246,-.211,-.205);shape.closePath();
  const panel=add(torso,new THREE.ShapeGeometry(shape),dark,
    `Hogwarts ${house.name} jumper`,[0,0,.270]);
  panel.userData.avatarOwnedGeometry=true;
  const collar=add(torso,new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(-.105,.555),new THREE.Vector2(0,.382),
    new THREE.Vector2(.105,.555),new THREE.Vector2(.06,.568),
    new THREE.Vector2(0,.461),new THREE.Vector2(-.06,.568)
  ])),white,'White shirt V collar',[0,0,.279]);
  collar.userData.avatarOwnedGeometry=true;
  for (const s of [-1,1]) {
    curve(torso,[[s*.185,.50,.281],[s*.098,.413,.283],[0,.325,.283]],house.primary,.020,
      `${house.name} jumper V-neck`);
    curve(torso,[[s*.19,.515,.288],[s*.103,.422,.289],[0,.332,.289]],house.secondary,.006,
      `${house.name} fine collar stripe`);
  }
  const tie=add(torso,new THREE.ConeGeometry(.033,.26,4),main,
    `${house.name} necktie`,[0,.434,.303],[1,1,.47]);
  tie.rotation.z=Math.PI;
  curve(torso,[[0,.53,.305],[0,.45,.306],[0,.36,.304]],house.secondary,.006,
    'House tie diagonal stitch');
  // Chest crest with shaped shield + distinct animal emblem.
  const badge=add(torso,shieldPlane,
    new THREE.MeshStandardMaterial({map:crestTexture(house),transparent:true,
      roughness:.68,metalness:0,depthWrite:false,side:THREE.DoubleSide}),
    `${house.name} animal coat of arms`,[.147,.221,.309]);
  badge.renderOrder=2;
  // Layered striped school scarf: banding is a true fabric map, not a single
  // solid-colour block. Both tails sit in front of the cape and jumper.
  const collarRing=add(torso,tube,main,`${house.name} scarf collar`,[0,.658,-.005],
    [.178,.16,.220]);
  collarRing.rotation.x=Math.PI/2;
  for (const y of [.648,.666]) {
    const stripe=add(torso,tube,edging,'Scarf edge knit',[0,y,-.006],[.183,.013,.223]);
    stripe.rotation.x=Math.PI/2;
  }
  const scarfMat=makeFabric(house.primary,scarfTexture(house));
  for(const [x,y,len,rot] of [[-.123,.403,.44,-.10],[-.035,.467,.31,.07]]) {
    const tail=add(torso,new THREE.BoxGeometry(.092,len,.031),scarfMat,
      `${house.name} striped scarf tail`,[x,y,.325]);
    tail.rotation.z=rot;
    tail.userData.avatarOwnedGeometry=true;
  }
  // Colored robe lining is visible at the side, independent of the chosen
  // appearance preset; it does not change character geometry/collisions.
  for(const sign of [-1,1]) {
    curve(torso,[[sign*.263,.34,-.229],[sign*.318,.05,-.24],
      [sign*.34,-.29,-.225]],house.primary,.026,`${house.name} robe lining`);
    curve(torso,[[sign*.268,.33,-.231],[sign*.324,.06,-.241],
      [sign*.347,-.28,-.231]],house.secondary,.006,`${house.name} robe lining stripe`);
  }
  return house;
}
