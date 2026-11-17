import * as THREE from 'three';

/**
 * Stage 8 · expressive film-character face detail, built on existing animated
 * head joints. No extra renderer, timers, external assets, or per-frame geometry
 * allocations. These are original procedural interpretations, not original
 * studio production meshes.
 */

const PROFILES = Object.freeze({
  harry:    {lip:'#8d555c', shadow:'#ae776a', skin:'#e9b89b', lash:false, hair:'#302521', iris:'#58837c', type:'wizard'},
  hermione: {lip:'#a5676f', shadow:'#b77c78', skin:'#eac0a5', lash:true,  hair:'#765039', iris:'#6f7d69', type:'wavy'},
  ron:      {lip:'#a86d67', shadow:'#bb7c70', skin:'#efc6a4', lash:false, hair:'#ad6637', iris:'#6b94a3', type:'wizard'},
  chihiro:  {lip:'#a86c71', shadow:'#c4837b', skin:'#eec2a3', lash:false, hair:'#42312d', iris:'#6a534a', type:'soft'},
  haku:     {lip:'#9d6160', shadow:'#b98375', skin:'#eac4a9', lash:false, hair:'#35383c', iris:'#49515d', type:'straight'},
  joy:      {lip:'#cd9460', shadow:'#e1b66e', skin:'#fff0af', lash:true, hair:'#579ee0', iris:'#79a8d0', type:'pixie'},
  sadness:  {lip:'#527ca0', shadow:'#6e9dbe', skin:'#80aed9', lash:false, hair:'#3475b6', iris:'#6a85a2', type:'bob'},
  mario:    {lip:'#783d39', shadow:'#d99276', skin:'#f2bd9e', lash:false, hair:'#45302a', iris:'#4f88ad', type:'plumber'},
  luigi:    {lip:'#7c4239', shadow:'#d99d79', skin:'#f3c19c', lash:false, hair:'#4d3329', iris:'#568aaf', type:'plumber'},
  peach:    {lip:'#be5771', shadow:'#e49a92', skin:'#f5c5ab', lash:true,  hair:'#f1c95c', iris:'#61a2d5', type:'princess'},
  elsa:     {lip:'#bb7881', shadow:'#db9fa1', skin:'#f4d2bd', lash:true, hair:'#e8d5b8', iris:'#74b1ca', type:'swept'},
  anna:     {lip:'#b16b72', shadow:'#d6958a', skin:'#efc0ac', lash:true, hair:'#ab6b3d', iris:'#6e9aac', type:'braids'},
});

export const STAGE8_FACE_IDS = Object.freeze(Object.keys(PROFILES));

const SHAPES = {
  oval:new THREE.SphereGeometry(1,18,12),
  round:new THREE.TorusGeometry(1,.12,6,24),
};
const materials = new Map();
function matte(color, alpha=1, glossy=false) {
  const key=`${color}/${alpha}/${glossy}`;
  if(!materials.has(key)) materials.set(key,new THREE.MeshPhysicalMaterial({
    color, roughness:glossy?.36:.89, metalness:0,
    clearcoat:glossy?.56:0, transparent:alpha<1, opacity:alpha,
    depthWrite:alpha===1, side:THREE.DoubleSide,
  }));
  return materials.get(key);
}
function ellipsoid(group,color,x,y,z,w,h,d,opacity=1) {
  const mesh=new THREE.Mesh(SHAPES.oval,matte(color,opacity));
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
  mesh.castShadow=false;group.add(mesh);return mesh;
}
function strand(group,color,pts,radius=.008) {
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
  const geo=new THREE.TubeGeometry(curve,20,radius,5,false);
  const mesh=new THREE.Mesh(geo,matte(color));
  mesh.castShadow=false;group.add(mesh);return mesh;
}
function smile(group,color,span,y,z,kind) {
  if(kind==='surprised') {
    const ring=new THREE.Mesh(new THREE.TorusGeometry(span*.36,.008,7,28),matte(color));
    ring.scale.set(1,1.34,1);ring.position.set(0,y-.012,z);
    group.add(ring);return ring;
  }
  const result=kind==='happy'
    ? [[-span,y+.020,z],[0,y-.022,z+.012],[span,y+.020,z]]
    :kind==='sad'
      ? [[-span,y-.015,z],[0,y+.020,z+.009],[span,y-.015,z]]
      :kind==='angry'
        ? [[-span*.80,y-.006,z],[0,y-.015,z+.007],[span*.80,y-.006,z]]
        :[[-span*.88,y,z],[0,y-.006,z+.006],[span*.88,y,z]];
  return strand(group,color,result,.009);
}
function hairDetail(group,p,width,front) {
  // Extra hair is deliberately placed on the head joint, not in world space.
  // It follows all existing head turns and gestures.
  const w=width;
  switch(p.type) {
    case 'wavy':
      for(const side of [-1,1]) for(let i=0;i<4;i++) {
        const r=i*.022;
        strand(group,p.hair,[
          [side*(w*.55+r),.31,-.11],
          [side*(w*.88+r),.20,.01],
          [side*(w*.96+r),.02,.02],
          [side*(w*.86+r),-.16,-.02],
          [side*(w*1.02+r),-.30,-.045]
        ],.016+i*.002);
      } break;
    case 'straight':
      for(let i=0;i<5;i++) {
        const x=-w*.84+i*w*.40;
        strand(group,p.hair,[[x,.35,-.08],[x+.025,.22,.08],[x+.006,.11,.15],[x-.018,-.14,.065]],.020);
      } break;
    case 'swept':
      for(let i=0;i<7;i++) {
        const t=i/6;
        strand(group,p.hair,[[-w*.83+t*.14,.34,-.08],[-w*.35+t*.22,.36,.08],
          [w*.4+t*.12,.29,.18],[w*.88,.12-t*.022,.045]],.014);
      } break;
    case 'braids':
      for(const side of [-1,1]) for(let i=0;i<5;i++){
        const y=.11-i*.115;
        ellipsoid(group,p.hair,side*(w*.78+.016*(i%2)),y,-.15,.059,.066,.064);
      }break;
    case 'pixie':
      for(let i=0;i<7;i++) {
        const a=(i-3)*.35;
        strand(group,p.hair,[[Math.sin(a)*w*.6,.33,-.06],[Math.sin(a)*w*.9,.42,.06],
          [Math.sin(a)*w*1.05,.39+Math.cos(a)*.10,.10]],.017);
      } break;
    case 'princess':
      for(const side of [-1,1])for(let i=0;i<3;i++){
        strand(group,p.hair,[[side*(w*.49+i*.034),.35,.015],
          [side*(w*.94+i*.036),.22,.095],
          [side*(w*.95+i*.028),-.08,.04],
          [side*(w*1.10+i*.019),-.23,-.04]],.019);
      }break;
    case 'bob':
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const x=side*(w*.70+i*.027);
        strand(group,p.hair,[[x,.26,-.075],[x*1.12,.12,.065],
          [x*1.02,-.05,.058]],.022);
      }break;
    case 'soft':
      strand(group,p.hair,[[-w*.74,.27,.07],[-w*.55,.32,.14],[-w*.25,.27,.17]],.018);break;
    case 'plumber':
      for(const side of [-1,1]) strand(group,p.hair,[[side*w*.72,.07,.02],
        [side*w*.95,-.02,.04],[side*w*.92,-.13,.04]],.024);break;
    default:break;
  }
}

/**
 * Attach a face expression system to a character's existing head joint.
 * Parameters are the model's local head measurements, avoiding replacement of
 * the original skeleton or meshes. No-op for characters not in this stage.
 */
export function addHeroFaceSculpt(id,{
  head, width, eyeFront, eyeSpacing, eyesY=.126,
  mouthY=-.082, mouthFront=eyeFront+.077, originalMouth=null,
}={}) {
  const p=PROFILES[id];
  if(!p||!head)return null;
  const root=new THREE.Group();
  root.name='Stage8 face (head)';
  head.add(root);
  const lidColor=p.type==='pixie'?'#a98958':p.shadow;
  const eyeZ=eyeFront+.071;
  const mouthZ=mouthFront+.017;
  const lipSpan=p.type==='princess'?.065:p.type==='plumber'?.062:.063;
  const faceParts=[];

  // Soft cheeks (a color glaze, not oversized sticker circles).
  for(const side of [-1,1]) {
    const blush=ellipsoid(root,p.shadow,side*width*.59, -.027,eyeFront+.010,.065,.031,.014,.36);
    faceParts.push(blush);
    strand(root,lidColor,[[side*(eyeSpacing-.063),eyesY+.054,eyeZ-.012],
      [side*eyeSpacing,eyesY+.073,eyeZ],
      [side*(eyeSpacing+.063),eyesY+.047,eyeZ-.012]],.011);
    strand(root,p.skin,[[side*(eyeSpacing-.056),eyesY-.067,eyeZ-.009],
      [side*eyeSpacing,eyesY-.080,eyeZ-.002],
      [side*(eyeSpacing+.050),eyesY-.061,eyeZ-.013]],.009);
    // Catch-light moves with facial orientation, improving close-up readability.
    const catchlight=ellipsoid(root,'#fffdf6',side*eyeSpacing-.014,
      eyesY+.026,eyeZ+.017,.011,.014,.004,.88);
    faceParts.push(catchlight);
    if(p.lash) {
      for(let i=0;i<2;i++) {
        const x=side*(eyeSpacing+.050+i*.013);
        strand(root,p.hair,[[x,eyesY+.059,eyeZ],[x+side*.021,eyesY+.086+i*.012,eyeZ-.012]],.007);
      }
    }
  }
  // A very light nose bridge / nose tip projection.
  ellipsoid(root,p.skin,0,.035,eyeFront+.031,.026,.041,.019,.94);
  const mouth=new THREE.Group();
  mouth.name='Stage8 expression mouth';
  root.add(mouth);
  const expressions={};
  for(const emotion of ['calm','happy','sad','angry','surprised']) {
    expressions[emotion]=smile(mouth,p.lip,lipSpan,mouthY,mouthZ,emotion);
    expressions[emotion].visible=emotion==='calm';
  }
  const jaw=ellipsoid(root,p.shadow,0,mouthY-.052,eyeFront+.014,.061,.015,.014,.28);
  jaw.name='Stage8 soft lower lip';

  if(id==='anna')for(const side of [-1,1])for(let i=0;i<4;i++) {
    ellipsoid(root,'#af7565',side*(.115+i*.018),.016+(i%2)*.018,
      eyeFront+.012-i*.005,.007,.005,.005,.67);
  }
  if(id==='harry'){
    // Thin three-dimensional lightning scar on the visible forehead.
    strand(root,'#ba7e6c',[[.075,.31,eyeFront-.006],[.052,.275,eyeFront+.027],
      [.078,.256,eyeFront+.036],[.053,.228,eyeFront+.042]],.007);
  }
  if(id==='elsa'){
    // Light eyebrow catches above the sculpted eye line.
    for(const side of [-1,1]) strand(root,'#e7dfd2',[[side*(eyeSpacing-.045),eyesY+.122,eyeFront+.035],
      [side*eyeSpacing,eyesY+.138,eyeFront+.045],[side*(eyeSpacing+.048),eyesY+.125,eyeFront+.038]],.008);
  }
  hairDetail(root,p,width,eyeFront);

  let current='calm';
  function update(action='look',mood='calm',time=0,dt=1/60) {
    if(originalMouth)originalMouth.visible=!root.visible;
    if(!root.visible)return;
    const emotive=action==='talk'||action==='offer'||action==='argue';
    const next=mood==='excited'||mood==='happy' ? 'happy'
      :mood==='sad'?'sad':mood==='angry'?'angry'
      :mood==='nervous'||mood==='surprised'?'surprised'
      :['greet','eat','trade'].includes(action)?'happy': 'calm';
    if(current!==next) {
      expressions[current].visible=false;
      expressions[next].visible=true;
      current=next;
    }
    // Small jaw/mouth movement timed to dialogue and chewing, no new geometry.
    const chatter=emotive? .12+.34*Math.abs(Math.sin(time*10.6))
      :action==='eat'?.17+.24*Math.abs(Math.sin(time*8.2)):0;
    mouth.scale.y=1+chatter;
    mouth.position.y=-chatter*.008;
    jaw.position.y=mouthY-.052-chatter*.006;
  }
  update();
  return {group:root,update,expressions,profile:p};
}
