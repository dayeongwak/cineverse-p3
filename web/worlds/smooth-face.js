import * as THREE from 'three';
import { resolveFaceExpression } from './face-expression-rules.js';
import { faceIdentity } from './hero-face-identity.js';

/**
 * A single, continuous face surface. Facial features are inked into the skin's
 * albedo (not floating spheres), while cheeks, nose and jaw are sculpted as
 * gentle displacements of the SAME mesh. No canvas, DOM or per-frame geometry.
 *
 * Shared, lazily created face textures make facial expressions inexpensive.
 */
const textureCache = new Map();
const geometryCache = new Map();
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const sq = x => x * x;
const gauss = (x, y, rx, ry) => Math.exp(-2 * (sq(x / rx) + sq(y / ry)));

function rgb(value) {
  const h = new THREE.Color(value || '#ad816a').getHex();
  return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
}
function blend(base, ink, amount) {
  const a = clamp(amount);
  base[0] += (ink[0] - base[0]) * a;
  base[1] += (ink[1] - base[1]) * a;
  base[2] += (ink[2] - base[2]) * a;
}
function shade(color, ratio) {
  return color.map(v => clamp(v * ratio, 0, 255));
}

function sculptedGeometry(width, length, depth, noseSize = 1, id = '') {
  const identity = faceIdentity(id);
  const key = [width, length, depth, noseSize, id].map(n => Number(n).toFixed(4)).join('/');
  if (geometryCache.has(key)) return geometryCache.get(key);
  const geo = new THREE.SphereGeometry(1, 48, 36);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i);
    const front = smooth(.05, .68, nz);
    // Each featured face has a different jaw width, cheek fullness, forehead
    // and chin. This remains one watertight face surface per character.
    const jaw = 1 - identity.jaw * smooth(.02, .98, -ny);
    const cheekWidth = 1 + identity.cheek * .13 * gauss(Math.abs(nx)-.65,ny+.10,.48,.43);
    const forehead = 1 + identity.forehead * smooth(.25,.95,ny);
    const x = nx * width * jaw * cheekWidth * forehead;
    const y = .08 + ny * length - identity.chin * .08 * smooth(.65,.99,-ny);
    const zBase = nz * depth;
    const cheek = (.007 + identity.cheek * .030) * gauss(Math.abs(x) - width * .51, y + .075, .11, .16);
    // Mario's distinctive rounded nose is part of the single head surface,
    // not a sphere stuck on top of his face. Luigi's is longer and slimmer.
    const plumber = id === 'mario' || id === 'luigi';
    const noseBridge = (plumber ? .030 : .020) * gauss(x, y - .065, plumber ? .055 : .047, .125);
    const noseTip = (id === 'mario' ? .067 : id === 'luigi' ? .047 : .027) *
      noseSize * identity.nose * gauss(x, y - .014,
        id === 'mario' ? .072 : id === 'luigi' ? .057 : .047,
        plumber ? .074 : .061);
    const chin = (.007 + identity.chin * .008) * gauss(x, y + .180, .13, .085);
    p.setXYZ(i, x, y, zBase + front * (cheek + noseBridge + noseTip + chin));
  }
  geo.computeVertexNormals();
  geo.userData.sculpted = true;
  geo.userData.continuousSurface = true;
  geometryCache.set(key, geo);
  return geo;
}

function hairCapGeometry(width, length, depth, shape = 'short') {
  const key = [width, length, depth, shape].map(String).join('/');
  if (geometryCache.has('hair/'+key)) return geometryCache.get('hair/'+key);
  const sides = 48, rings = 12;
  const pos = [], uv = [], indices = [];
  const lengthExtra = ['long','bob','braid','twin'].includes(shape) ? .045 : 0;
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    for (let i = 0; i <= sides; i++) {
      const u = i / sides;
      const phi = u * TAU;
      const forward = Math.sin(phi);
      const front = smooth(-.22, .70, forward);
      // A lightly scalloped hairline; one connected mesh, not stuck-on bangs.
      const sweep = Math.sin(phi * 3 + .8) * .022 + Math.sin(phi * 5 - .4) * .009;
      const edge = THREE.MathUtils.lerp(-.105 - lengthExtra, .213 + sweep, front);
      const edgeCos = clamp((edge - .08) / (length * 1.035), -.89, .99);
      const thetaMax = Math.acos(edgeCos);
      const theta = thetaMax * t;
      const sin = Math.sin(theta);
      pos.push(-Math.cos(phi) * sin * width * 1.045,
        .08 + Math.cos(theta) * length * 1.035,
        Math.sin(phi) * sin * depth * 1.055);
      uv.push(u, 1-t);
      if (j < rings && i < sides) {
        const a = j * (sides + 1) + i;
        indices.push(a, a + sides + 1, a + 1,
          a + 1, a + sides + 1, a + sides + 2);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geometryCache.set('hair/'+key, geo);
  return geo;
}

// Fast browser path: one inexpensive canvas paint per expression, shared
// between matching faces. The slow pixel fallback exists only for headless
// tests/environments without a real 2D canvas implementation.
function paintCanvasFace(config, emotion, blinking, talking) {
  const canvas = globalThis.document?.createElement?.('canvas');
  if (!canvas) return null;
  const ctx = canvas.getContext?.('2d');
  if (!ctx?.fillRect || !ctx?.createRadialGradient || !ctx?.bezierCurveTo) return null;
  const {size,width,length,skin,hair,eyeColor,eyes,eyebrows,freckles,
    eyeY,mouthY,eyeSpacing,mustache,player} = config;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const sx = x => (.25 + Math.asin(clamp(x/width,-.96,.96))/TAU) * size;
  const sy = y => (.5 - Math.asin(clamp((y-.08)/length,-.96,.96))/Math.PI) * size;
  const unit = size / 192;
  const ellipse = (x,y,rx,ry,color,alpha=1) => {
    c.globalAlpha=alpha;c.fillStyle=color;
    c.beginPath();c.ellipse(sx(x),sy(y),rx*size/(TAU*width),ry*size/(Math.PI*length),0,0,TAU);
    c.fill();c.globalAlpha=1;
  };
  const stroke = (color,widthPx) => {
    c.strokeStyle=color;c.lineWidth=widthPx*unit;c.lineCap='round';c.lineJoin='round';
  };
  const blush = (x,y,rx,col,alpha) => {
    const X=sx(x),Y=sy(y),R=rx*size/(TAU*width);
    const g=c.createRadialGradient(X,Y,0,X,Y,R);
    g.addColorStop(0,col);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.globalAlpha=alpha;
    c.beginPath();c.ellipse(X,Y,R,R*.76,0,0,TAU);c.fill();c.globalAlpha=1;
  };
  c.fillStyle=skin;c.fillRect(0,0,size,size);
  for(const side of [-1,1]) blush(side*width*.56,-.047,.16,'#e39a95',player ? .19 : .095);
  blush(-.020,.065,.078,'#fff6e7',.16);
  blush(.020,.012,.050,'#8c5264',.06);
  blush(-.017,.043,.035,'#fff4e7',.13);

  const eyeScale=eyes==='wide'?1.13:eyes==='almond'?.96:1;
  const eyeWidth=(player ? .071 : .066)*eyeScale;
  const eyeHeight=(player ? .079 : .074)*eyeScale*(eyes==='almond'?.72:.92)*(blinking?.07:1) *
    (emotion==='curious'?1.12:emotion==='focused'?.81:emotion==='relieved'?.93:1);
  const eyeliner = new THREE.Color(hair).lerp(new THREE.Color('#241c27'),.55).getStyle();
  for(const side of [-1,1]) {
    const ex=sx(side*eyeSpacing),ey=sy(eyeY);
    const rx=eyeWidth*size/(TAU*width),ry=eyeHeight*size/(Math.PI*length);
    c.save();
    c.beginPath();c.moveTo(ex-rx,ey);
    c.bezierCurveTo(ex-rx*.48,ey-ry*1.25,ex+rx*.52,ey-ry*1.14,ex+rx,ey);
    c.bezierCurveTo(ex+rx*.42,ey+ry*1.0,ex-rx*.44,ey+ry*.95,ex-rx,ey);
    c.closePath();c.fillStyle='#fff8f1';c.fill();
    c.clip();
    c.fillStyle=eyeColor;
    c.beginPath();c.ellipse(ex+side*.9*unit,ey+2*unit,rx*(player?.52:.46),Math.max(ry*.76,unit*.8),0,0,TAU);c.fill();
    c.fillStyle=eyeliner;
    c.beginPath();c.ellipse(ex+side*.9*unit,ey+1.8*unit,rx*.23,Math.max(ry*.51,unit*.6),0,0,TAU);c.fill();
    if(!blinking){
      c.fillStyle='#fffefa';c.beginPath();c.ellipse(ex-rx*.13,ey-ry*.28,rx*.16,Math.max(ry*.18,unit*.4),0,0,TAU);c.fill();
      if (player) {
        c.globalAlpha=.70;c.beginPath();
        c.ellipse(ex+rx*.20,ey+ry*.22,rx*.072,Math.max(ry*.10,unit*.34),0,0,TAU);c.fill();
        c.globalAlpha=1;
      }
    }
    c.restore();
    if(player && !blinking){
      // Fine lower-lid definition follows the actual curved eye contour.
      stroke(new THREE.Color(skin).lerp(new THREE.Color('#9b6c70'),.20).getStyle(),.62);
      c.beginPath();c.moveTo(ex-rx*.78,ey+ry*.33);
      c.quadraticCurveTo(ex,ey+ry*1.06,ex+rx*.77,ey+ry*.30);c.stroke();
    }
    stroke(eyeliner,player ? 1.48 : 1.22);c.beginPath();c.moveTo(ex-rx,ey);
    c.bezierCurveTo(ex-rx*.40,ey-ry*1.25,ex+rx*.50,ey-ry*1.16,ex+rx,ey);c.stroke();
    if(player && !blinking) {
      // Delicate upper lashes, painted on the same skin texture.
      stroke(eyeliner,.85);
      for(let k=0;k<2;k++) {
        const sideX = ex + side*rx*(.64 + k*.22);
        c.beginPath();c.moveTo(sideX,ey-ry*(.50-k*.18));
        c.lineTo(sideX+side*rx*.11,ey-ry*(.74-k*.16));c.stroke();
      }
    }
    const by=sy(eyeY+.119),brx=rx*1.08;
    stroke(hair,eyebrows==='defined'?1.9:1.5);
    c.beginPath();c.moveTo(ex-brx,by+2.5*unit);
    const browArc=emotion==='curious'?4.8:emotion==='focused'?-1.2:emotion==='relieved'?3.2:(eyebrows==='straight'?0:2.5);
    c.quadraticCurveTo(ex,by-browArc*unit,ex+brx,by+1.5*unit);c.stroke();
  }
  if (freckles) for(const side of [-1,1])for(let i=0;i<3;i++)
    ellipse(side*(.143+i*.019),-.005+(i%2)*.019,.007,.005,'#a46e61',.54);
  if(mustache){
    for(const side of [-1,1]) {
      const x=sx(side*.07),y=sy(-.085),r=.072*size/(TAU*width);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,new THREE.Color(hair).lerp(new THREE.Color('#272029'),.22).getStyle());
      g.addColorStop(1,'transparent');c.fillStyle=g;c.globalAlpha=.93;
      c.beginPath();c.ellipse(x,y,r,r*.34,side*.14,0,TAU);c.fill();c.globalAlpha=1;
    }
  }
  // Nose is a geometry displacement, not an extra solid. Only its shading is painted.
  ellipse(0,.016,.011,.006,new THREE.Color(skin).lerp(new THREE.Color('#b77778'),.35).getStyle(),.32);
  stroke(player ? '#aa6b76' : '#ad7280',emotion==='happy'?1.8:1.4);
  const xL=sx(-.057),xR=sx(.057),xM=sx(0),y=sy(mouthY);
  if (talking || emotion==='surprised') {
    c.fillStyle='#88495b';c.beginPath();
    c.ellipse(xM,y,4.1*unit,(talking?5.2:7.2)*unit,0,0,TAU);c.fill();
  } else {
    const bend=emotion==='happy'?4.0:emotion==='relieved'?2.6:emotion==='curious'?.8:
      emotion==='focused'?-.4:emotion==='sad'?-4.0:emotion==='angry'?-1.0:emotion==='speaking'?1.8:1.0;
    c.beginPath();c.moveTo(xL,y-bend*unit);
    c.quadraticCurveTo(xM,y+bend*unit,xR,y-bend*unit);c.stroke();
    if(emotion==='happy'){
      c.strokeStyle='#c7888c';c.lineWidth=1.2*unit;
      c.beginPath();c.moveTo(xL+2*unit,y+2*unit);
      c.quadraticCurveTo(xM,y+5*unit,xR-2*unit,y+2*unit);c.stroke();
    } else if(player){
      // A soft lip highlight gives expression without a stuck-on 3D decal.
      stroke(new THREE.Color(skin).lerp(new THREE.Color('#d8918c'),.42).getStyle(),.80);
      c.beginPath();c.moveTo(xL+3*unit,y+2.3*unit);
      c.quadraticCurveTo(xM,y+4.8*unit,xR-3*unit,y+2.3*unit);c.stroke();
    }
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  tex.name=`Smooth painted face ${emotion}`;
  return tex;
}

function paintTexture(config, emotion = 'calm', blinking = false, talking = false) {
  const { width, length, eyes, eyeColor, eyebrows, skin, hair, freckles, size, eyeY, mouthY, eyeSpacing, mustache } = config;
  const key = JSON.stringify([width,length,eyes,eyeColor,eyebrows,skin,hair,freckles,size,
    eyeY,mouthY,eyeSpacing,mustache,config.player,emotion,blinking,talking]);
  const stored = textureCache.get(key);
  if (stored) return stored;
  const canvasTexture = paintCanvasFace(config,emotion,blinking,talking);
  if(canvasTexture){textureCache.set(key,canvasTexture);return canvasTexture;}
  // Headless tests can use a 64px deterministic CPU fallback.
  const fallbackSize = Math.min(size,64);
  const pixels = new Uint8Array(fallbackSize * fallbackSize * 4);
  const skinC = rgb(skin), irisC = rgb(eyeColor), hairC = rgb(hair);
  const cream = rgb('#fff9f2'), liner = shade(hairC,.49);
  const lip = rgb('#ad6671'), cheekC = rgb('#e88e92');
  const eyeScale = eyes === 'wide' ? 1.13 : eyes === 'almond' ? .96 : 1;
  const eyeRx = .067 * eyeScale, eyeRy = .078 * eyeScale * (eyes === 'almond' ? .70 : .94) *
    (emotion==='curious'?1.12:emotion==='focused'?.81:emotion==='relieved'?.93:1);
  const mouthX = .054;
  for (let iy = 0; iy < fallbackSize; iy++) {
    // Three.js DataTexture rows start at the bottom of UV space.
    const v = (iy + .5) / fallbackSize;
    const localY = .08 + Math.sin((v - .5) * Math.PI) * length;
    for (let ix = 0; ix < fallbackSize; ix++) {
      const u = (ix + .5) / fallbackSize;
      const angle = (u - .25) * TAU;
      const localX = Math.sin(angle) * width;
      const base = skinC.slice();
      const front = Math.max(0, Math.cos(angle));
      if (front > .05) {
        // Subtle color transitions are integral to one skin texture.
        blend(base, cheekC,
          .17 * front * (gauss(localX - width*.54, localY+.052, .11, .11) +
              gauss(localX + width*.54, localY+.052, .11, .11)));
        blend(base, cream, .09 * gauss(localX+.03, localY-.065, .13, .17));
        // Nose shadow/nostrils follow the nose displacement on the mesh.
        blend(base, shade(skinC,.75), .19 * gauss(localX-.025, localY+.009, .032,.028));
        blend(base, cream, .21 * gauss(localX+.014, localY-.036, .025,.065));
        for (const side of [-1, 1]) {
          const dx = localX - side*eyeSpacing;
          const dy = localY - eyeY;
          const nx = dx / eyeRx;
          const eyelid = eyeRy * Math.pow(Math.max(0, 1 - sq(nx)), .72) * (blinking ? .055 : 1);
          const eyeInside = Math.abs(nx) < 1 ? 1 - smooth(eyelid - .004, eyelid + .004, Math.abs(dy)) : 0;
          if (eyeInside > 0) {
            blend(base, cream, eyeInside);
            // The iris lies INSIDE the painted eye, not above the cheek in 3D.
            const iX = dx - side*.004, iY = dy+.006;
            const e = sq(iX / (.034*eyeScale)) + sq(iY / (.051*eyeScale));
            const irisA = (1-smooth(.76,1.06,e))*eyeInside;
            blend(base, shade(irisC,.79), irisA);
            const irisIn = (1-smooth(.40,.81,e))*eyeInside;
            blend(base, irisC, irisIn*.89);
            const pupil = sq(iX/.016)+sq(iY/.028);
            blend(base, liner, (1-smooth(.65,1.13,pupil))*eyeInside);
            blend(base, cream, (1-smooth(.51,1.08,
              sq((iX+.012)/.009)+sq((iY-.022)/.010)))*eyeInside*.95);
          }
          // Fine upper and lower eyelid line embedded in the face texture.
          const upper = Math.abs(dy - eyelid) / .007;
          const lower = Math.abs(dy + eyelid) / .006;
          const envelope = 1 - smooth(.75,1.05,Math.abs(nx));
          blend(base, liner, (1-smooth(.3,1.1,upper))*envelope*.87);
          blend(base, shade(hairC,.77), (1-smooth(.3,1.1,lower))*envelope*.28);
          const browT = dx / (.080*eyeScale);
          const browTilt = eyebrows === 'straight' ? 0 : eyebrows === 'defined' ? .015 : .008;
          const expressionBrow = emotion==='curious'?.019:emotion==='relieved'?.011:emotion==='focused'?-.012:0;
          const browY = eyeY + .125 + expressionBrow + side * browT * browTilt - .013 * sq(browT);
          const browD = Math.abs(localY - browY);
          blend(base, shade(hairC,.72),
            (1-smooth(.011,.021,browD)) * (1-smooth(.75,1.12,Math.abs(browT))) *.80);
        }
        if (mustache) {
          for (const side of [-1,1]) {
            const wx = Math.abs(localX) - .063;
            const wy = localY + .087 - .018*Math.cos((wx / .080)*Math.PI);
            const stubble = gauss(wx,wy,.077,.028);
            blend(base, shade(hairC,.68),stubble*.95);
          }
        }
        // Delicate colored lip line; expression is a texture swap, not a stack
        // of thick tubular meshes attached in front of the face.
        const tx = localX / mouthX;
        if (emotion === 'surprised' || talking) {
          const rx = talking ? .039 : .028, ry = talking ? .035 : .046;
          const d = Math.sqrt(sq(localX/rx)+sq((localY-mouthY)/ry));
          blend(base, shade(lip,.60), 1-smooth(.65,.94,d));
          blend(base, lip, (1-smooth(.94,1.13,d))*(smooth(.52,.75,d))*.75);
        } else {
          const bend = emotion === 'happy' ? .022 : emotion === 'relieved' ? .014 : emotion === 'curious' ? .003 :
            emotion === 'focused' ? -.003 : emotion === 'sad' ? -.022 : emotion === 'angry' ? -.007 : emotion === 'speaking' ? .009 : .004;
          const curve = mouthY - bend * (1 - sq(tx));
          const d = Math.abs(localY-curve);
          const envelope = 1-smooth(.77,1.10,Math.abs(tx));
          blend(base, lip, (1-smooth(.005,.014,d))*envelope*(emotion==='happy'?.85:.66));
          blend(base, cream, .11*gauss(localX, localY-(curve-.020), .050,.014));
        }
        if (freckles) {
          for(let fi=0;fi<3;fi++)for(const side of [-1,1]) {
            const fx=side*(.142+fi*.016), fy=-.010 + (fi%2)*.019;
            const dot=gauss(localX-fx,localY-fy,.009,.007);
            blend(base,shade(skinC,.67),dot*.50);
          }
        }
      }
      const ptr=(iy*fallbackSize+ix)*4;
      pixels[ptr] = base[0] | 0;
      pixels[ptr+1] = base[1] | 0;
      pixels[ptr+2] = base[2] | 0;
      pixels[ptr+3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, fallbackSize, fallbackSize, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  texture.name = `Smooth face ${emotion}`;
  textureCache.set(key, texture);
  return texture;
}

/** The same rig and pose API as the previous multi-mesh facial design. */
export function createSmoothFace({ head, width = .275, length = .325, depth = width*.96,
  skin = '#edc4a4', hair = '#5b4234', eyeColor = '#604c42',
  eyes = 'soft', eyebrows = 'soft', hairStyle = 'short', freckles = false,
  nose = 1, eyeY = .126, mouthY = -.082, player = false, material = null, mustache = false, id = '',
} = {}) {
  if (!head) return null;
  const size = player ? 320 : 160;
  const config = { width, length, eyes, eyebrows, skin, hair, eyeColor,
    freckles, eyeY, mouthY, eyeSpacing: width * (player ? .43 : .385) * faceIdentity(id).eyeSpace, size, mustache, player };
  const skinMaterial = material?.clone?.() ?? new THREE.MeshPhysicalMaterial({roughness:.64,metalness:0});
  skinMaterial.map = paintTexture(config);
  skinMaterial.color.set('#ffffff');
  skinMaterial.transparent = false;
  skinMaterial.opacity = 1;
  skinMaterial.depthWrite = true;
  skinMaterial.name = 'Unified natural skin and face';
  const face = new THREE.Mesh(sculptedGeometry(width, length, depth, nose, id),skinMaterial);
  face.name = 'Unified smooth face';
  face.castShadow = false;
  face.userData.integratedFeatures = ['eyes','nose','eyebrows','cheeks','mouth','chin'];
  head.add(face);

  const cap = new THREE.Mesh(hairCapGeometry(width,length,depth,hairStyle),
    new THREE.MeshPhysicalMaterial({ color: hair, metalness:0, roughness:.64,
      clearcoat:.08, sheen:.24, sheenColor:new THREE.Color('#d1b6a6'), side: THREE.DoubleSide }));
  cap.name = 'Continuous hairline';
  cap.castShadow = false;
  head.add(cap);
  head.userData.smoothFace = true;

  const plainMaterial = skinMaterial.clone();
  plainMaterial.map = null;
  plainMaterial.color.set(skin);
  const blinkOffset = Array.from(String(id)).reduce((sum,ch) => sum * 31 + ch.charCodeAt(0), 7) % 377 / 90;
  let last = 'calm/false/false';
  let current = skinMaterial.map;
  function update(action='look', mood='calm', time=0) {
    const emotion = resolveFaceExpression(mood,action);
    const phase = (time + blinkOffset) % 4.17;
    const closed = phase > .205 && phase < .29;
    const speaking = ['talk','argue','offer','nod','explain','ponder','comfort','laugh','plead','shake'].includes(action) && Math.floor(time*5.2) % 2 === 0;
    const key = `${emotion}/${closed}/${speaking}`;
    if (key !== last) {
      current = paintTexture(config,emotion,closed,speaking);
      last = key;
      if (!face.userData.comparisonBefore) skinMaterial.map = current;
    }
  }
  face.userData.setStudioVariant = choice => {
    face.userData.comparisonBefore = choice === 'before';
    face.material = choice === 'before' ? plainMaterial : skinMaterial;
    skinMaterial.map = current;
  };
  return { face, cap, update, config };
}
