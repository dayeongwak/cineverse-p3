import * as THREE from 'three';
import { addCinematicFocal } from './cinematic-focal-details.js';
import { addCinematicFloorLight } from './cinematic-floor-light.js';

/**
 * Third-pass film atmosphere. GPU-animated particles and soft edge light shafts.
 * No colliders, gates, floors, or NPC positions are modified. Two additional
 * draw calls (at most) per visible room; the shaders animate via one uniform.
 */
export const ATMOSPHERE_PROFILES = Object.freeze({
  wizard: Object.freeze({name: 'Floating spell dust', colors: ['#f9d4a1', '#c0d6ff'], shape: 1, count: 58, drift: .15, speed: .12, size: 9.0, strength: .45, shafts: '#f2d2a6', beamAlpha: .085, beamCount: 4}),
  spirit: Object.freeze({name: 'Lantern fireflies', colors: ['#ffbe8c', '#ffdaba'], shape: 0, count: 48, drift: .12, speed: .16, size: 8.0, strength: .39, shafts: '#ffaf6e', beamAlpha: .095, beamCount: 4}),
  emotion: Object.freeze({name: 'Memory light motes', colors: ['#ffbcf1', '#a0dbff'], shape: 2, count: 70, drift: .25, speed: .20, size: 10.0, strength: .51, shafts: '#d7b9ff', beamAlpha: .08, beamCount: 5}),
  mario: Object.freeze({name: 'Subtle game-world ambience', colors: ['#ffe39c', '#a4ebff'], shape: 3, count: 8, drift: .06, speed: .07, size: 3.2, strength: .10, shafts: '#fff1ae', beamAlpha: .02, beamCount: 2}),
  frozen: Object.freeze({name: 'Crystal snow glints', colors: ['#d4faff', '#f8ffff'], shape: 4, count: 74, drift: .11, speed: -.22, size: 8.0, strength: .48, shafts: '#c5f2ff', beamAlpha: .095, beamCount: 5}),
});

// Stable, independent of Date/Math.random: identical scenes keep their patterns.
export function hash32(n) {
  let x = n | 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function atmosphericBounds(area) {
  const width = Math.max(2.0, Number(area?.width) || 14);
  const depth = Math.max(2.0, Number(area?.depth) || 14);
  const ceiling = Math.max(3, Math.min(11, Number(area?.ceiling) || 8));
  return Object.freeze({width, depth, top: ceiling - .32, bottom: .6});
}

export function shouldAddShafts(area, family) {
  // Outdoor shafts look like floating curtains; Rainbow Road is an active race.
  if (!area?.indoor || area.openRoof || (family === 'mario' && area.id === 'rainbow')) return false;
  return area.width >= 7 && area.depth >= 7;
}

const sparkleVertex = `
  attribute float aSeed;
  attribute float aWeight;
  uniform float uTime;
  uniform float uBottom;
  uniform float uHeight;
  uniform float uDrift;
  uniform float uSpeed;
  uniform float uSize;
  varying float vSeed;
  varying float vGlow;
  void main() {
    float t = uTime * uSpeed;
    vec3 p = position;
    p.x += sin(t * 3.1 + aSeed * 37.1) * uDrift;
    p.z += cos(t * 2.2 + aSeed * 61.0) * uDrift * .7;
    // Fract preserves the area bounds even during long sessions.
    p.y = uBottom + fract(aSeed + t * (.4 + aWeight * .35)) * uHeight;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    float perspective = clamp(11.0 / max(-view.z, 1.0), .23, 1.35);
    gl_PointSize = clamp(uSize * perspective * (.65 + aWeight * .6), 1.0, 19.0);
    vSeed = aSeed;
    vGlow = .73 + .27 * sin(uTime * 1.35 + aSeed * 57.0);
  }
`;
const sparkleFragment = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uShape;
  varying float vSeed;
  varying float vGlow;
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float radius = length(uv);
    float a = atan(uv.y, uv.x);
    float soft = 1.0 - smoothstep(.10, .96, radius);
    float core = 1.0 - smoothstep(.0, .32, radius);
    // The five films have different *shapes*, not just color changes.
    if (uShape > .5 && uShape < 1.5) {
      float spokes = max(0.0, 1.0 - smoothstep(.03, .22, min(abs(uv.x),abs(uv.y))));
      soft = max(core*.65, spokes*(1.0-smoothstep(.65,1.0,max(abs(uv.x),abs(uv.y)))));
    } else if (uShape > 1.5 && uShape < 2.5) {
      float ring = 1.0-smoothstep(.035,.14,abs(radius-.56));
      soft = max(core*.62, ring*.74);
    } else if (uShape > 2.5 && uShape < 3.5) {
      float outer = .50 + .23 * cos(5.0*a);
      soft = 1.0-smoothstep(outer-.13,outer,radius);
    } else if (uShape > 3.5) {
      float branches = .45+.24*cos(6.0*a);
      float trunk = 1.0-smoothstep(.10,.21,abs(sin(3.0*a)*radius));
      soft = max(core*.5,trunk*(1.0-smoothstep(.46,.87,radius))*branches);
    }
    vec3 tint = mix(uColorA, uColorB, fract(vSeed * 7.0));
    float alpha = (soft * .62 + core * .22) * uOpacity * vGlow;
    if(alpha < .012) discard;
    gl_FragColor = vec4(tint, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeParticles(area, profile) {
  const b = atmosphericBounds(area);
  const count = profile.count;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const weights = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const k = hash32(i * 173 + area.id.length * 197 + profile.count * 23);
    positions[i * 3] = (hash32(i * 19 + 33) - .5) * b.width * .79;
    positions[i * 3 + 1] = b.bottom;
    positions[i * 3 + 2] = (hash32(i * 73 + 19) - .5) * b.depth * .75;
    seeds[i] = k;
    weights[i] = hash32(i * 127 + 61);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aWeight', new THREE.BufferAttribute(weights, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uBottom: {value: b.bottom},
      uHeight: {value: Math.max(1, b.top - b.bottom)},
      uDrift: {value: profile.drift},
      uSpeed: {value: profile.speed},
      uSize: {value: profile.size},
      uOpacity: {value: profile.strength},
      uShape: {value: profile.shape},
      uColorA: {value: new THREE.Color(profile.colors[0])},
      uColorB: {value: new THREE.Color(profile.colors[1])},
    },
    vertexShader: sparkleVertex,
    fragmentShader: sparkleFragment,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: true,
    depthWrite: false,
    toneMapped: true,
  });
  const points = new THREE.Points(geometry, material);
  points.name = `Cinematic atmosphere · ${profile.name}`;
  points.castShadow = points.receiveShadow = false;
  // The shader moves points inside the known bounds, outside static geometry.
  points.frustumCulled = false;
  return points;
}

const beamVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const beamFragment = `
  uniform vec3 uTint;
  uniform float uAlpha;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float edge = smoothstep(.0, .34, vUv.x) * (1.0 - smoothstep(.70, 1.0, vUv.x));
    float heightFade = smoothstep(0.0, .14, vUv.y) * (1.0 - smoothstep(.72, 1.0, vUv.y));
    float breathe = .86 + .14 * sin(uTime * .6 + vUv.x * 6.0);
    float alpha = edge * heightFade * breathe * uAlpha;
    if(alpha < .002) discard;
    gl_FragColor = vec4(uTint, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeBeams(area, profile) {
  const b = atmosphericBounds(area);
  const positions = [];
  const uvs = [];
  const count = profile.beamCount;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (b.width / 2 - .26); // Wall-side, never through the center aisle.
    const z = ((i / Math.max(1, count - 1)) - .5) * b.depth * .6;
    const low = .18;
    const high = Math.max(2, b.top - .55);
    const halfWidth = Math.min(1.0, b.depth * .07);
    const panel = [
      [x, low, z - halfWidth, 0, 0],
      [x, low, z + halfWidth, 1, 0],
      [x - side * .3, high, z + halfWidth * .55, 1, 1],
      [x, low, z - halfWidth, 0, 0],
      [x - side * .3, high, z + halfWidth * .55, 1, 1],
      [x - side * .3, high, z - halfWidth * .55, 0, 1],
    ];
    for (const p of panel) {
      positions.push(p[0], p[1], p[2]);
      uvs.push(p[3], p[4]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uTint: {value: new THREE.Color(profile.shafts)},
      uAlpha: {value: profile.beamAlpha},
    },
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: true,
  });
  const light = new THREE.Mesh(geometry, material);
  light.name = 'Perimeter cinematic light shafts';
  light.castShadow = light.receiveShadow = false;
  return light;
}

const atmosphereGroups = new Set();
let atmosphereEnabled = true;

/** Hide optional VFX on the existing low-end graphics mode. */
export function setCinematicAtmosphereEnabled(value) {
  const enabled = Boolean(value);
  if (enabled === atmosphereEnabled) return;
  atmosphereEnabled = enabled;
  for (const group of atmosphereGroups) group.visible = enabled;
}

export function addCinematicAtmosphere(ctx, family) {
  if (!ATMOSPHERE_PROFILES[family] || ctx.s.group.userData.cinematicAtmosphere) return null;
  const profile = ATMOSPHERE_PROFILES[family];
  const group = new THREE.Group();
  group.name = `Third art pass · ${family}`;
  group.userData.decorativeOnly = true;
  ctx.s.group.add(group);
  group.visible = atmosphereEnabled;
  atmosphereGroups.add(group);
  const particles = makeParticles(ctx.area, profile);
  group.add(particles);
  const beams = shouldAddShafts(ctx.area, family) ? makeBeams(ctx.area, profile) : null;
  if (beams) group.add(beams);
  addCinematicFocal(ctx, family, group);
  addCinematicFloorLight(ctx, family, group);
  ctx.s.effects.push((seconds) => {
    particles.material.uniforms.uTime.value = seconds;
    if (beams) beams.material.uniforms.uTime.value = seconds;
  });
  ctx.s.group.userData.cinematicAtmosphere = group;
  return group;
}
