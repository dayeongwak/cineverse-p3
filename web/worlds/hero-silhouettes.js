import * as THREE from 'three';

/**
 * recognizable 3-D costume silhouettes for the named film cast.
 * These are authored procedural approximations (not licensed film production models).
 * Every piece is attached to the existing head/torso/figure pivots, so the
 * current walk / talk / emotion / mission animations remain in charge.
 * No colliders, light sources, texture downloads or new animation clocks.
 */
const FABRICS = new Map();
const shared = {
  bead: new THREE.SphereGeometry(1, 12, 9),
  cone: new THREE.ConeGeometry(1, 1, 11),
  star: new THREE.OctahedronGeometry(1, 0),
  ring: new THREE.TorusGeometry(1, .075, 7, 28),
};

function fabric(hex, kind = 'cloth') {
  const key = `${kind}/${hex}`;
  if (FABRICS.has(key)) return FABRICS.get(key);
  const settings = {
    cloth: {roughness:.96, metalness:0, sheen:.33, sheenRoughness:.83},
    velvet: {roughness:.86, metalness:0, sheen:.68, sheenRoughness:.68},
    leather: {roughness:.70, metalness:.02, clearcoat:.18},
    hair: {roughness:.72, metalness:0, sheen:.48, sheenRoughness:.46},
    gold: {roughness:.28, metalness:.75, clearcoat:.32},
    gemstone: {roughness:.16, metalness:.06, clearcoat:.98, emissive:new THREE.Color(hex).multiplyScalar(.17)},
    ice: {roughness:.12, metalness:.03, clearcoat:1, transmission:.12, transparent:true, opacity:.86, depthWrite:false},
  };
  const material = new THREE.MeshPhysicalMaterial({
    color: hex,
    side: THREE.DoubleSide,
    ...(settings[kind] ?? settings.cloth),
  });
  FABRICS.set(key, material);
  return material;
}
function put(parent, geo, color, pos, scale=[1,1,1], kind='cloth', name='') {
  const mesh = new THREE.Mesh(geo, fabric(color,kind));
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  mesh.castShadow = kind!=='ice';
  mesh.receiveShadow = kind!=='ice';
  parent.add(mesh);
  return mesh;
}
function bead(parent, color, pos, scale, kind='cloth') {
  return put(parent,shared.bead,color,pos,scale,kind);
}
function tube(parent, points, radius, color, kind='cloth') {
  return put(parent,new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))),
    Math.max(12,points.length*6),radius,6,false
  ),color,[0,0,0],[1,1,1],kind);
}
function gem(parent, color, pos, scale) {
  return put(parent,shared.star,color,pos,scale,'gemstone');
}
/** Sculpted broad cloth panel with a hem, fold ridges and modest depth. */
function drape(parent,{color,x=0,y=.43,z=-.26,width=.44,length=1.0,flare=.14,
  depth=.060,kind='cloth',back=true,slant=0,hem=null}) {
  const cols=12, rows=9;
  const positions=[], uv=[], indices=[];
  for(let v=0;v<=rows;v++) {
    const t=v/rows;
    const w=width+flare*t*t;
    for(let u=0;u<=cols;u++) {
      const p=(u/cols)*2-1;
      const flounce=Math.sin(u/cols*Math.PI*4.0)*depth*(.22+.78*t);
      const edge=Math.abs(p)**1.8;
      const localZ=z + (back ? -.055*(t+.25*edge) : .035*t) + flounce;
      positions.push(x + p*w + slant*t,
        y-length*t + .030*Math.sin(Math.PI*u/cols)*t,
        localZ + .012*Math.cos(5*p+t*4));
      uv.push(u/cols,t);
      if(u<cols&&v<rows) {
        const i=v*(cols+1)+u;
        indices.push(i,i+cols+1,i+1, i+1,i+cols+1,i+cols+2);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const panel=put(parent,geometry,color,[0,0,0],[1,1,1],kind, 'tailored fabric panel');
  if(hem) tube(parent,[
    [x-width-flare+slant,y-length,z-.04],
    [x-.45*(width+flare)+slant,y-length-.015,z-depth*.35],
    [x+slant,y-length-.027,z+depth*.33],
    [x+.45*(width+flare)+slant,y-length-.015,z-depth*.35],
    [x+width+flare+slant,y-length,z-.04]
  ],.014,hem);
  return panel;
}
function skirt(parent,color,top=.27,bottom=.51,length=.65,offset=.20,kind='cloth') {
  const mesh=put(parent,new THREE.LatheGeometry([
    new THREE.Vector2(top,0),new THREE.Vector2(top*.93,-.12),
    new THREE.Vector2(bottom*.88,-length*.65),
    new THREE.Vector2(bottom,-length*.92),
    new THREE.Vector2(bottom*.985,-length)
  ],28),color,[0,offset,0],[1,1,1],kind,'tailored skirt');
  return mesh;
}
function lock(parent, color, points, radius=.055) {
  return tube(parent,points,radius,color,'hair');
}
function capePair(torso,color,trim,{width=.43,length=1.1,back=-.25,front=false}={}) {
  drape(torso,{color, x:-.16,y:.47,z:back,width:width*.58,length,flare:.19,slant:-.06,kind:'velvet',hem:trim});
  drape(torso,{color, x:.16,y:.47,z:back,width:width*.58,length,flare:.19,slant:.06,kind:'velvet',hem:trim});
  if(front) for(const side of [-1,1]) {
    drape(torso,{color,x:side*.20,y:.44,z:.238,width:.137,length:length*.94,
      flare:.045,slant:side*.018,back:false,kind:'velvet',hem:trim});
  }
}
function collars(torso,primary,accent) {
  for(const side of [-1,1]) {
    const piece=bead(torso,primary,[side*.22,.48,.15],[.14,.11,.12],'velvet');
    piece.rotation.z=side*.19;
  }
  tube(torso,[[-.22,.54,.19],[0,.46,.263],[.22,.54,.19]],.021,accent,'gold');
}
function braidedHair(head,color,side=1,back=false) {
  // Three coherent woven hair ribbons, not an obvious chain of separate balls.
  // The entire braid stays attached to the animated head joint.
  const strandColors=color==='#e8dcc0'
    ? ['#eadfc8','#d5c7aa','#f4e8d5']
    : ['#c68150','#a45f3c','#e09a63'];
  const center=t=>[
    side*(.19+.017*Math.sin(t*Math.PI*2)),
    .25-.68*t,
    (back?-.23:.095)+.10*t,
  ];
  for(let strand=0;strand<3;strand++){
    const points=[];
    for(let i=0;i<=22;i++){
      const t=i/22;
      const [x,y,z]=center(t);
      const theta=t*Math.PI*9.0+strand*2*Math.PI/3;
      const taper=.027*(1-.75*t);
      points.push([x+side*Math.cos(theta)*taper,
        y+Math.sin(theta)*taper*.65,
        z+Math.sin(theta)*taper*.72]);
    }
    tube(head,points,.018,strandColors[strand],'hair');
  }
  const tip=center(1);
  bead(head,color,tip,[.027,.040,.031],'hair');
}

function sleeveCuffs(torso,base,trim,wide=.37) {
  for(const side of [-1,1]){
    bead(torso,base,[side*wide,.07,.035],[.105,.18,.18],'velvet');
    tube(torso,[[side*(wide-.07),.06,.14],[side*wide,.02,.17],[side*(wide+.06),.07,.11]],.018,trim);
  }
}
function snowSparkles(parent,color,count=8) {
  for(let i=0;i<count;i++){
    const a=i*2.399963;
    const y=.30-(i%4)*.18;
    gem(parent,color,[Math.sin(a)*.20,y,.295+Math.cos(a)*.017],
      [.021+(i%3)*.004,.034+(i%3)*.007,.014]);
  }
}

export const SIGNATURE_HERO_IDS = Object.freeze([
  'harry','hermione','ron','dumbledore','mcgonagall','snape',
  'chihiro','haku','lin','yubaba','kamaji',
  'joy','sadness','anger','fear','disgust',
  'mario','luigi','peach','toad','bowser',
  'elsa','anna','kristoff','olaf'
]);

/**
 * Model-local parts only. The returned count is useful for sanity testing,
 * not a claim of cinematic production-asset fidelity.
 */
export function addHeroSilhouette(id,{figure:sourceFigure,torso:sourceTorso,head:sourceHead}) {
  if(!SIGNATURE_HERO_IDS.includes(id))return 0;
  // Each overlay is a separately switchable child of the old skeleton.
  // The Character Studio can compare the base costume with added silhouette details.
  const figure=new THREE.Group(), torso=new THREE.Group(), head=new THREE.Group();
  figure.name='Costume overlay (body)'; torso.name='Costume overlay (torso)'; head.name='Costume overlay (head)';
  sourceFigure.add(figure); sourceTorso.add(torso); sourceHead.add(head);
  const parents=[figure,torso,head];
  const count=()=>parents.reduce((n,p)=>n+p.children.length,0);
  const before=count();
  switch(id) {
    case 'harry':
      capePair(torso,'#252734','#a38965',{width:.39,length:.95,front:true});
      collars(torso,'#32313b','#bdad84');
      tube(torso,[[0,.52,.264],[.02,.28,.275],[0,.06,.277]],.037,'#a54a45');
      break;
    case 'hermione':
      capePair(torso,'#242735','#b4a485',{width:.42,length:.98,front:true});
      for(const side of [-1,1]) for(let i=0;i<5;i++){
        lock(head, i%2?'#6a4332':'#866048',[
          [side*(.16+i*.014),.30,-.08],
          [side*(.22+i*.01),.18,.03],
          [side*(.18+i*.023),.06-i*.051,.10],
          [side*(.22+i*.02),-.14-i*.043,.04]
        ],.022);
      }
      collars(torso,'#373442','#bbaa87');
      break;
    case 'ron':
      capePair(torso,'#292a36','#a99a76',{width:.40,length:.93,front:true});
      collars(torso,'#45404d','#bdad86');
      bead(torso,'#9d3a35',[0,.31,.267],[.076,.13,.020],'velvet');
      break;
    case 'dumbledore':
      capePair(torso,'#73648a','#d6ba7b',{width:.54,length:1.30,front:true});
      for(let i=0;i<8;i++)lock(head,'#e3dfd9',[
        [(-.12+i*.034),-.18,.24],
        [(-.11+i*.032),-.38,.27],
        [(-.08+i*.025),-.65,.15]
      ],.018);
      break;
    case 'mcgonagall':
      capePair(torso,'#273e37','#8ca18c',{width:.47,length:1.08,front:true});
      collars(torso,'#405f4b','#bda97b');
      break;
    case 'snape':
      capePair(torso,'#1f2029','#57535f',{width:.45,length:1.12,front:true});
      for(const side of [-1,1]) lock(head,'#242228',[
        [side*.17,.34,-.08],[side*.24,.06,.01],[side*.18,-.25,.13]
      ],.047);
      break;
    case 'chihiro':
      skirt(figure,'#d78476',.23,.36,.55,.54,'cloth');
      sleeveCuffs(torso,'#db8b76','#f0ddc3',.32);
      drape(torso,{color:'#e9c7a3',width:.23,length:.64,y:.34,z:.265,flare:.03,back:false,hem:'#b66a5f'});
      break;
    case 'haku':
      capePair(torso,'#d6ebdf','#6daba5',{width:.34,length:.88,front:true});
      collars(torso,'#f3eee4','#83b6b7');
      lock(head,'#33383d',[[-.22,.31,.09],[0,.36,.20],[.17,.25,.09]],.048);
      break;
    case 'lin':
      drape(torso,{color:'#e0a98f',width:.30,length:.82,z:.232,y:.39,flare:.13,back:false,hem:'#8d5d52'});
      sleeveCuffs(torso,'#d4a080','#fff1d3',.34);
      break;
    case 'yubaba':
      capePair(torso,'#534765','#c9a76d',{width:.59,length:.98,front:true});
      for(let i=0;i<7;i++) {
        const a=i*Math.PI*2/7;
        bead(head,'#b8adb3',[Math.cos(a)*.27,.31+Math.sin(a)*.05,-.16],
          [.18,.18,.13],'hair');
      }
      gem(torso,'#e3a277',[0,.40,.32],[.087,.105,.05]);
      break;
    case 'kamaji':
      drape(torso,{color:'#50545c',width:.35,length:.80,flare:.12,z:-.22,hem:'#aa7967'});
      sleeveCuffs(torso,'#62616b','#9e8473',.39);
      break;
    case 'joy':
      skirt(figure,'#cbdc55',.20,.37,.57,.83);
      for(let i=0;i<8;i++){
        const a=(i/8)*Math.PI*2;
        const piece=put(head,shared.cone,i%2?'#4e9de0':'#75c8f6',
          [Math.sin(a)*.16,.38+Math.cos(a)*.03,Math.cos(a)*.11],
          [.070,.19,.071],'hair');
        piece.rotation.z=-Math.sin(a)*.50;
      }
      snowSparkles(torso,'#f5efa6',10);
      break;
    case 'sadness':
      bead(torso,'#9fc2d6',[0,.48,.06],[.295,.135,.25],'cloth');
      for(let i=0;i<8;i++){
        const x=-.21+i*.06;
        tube(torso,[[x,.44,.275],[x+.01,.17,.287],[x,-.13,.264]],.011,'#bdd9e2');
      }
      for(const side of [-1,1])lock(head,'#476caf',[[side*.17,.32,-.07],[side*.23,.05,.02],[side*.20,-.15,.03]],.056);
      break;
    case 'anger':
      bead(torso,'#f7e4ca',[0,.47,.20],[.32,.13,.24],'cloth');
      bead(torso,'#b63d48',[0,.32,.28],[.061,.15,.047],'velvet');
      // Characteristic flame-like spikes are attached to the head and remain
      // visible even when the idle actor is far away.
      for(let i=0;i<6;i++){
        const a=(i/5)*Math.PI;
        const flame=put(head,shared.cone,i%2?'#f1a13e':'#e77536',
          [-.32+i*.128,.46+Math.sin(a)*.13,.02], [.083,.27+.08*Math.sin(a),.083],'gemstone');
        flame.rotation.z=(i-2.5)*.10;
      }
      break;
    case 'fear':
      drape(torso,{color:'#775a91',width:.27,length:.68,y:.48,z:.235,flare:.075,back:false,hem:'#c19cbd'});
      tube(torso,[[-.12,.53,.26],[0,.40,.34],[.13,.52,.26]],.031,'#b95385');
      break;
    case 'disgust':
      skirt(figure,'#78b26c',.21,.39,.57,.76);
      collars(torso,'#3f884c','#b8ca88');
      for(const side of [-1,1])lock(head,'#3c7244',[[side*.17,.30,-.07],[side*.25,.08,.12],[side*.21,-.12,.11]],.060);
      break;
    case 'mario':
    case 'luigi':
      // A more legible denim dungaree silhouette and work glove cuffs.
      for(const side of [-1,1]) {
        drape(torso,{color:'#2455a5',x:side*.15,y:.20,z:.240,width:.09,
          length:.38,flare:.015,back:false,hem:'#d6b16e'});
        bead(torso,'#f4eddc',[side*.30,-.12,.20],[.11,.078,.10]);
      }
      for(const x of [-.13,.13]) gem(torso,'#edbf55',[x,.105,.307],[.035,.035,.020]);
      break;
    case 'peach':
      // Ruffled hem and cape-like, layered pink satin skirt.
      // Keep the original single-piece gown. A second full skirt created a bulky,
      // intersecting double silhouette and obscured the character's waist.
      // Continuous satin shaping avoids dangling bead-like dress ornaments.
      for(const side of [-1,1])bead(torso,'#f7bbd5',[side*.30,.16,.04],[.16,.15,.16],'velvet');
      // A small gold brooch sits on the bodice, below the neck (not on her mouth).
      gem(torso,'#f2d58c',[0,-.035,.287],[.048,.050,.020]);
      break;
    case 'toad':
      // Vest flaps along the torso; the mushroom cap is defined in mario-people.js.
      for(const side of [-1,1])
        drape(torso,{color:'#315fc5',x:side*.18,y:.22,z:.235,width:.11,length:.45,
          flare:.03,back:false,hem:'#f5cd73'});
      break;
    case 'bowser':
      // Large paired shoulder plates give the turtle king a strong profile.
      for(const side of [-1,1]){
        bead(torso,'#4a7b42',[side*.35,.26,-.04],[.24,.27,.24],'leather');
        for(let i=0;i<3;i++){
          const spike=put(torso,shared.cone,'#fff1c7',
            [side*(.34+i*.07),.48,.02-i*.12], [.078,.20,.078],'cloth');
          spike.rotation.z=-side*.30;
        }
      }
      break;
    case 'elsa':
      skirt(figure,'#a9e4ed',.25,.42,.90,.82,'velvet');
      capePair(torso,'#d5f5fc','#a2e2f4',{width:.43,length:1.18,back:-.27});
      for(const side of [-1,1]){
        drape(torso,{color:'#b7edf6',x:side*.19,y:.42,z:-.26,width:.21,
          length:1.14,flare:.12,slant:side*.065,kind:'ice'});
      }
      braidedHair(head,'#e8dcc0',1,false);
      // The satin cape and woven braid provide the silhouette; no gem confetti.
      break;
    case 'anna':
      skirt(figure,'#3a607b',.26,.47,.80,.72,'velvet');
      capePair(torso,'#914e75','#caa072',{width:.40,length:.96,front:true});
      for(const side of [-1,1])braidedHair(head,'#b46b40',side,false);
      gem(torso,'#dd9aaf',[0,.39,.30],[.050,.072,.024]);
      break;
    case 'kristoff':
      capePair(torso,'#435468','#a69a83',{width:.48,length:.86,front:true});
      collars(torso,'#8a7c71','#bcb6a4');
      for(let i=0;i<4;i++)bead(torso,'#c4b5a2',[(-1.5+i)*.13,.55,.15],[.068,.07,.07]);
      break;
    case 'olaf':
      // Olaf's silhouette is already the body's snowball stack: do not cloak it.
      for(let i=0;i<3;i++){
        const twig=tube(head,[[0,.42,0],[(i-1)*.05,.52,0],[(i-1)*.12,.62,-.03]],
          .018,'#66544c','leather');
        twig.name='Olaf hair twig';
      }
      break;
  }
  const total=count()-before;
  sourceTorso.userData.heroSilhouetteId=id;
  return Math.max(total,0);
}
