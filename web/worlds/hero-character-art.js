import * as THREE from 'three';

// Hero-character pass: authored film-specific 3D silhouettes and costume details.
// Additive: never replaces the existing skeleton, face controls or walking logic.
// Coordinates below are local to the character's head/torso joints.
const meshes = {
  feather: new THREE.ConeGeometry(1, 1, 8),
  gem: new THREE.OctahedronGeometry(1, 1),
  bead: new THREE.SphereGeometry(1, 12, 10),
};
const coatings = new Map();
function finish(color, kind = 'fabric') {
  const key = `${color}:${kind}`;
  if (coatings.has(key)) return coatings.get(key);
  const materials = {
    fabric: { roughness: .90, sheen: .42, sheenRoughness: .78, metalness: 0 },
    hair: { roughness: .62, sheen: .33, sheenRoughness: .52, metalness: 0 },
    brass: { roughness: .25, metalness: .76, clearcoat: .28 },
    ice: { roughness: .13, metalness: .05, transmission: .20, thickness: .25, clearcoat: 1,
      transparent: true, opacity: .91, depthWrite: false },
    glass: { roughness: .18, metalness: .05, transmission: .13, thickness: .13, clearcoat: .9 },
    enamel: { roughness: .3, metalness: .12, clearcoat: .78 },
  };
  const result = new THREE.MeshPhysicalMaterial({ color, ...(materials[kind] ?? materials.fabric), side: THREE.DoubleSide });
  coatings.set(key, result);
  return result;
}
function add(parent, geometry, color, position, scale = [1, 1, 1], kind = 'fabric', name = '') {
  const item = new THREE.Mesh(geometry, finish(color, kind));
  item.name = name;
  item.position.set(...position);
  item.scale.set(...scale);
  item.castShadow = kind !== 'ice';
  item.receiveShadow = kind !== 'ice';
  parent.add(item);
  return item;
}
function bead(parent, pos, size, color, kind='enamel', label='') {
  return add(parent, meshes.bead, color, pos, size, kind, label);
}
function gem(parent, pos, size, color) {
  return add(parent, meshes.gem, color, pos, size, 'ice');
}
function strand(parent, points, radius, color, kind = 'hair', name = '') {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return add(parent, new THREE.TubeGeometry(curve, Math.max(10, points.length * 5), radius, 6, false),
    color, [0,0,0], [1,1,1], kind, name);
}
function stripe(parent, y, color, length=.32) {
  return strand(parent, [[-.16,y,.264],[0,y-.022,.271],[.16,y,.264]], .011, color, 'fabric');
}
function rosette(parent, pos, color, metal='#c7a564') {
  const group = new THREE.Group();
  group.position.set(...pos);
  parent.add(group);
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*2/5;
    bead(group,[Math.cos(a)*.051,Math.sin(a)*.051,0],[.027,.038,.018],color,'enamel');
  }
  bead(group,[0,0,.014],[.029,.029,.022],metal,'brass');
  return group;
}

export const HERO_ART_IDS = Object.freeze([
  'harry','hermione','ron','dumbledore','mcgonagall','snape',
  'flitwick','pince','hagrid','neville','molly',
  'chihiro','haku','lin','yubaba','kamaji',
  'joy','sadness','anger','fear','disgust',
  'elsa','anna','kristoff','olaf',
  'mario','luigi','peach','toad','bowser'
]);

/** Add high-readability film-costume details to the procedural hero characters.
 * Returns the extra 3D object count to make renderer tests possible.
 */
export function addHeroCharacterArt(id, { figure, torso, head }) {
  if (!HERO_ART_IDS.includes(id)) return 0;
  let count = 0;
  const beforeByJoint = [figure, torso, head].map(joint => joint.children.length);
  const before = beforeByJoint.reduce((a,b) => a+b, 0);
  switch(id) {
    case 'harry': {
      // Fine-rimmed round spectacles and bridge (over existing simple lenses).
      for(const side of [-1,1]) {
        const ring=add(head,new THREE.TorusGeometry(.087,.008,6,32),'#3b3137',
          [side*.103,.125,.303],[1,1,1],'brass','round glasses');
        ring.rotation.y=side*.13;
        strand(head,[[side*.182,.125,.30],[side*.235,.12,.242],[side*.26,.09,.19]],.007,'#46333c','brass').name='Harry glasses temple';
      }
      strand(head,[[-.027,.126,.321],[0,.136,.33],[.026,.126,.321]],.007,'#3b3137','brass').name='Harry spectacles bridge';
      // Diagonal lightning scar and striped tie, detached from robe.
      strand(head,[[.070,.299,.276],[.087,.275,.284],[.073,.260,.29],[.098,.246,.28]],.010,'#ab5b61','enamel').name='Harry lightning scar';
      for(let i=0;i<4;i++) stripe(torso,.38-i*.085,i%2?'#ceab67':'#9b3f3c',.28);
      break;
    }
    case 'hermione': {
      // Broad, connected-looking curls rather than 16 thin tentacle strands.
      for(const side of [-1,1]) for(let i=0;i<4;i++) {
        const x=side*(.19+(i%2)*.030);
        const y=.28-i*.14;
        strand(head,[[x,y,-.055],[x+side*.047,y-.050,.005],
          [x-side*.008,y-.095,.018],[x+side*.038,y-.15,-.038]],
          .020,i%3===0?'#93694f':'#78503c','hair','curl');
      }
      // Gold robe clasp and book-bag strap.
      strand(torso,[[-.28,.56,.09],[-.09,.29,.26],[.17,-.04,.26]],.028,'#87614c','fabric');
      rosette(torso,[-.17,.43,.285],'#8a3c45');
      break;
    }
    case 'ron': {
      // Ginger hairline follows the scalp, without detached berry-like tufts.
      for(let i=0;i<4;i++) {
        const x=-.18+i*.12;
        strand(head,[[x,.34,.04],[x+.035,.315,.12],[x-.016,.247,.17]],
          .024,i%2?'#b66237':'#9e4c2d','hair','ginger fringe');
      }
      strand(torso,[[-.13,.54,.18],[0,.42,.276],[.15,.53,.18]],.016,'#b4a48a','fabric');
      break;
    }
    case 'dumbledore': {
      for(let i=0;i<9;i++) strand(head,[[(-.086+i*.021),-.24,.30],
        [(-.095+i*.02),-.36,.26],[(-.07+i*.018),-.53,.17]],.010,
        i%2?'#e4ded4':'#c5c2c7','hair');
      for(let i=0;i<6;i++) rosette(torso,[-.14+(i%3)*.14,.30-Math.floor(i/3)*.24,.29],
        '#9d81bc','#d5b277');
      for(const side of [-1,1]) {
        const lens=add(head,new THREE.TorusGeometry(.074,.007,6,24),'#b4a78e',
          [side*.10,.108,.302],[1,1,1],'brass','Dumbledore half-moon glasses');
        lens.scale.y=.63;
      }
      break;
    }
    case 'mcgonagall': {
      for(let i=0;i<3;i++) strand(torso,[[-.22,.42-i*.07,.23],[0,.30-i*.075,.275],[.22,.42-i*.07,.23]],
        .013,'#a2b390','fabric');
      rosette(torso,[.05,.52,.272],'#31604c','#d6b77d');
      for(const side of [-1,1]) {
        strand(head,[[side*.17,.30,-.08],[side*.22,.19,.03],
          [side*.21,.10,.11]],.020,'#5b514a','hair','McGonagall swept hair');
      }
      break;
    }
    case 'snape': {
      for(const side of [-1,1]) for(let i=0;i<3;i++) {
        strand(head,[[side*(.18+i*.025),.29,-.09],
          [side*(.21+i*.028),.05,.06],[side*(.165+i*.018),-.28,.10]],
          .025,'#29232b','hair');
      }
      for(let i=0;i<5;i++) bead(torso,[0,.39-i*.12,.26],[.025,.028,.013],'#5f5965','enamel');
      strand(head,[[-.04,.36,-.07],[0,.31,.14],[.045,.24,.18]],.022,
        '#1b1b22','hair','Snape central part');
      break;
    }
    case 'flitwick': {
      // Low, round-faced charms professor: wispy silver fringe, fine spectacles,
      // tailored waistcoat and pale bow tie.
      for (let i=0;i<7;i++) {
        const x=-.24+i*.08;
        strand(head,[[x,.34,-.08],[x+.015,.30,.07],[x-.025,.20,.20]],
          .018,i%2?'#c5c1ba':'#e1dcd4','hair','Flitwick silver fringe');
      }
      for(const side of [-1,1]) {
        const lens=add(head,new THREE.TorusGeometry(.081,.0075,7,24),'#726b60',
          [side*.11,.125,.308],[1,1,1],'brass','Flitwick round spectacles');
        lens.rotation.y=side*.09;
      }
      strand(torso,[[-.17,.48,.26],[0,.39,.30],[.17,.48,.26]],.019,'#b6afa9','fabric');
      bead(torso,[0,.37,.317],[.065,.031,.024],'#d2c3aa','fabric','Flitwick bow');
      break;
    }
    case 'pince': {
      // Stern librarian: close-fitting grey hair bun, high collar and glasses.
      bead(head,[0,.27,-.275],[.16,.14,.13],'#5b545c','hair','Pince hair bun');
      for (const side of [-1,1]) {
        const lens=add(head,new THREE.TorusGeometry(.081,.007,6,24),'#4c4249',
          [side*.109,.125,.312],[1,1,1],'brass','Pince librarian glasses');
        lens.rotation.y=side*.06;
        strand(torso,[[side*.10,.58,.20],[side*.16,.47,.27],[side*.08,.35,.28]],
          .017,'#8f8c80','fabric');
      }
      break;
    }
    case 'hagrid': {
      // A large, bushy beard and shaggy dark-brown locks, without blocking the
      // original expressive face/eyes beneath them.
      for (const side of [-1,1]) for(let i=0;i<4;i++) {
        const x=side*(.20+i*.044);
        strand(head,[[x,.28,-.06],[x+side*.038,.08,.05],
          [x+side*.022,-.27,.03]],.035,i%2?'#45342c':'#5b4335','hair','Hagrid shaggy locks');
      }
      for (let i=0;i<9;i++) {
        const x=-.16+i*.04;
        strand(head,[[x,-.20,.28],[x*.95,-.32,.30],
          [x*.82,-.50,.21]],.022,i%2?'#503d32':'#6b5140','hair','Hagrid thick beard');
      }
      break;
    }
    case 'neville': {
      // Rounded fringe, chestnut part and compact Hogwarts scarf.
      for(let i=0;i<7;i++){
        const x=-.23+i*.075;
        strand(head,[[x,.35,-.09],[x+.02,.29,.06],[x-.015,.22,.18]],
          .018,i%2?'#67503b':'#78583e','hair','Neville tidy fringe');
      }
      strand(torso,[[-.20,.49,.24],[0,.37,.295],[.18,.49,.24]],.019,
        '#b08a5e','fabric','Neville uniform collar');
      break;
    }
    case 'molly': {
      // Auburn wavy side locks and knitted cardigan make Molly identifiable.
      for (const side of [-1,1]) for(let i=0;i<4;i++) {
        const x=side*(.18+i*.027);
        strand(head,[[x,.31,-.08],[x+side*.04,.15,.05],[x,-.03,.11],
          [x+side*.038,-.24,.02]],.024,i%2?'#a36547':'#96553e','hair','Molly red curls');
      }
      for(let i=0;i<4;i++) strand(torso,[[-.18,.39-i*.095,.25],[0,.32-i*.095,.27],
        [.18,.39-i*.095,.25]],.011,i%2?'#9caf94':'#788c74','fabric','Molly cardigan knit');
      break;
    }
    case 'chihiro': {
      // Hair knot and red hair tie recognizable from her working outfit.
      bead(head,[0,.12,-.292],[.165,.12,.137],'#44362e','hair');
      strand(head,[[-.16,.10,-.30],[0,.075,-.35],[.17,.10,-.30]],.023,'#d84d50','fabric');
      for(let i=0;i<4;i++) {
        strand(head,[[-.21+i*.12,.33,.10],[-.15+i*.10,.25,.22],[-.17+i*.095,.12,.22]],
          .019,'#4e3d36','hair');
      }
      bead(torso,[0,.13,.286],[.11,.053,.034],'#f3dcb9','fabric');
      break;
    }
    case 'haku': {
      for(let i=0;i<8;i++) {
        strand(head,[[-.22+i*.062,.32,-.09],[-.24+i*.065,.17,.07],[-.20+i*.061,-.02,.16]],
          .022,i%3?'#33373d':'#43454b','hair');
      }
      strand(torso,[[-.28,.43,.20],[0,.30,.25],[.29,.43,.20]],.023,'#79a8ad','fabric');
      break;
    }
    case 'lin': {
      bead(head,[0,.26,-.27],[.21,.14,.13],'#392c2e','hair');
      strand(head,[[-.21,.16,-.27],[0,.10,-.36],[.19,.17,-.27]],.022,'#c68c6f','fabric');
      stripe(torso,.32,'#d2ae92');
      break;
    }
    case 'yubaba': {
      for(const side of [-1,1]) {
        const hoop=add(head,new THREE.TorusGeometry(.081,.019,8,24),'#dfba66',
          [side*.34,-.11,.10],[1,1,.66],'brass','gold earring');
        hoop.rotation.y=side*.12;
      }
      rosette(torso,[0,.49,.28],'#b44f6c');
      break;
    }
    case 'kamaji': {
      // Multiple-glint spectacles on the boiler-room worker.
      for(const side of [-1,1]) add(head,new THREE.TorusGeometry(.086,.008,5,24),'#b4a5a0',
        [side*.13,.05,.33],[1,1,1],'brass','glasses');
      break;
    }
    case 'joy': {
      for(let i=0;i<11;i++) {
        const a=i*2.399;
        const y=.24-Math.floor(i/4)*.25;
        rosette(torso,[Math.cos(a)*.17,y,.26],'#e8e99c','#faf2be');
      }
      for(let i=0;i<6;i++) bead(head,[-.17+i*.07,.39+(i%3)*.028,.05],
        [.066,.106,.092],i%2?'#378cdd':'#6abaf0','hair');
      break;
    }
    case 'sadness': {
      for(const side of [-1,1]) {
        add(head,new THREE.TorusGeometry(.127,.012,8,32),'#3e4a68',
          [side*.135,.125,.35],[1,1,1],'glass','round glasses');
      }
      strand(head,[[-.028,.122,.35],[0,.13,.365],[.028,.122,.35]],.010,'#4f5d75','brass');
      for(let i=0;i<6;i++) stripe(torso,.40-i*.13,'#b3d0e1');
      break;
    }
    case 'anger': {
      // Stiff shirt collar and tiny necktie, pale teeth line.
      strand(torso,[[-.13,.50,.30],[0,.38,.34],[.14,.50,.30]],.025,'#f6dfcb','fabric');
      add(torso,meshes.gem,'#b53e48',[0,.31,.34],[.070,.18,.025],'enamel','red tie');
      break;
    }
    case 'fear': {
      for(let i=0;i<10;i++) {
        strand(torso,[[-.18+i*.04,.29,.254],[-.18+i*.04,-.25,.25]],.009,
          i%2?'#9d8cad':'#684f83','fabric');
      }
      rosette(torso,[0,.52,.29],'#9c5687');
      break;
    }
    case 'disgust': {
      for(const side of [-1,1]) strand(head,[[side*.21,.31,-.04],
        [side*.27,.15,.05],[side*.22,-.03,.08]],.038,'#376646','hair');
      rosette(torso,[.17,.47,.27],'#d687b2');
      break;
    }
    case 'elsa': {
      // A few flush ice-thread lines instead of twelve protruding crystals.
      for(const side of [-1,1]) strand(torso,[[side*.16,.34,.266],[side*.12,.15,.284],
        [side*.22,-.08,.244]],.009, '#c8ebf4','ice','gown embroidery');
      gem(torso,[0,.49,.282],[.038,.058,.013],'#d9faff');
      // Fine strands near the swept-back braid.
      for(let i=0;i<5;i++) strand(head,[[-.11+i*.035,.35,-.14],[.08+i*.02,.30,.03],
        [.20,.19-i*.048,.17]],.013,'#e8d9ba','hair');
      break;
    }
    case 'anna': {
      for(const side of [-1,1]) strand(torso,[[side*.16,.35,.258],
        [side*.11,.10,.278],[side*.17,-.11,.258]],.009,
        '#c68b8b','fabric','embroidered dress panel');
      strand(torso,[[-.22,.54,.16],[0,.39,.28],[.22,.54,.16]],.024,'#bc8899','fabric');
      break;
    }
    case 'kristoff': {
      for(let i=0;i<6;i++) bead(torso,[-.20+i*.08,.58,.14],[.05,.052,.05],
        i%2?'#d4c5ad':'#b4a899','fabric');
      strand(torso,[[-.25,.49,.23],[0,.40,.265],[.24,.49,.23]],.025,'#bd9d83','fabric');
      break;
    }
    case 'olaf': {
      for(let i=0;i<5;i++) {
        const a=i*1.23;
        strand(head,[[0,.31,-.05],[Math.sin(a)*.09,.43,.0],[Math.sin(a)*.14,.56,.05]],
          .009,'#403b35','hair','twig');
      }
      for(let i=0;i<3;i++) bead(torso,[0,.06-i*.20,.30],[.045,.048,.033],'#423a34');
      break;
    }
    case 'mario':
    case 'luigi': {
      // This applies to the dedicated Mario rig; dimensions differ from human NPCs.
      const t=torso;
      for(const side of [-1,1]) {
        bead(t,[side*.16,.12,.27],[.042,.042,.022],'#f6d86c','brass');
        strand(t,[[side*.12,.17,.275],[side*.12,-.08,.295]],.008,'#cae3ff','fabric');
      }
      break;
    }
    case 'peach': {
      // Restrained princess accents. The former seven floating rosettes made
      // her look like a toy covered in detachable stickers.
      bead(torso, [0, -.10, .28], [.035, .036, .016], '#f7dab6', 'brass', 'Princess dress brooch');
      break;
    }
    case 'toad': {
      rosette(torso,[0,.28,.26],'#f6e6c6','#f0c965');
      break;
    }
    case 'bowser': {
      for(let i=0;i<6;i++) {
        const a=i*Math.PI*2/6;
        gem(torso,[Math.cos(a)*.28,.12+Math.sin(a)*.30,-.48],[.07,.12,.07],'#f0e2a4');
      }
      break;
    }
  }
  // Mark the actual sculpted details (not a second overlapping costume layer).
  // Character Studio uses this metadata to show a truthful before/after view.
  const joints = [figure, torso, head];
  const added = joints.map((joint, index) =>
    joint.children.slice(beforeByJoint[index]));
  for (const parts of added) for (const node of parts) {
    node.userData.cineverseHeroDetail = true;
  }
  const after = joints.reduce((n, p) => n + p.children.length, 0);
  count = after - before;
  return count;
}
