import * as THREE from 'three';

export const FACES = {
  harry: { width: .264, length: .318, eyes: .94, iris: '#63594a' },
  hermione: { width: .282, length: .318, eyes: 1.03, iris: '#634234' },
  ron: { width: .264, length: .361, eyes: .94, iris: '#656e80', freckles: true },
  mcgonagall: { width: .268, length: .363, eyes: .91, iris: '#576d59' },
  dumbledore: { width: .305, length: .385, eyes: 1.03, iris: '#7e9cac', nose: 1.07 },
  flitwick: { width: .321, length: .325, eyes: 1.11, iris: '#7f8c9a', nose: 1.04 },
  pince: { width: .254, length: .351, eyes: .86, iris: '#555566', nose: 1.16 },
  hagrid: { width: .415, length: .419, eyes: .91, iris: '#755b42', nose: 1.18 },
  neville: { width: .307, length: .340, eyes: 1.12, iris: '#697e67', freckles: true },
  molly: { width: .309, length: .329, eyes: 1.03, iris: '#67796b' },
  flitwick: { width: .310, length: .339, eyes: .96, iris: '#74766e' },
  snape: { width: .241, length: .382, eyes: .81, nose: 1.35, iris: '#4d4146' },
  chihiro: { width: .301, length: .314, eyes: 1.07, iris: '#493730', irisSize: 1.1 },
  lin: { width: .273, length: .336, eyes: .90, iris: '#513c36' },
  haku: { width: .246, length: .339, eyes: .87, iris: '#334e4b' },
  yubaba: { width: .447, length: .418, eyes: 1.18, nose: 1.72, iris: '#425379' },
  joy: { width: .256, length: .346, eyes: 1.10, iris: '#3275ba', irisSize: 1.09 },
  sadness: { width: .369, length: .292, eyes: 1.02, iris: '#4478bc', irisSize: 1.1 },
  anger: { eyes: 1.05, iris: '#842e32' },
  fear: { width: .246, length: .385, eyes: 1.20, iris: '#61448a', nose: 1.55 },
  disgust: { width: .277, length: .31, eyes: 1.02, iris: '#51854d' },
  elsa: { width: .272, length: .363, eyes: 1.17, iris: '#408ebc', irisSize: 1.1 },
  anna: { width: .281, length: .342, eyes: 1.15, iris: '#409598', irisSize: 1.06, freckles: true },
  kristoff: { width: .319, length: .348, eyes: .94, iris: '#674d3b' },
  oaken: { width: .363, length: .352, eyes: .87, nose: 1.24, iris: '#4e6372' },
  tundraworker: { width: .383, length: .338, eyes: .88 },
  frog: { width: .370, length: .267, eyes: 1.18, iris: '#6a7e36' },
};

function seam(s, color, points, radius, parent) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  s.mesh(new THREE.TubeGeometry(curve, 14, radius, 6, false), s.paint(color),
    0,0,0,1,1,1,parent);
}

const frost = new THREE.MeshPhysicalMaterial({
  color: '#a5ddeb', roughness: .40, clearcoat: .50,
  transparent: true, opacity: .89, side: THREE.DoubleSide, depthWrite: false,
});

export function addCharacterDetails(s, id, { figure, torso, head, shoulders, width, skin }) {
  const { ball, box, glow, column } = s;

  switch (id) {
    case 'harry':
    case 'hermione':
    case 'ron': {
      for (const side of [-1,1]) {
        const lapel = box('#65626a',side*.116,.505,.233,.077,.239,.048,torso);
        lapel.rotation.z = side * -.35;
      }
      for(const side of [-1,1]) {
        const robe = box('#23242e',side*.237,-.269,.005,.103,.72,.361,torso);
        robe.rotation.z=side*.07;
      }
      box('#b9a86e',-.167,.416,.269,.074,.082,.035,torso);
      box('#a0443a',-.168,.415,.292,.043,.054,.018,torso);
      if (id==='hermione') {
        for (const side of [-1,1]) for(let i=0;i<6;i++){
          ball(i%2?'#765043':'#805a49',side*(.177+(i%2)*.033),.218-i*.080,-.089+i*.009,
            .096,.126,.10,head);
        }
      } else if (id==='harry') {
        for(let i=0;i<4;i++){
          const lock = ball('#34282a',-.197+i*.081,.323-i*.014,.159+i*.014,.093,.075,.075,head);
          lock.rotation.z=.38;
        }
      } else {
        ball('#b0653d',-.071,.349,.003,.198,.105,.187,head);
      }
      break;
    }
    case 'mcgonagall': {
      ball('#5f856c',0,.519,.240,.062,.079,.034,torso);
      ball('#b9a880',0,.524,.258,.041,.050,.020,torso);
      break;
    }
    case 'dumbledore': {
      const beard = ball('#ece2d8',0,-.311,.216,.144,.301,.086,head);
      beard.rotation.x=-.19;
      seam(s,'#d0c5b8',[[-.036,-.193,.298],[.010,-.36,.295],[-.015,-.51,.244]],.009,head);
      break;
    }
    case 'snape': {
      box('#40383f',0,.61,.235,.136,.188,.049,torso);
      for(let i=0;i<5;i++) ball('#5d5159',0,.428-i*.083,.257,.018,.019,.013,torso);
      break;
    }
    case 'chihiro':
    case 'lin': {
      const lighter = id==='chihiro' ? '#f3dbc3' : '#dfac94';
      for(const side of [-1,1]) {
        const edge = box(lighter,side*.088,.435,.251,.076,.32,.025,torso);
        edge.rotation.z=side*.56;
      }
      box(id==='chihiro'?'#be6860':'#8e4e4e',0,-.022,.239,.48,.115,.061,torso);
      if(id==='chihiro') ball('#86a18d',0,.079,-.337,.07,.051,.051,head);
      break;
    }
    case 'haku':
      box('#739aaa',0,.040,.262,.50,.119,.039,torso);
      for (const x of [-.18,.18]) {
        const cut = ball('#3b3b43',x,.082,.118,.089,.185,.079,head);
        cut.rotation.z=x*.48;
      }
      break;
    case 'yubaba': {
      for(const side of [-1,1]) {
        ball('#dbac60',side*.377,-.121,.059,.059,.086,.058,head);
      }
      const brooch=ball('#c28d67',0,.42,.258,.077,.067,.045,torso);
      brooch.material=s.paint('#d4b26b');
      break;
    }
    case 'joy':
      for(let i=0;i<6;i++) {
        const spike=ball(i%2?'#4f91cf':'#609fe1',-.15+i*.061,.36-(i%3)*.034,.020+i*.018,.071,.16,.086,head);
        spike.rotation.z=.51-i*.078;
      }
      for(let i=0;i<7;i++) {
        const a=i*2.399;
        const flake=ball('#f0f0a3',Math.cos(a)*.219,.37-i*.069,.226,.022,.025,.011,torso);
        flake.rotation.z=a;
      }
      break;
    case 'sadness':
      column('#d6e9f1',0,.638,.02,.203,.152,torso);
      for(let i=0;i<7;i++) box('#acc4d4',-.148+i*.049,.631,.202,.014,.121,.016,torso);
      for(const side of [-1,1]) ball('#4b72b7',side*.244,.017,-.025,.103,.243,.210,head);
      break;
    case 'anger':
      for(let i=0;i<4;i++) {
        const stripe=box('#e0b58c',.009,.326+i*.071,.290,.067,.022,.028,torso);
        stripe.rotation.z=.42;
      }
      break;
    case 'fear':
      for(const side of [-1,1]) {
        const bow=ball('#874c75',side*.078,.546,.241,.087,.052,.026,torso);
        bow.rotation.z=side*.35;
      }
      for(let i=0;i<4;i++) for(let j=0;j<4;j++) box((i+j)%2?'#8d788f':'#63536e',
        -.119+i*.078,.388-j*.081,.25,.045,.044,.035,torso);
      break;
    case 'disgust':
      ball('#b97eae',.13,.555,.271,.111,.039,.037,torso);
      break;
    case 'elsa':
    case 'anna': {
      const elsa=id==='elsa';
      const string=elsa?'#e4d3a5':'#a35d3a';
      const seamColor=elsa?'#c2eff6':'#e1a4a2';
      const cape=s.mesh(new THREE.PlaneGeometry(width*2.18,1.12,5,8),
        elsa?frost:s.paint('#9f4b69'),0,-.09,-.259,1,1,1,torso);
      if(!elsa) cape.material.side=THREE.DoubleSide;
      cape.rotation.x=-.19;
      const braidPoints=elsa?[[.18,.256,-.11],[.27,.130,.012],[.218,-.07,.153],[.169,-.29,.220],[.129,-.53,.207]]:
        [[.21,.224,-.1],[.243,.030,.069],[.231,-.12,.167],[.217,-.40,.195]];
      for (const side of elsa?[1]:[-1,1]) {
        const points=braidPoints.map(([x,y,z])=>[side*x,y,z]);
        seam(s,string,points,.058,head);
        points.forEach(([x,y,z],i)=>ball(elsa?'#f2e2bb':'#af6540',x,y,z+.025,.046-i*.003,.066,.045,head));
      }
      for (const side of [-1,1]) seam(s,seamColor,
        [[0,.319,.263],[side*.112,.383,.263],[side*.179,.418,.253]],.013,torso);
      if (elsa) {
        for(let i=0;i<12;i++){
          const a=i*2.399;
          glow(i%3?'#bde7f1':'#eff8f1',Math.sin(a)*.249,.427-i*.064,.233,.018,torso);
        }
      } else {
        ball('#344451',0,.258,.153,.227,.342,.127,torso);
        ball('#a9506a',0,.574,.192,.251,.102,.081,torso);
        box('#b28a70',0,.547,.274,.099,.044,.023,torso);
        for(const side of [-1,1]) seam(s,'#bc946a',[[0,.029,.243],[side*.098,.212,.277],[side*.144,.393,.262]],.011,torso);

        for(let i=0;i<6;i++) ball('#ba97a7',Math.sin(i*2.399)*.24,.15-i*.084,.248,.026,.023,.012,torso);
      }
      break;
    }
    case 'kristoff':
      box('#755548',0,-.123,.211,.62,.133,.073,torso);
      box('#a3947b',.011,-.125,.259,.086,.077,.025,torso);
      for(let i=0;i<8;i++) ball('#9d8977',-.24+i*.066,.587,.175,.070,.057,.081,torso);
      break;
    case 'oaken':
      for(const side of [-1,1]) {
        const tip=ball('#986045',side*.095,-.073,.294,.127,.046,.054,head);
        tip.rotation.z=side*-.26;
      }
      break;
    default:
      break;
  }

  if(id==='disgust' || id==='joy'){
    const skirt = new THREE.CylinderGeometry(width*.61,width*(id==='joy'?1.44:1.61),.59,15);
    s.mesh(skirt,s.paint(id==='joy'?'#d1db51':'#70a960'),0,.66,0,1,1,1,figure);
  }
  if(id==='frog') {
    for(const side of [-1,1]) ball(skin,side*.218,.292,.043,.137,.131,.129,head);
    const lips=ball('#756c45',0,-.085,.258,.20,.027,.08,head);
    lips.rotation.z=.06;
  }
}
