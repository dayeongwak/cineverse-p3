import * as THREE from 'three';
import { candle, lantern, beam, crystalFacet, softGlow } from './film-props.js';

// Additive, per-film art direction.  Does NOT replace existing locations or quests.
// Keep decorations above walking height or outside the main traversal route.
function mat(color, options = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, metalness: .24, roughness: .31, clearcoat: .57,
    ...options,
  });
}
function face(s, geo, material, pos, scale, rotation) {
  const mesh = s.mesh(geo, material, ...pos, ...scale);
  if (rotation) mesh.rotation.set(...rotation);
  return mesh;
}
const GOLD = mat('#c6a16b', { metalness: .83, roughness: .23 });
const BRASS = mat('#b17d4c', { metalness: .70, roughness: .32 });
const GLASS = mat('#98bed2', { metalness: .08, roughness: .16, transmission: .24, thickness: .12, opacity: .85, transparent: true });
const ICE = mat('#a8dff8', { metalness: .07, roughness: .10, transmission: .24, thickness: .28, clearcoat: 1 });
const WAX = mat('#f3e8cb', { metalness: 0, roughness: .65 });

function hogwarts(ctx) {
  if (ctx.area.id !== 'great') return 0;
  const { s } = ctx;
  let count = 0;
  for (const x of [-7.1, -3.55, 3.55, 7.1]) {
    for (let i = 0; i < 10; i++) {
      const z = -7.2 + i * 1.50;
      // Table goblets are real lathed 3D geometry with a brass PBR finish.
      const shape = new THREE.LatheGeometry([
        new THREE.Vector2(.052, 0), new THREE.Vector2(.12, .028),
        new THREE.Vector2(.045, .09), new THREE.Vector2(.052, .17),
        new THREE.Vector2(.16, .24), new THREE.Vector2(.17, .34),
        new THREE.Vector2(.125, .34), new THREE.Vector2(.10, .25),
      ], 16);
      face(s, shape, GOLD, [x + .24, .965, z], [1, 1, 1]);
      face(s, new THREE.CylinderGeometry(.14, .14, .019, 18), BRASS,
        [x - .23, .973, z - .15], [1, 1, 1]);
      count += 2;
    }
  }
  // Warm side fill creates realistic pools of light without many shadow maps.
  for (const z of [-7, 5]) {
    s.cylinderLight(-9.4, 4.9, z, '#ffcf88', 3.6, 7.5);
  }
  for (const x of [-9.7, 9.7]) {
    for (const z of [-7.2, 1.2, 8.3]) {
      const lattice = face(s, new THREE.TorusGeometry(.39, .032, 6, 24), GOLD,
        [x, 5.98, z], [1, 1.3, 1]);
      lattice.rotation.y = Math.PI / 2;
      count++;
    }
  }
  return count;
}
function spirited(ctx) {
  if (ctx.area.id !== 'bridge') return 0;
  const { s } = ctx;
  let count = 0;
  for (const side of [-1, 1]) {
    for (const z of [-6.4, -2.2, 2.2, 6.4]) {
      lantern(s, side * 3.27, 2.70, z, .36,
        { paper: '#e5a367', frame: '#8c403f', glow: '#ffab62', light: 0 });
      const rod = face(s, new THREE.CylinderGeometry(.025, .025, .56, 10), BRASS,
        [side * 3.27, 3.18, z], [1, 1, 1]);
      rod.castShadow = false;
      count += 2;
    }
  }
  s.cylinderLight(0, 3.35, -8.0, '#fa976a', 4.8, 11);
  return count;
}
function insideOut(ctx) {
  if (ctx.area.id !== 'headquarters') return 0;
  const { s } = ctx;
  let count = 0;
  for (let i = 0; i < 8; i++) {
    const x = -3.12 + i * .89;
    const z = -2.58;
    const bezel = face(s, new THREE.TorusGeometry(.155, .022, 8, 26), GOLD,
      [x, 1.26, z], [1, 1, 1]);
    bezel.rotation.x = Math.PI / 2;
    const light = s.glow(['#edbd75', '#93d2e8', '#e0a2d3', '#a9d6b0'][i % 4],
      x, 1.31, z, .085);
    light.castShadow = false;
    s.effects.push(time => {
      light.scale.setScalar(.075 + .022 * Math.sin(time * 2.2 + i));
    });
    count += 2;
  }
  // Huge translucent memory orb chandelier overhead, away from walk space.
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    const x = Math.cos(angle) * 4.1;
    const z = 3.2 + Math.sin(angle) * 2.0;
    const orb = s.ball(['#f6ca6b', '#e8abc8', '#8bd1e3'][i % 3], x, 7.2, z, .35);
    orb.material = GLASS;
    const glimmer = s.glow('#fff5dc', x - .085, 7.32, z + .17, .064);
    glimmer.castShadow = false;
    s.effects.push(time => { orb.position.y = 7.2 + .13 * Math.sin(time * 1.4 + i * 1.12); });
    count += 2;
  }
  s.cylinderLight(-1.4, 5.5, 1.1, '#eecbff', 3.2, 9);
  return count;
}
function mario(ctx) {
  if (ctx.area.id !== 'mushroom') return 0;
  const { s } = ctx;
  let count = 0;
  const bright = ['#ed5f6c', '#f6c568', '#55b6cb', '#79bf80'];
  for (const side of [-1, 1]) {
    const x = side * 13.1;
    for (const z of [-6.6, 1, 7.2]) {
      // Layered shopping canopies on the sides, leaving the main path clear.
      for (let i = -2; i <= 2; i++) {
        const cloth = face(s, new THREE.PlaneGeometry(1, 1),
          mat(bright[(i + 6) % 4], { metalness: 0, roughness: .87, side: THREE.DoubleSide }),
          [x + i * .59, 2.83, z + .7], [.60, 2.0, 1], [-Math.PI * .26, 0, 0]);
        cloth.castShadow = false;
        count++;
      }
      beam(s, [x - 1.7, 3.1, z + .34], [x + 1.7, 3.1, z + .34], .055, '#f4e2b2');
      count++;
    }
  }
  // Polished gold coins rotate overhead above the market edges.
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const coin = face(s, new THREE.TorusGeometry(.19, .06, 8, 24), GOLD,
      [side * (6.4 + i * 1.1), 2.4 + (i % 2) * .28, -1.9], [1, 1, 1]);
    s.effects.push(time => { coin.rotation.y = Math.sin(time * 1.2 + i) * .27; });
    count++;
  }
  s.cylinderLight(-12.2, 4.1, 6.4, '#ffe0ab', 2.7, 9);
  return count;
}
function frozen(ctx) {
  if (ctx.area.id !== 'market') return 0;
  const { s } = ctx;
  let count = 0;
  // Arendelle's northern-European palette: teal spires, timber, icy highlights.
  for (const z of [-10.7, -4.1, 2.6, 9.4]) {
    const x = -8.44;
    const roofY = 5.45;
    face(s, new THREE.ConeGeometry(.76, 2.7, 8),
      mat('#477c80', { metalness: .45, roughness: .33 }),
      [x, roofY + 1.43, z], [1, 1, 1]);
    face(s, new THREE.CylinderGeometry(.75, .75, .16, 8), GOLD,
      [x, roofY + .08, z], [1, 1, 1]);
    for (const side of [-1, 1]) {
      const pane = face(s, new THREE.PlaneGeometry(.45, .67), GLASS,
        [x + side * .99, 3.2, z], [1, 1, 1]);
      pane.rotation.y = side * Math.PI / 2;
      count++;
    }
    count += 2;
  }
  for (const z of [-8.6, 1.8, 9.7]) {
    const shard = crystalFacet(s, -3.18, 1.06, z, .33, .74, .33, '#a2dcee');
    shard.material = ICE;
    shard.castShadow = false;
    softGlow(s, '#cbf1ff', -3.18, 1.10, z, 1.36, .32);
    count++;
  }
  s.cylinderLight(-6.0, 4.8, 5.1, '#ffdaad', 3.1, 9.2);
  return count;
}

export function decorateCinematicDetails(ctx, world) {
  const operations = { wizard: hogwarts, spirit: spirited, emotion: insideOut, mario, frozen };
  const details = operations[world]?.(ctx) ?? 0;
  ctx.s.group.userData.cinematicDetails = { world, area: ctx.area.id, details };
  return details;
}
