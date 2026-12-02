import * as THREE from 'three';
import { surfaceTextures } from './material-library.js';

/**
 * Movie-inspired architectural material/detail pass for three hero rooms.
 * Reference-film pixels are not distributed: all meshes are original procedural
 * decorations and are deliberately placed outside playable doorways.
 *
 * The scene gains material contrast, not a blanket whole-screen color cast:
 * candlelit limestone and walnut; lapis, raspberry velvet and stained glass;
 * turquoise ice with violet-blue edge reflections.
 * No animated geometry, colliders, or per-frame GPU allocation.
 */
export const HERO_MATERIAL_COLORS = Object.freeze({
  wizard: Object.freeze({
    ashStone: '#6c615b', warmStone: '#a58e76', soot: '#302d32',
    walnut: '#49352d', amber: '#ffc47a', bronze: '#a77b46', moon: '#748b9b',
  }),
  mario: Object.freeze({
    cream: '#f9e6da', blush: '#f0c3d3', blueWall: '#315c96',
    glassBlue: '#75b9e9', roseGlass: '#e975a5', royalCarpet: '#b92e51',
    roseGold: '#dfb17c', sunnyGold: '#ffdfa1', shadowBlue: '#203d70',
  }),
  frozen: Object.freeze({
    iceDeep: '#2169b1', iceMid: '#60bfea', iceLight: '#c0f3ff',
    lavender: '#9a8cda', violet: '#7771bf', pearl: '#e7fcff',
    cobalt: '#325da7', snow: '#f2faff',
  }),
});

const box = new THREE.BoxGeometry(1, 1, 1);
const octa = new THREE.OctahedronGeometry(1, 0);
const mats = new Map();
const physical = (color, kind = 'stone') => {
  const key = `${color}/${kind}`;
  if (mats.has(key)) return mats.get(key);
  const presets = {
    stone: { roughness: .83, metalness: .015 },
    walnut: { roughness: .68, metalness: 0, clearcoat: .13 },
    bronze: { roughness: .32, metalness: .72 },
    enamel: { roughness: .25, metalness: .08, clearcoat: .85, clearcoatRoughness: .12 },
    glass: { roughness: .095, metalness: .025, transparent: true, opacity: .88,
      side: THREE.DoubleSide, depthWrite: false, clearcoat: .82 },
    ice: { roughness: .16, metalness: 0, clearcoat: .83, clearcoatRoughness: .11,
      ior: 1.31, thickness: .38, transmission: .14, envMapIntensity: 1.15 },
    frost: { roughness: .27, metalness: .02, clearcoat: .58 },
  };
  const material = new THREE.MeshPhysicalMaterial({ color, ...presets[kind] });
  const surface = {stone:'stone',walnut:'wood',bronze:'metal',enamel:'paint',ice:'ice',frost:'snow'}[kind];
  if(surface) {
    const maps = surfaceTextures(surface);
    material.map = maps.map;
    material.normalMap = maps.normalMap;
    material.roughnessMap = maps.roughnessMap;
    material.normalScale.set(surface === 'stone' ? .42 : .24, surface === 'stone' ? .42 : .24);
    if(surface === 'metal') material.metalnessMap = maps.metalnessMap;
    material.needsUpdate = true;
  }
  mats.set(key, material);
  return material;
};
const mesh = (parent, geometry, material, pos, scale, name) => {
  const item = new THREE.Mesh(geometry, material);
  item.name = name;
  item.position.set(...pos);
  item.scale.set(...scale);
  item.castShadow = false;
  item.receiveShadow = false;
  parent.add(item);
  return item;
};
const instances = (parent, name, geometry, material, values) => {
  const draw = new THREE.InstancedMesh(geometry, material, values.length);
  draw.name = name;
  const temp = new THREE.Object3D();
  values.forEach((value, i) => {
    temp.position.set(...value.pos);
    temp.rotation.set(...(value.rot ?? [0, 0, 0]));
    temp.scale.set(...(value.scale ?? [1, 1, 1]));
    temp.updateMatrix();
    draw.setMatrixAt(i, temp.matrix);
  });
  draw.instanceMatrix.needsUpdate = true;
  draw.computeBoundingSphere();
  draw.castShadow = false;
  draw.receiveShadow = false;
  parent.add(draw);
  return draw;
};

/** Stone corbels, vaulted rib bases, walnut / bronze panelling. */
export function addGreatHallFilmMaterialPass(group) {
  const c = HERO_MATERIAL_COLORS.wizard;
  const root = new THREE.Group();
  root.name = 'Great Hall film-sampled warm stone walnut and candlelight material details';
  group.add(root);
  const corbels = [];
  const walnutPanels = [];
  const gilt = [];
  for (const side of [-1, 1]) for (const z of [-10.7, -7.4, -4.1, -.8, 2.5, 5.8, 9.1]) {
    // Upper edges along existing side walls; nothing placed in walkable lanes.
    corbels.push({ pos: [side * 10.70, 6.55, z], scale: [.46, .43, .50] });
    walnutPanels.push({ pos: [side * 10.91, 2.11, z], scale: [.20, 2.42, 1.30] });
    gilt.push({ pos: [side * 10.78, 3.34, z], scale: [.22, .055, 1.35] });
  }
  instances(root, 'Great Hall warm carved-stone corbels (14)', box,
    physical(c.warmStone, 'stone'), corbels);
  instances(root, 'Great Hall walnut wainscot panels (14)', box,
    physical(c.walnut, 'walnut'), walnutPanels);
  instances(root, 'Great Hall restrained antique-bronze trim (14)', box,
    physical(c.bronze, 'bronze'), gilt);
  // Small ceiling bosses are geometry instead of bright emissive dots.
  instances(root, 'Great Hall ceiling keystones (7)', octa,
    physical('#94806b', 'stone'),
    [-10.1, -6.8, -3.5, -.2, 3.1, 6.4, 9.7].map(z =>
      ({ pos: [0, 9.85, z], scale: [.27, .19, .32] })));
  root.userData.pureDecoration = true;
  return root;
}

function disk(parent, radius, color, z, y, name, material = 'glass') {
  const circle = mesh(parent, new THREE.CircleGeometry(radius, 48),
    physical(color, material), [0, y, z], [1, 1, 1], name);
  return circle;
}

/**
 * Peach throne-room's movie-inspired saturated blue/pink/gold rose-window.
 * The decorative geometry is fixed to the back wall above the existing throne;
 * it does not replace interactive characters or rely on copyrighted images.
 */
export function addPeachThroneFilmMaterialPass(group) {
  const c = HERO_MATERIAL_COLORS.mario;
  const root = new THREE.Group();
  root.name = 'Peach throne movie blue stained-glass rose window and red-velvet color pass';
  group.add(root);
  const z = -12.52, y = 5.80;
  disk(root, 2.20, c.shadowBlue, z, y, 'Peach movie lapis stained-glass background', 'enamel');
  for (let i = 0; i < 18; i++) {
    const theta = (i / 18) * Math.PI * 2;
    const pane = new THREE.Mesh(
      new THREE.RingGeometry(1.40, 2.05, 4, 1, theta, Math.PI * 2 / 18 - .025),
      physical([c.glassBlue, c.roseGlass, c.sunnyGold, '#8ed0d5'][i % 4], 'glass')
    );
    pane.name = 'Peach rose window translucent colored glass';
    pane.position.set(0, y, z + .048);
    pane.renderOrder = 2;
    root.add(pane);
  }
  disk(root, 1.28, '#ed8fac', z + .057, y, 'Peach window rose-colored central motif');
  // Abstract original peach crest: recognizable color rhythm, not copied art.
  const crown = new THREE.Shape();
  crown.moveTo(-.73, -.09); crown.lineTo(-.72, .48);
  crown.lineTo(-.37, .14); crown.lineTo(0, .58);
  crown.lineTo(.36, .14); crown.lineTo(.73, .48);
  crown.lineTo(.73, -.09); crown.closePath();
  mesh(root, new THREE.ShapeGeometry(crown), physical(c.sunnyGold, 'enamel'),
    [0, y + .26, z + .085], [1, 1, 1], 'Peach original gold crown crest on rose glass');
  const border = mesh(root, new THREE.TorusGeometry(2.19, .115, 8, 60),
    physical(c.roseGold, 'bronze'), [0, y, z + .12], [1, 1, 1], 'Peach stained glass brass round frame');
  border.renderOrder = 3;
  const inner = mesh(root, new THREE.TorusGeometry(1.30, .056, 6, 48),
    physical(c.sunnyGold, 'bronze'), [0, y, z + .13], [1, 1, 1], 'Peach stained glass inner rosette');
  inner.renderOrder = 3;
  // Restrained lapis wall pilasters, visually echoing the film's throne room.
  const columns = [];
  const goldSeams = [];
  for (const side of [-1, 1]) for (const x of [9.36, 11.85]) {
    columns.push({ pos: [side * x, 4.35, -11.76], scale: [.37, 6.2, .28] });
    goldSeams.push({ pos: [side * x, 7.42, -11.75], scale: [.49, .16, .31] });
  }
  instances(root, 'Peach movie lapis-blue hall pilasters', box,
    physical(c.blueWall, 'enamel'), columns);
  instances(root, 'Peach gold hall pilaster caps', box,
    physical(c.roseGold, 'bronze'), goldSeams);
  root.userData.pureDecoration = true;
  return root;
}

/**
 * Film-like Elsa palace: deep saturated cyan core, lavender secondary gleam,
 * bright bevels. Small instanced crystals sit against the room perimeter.
 */
export function addIceHallFilmMaterialPass(group) {
  const c = HERO_MATERIAL_COLORS.frozen;
  const root = new THREE.Group();
  root.name = 'Elsa ice palace film cyan violet crystalline material pass';
  group.add(root);
  const deep = [], lavender = [], rim = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = -9.0 + i * 2.25;
      deep.push({ pos: [side * 10.55, 3.02 + (i % 3) * .45, z],
        scale: [.20, 1.48 + (i % 3) * .32, .37], rot: [0, i * .21, side * .09] });
      lavender.push({ pos: [side * 10.66, 5.36 + (i % 2) * .21, z],
        scale: [.11, .70, .17], rot: [0, i * .3, side * .07] });
    }
    for (let i = 0; i < 9; i++) {
      rim.push({ pos: [side * 11.25, .092, -10.4 + i * 2.59],
        scale: [.12, .055, 1.87] });
    }
  }
  instances(root, 'Ice Hall deep cyan perimeter prismatic facets', octa,
    physical(c.iceMid, 'ice'), deep);
  instances(root, 'Ice Hall lavender secondary edge prism reflections', octa,
    physical(c.lavender, 'ice'), lavender);
  instances(root, 'Ice Hall translucent cool floor-edge tessellations', box,
    physical(c.iceLight, 'frost'), rim);
  // Chandelier catches white light while the back-facing facet remains blue.
  mesh(root, octa, physical(c.pearl, 'ice'), [0, 8.18, .78],
    [.23, .47, .23], 'Ice Palace cut crystal central specular highlight');
  root.userData.pureDecoration = true;
  return root;
}
