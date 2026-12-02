import * as THREE from 'three';

// One repeatable, offline texture set per type: colour variation, normal/height,
// roughness and (for metals) oxidation. Shared across rooms instead of creating
// hundreds of textures or fetching third-party images.
export const SURFACE_PRESETS = Object.freeze({
  stone:   { roughness: .96, metalness: 0,   bumpScale: .018, normalStrength: .46 },
  brick:   { roughness: .95, metalness: 0,   bumpScale: .031, normalStrength: .64 },
  wood:    { roughness: .84, metalness: 0,   bumpScale: .017, normalStrength: .40 },
  metal:   { roughness: .43, metalness: .90, bumpScale: .012, normalStrength: .28 },
  paint:   { roughness: .49, metalness: .03, bumpScale: .010, normalStrength: .25, clearcoat: .36 },
  glass:   { roughness: .105, metalness: 0, bumpScale: 0, normalStrength: 0, clearcoat: .7 },
  fabric:  { roughness: .99, metalness: 0,   bumpScale: .006, normalStrength: .26 },
  leather: { roughness: .86, metalness: 0,   bumpScale: .021, normalStrength: .34 },
  ice:     { roughness: .18, metalness: 0, bumpScale: .006, normalStrength: .25, clearcoat: .82 },
  snow:    { roughness: .99, metalness: 0,   bumpScale: .020, normalStrength: .28 },
  earth:   { roughness: .99, metalness: 0,   bumpScale: .049, normalStrength: .81 },
  foliage: { roughness: .90, metalness: 0,   bumpScale: .020, normalStrength: .39 },
  ceramic: { roughness: .42, metalness: 0,   bumpScale: .009, normalStrength: .17, clearcoat: .53 },
  common:  { roughness: .81, metalness: .01, bumpScale: .009, normalStrength: .15 },
});

const KNOWN_COLORS = new Map([
  // Railway, brick support, timber sleepers, painted rolling stock.
  ...['#30343b', '#aeb8ba', '#e4d9c4', '#caa56e', '#292c34', '#59616d',
    '#303239', '#38383c', '#3f363c', '#5b6065', '#4a4e54',
    '#bca477', '#93857b', '#bea36b'].map(c => [c, 'metal']),
  ...['#806450', '#87594b', '#694e41', '#6a5542'].map(c => [c, 'wood']),
  ...['#8a645b', '#ac9078'].map(c => [c, 'brick']),
  ...['#a89885', '#d6c9b5', '#d4c4af', '#f0dcaf', '#d7c6ac', '#e1c27f'].map(c => [c, 'stone']),
  ...['#862e39', '#6d7884', '#6c7683', '#6a746c', '#575f66', '#c7ac84',
    '#ae9581'].map(c => [c, 'paint']),
  ...['#312f35', '#5b5754', '#514b4b'].map(c => [c, 'earth']),
  ...['#8fb5ca', '#a7cad8'].map(c => [c, 'glass']),
]);

export function inferSurfaceKind(color, palette = null) {
  const c = String(color).toLowerCase();
  if (palette) {
    // The theme's real semantic role wins over an accidentally identical hex.
    if (c === String(palette.wood ?? '').toLowerCase()) return 'wood';
    if (c === String(palette.wall ?? '').toLowerCase()) {
      return palette.sheet === 'brick' ? 'brick' : palette.sheet === 'wood' ? 'wood'
        : palette.sheet === 'smooth' ? 'paint' : 'stone';
    }
    if (c === String(palette.ground ?? '').toLowerCase()) {
      return palette.sheet === 'wood' ? 'wood' : palette.sheet === 'smooth' ? 'paint'
        : palette.sheet === 'brick' ? 'brick' : 'stone';
    }
    if (c === String(palette.trim ?? '').toLowerCase()) {
      return palette.sheet === 'smooth' ? 'paint' : palette.sheet === 'wood' ? 'wood' : 'stone';
    }
  }
  return KNOWN_COLORS.get(c) ?? 'common';
}

const textures = new Map();
const materials = new Map();
const SIZE = 256; // Shared 256² PBR tile maps: higher detail without per-room texture duplication.
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
function noise(x, y, seed = 0) {
  let n = (Math.imul(x + 1743, 374761393) + Math.imul(y + 691, 668265263) + seed) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function grain(kind, x, y) {
  const fine = noise(x, y, 53331);
  const medium = noise(Math.floor(x / 7), Math.floor(y / 7), 1761);
  const coarse = noise(Math.floor(x / 24), Math.floor(y / 24), 452);
  const n = fine * .34 + medium * .35 + coarse * .31;
  let h = .54 + (n - .5) * .35;
  let shade = .97 + (coarse - .5) * .08;
  let microRough = .89 + (n - .5) * .15;
  let metalness = 1;

  if (kind === 'brick') {
    const row = Math.floor(y / 24);
    const px = ((x + (row & 1) * 24) % 48 + 48) % 48;
    const py = y % 24;
    const joint = px < 3 || py < 3;
    const chip = px < 5 || py < 5 || px > 45 || py > 21;
    const block = noise(Math.floor((x + (row & 1) * 24) / 48), row, 41);
    h = joint ? .20 : .63 + n * .20 - (chip ? .09 * fine : 0);
    shade = joint ? .71 : .88 + block * .12 + (n - .5) * .09;
    microRough = joint ? 1 : .77 + .21 * n + .06*Math.abs(Math.sin((x+y)*.18));
  } else if (kind === 'stone') {
    const seam = x % 64 < 2 || y % 48 < 2;
    h = seam ? .27 : .51 + n * .39;
    shade = seam ? .79 : .91 + n * .13;
    microRough = .75 + n * .23 + .08*medium;
  } else if (kind === 'wood') {
    const board = x % 64;
    const wave = Math.sin(x * .28 + Math.sin(y * .037) * 1.9 + Math.sin(y * .1) * .5);
    const knotX = (x - 89) / 13, knotY = (y - 83) / 30;
    const knot = Math.exp(-(knotX * knotX + knotY * knotY));
    const seam = board < 2;
    h = seam ? .22 : .53 + .15 * wave + .12 * n - .10 * knot;
    shade = seam ? .67 : .91 + wave * .06 + (n - .5) * .07 - knot * .11;
    microRough = .73 + n * .23 + Math.abs(wave)*.035;
  } else if (kind === 'metal') {
    const brush = Math.sin(y * 1.4) * .018 + Math.sin(y * 5.1) * .008;
    const rust = noise(Math.floor(x / 11), Math.floor(y / 11), 987) > .92;
    h = .62 + brush + fine * .025 - (rust ? .17 : 0);
    shade = .94 + brush * .45 - (rust ? .15 : 0);
    microRough = rust ? 1 : .53 + n * .35 + .06*Math.abs(Math.sin(y*.36));
    metalness = rust ? .25 : 1;
  } else if (kind === 'paint') {
    const fleck = noise(Math.floor(x / 9), Math.floor(y / 9), 297) > .965;
    h = .68 + fine * .035 - (fleck ? .12 : 0);
    shade = fleck ? .86 : .97 + (n - .5) * .045;
    microRough = fleck ? .96 : .75 + fine * .19;
  } else if (kind === 'fabric') {
    const weave = ((x % 5 < 2) ? .075 : -.02) + ((y % 5 < 2) ? .075 : -.02);
    h = .48 + weave + n * .10;
    shade = .94 + weave * .22 + (n - .5) * .045;
    microRough = .96 + fine * .04;
  } else if (kind === 'leather') {
    h = .50 + fine * .26 + medium * .12;
    shade = .95 + (n - .5) * .08;
    microRough = .75 + n * .23 + .08*medium;
  } else if (kind === 'ice') {
    const crystal = Math.abs(Math.sin((x + y * 1.31) * .086));
    const fracture = crystal > .985;
    h = .56 + .18 * coarse + .16 * crystal - (fracture ? .09 : 0);
    shade = .92 + crystal * .075 - (fracture ? .10 : 0);
    microRough = .55 + .40 * n;
  } else if (kind === 'snow') {
    h = .47 + n * .38;
    shade = .98 + (medium - .5) * .035;
    microRough = .95 + n * .05;
  } else if (kind === 'earth') {
    h = .36 + fine * .27 + medium * .28 + coarse * .10;
    shade = .84 + n * .15;
    microRough = .94 + n * .06;
  } else if (kind === 'foliage') {
    const vein = Math.abs(Math.sin(x * .08 + Math.sin(y * .03) * .7));
    h = .43 + n * .34 + vein * .1;
    shade = .89 + n * .14;
  } else if (kind === 'ceramic') {
    h = .72 + fine * .03;
    shade = .985 + (n - .5) * .02;
    microRough = .75 + n * .16;
  } else if (kind === 'glass') {
    h = .50;
    shade = 1;
    microRough = 1;
  } else {
    h = .54 + n * .13;
    shade = .978 + (n - .5) * .022;
    microRough = .95 + fine * .05;
  }
  return { h: clamp(h), shade: clamp(shade, .55, 1), rough: clamp(microRough), metal: metalness };
}

function dataTexture(bytes, srgb = false) {
  const map = new THREE.DataTexture(bytes, SIZE, SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  if (srgb) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

export function surfaceTextures(kind) {
  const type = SURFACE_PRESETS[kind] ? kind : 'common';
  if (textures.has(type)) return textures.get(type);
  const heights = new Float32Array(SIZE * SIZE);
  const albedo = new Uint8Array(SIZE * SIZE * 4);
  const roughness = new Uint8Array(SIZE * SIZE * 4);
  const metallic = new Uint8Array(SIZE * SIZE * 4);
  const heightPixels = new Uint8Array(SIZE * SIZE * 4);
  const normal = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const sample = grain(type, x, y);
    const i = y * SIZE + x, p = i * 4;
    heights[i] = sample.h;
    const shade = Math.round(sample.shade * 255);
    albedo[p] = albedo[p + 1] = albedo[p + 2] = shade;
    roughness[p] = roughness[p + 1] = roughness[p + 2] = Math.round(sample.rough * 255);
    metallic[p] = metallic[p + 1] = metallic[p + 2] = Math.round(sample.metal * 255);
    heightPixels[p] = heightPixels[p + 1] = heightPixels[p + 2] = Math.round(sample.h * 255);
    albedo[p + 3] = roughness[p + 3] = metallic[p + 3] = heightPixels[p + 3] = 255;
  }
  // Derive tangent-space normals from the same height field. These respond to
  // moving sunlight; a colour pattern alone cannot give real surface relief.
  const sampleHeight = (x, y) => heights[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = sampleHeight(x + 1, y) - sampleHeight(x - 1, y);
    const dy = sampleHeight(x, y + 1) - sampleHeight(x, y - 1);
    const strength = type === 'metal' ? 1.3 : type === 'brick' ? 3.5 : 2.4;
    const nx = -dx * strength, ny = -dy * strength;
    const inv = 1 / Math.hypot(nx, ny, 1);
    const p = (y * SIZE + x) * 4;
    normal[p] = Math.round((nx * inv * .5 + .5) * 255);
    normal[p + 1] = Math.round((ny * inv * .5 + .5) * 255);
    normal[p + 2] = Math.round((inv * .5 + .5) * 255);
    normal[p + 3] = 255;
  }
  const result = {
    map: dataTexture(albedo, true),
    heightMap: dataTexture(heightPixels),
    normalMap: dataTexture(normal),
    roughnessMap: dataTexture(roughness),
    metalnessMap: dataTexture(metallic),
  };
  textures.set(type, result);
  return result;
}

// Preserved for compatibility with the existing material tests and utilities.
export function bumpTexture(kind) {
  return surfaceTextures(kind).heightMap;
}

export function worldMaterial(color, kind = 'common', glow = false) {
  const surface = SURFACE_PRESETS[kind] ? kind : 'common';
  const key = `${color}/${surface}/${glow ? 1 : 0}`;
  if (materials.has(key)) return materials.get(key);
  const preset = SURFACE_PRESETS[surface];
  const physical = ['glass', 'ice', 'paint', 'ceramic', 'fabric', 'leather'].includes(surface);
  const options = {
    color, roughness: preset.roughness, metalness: preset.metalness,
    envMapIntensity: surface === 'metal' ? 1.65 : surface === 'glass' ? 1.45 : 1,
    emissive: glow ? color : '#000000',
    emissiveIntensity: glow ? .68 : 0,
  };
  if (!glow && surface !== 'glass') {
    const maps = surfaceTextures(surface);
    options.map = maps.map;
    options.normalMap = maps.normalMap;
    options.normalScale = new THREE.Vector2(preset.normalStrength, preset.normalStrength);
    options.roughnessMap = maps.roughnessMap;
    // Keep the height information for legacy tools; the normal map is the
    // visible shading mechanism, so no extra costly parallax is introduced.
    // Normal-map relief is used on the visible surface; stacking a bump map doubles and distorts small-scale highlights.
    if (surface === 'metal') options.metalnessMap = maps.metalnessMap;
  }
  if (physical) {
    options.clearcoat = preset.clearcoat??0;
    if(surface==='fabric'){
      options.sheen=.31;
      options.sheenRoughness=.83;
      options.sheenColor=new THREE.Color(color).lerp(new THREE.Color('#ffffff'),.09);
    }
    if(surface==='leather'){
      options.clearcoat=.12;
      options.clearcoatRoughness=.65;
    }
    options.clearcoatRoughness = surface === 'ice' ? .18 : .25;
    if (surface === 'glass') {
      options.transparent = true;
      options.opacity = .85;
      options.depthWrite = false;
      options.ior = 1.48;
      options.transmission = .16;
      options.thickness = .18;
    }
    if (surface === 'ice') {
      options.ior = 1.31;
      options.thickness = .22;
      // Restrained transmission on crystal details, not a costly glass blanket.
      options.transmission = .08;
      options.iridescence = .035;
    }
  }
  const result = physical ? new THREE.MeshPhysicalMaterial(options)
    : new THREE.MeshStandardMaterial(options);
  result.name = `Surface / ${surface}`;
  materials.set(key, result);
  return result;
}

export function setWorldGlowStrength(multiplier) {
  for (const [key, material] of materials) {
    if (key.endsWith('/1')) material.emissiveIntensity = .68 * multiplier;
  }
}
