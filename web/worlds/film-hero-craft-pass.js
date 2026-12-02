import * as THREE from 'three';

/**
 * Three room-specific, movie-inspired 3D craft upgrades.
 *
 * Each feature is a real 3D mesh, independent of the screen colour grade.
 * All decorative meshes sit on walls / ceilings / room edges, so the existing
 * navigable walkways, NPC routines, collision solids and transitions stay intact.
 *
 * Procedural colour + roughness + normal textures are original art, not movie
 * stills or copies of the films' source assets.
 */
export const CINEMATIC_CRAFT_BUDGET = Object.freeze({
  greatHall: Object.freeze({ vaultRibs: 7, bosses: 14, materialTextures: 3 }),
  peachCastle: Object.freeze({ velvetCurtains: 16, sunburstRays: 24, ceilingRibs: 4 }),
  iceHall: Object.freeze({ edgeCrystals: 40, crownRibs: 5, floorCaustics: 12 }),
});

const maps = new Map();
const materials = new Map();
const BOX = new THREE.BoxGeometry(1, 1, 1);
const OCTAHEDRON = new THREE.OctahedronGeometry(1, 0);
const dummy = new THREE.Object3D();

const clamp = x => Math.max(0, Math.min(1, x));
const noise = (x, y) => {
  let n = Math.imul(x * 374761393 ^ y * 668265263, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 2246822519);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

// The height field is periodic so RepeatWrapping has no visible seam.
function heightAt(kind, x, y, n) {
  const u = x / n, v = y / n;
  const r = noise(x, y) - .5;
  if (kind === 'fabric') {
    const weave = .18 * Math.cos(u * Math.PI * 48) + .18 * Math.cos(v * Math.PI * 64);
    return .5 + weave + .04 * r;
  }
  if (kind === 'wood') {
    const grain = Math.sin(u * 65 + 3 * Math.sin(v * 12) + 1.2 * Math.sin(u * 11));
    return .5 + .18 * grain + .06 * r;
  }
  if (kind === 'ice') {
    const stria = Math.abs(Math.sin(u * 16 + Math.sin(v * 15) * 2));
    return .45 + .29 * stria + .10 * r;
  }
  const blocks = Math.abs(Math.sin(u * Math.PI * 6)) * Math.abs(Math.sin(v * Math.PI * 6));
  return .43 + .20 * blocks + .13 * r;
}

function createMaps(kind) {
  if (maps.has(kind)) return maps.get(kind);
  const n = 96;
  const heights = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
    heights[y * n + x] = heightAt(kind, x, y, n);
  const color = new Uint8Array(n * n * 4);
  const rough = new Uint8Array(n * n * 4);
  const normal = new Uint8Array(n * n * 4);
  const at = (x, y) => heights[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    const h = at(x, y);
    // Almost white albedo retains the movie colour specified on the material.
    const shade = Math.round(217 + 34 * h);
    color.set([shade, shade, shade, 255], i);
    const gloss = kind === 'ice' ? .35 : kind === 'wood' ? .72 : kind === 'fabric' ? .94 : .86;
    const amount = Math.round(255 * clamp(gloss + .20 * (h - .5)));
    // roughnessMap uses the GREEN channel in Three.js.
    rough.set([amount, amount, amount, 255], i);
    const dx = (at(x + 1, y) - at(x - 1, y)) * .40;
    const dy = (at(x, y + 1) - at(x, y - 1)) * .40;
    const length = Math.hypot(dx, dy, 1);
    normal.set([
      Math.round(127.5 * (1 - dx / length)),
      Math.round(127.5 * (1 - dy / length)),
      Math.round(127.5 * (1 + 1 / length)), 255,
    ], i);
  }
  const make = (data, isColor = false) => {
    const texture = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  const result = Object.freeze({ color: make(color, true), roughness: make(rough), normal: make(normal) });
  maps.set(kind, result);
  return result;
}

function finish(hex, type = 'stone') {
  const key = `${type}/${hex}`;
  if (materials.has(key)) return materials.get(key);
  const kind = type === 'velvet' ? 'fabric' : type === 'walnut' ? 'wood' : type === 'ice' ? 'ice' : 'stone';
  const textures = createMaps(kind);
  const props = type === 'metal'
    ? { metalness: .72, roughness: .33, clearcoat: .2 }
    : type === 'ice'
      ? { metalness: .025, roughness: .28, clearcoat: .90, clearcoatRoughness: .12,
          envMapIntensity: 1.10 }
      : type === 'velvet'
        ? { metalness: 0, roughness: .94 }
        : { metalness: .01, roughness: type === 'walnut' ? .72 : .88 };
  const m = new THREE.MeshPhysicalMaterial({
    color: hex, map: textures.color,
    roughnessMap: textures.roughness,
    normalMap: textures.normal,
    normalScale: new THREE.Vector2(type === 'ice' ? .16 : .21, type === 'ice' ? .16 : .21),
    ...props,
    side: type === 'velvet' ? THREE.DoubleSide : THREE.FrontSide,
  });
  materials.set(key, m);
  return m;
}

function item(root, name, geom, material, pos, scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geom, material);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  root.add(mesh);
  return mesh;
}

function instanced(root, name, geometry, material, positions) {
  const inst = new THREE.InstancedMesh(geometry, material, positions.length);
  inst.name = name;
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    dummy.position.set(...p.position);
    dummy.rotation.set(...(p.rotation ?? [0, 0, 0]));
    dummy.scale.set(...(p.scale ?? [1, 1, 1]));
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.computeBoundingSphere();
  root.add(inst);
  return inst;
}

function archGeometry(width, base, rise, radius) {
  const points = [];
  // Gently pointed Gothic vault, with a crisp crown instead of a round arch.
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = (t * 2 - 1) * width;
    const y = base + rise * (1 - Math.pow(Math.abs(x) / width, 1.45));
    points.push(new THREE.Vector3(x, y, 0));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 52, radius, 6, false);
}

/** Warm Gothic vault ribs emphasize real perspective and ceiling height. */
export function addGreatHallCraftPass(group) {
  const root = new THREE.Group();
  root.name = 'Great Hall handcrafted vaulted ribs and masonry texture';
  group.add(root);
  const zs = [-10.6, -7.1, -3.6, -.1, 3.4, 6.9, 10.4];
  instanced(root, 'Seven carved Gothic vault ribs',
    archGeometry(9.45, 7.45, 2.16, .105), finish('#887366'),
    zs.map(z => ({ position: [0, 0, z] })));
  // Thin shadow-side layer adds depth without a second opaque arch surface.
  instanced(root, 'Seven warm limestone highlights along vaulted ribs',
    archGeometry(9.45, 7.57, 2.10, .045), finish('#bfab92'),
    zs.map(z => ({ position: [0, 0, z + .14] })));
  instanced(root, 'Gothic corbel springing stones', BOX, finish('#998574'),
    zs.flatMap(z => [-1, 1].map(side => ({
      position: [side * 9.45, 7.34, z], scale: [.38, .42, .43],
    }))));
  // Ceiling detail never dips into player / NPC headroom.
  root.userData.pureDecoration = true;
  return root;
}

function curtainGeometry() {
  const mesh = new THREE.PlaneGeometry(1.10, 4.34, 18, 12);
  const pos = mesh.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / 1.10;
    const y = pos.getY(i);
    pos.setZ(i, Math.cos(u * Math.PI * 9) * (.075 + .028 * Math.max(0, 1 - y / 2.2)));
    // Slight sculptural scallop toward the bottom edge.
    pos.setY(i, y + .075 * Math.cos(u * Math.PI * 4) * Math.max(0, -y / 2.17));
  }
  pos.needsUpdate = true;
  mesh.computeVertexNormals();
  return mesh;
}

/** Plush movie-like royal curtains, crown-window rays and ceiling ribs. */
export function addPeachCastleCraftPass(group) {
  const root = new THREE.Group();
  root.name = 'Peach throne room sculpted drapery and gilded fan vault';
  group.add(root);
  const curtains = [];
  for (const side of [-1, 1]) for (const z of [-8.22, -3.58, 1.18, 6.0]) {
    // Side-window fabric hangs beside the view, not across its glass.
    for (const offset of [-1.55, 1.55]) curtains.push({
      position: [side * 12.80, 3.04, z + offset],
      rotation: [0, -side * Math.PI / 2, 0],
    });
  }
  instanced(root, 'Sixteen folded raspberry velvet side drapes',
    curtainGeometry(), finish('#a52957', 'velvet'), curtains);
  const curtainCaps = [];
  for (const side of [-1, 1]) for (const z of [-8.22, -3.58, 1.18, 6.0])
    for (const offset of [-1.55, 1.55]) curtainCaps.push({
      position: [side * 12.79, 5.30, z + offset], scale: [.17, .18, .23],
    });
  instanced(root, 'Gold curtain rosette tassels', OCTAHEDRON,
    finish('#e8b679', 'metal'), curtainCaps);
  const rays = [];
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI * 2 / 24;
    rays.push({ position: [2.46 * Math.sin(a), 5.80 + 2.46 * Math.cos(a), -12.31],
      rotation: [0, 0, -a], scale: [.062, .36, .062] });
  }
  instanced(root, 'Twenty-four raised rose-window gold sunburst rays', BOX,
    finish('#f4d18d', 'metal'), rays);
  instanced(root, 'Four gilded upper ceiling ribs',
    archGeometry(11.8, 8.25, 1.72, .073), finish('#e4b377', 'metal'),
    [-8.4, -3.3, 1.8, 6.9].map(z => ({ position: [0, 0, z] })));
  root.userData.pureDecoration = true;
  return root;
}

function iceShardGeometry() {
  // A six-sided tapered shard with planar faces (not a stretched round cone).
  const vertices = [], indices = [];
  const radial = 6;
  for (let ring = 0; ring < 2; ring++) {
    const radius = ring ? .16 : .40;
    const h = ring ? 1.95 : 0;
    for (let k = 0; k < radial; k++) {
      const a = k * Math.PI * 2 / radial + (ring ? .20 : 0);
      vertices.push(Math.cos(a) * radius, h, Math.sin(a) * radius);
    }
  }
  vertices.push(0, 2.85, 0);
  for (let k = 0; k < radial; k++) {
    const next = (k + 1) % radial;
    indices.push(k, next, radial + next, k, radial + next, radial + k);
    indices.push(radial + k, radial + next, radial * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  // Each triangle gets an independent normal; cut ice must look faceted.
  const faceted = geometry.toNonIndexed();
  geometry.dispose();
  faceted.computeVertexNormals();
  return faceted;
}

/** Layered translucent-looking cut facets with actual 3D silhouette. */
export function addIceHallCraftPass(group) {
  const root = new THREE.Group();
  root.name = 'Elsa palace cut-ice prismatic gallery and ceiling beams';
  group.add(root);
  const shards = [], small = [];
  for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    const z = -9.65 + i * 2.05;
    shards.push({
      position: [side * 10.95, 1.18 + (i % 3) * .18, z],
      rotation: [0, i * .47, side * .12],
      scale: [.54 + (i % 3) * .17, .68 + (i % 4) * .19, .44],
    });
    small.push({
      position: [side * 11.12, 5.17 + (i % 2) * .21, z],
      rotation: [0, i * -.27, side * -.16],
      scale: [.30, .42 + (i % 3) * .14, .23],
    });
  }
  const cut = iceShardGeometry();
  instanced(root, 'Twenty monumental icy cyan wall prisms', cut,
    finish('#62c7e6', 'ice'), shards);
  instanced(root, 'Twenty violet-blue upper prismatic crystals', cut,
    finish('#9193d0', 'ice'), small);
  // Five arch-height rails are under the 10.9m ceiling and above the NPC area.
  instanced(root, 'Five luminous cut-ice ceiling arches',
    archGeometry(10.65, 8.76, 1.46, .092), finish('#b8f2fc', 'ice'),
    [-9.6, -4.8, 0, 4.8, 9.6].map(z => ({ position: [0, 0, z] })));
  const pane = [];
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) pane.push({
    position: [side * 9.94, .035, -8.3 + 3.31 * i],
    scale: [.38, .008, 1.25],
  });
  instanced(root, 'Twelve polished icy floor-caustic tiles', BOX,
    finish('#bdf3fa', 'ice'), pane);
  root.userData.pureDecoration = true;
  return root;
}
