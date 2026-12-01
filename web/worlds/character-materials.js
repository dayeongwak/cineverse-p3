import * as THREE from 'three';

const cache = new Map();

const THEME_BY_ID = Object.freeze({
  harry: 'wizard', hermione: 'wizard', ron: 'wizard', mcgonagall: 'wizard',
  snape: 'wizard', dumbledore: 'wizard',
  chihiro: 'spirit', haku: 'spirit', lin: 'spirit', yubaba: 'spirit', noface: 'spirit',
  joy: 'emotion', sadness: 'emotion', anger: 'emotion', fear: 'emotion', disgust: 'emotion',
  mario: 'mario', luigi: 'mario', peach: 'mario', toad: 'mario', bowser: 'mario',
  elsa: 'frozen', anna: 'frozen', kristoff: 'frozen', olaf: 'frozen',
});

const LOWER = value => String(value ?? '').toLowerCase();

export function detectCharacterTheme(id, style = null, species = 'human') {
  const value = String(id ?? '');
  if (value.startsWith('player-')) return value.slice(7) || 'lobby';
  if (style?.theme) return style.theme;
  if (THEME_BY_ID[value]) return THEME_BY_ID[value];
  if (['joy', 'sadness', 'anger', 'fear', 'disgust'].includes(species)) return 'emotion';
  if (['olaf'].includes(species)) return 'frozen';
  if (['shadow', 'spiritMask', 'noface', 'kamaji'].includes(species)) return 'spirit';
  return 'lobby';
}

function paletteForTheme(theme, id, role) {
  switch (theme) {
    case 'wizard':
      if (role === 'outfit') return { surface: 'fabric', roughness: .97, sheen: .46, sheenColor: '#cdb8a1', clearcoat: .03 };
      if (role === 'trim') return { surface: 'leather', roughness: .78, clearcoat: .12 };
      if (role === 'shoe') return { surface: 'leather', roughness: .68, clearcoat: .16 };
      if (role === 'hair') return { surface: 'fabric', roughness: .61, sheen: .18, clearcoat: .06 };
      if (role === 'skin') return { surface: 'ceramic', roughness: .54, clearcoat: .11, sheen: .08, sheenColor: '#f4d5c2' };
      if (role === 'eye') return { surface: 'glass', roughness: .08, opacity: .92 };
      return { surface: 'common', roughness: .76 };
    case 'spirit':
      if (role === 'outfit') return { surface: id === 'yubaba' ? 'paint' : 'fabric', roughness: id === 'yubaba' ? .63 : .95, sheen: .32, clearcoat: id === 'yubaba' ? .20 : .03 };
      if (role === 'trim') return { surface: 'wood', roughness: .83, clearcoat: .05 };
      if (role === 'shoe') return { surface: 'wood', roughness: .88, clearcoat: .02 };
      if (role === 'hair') return { surface: 'common', roughness: .66, sheen: .10 };
      if (role === 'skin') return { surface: 'ceramic', roughness: .58, clearcoat: .09, sheen: .06, sheenColor: '#f6d8c8' };
      if (role === 'eye') return { surface: 'glass', roughness: .12, opacity: .9 };
      return { surface: 'common', roughness: .80 };
    case 'emotion':
      if (role === 'outfit') return { surface: 'fabric', roughness: .82, sheen: .42, clearcoat: .10, emissive: .02 };
      if (role === 'skin') return { surface: 'ice', roughness: .34, clearcoat: .48, transmission: .05, opacity: .96, emissive: .05 };
      if (role === 'hair') return { surface: 'ice', roughness: .30, clearcoat: .55, transmission: .04, opacity: .97, emissive: .08 };
      if (role === 'shoe') return { surface: 'paint', roughness: .46, clearcoat: .28 };
      if (role === 'eye') return { surface: 'glass', roughness: .04, opacity: .95, emissive: .04 };
      return { surface: 'paint', roughness: .54, clearcoat: .18 };
    case 'mario':
      if (id === 'peach' && role === 'outfit') return { surface: 'fabric', roughness: .44, sheen: .88, sheenColor: '#ffe3ef', clearcoat: .20 };
      if (id === 'bowser' && role === 'skin') return { surface: 'earth', roughness: .76, clearcoat: .02 };
      if (id === 'bowser' && role === 'hair') return { surface: 'fabric', roughness: .63, sheen: .26 };
      if (role === 'outfit') return { surface: 'fabric', roughness: .86, sheen: .26, clearcoat: .08 };
      if (role === 'trim') return { surface: 'metal', roughness: .36, clearcoat: .06 };
      if (role === 'shoe') return { surface: 'leather', roughness: .70, clearcoat: .18 };
      if (role === 'hair') return { surface: 'common', roughness: .58, sheen: .12 };
      if (role === 'skin') return { surface: 'ceramic', roughness: .57, clearcoat: .10, sheen: .05, sheenColor: '#ffd8c8' };
      if (role === 'eye') return { surface: 'glass', roughness: .06, opacity: .93 };
      return { surface: 'paint', roughness: .56, clearcoat: .14 };
    case 'frozen':
      if (id === 'elsa' && role === 'outfit') return { surface: 'ice', roughness: .28, clearcoat: .58, transmission: .08, opacity: .98, sheen: .65, sheenColor: '#e7fbff' };
      if (id === 'anna' && role === 'outfit') return { surface: 'fabric', roughness: .74, sheen: .52, sheenColor: '#ffd7d2', clearcoat: .10 };
      if (role === 'outfit') return { surface: 'fabric', roughness: .82, sheen: .42, sheenColor: '#eef5ff', clearcoat: .08 };
      if (role === 'trim') return { surface: 'fur', roughness: .94, sheen: .20 };
      if (role === 'shoe') return { surface: 'leather', roughness: .72, clearcoat: .14 };
      if (role === 'hair') return { surface: 'fabric', roughness: .60, sheen: .20, clearcoat: .05 };
      if (role === 'skin') return { surface: 'ceramic', roughness: .50, clearcoat: .12, sheen: .08, sheenColor: '#fde1d0' };
      if (role === 'eye') return { surface: 'glass', roughness: .05, opacity: .93 };
      return { surface: 'common', roughness: .76 };
    default:
      if (role === 'outfit') return { surface: 'fabric', roughness: .90, sheen: .22, clearcoat: .04 };
      if (role === 'shoe') return { surface: 'leather', roughness: .76, clearcoat: .11 };
      if (role === 'hair') return { surface: 'common', roughness: .62, sheen: .08 };
      if (role === 'skin') return { surface: 'ceramic', roughness: .60, clearcoat: .08, sheen: .04, sheenColor: '#f3d4c4' };
      if (role === 'eye') return { surface: 'glass', roughness: .08, opacity: .93 };
      return { surface: 'common', roughness: .80 };
  }
}

function normalizeSurface(surface) {
  return surface === 'fur' ? 'fabric' : surface;
}

// Physically-based reflection controls. The older stage material was often
// MeshStandardMaterial, which silently ignores sheen, coat and anisotropy.
// Every character surface now uses MeshPhysicalMaterial so those properties
// really respond to the game's moving sun and nearby lights.
export function buildCharacterMaterial(stage, color, context = {}) {
  const theme = context.theme ?? detectCharacterTheme(context.id, context.style, context.species);
  const role = context.role ?? 'generic';
  const profile = paletteForTheme(theme, context.id, role);
  const surface = normalizeSurface(profile.surface);
  const key = [LOWER(color), theme, role, context.id ?? '', surface].join('|');
  if (cache.has(key)) return cache.get(key);

  const base = stage.paint(color, false, surface);
  const isSkin = role === 'skin';
  const isEye = role === 'eye' || role === 'eyeWhite' || role === 'glint';
  const isHair = role === 'hair';
  const isCloth = role === 'outfit';
  const isMetalTrim = role === 'trim' && surface === 'metal';
  // Keep generated weave, wood grain, roughness and bump maps without
  // inheriting the base material's Standard-only shader limitations.
  const material = new THREE.MeshPhysicalMaterial({
    color,
    map: isEye ? null : base.map,
    normalMap: isEye ? null : base.normalMap,
    normalScale: isSkin ? new THREE.Vector2(.07, .07)
      : isHair ? new THREE.Vector2(.25, .25)
        : (base.normalScale?.clone() ?? new THREE.Vector2(.3, .3)),
    roughnessMap: isEye ? null : base.roughnessMap,
    bumpMap: isEye ? null : base.bumpMap,
    bumpScale: isSkin ? .0015 : isHair ? .003 : (base.bumpScale ?? .01),
    metalnessMap: isMetalTrim ? base.metalnessMap : null,
    roughness: profile.roughness ?? base.roughness ?? .8,
    metalness: isMetalTrim ? .78 : profile.metalness ?? (isSkin || isHair || isCloth || isEye ? 0 : base.metalness),
    clearcoat: profile.clearcoat ?? (isEye ? .9 : 0),
    clearcoatRoughness: isEye ? .10 : isSkin ? .65 : isHair ? .42 : .35,
    // Glossy animated iris / cornea; milky whites remain opaque.
    transparent: false,
    opacity: 1,
    depthWrite: true,
    side: base.side,
    envMapIntensity: role === 'eye' ? 1.55 : isSkin ? .9 : isHair ? 1.05 : isMetalTrim ? 1.55 : 1,
  });

  if (role === 'eye') {
    material.roughness = .095;
    material.metalness = 0;
    material.clearcoat = 1;
    material.clearcoatRoughness = .08;
  } else if (role === 'eyeWhite') {
    material.roughness = .23;
    material.clearcoat = .55;
    material.clearcoatRoughness = .19;
  } else if (role === 'glint') {
    material.roughness = .07;
    material.clearcoat = 1;
    material.emissive = new THREE.Color('#fffdf1');
    material.emissiveIntensity = .08;
  }

  const sheen = profile.sheen ?? (isHair ? .32 : isCloth ? .26 : .0);
  material.sheen = Math.min(1, Math.max(0, sheen));
  material.sheenColor = new THREE.Color(profile.sheenColor ?? (isHair ? '#fff2d9' : '#f1e1d6'));
  material.sheenRoughness = isHair ? .43 : isCloth ? .80 : .95;
  // Longitudinal highlight along hair strands; independent of the clearcoat.
  material.anisotropy = isHair ? .38 : .0;
  material.anisotropyRotation = isHair ? Math.PI * .5 : 0;

  // Preserve distinctive semi-luminous emotion characters but not translucent
  // faces (translucent skin caused the eyes and head to look hollow).
  if (theme === 'emotion' && (isSkin || isHair)) {
    material.emissive = new THREE.Color(color);
    material.emissiveIntensity = isHair ? .085 : .045;
    material.roughness = isHair ? .38 : .50;
    material.clearcoat = isHair ? .40 : .17;
    material.transmission = 0;
  }
  if (theme === 'frozen' && context.id === 'elsa' && isCloth) {
    material.transmission = .018;
    material.ior = 1.36;
    material.thickness = .18;
    material.clearcoat = .38;
    material.sheen = .72;
  }
  // Velvet/linen, polished silk, cold ice and leather are intentionally
  // distinct; do not change the user's saved outfit/skin/hair color settings.
  material.name = `Character / ${theme} / ${role}`;
  cache.set(key, material);
  return material;
}

export function inferCharacterRole(color, context = {}) {
  const c = LOWER(color);
  if (!c) return 'generic';
  if (c === LOWER(context.skin)) return 'skin';
  if (c === LOWER(context.hair)) return 'hair';
  if (c === LOWER(context.outfit)) return 'outfit';
  if (c === LOWER(context.shoeColor)) return 'shoe';
  if (c === LOWER(context.eyeColor)) return 'eye';
  if (c === '#fff8ef') return 'eyeWhite';
  if (c === '#fffaf2') return 'glint';
  if (['#f5c452', '#ef686f', '#52a9e8', '#b78c57', '#e3bfb1', '#b4ddde', '#ffc868'].includes(c)) return 'trim';
  if (['#fff3db', '#fffaf2', '#f8e0b1'].includes(c)) return 'skin';
  if (['#282230', '#17181d', '#000000'].includes(c)) return 'generic';
  return 'generic';
}
