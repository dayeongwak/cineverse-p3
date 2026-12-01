import * as THREE from 'three';

/**
 * Second film-specific art pass.
 * Only non-colliding geometry is added. It never edits gates, navigation or NPCs.
 * Static objects share geometries/materials; repeated decoration uses instancing.
 */
const sphere = new THREE.SphereGeometry(1, 12, 8);
const gem = new THREE.OctahedronGeometry(1, 0);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 12);
const plaque = new THREE.PlaneGeometry(1, 1);
const torus = new THREE.TorusGeometry(1, .035, 5, 48);
const shared = new Map();
const colors = new THREE.Color();
const temp = new THREE.Object3D();

function material(color, { glow = 0, roughness = .46, metallic = .04, clearcoat = .22, transparent = false, opacity = 1 } = {}) {
  const key = [color, glow, roughness, metallic, clearcoat, transparent, opacity].join(':');
  if (!shared.has(key)) shared.set(key, new THREE.MeshPhysicalMaterial({
    color, emissive: color, emissiveIntensity: glow,
    roughness, metalness: metallic, clearcoat,
    clearcoatRoughness: .24, transparent, opacity, depthWrite: !transparent,
    side: transparent ? THREE.DoubleSide : THREE.FrontSide,
  }));
  return shared.get(key);
}
function mesh(root, geometry, finish, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geometry, finish);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = m.receiveShadow = false;
  root.add(m);
  return m;
}
function decorateRepeated(root, geometry, finish, positions, colorOptions = null) {
  const batch = new THREE.InstancedMesh(geometry, finish, positions.length);
  batch.castShadow = batch.receiveShadow = false;
  batch.name = 'Batched film set dressing';
  positions.forEach((entry, i) => {
    const [x, y, z, sx = 1, sy = sx, sz = sx, ry = 0] = entry;
    temp.position.set(x, y, z);
    temp.scale.set(sx, sy, sz);
    temp.rotation.set(0, ry, 0);
    temp.updateMatrix();
    batch.setMatrixAt(i, temp.matrix);
    if (colorOptions) batch.setColorAt(i, colors.set(colorOptions[i % colorOptions.length]));
  });
  batch.instanceMatrix.needsUpdate = true;
  root.add(batch);
  return batch;
}
function wallXs(area, margin = .55) { return [-area.width / 2 + margin, area.width / 2 - margin]; }
function ceiling(area, desired) { return Math.min(desired, (area.ceiling ?? 12) - .42); }

// Architectural details stay near perimeter and upper walls, clear of gate centers.
function wizard(ctx, root) {
  const { area } = ctx;
  // Architectural stained glass belongs to stations, schools and castle rooms, not outdoor lakes.
  if (!['train', 'school', 'library', 'dungeon'].includes(area.theme)) return;
  const glass = ['#7287b8', '#935c8b', '#cba16a'];
  const frame = material('#ae997d', { roughness: .36, metallic: .37, clearcoat: .43 });
  const innerShape = new THREE.Shape();
  innerShape.moveTo(-.34, -.58);
  innerShape.lineTo(.34, -.58);
  innerShape.lineTo(.34, .34);
  innerShape.quadraticCurveTo(.26, .75, 0, .94);
  innerShape.quadraticCurveTo(-.26, .75, -.34, .34);
  innerShape.closePath();
  const outerShape = new THREE.Shape();
  outerShape.moveTo(-.42, -.66);
  outerShape.lineTo(.42, -.66);
  outerShape.lineTo(.42, .36);
  outerShape.quadraticCurveTo(.35, .88, 0, 1.04);
  outerShape.quadraticCurveTo(-.35, .88, -.42, .36);
  outerShape.closePath();
  const outline = new THREE.ShapeGeometry(outerShape);
  const inset = new THREE.ShapeGeometry(innerShape);
  const panes = glass.map(c => material(c, {glow: .23, roughness: .17, clearcoat: .88, metallic: .04}));
  for (const [j, x] of wallXs(area, .26).entries()) {
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * Math.min(area.depth * .21, 5);
      const h = ceiling(area, 3.75);
      const support = mesh(root, outline, frame, x, h, z);
      const glassPanel = mesh(root, inset, panes[(i + j) % panes.length], x + (j ? -.016 : .016), h, z);
      support.rotation.y = glassPanel.rotation.y = j ? -Math.PI / 2 : Math.PI / 2;
      const bead = mesh(root, sphere, material('#e9c78a', {glow:.35}), x + (j ? -.04 : .04), h - .57, z, .075, .075, .075);
      bead.name = 'Stained-glass glint';
    }
  }
  const bannerMat = material('#712e50', {roughness: .92});
  const trimMat = material('#e8ba79', {roughness:.32, metallic:.28});
  for (const x of wallXs(area, .68)) {
    for (const z of [-area.depth * .31, area.depth * .31]) {
      const top = ceiling(area, 4.4);
      const banner = mesh(root, plaque, bannerMat, x, top - .6, z, 1.2, 2.1, 1);
      banner.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
      const band = mesh(root, plaque, trimMat, x + (x > 0 ? -.013 : .013), top - 1.6, z, 1.2, .09);
      band.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
  }
}

function spirit(ctx, root) {
  const { area, s } = ctx;
  // No floating lantern fixtures in the open marsh and rural roads.
  if (!['spiritNight', 'spiritInside', 'spiritBoiler'].includes(area.theme)) return;
  const red = material('#a34945', { roughness: .48 });
  const brass = material('#e5b679', { roughness: .32, metallic: .26 });
  const lit = material('#ffe2a1', { glow: .58, roughness: .35, clearcoat: .5 });
  const lanterns = [];
  for (const x of wallXs(area, 1.25)) {
    for (const z of [-area.depth * .30, 0, area.depth * .30]) {
      const h = ceiling(area, 4.45);
      const holder = new THREE.Group();
      holder.position.set(x, h, z);
      root.add(holder);
      mesh(holder, cylinder, red, 0, -.46, 0, .255, .67, .255);
      mesh(holder, cylinder, lit, 0, -.46, 0, .205, .52, .205);
      for (const d of [-.81, -.11]) mesh(holder, cylinder, brass, 0, d, 0, .27, .08, .27);
      const tie = mesh(holder, cylinder, brass, 0, .19, 0, .03, .38, .03);
      tie.castShadow = false;
      lanterns.push(holder);
    }
  }
  s.effects.push((time) => {
    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].rotation.z = Math.sin(time * .65 + i * .7) * .025;
    }
  });
  // Paper slips are high on the side walls, not in the walking corridor.
  const paper = material('#f5e4d1', {roughness: .96});
  const ink = material('#ad5b58', {roughness: .82});
  for (const x of wallXs(area, .34)) {
    for (let i = -2; i <= 2; i++) {
      const z = i * Math.min(area.depth * .095, 2.0);
      const leaf = mesh(root, plaque, paper, x, ceiling(area, 2.9), z, .30, .73, 1);
      const stamp = mesh(root, plaque, ink, x + (x > 0 ? -.02 : .02), ceiling(area, 2.9), z, .10, .16, 1);
      leaf.rotation.y = stamp.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
  }
}

function emotion(ctx, root) {
  const { area } = ctx;
  const glowColors = ['#ffd98a', '#9bdaff', '#e8a7f7', '#faa5b0', '#a0ebbe'];
  const pearl = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: .17, metalness: .05, clearcoat: .97,
    clearcoatRoughness: .16, emissive: '#3c3566', emissiveIntensity: .12,
    vertexColors: false,
  });
  const positions = [];
  for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 16; i++) {
    positions.push([side * (area.width / 2 - 1.14), 1.52 + i % 4 * .57, (i - 7.5) * Math.min(.8, area.depth / 24), .14 + (i%3)*.045]);
  }
  const memory = decorateRepeated(root, sphere, pearl, positions, glowColors);
  memory.name = 'Memory orb shelves';
  const ringColors = ['#e4ccff', '#cce9ff', '#ffe7f8'];
  const rings = [];
  const ringY = ceiling(area, 5.6);
  for (let i = 0; i < 3; i++) {
    const ring = mesh(root, torus, material(ringColors[i], {glow: .42, roughness: .23}), 0, ringY - .2 + i * .20, -area.depth *.17, 1.35 + i *.32, 1.35 + i*.32, 1);
    ring.rotation.x = .42 + i * .2;
    rings.push(ring);
  }
  ctx.s.effects.push(t => {
    for (let i = 0; i < rings.length; i++) rings[i].rotation.z = t * (.08 + i*.035);
  });
}

function mario(ctx, root) {
  // Keep gameplay objects, not decorative floating gems or fake collectible coins.
  return;
  const {area, s} = ctx;
  // Rainbow Road already has hundreds of glints and a complete track renderer.
  // Keep the road unobstructed: decorate the start plaza only.
  if (area.id === 'rainbow') {
    const stars = [];
    for (let i = 0; i < 18; i++) {
      const theta = Math.PI * 2 * i / 18;
      const rad = 7.4 + (i % 3) * .9;
      stars.push([Math.cos(theta)*rad, 2.3 + i%3*.6, 26.1 + Math.sin(theta)*rad, .16 + i%3*.035]);
    }
    const batch = decorateRepeated(root, gem, material('#f4d6ff', {glow:.47, roughness:.23}), stars,
      ['#fff6cc','#fcb7e7','#a8d8ff','#c5baff']);
    batch.name = 'Rainbow start plaza sparkle cluster';
    return;
  }
  const colors = ['#ffe188', '#ffa8bb', '#88d8ff', '#c4f4a5'];
  const coins = [];
  for (const side of [-1, 1]) for (let i = -3; i <= 3; i++) {
    coins.push([side * (area.width/2 - 1.2), 2.45 + (Math.abs(i)%3)*.30, i * Math.min(1.1,area.depth/20), .22, .22, .055, Math.PI / 2]);
  }
  const batch = decorateRepeated(root, cylinder, material('#f6d078', {glow:.19,roughness:.22,metallic:.65}), coins, colors);
  batch.name = 'Batched roadside lucky coins';
  const bulbs = [];
  for (let i = -3; i <= 3; i++) for (const side of [-1,1]) {
    bulbs.push([side * (area.width/2 - .9), ceiling(area,4.5), i * Math.min(1.5,area.depth/15), .17]);
  }
  decorateRepeated(root, gem, material('#f5e0ae', {glow:.44}), bulbs, colors);
}

function addAurora(root, area) {
  const geometry = new THREE.BufferGeometry();
  const vertices = [];
  const cols = [];
  const w = Math.min(area.width * .9, 43);
  const shades = ['#91d8ff', '#a0efdf', '#c6c1ff'];
  for (let strip = 0; strip < 3; strip++) {
    const color = new THREE.Color(shades[strip]);
    for (let i = 0; i < 38; i++) {
      const x0 = (i/37 - .5) * w;
      const x1 = ((i+1)/37 - .5) * w;
      const curve = x => Math.sin(x*.26 + strip*1.3)*.65 + Math.sin(x*.64 + strip)*.18;
      const y0 = 8.1 + strip*.7 + curve(x0);
      const y1 = 8.1 + strip*.7 + curve(x1);
      const z = -area.depth * .43 - strip*.13;
      const coords = [[x0,y0,z],[x1,y1,z],[x1,y1+1.45,z],[x0,y0,z],[x1,y1+1.45,z],[x0,y0+1.45,z]];
      coords.forEach(([x,y,zz], k) => {
        vertices.push(x,y,zz);
        const a = [0,1,2,3,4,5][k];
        const strength = a === 0 || a === 1 || a === 3 ? .65 : .1;
        cols.push(color.r*strength,color.g*strength,color.b*strength);
      });
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols,3));
  const veil = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, opacity:.32,
    blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide,
    fog:false,
  }));
  veil.name = 'Soft arctic aurora';
  veil.castShadow = veil.receiveShadow = false;
  root.add(veil);
}
function frozen(ctx, root) {
  const { area, s } = ctx;
  const tints = ['#c5f2ff','#9ed9f4','#dedaff','#e7faff'];
  const shards = [];
  const accents = [];
  for (const side of [-1, 1]) for (let i = -4; i <= 4; i++) {
    const z = i * Math.min(1.25, area.depth/22);
    const x = side*(area.width/2 - .86);
    shards.push([x, .38 + (i+4)%3*.20, z, .16 + (i+4)%3*.04, .56 + (i+4)%3*.15, .16]);
    accents.push([x + side*.13, 1.0 + (i+4)%2*.23, z + .22, .09, .27, .09]);
  }
  const ice = new THREE.MeshPhysicalMaterial({
    color:'#d5f3ff', metalness:.09, roughness:.18,
    clearcoat:1, clearcoatRoughness:.12,
    iridescence:.45, iridescenceIOR:1.29,
    emissive:'#7ebad5',emissiveIntensity:.08,
  });
  decorateRepeated(root, gem, ice, shards, tints).name = 'Faceted polar crystal border';
  decorateRepeated(root, gem, material('#ddf9ff', {glow:.18,roughness:.14}), accents, tints);
  if ((!area.indoor || area.openRoof) && ['snow', 'ice'].includes(area.theme)) addAurora(root,area);
  const snowPoints = [];
  for (let i = 0; i < 22; i++) {
    const x = (i % 11 - 5)*Math.min(area.width*.065,1.2);
    const z = -area.depth*.24 + Math.floor(i/11)*3.9;
    snowPoints.push([x, ceiling(area,4.5) - (i%3)*.4, z, .055 + i%3*.013]);
  }
  decorateRepeated(root, sphere, material('#ffffff', {glow:.35,roughness:.2}), snowPoints);
}

const worlds = { wizard, spirit, emotion, mario, frozen };
export function addWorldArtDetails(ctx, family, root) {
  if (!worlds[family] || ctx.s.group.userData.filmArtDetails) return;
  worlds[family](ctx, root);
  ctx.s.group.userData.filmArtDetails = family;
}
