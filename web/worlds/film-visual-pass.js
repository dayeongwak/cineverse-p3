import * as THREE from 'three';

// Additional non-colliding, film-specific authored set dressing. The playable
// buildings, furniture, gates, NPC paths and quest hotspots remain untouched.
const FAMILIES = Object.freeze({
  wizard: new Set(['london', 'alley', 'train', 'school', 'library', 'dungeon', 'forest', 'lake']),
  spirit: new Set(['spiritRoad', 'spiritNight', 'spiritInside', 'spiritBoiler', 'spiritMarsh']),
  emotion: new Set(['inside', 'mind', 'darkMind']),
  mario: new Set(['marioMeadow', 'marioCastle', 'marioJungle', 'marioSpace', 'marioVolcano']),
  frozen: new Set(['arendelle', 'royals', 'snow', 'ice', 'oaken']),
});

const FINISH = {
  wizard: { dark: '#504853', bright: '#dbb887', metal: '#8e7f6e' },
  spirit: { dark: '#673e3c', bright: '#ffbd7a', metal: '#b85948' },
  emotion: { dark: '#7764a7', bright: '#c8e7fb', metal: '#b7a5d5' },
  mario: { dark: '#6d7996', bright: '#f9dfae', metal: '#d38185' },
  frozen: { dark: '#577d9b', bright: '#d8f3fb', metal: '#a4c4dd' },
};
const round = new THREE.SphereGeometry(1, 20, 14);
const crystal = new THREE.OctahedronGeometry(1, 1);

function addMesh(ctx, root, geometry, material, position, scale = [1, 1, 1]) {
  const mesh = ctx.s.mesh(geometry, material, ...position, ...scale, root);
  mesh.castShadow = false;
  return mesh;
}
function shiny(color, strength = .1) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: .24, metalness: .10,
    clearcoat: .70, emissive: color, emissiveIntensity: strength });
}
function setRoot(ctx, family) {
  const root = new THREE.Group();
  root.name = `Movie-specific art finish · ${family}`;
  ctx.s.group.add(root);
  return root;
}
function wizard(ctx, root, c) {
  const { s, area } = ctx;
  // Warm wrought-iron lanterns, aged stone reliefs and hanging banners.
  const height = Math.min(5.7, (area.ceiling ?? 6.6) - .8);
  for (const side of [-1, 1]) {
    const x = side * (area.width / 2 - 1.3);
    for (const z of [-area.depth * .27, area.depth * .27]) {
      s.box(c.metal, x, height - .48, z, .14, .86, .14, root).castShadow = false;
      s.box('#544b4d', x, height - .85, z, .48, .40, .48, root).castShadow = false;
      const lantern = addMesh(ctx, root, round, shiny('#f3cc80', .7),
        [x, height - .87, z], [.14, .18, .14]);
      lantern.name = 'Hogwarts warm lantern';
    }
  }
  if (['great', 'entry', 'stairs', 'library'].includes(area.id)) {
    for (const side of [-1, 1]) {
      const x = side * (area.width / 2 - 1.1);
      for (const z of [-area.depth * .28, area.depth * .28]) {
        s.box(c.dark, x, 3.3, z, .08, 3.4, 1.17, root).castShadow = false;
        s.box(c.bright, x, 5.02, z, .12, .15, 1.33, root).castShadow = false;
      }
    }
  }
}
function spirit(ctx, root, c) {
  const { s, area } = ctx;
  const height = Math.min(5.55, (area.ceiling ?? 6.6) - .62);
  const lanterns = [];
  for (const side of [-1, 1]) {
    const x = side * (area.width / 2 - 1.8);
    for (const z of [-area.depth * .32, 0, area.depth * .32]) {
      const node = new THREE.Group();
      node.position.set(x, height, z);
      root.add(node);
      s.column('#563b33', 0, -.27, 0, .03, .53, node);
      s.column('#a54c48', 0, -.7, 0, .27, .70, node);
      for (const y of [-.31, -1.08]) s.column('#e3b57f', 0, y, 0, .29, .06, node);
      addMesh(ctx, node, round, shiny('#ffd194', .47), [0, -.7, .04], [.21, .28, .17]);
      lanterns.push(node);
    }
  }
  s.effects.push(time => {
    lanterns.forEach((lantern, index) => {
      lantern.rotation.z = Math.sin(time * .9 + index * .73) * .038;
    });
  });
  // Layered vermillion railings on the far wall evoke the bathhouse structure.
  if (['bridge', 'lobby', 'baths', 'office'].includes(area.id)) {
    const z = -area.depth / 2 + 1.2;
    for (let i = -3; i <= 3; i++) s.box('#a34442', i * 1.4, 3.08, z,
      .13, 2.20, .13, root).castShadow = false;
    s.box('#d49b67', 0, 4.12, z, 8.8, .22, .22, root).castShadow = false;
  }
}
function emotion(ctx, root, c) {
  const { s, area } = ctx;
  const colors = ['#fedb8e', '#a8cefa', '#cf99d2', '#eaa0a7', '#b2dfc0'];
  for (const side of [-1, 1]) {
    const x = side * (area.width / 2 - 1.1);
    const z = -area.depth / 2 + 2.15;
    s.column('#8279ad', x, 1.1, z, .43, 2.2, root);
    for (let i = 0; i < 5; i++) {
      const bead = addMesh(ctx, root, round, shiny(colors[i], .58),
        [x + (i - 2) * .21, 2.28 + (i % 2) * .17, z], [.115, .115, .115]);
      bead.name = 'Floating memory orb';
    }
  }
  if (area.id === 'headquarters') {
    const z = -area.depth / 2 + 2.8;
    s.box(c.dark, 0, 2.7, z, 5.75, .28, .40, root).castShadow = false;
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .76;
      addMesh(ctx, root, round, shiny(colors[i % colors.length], .60),
        [x, 3.22, z], [.24, .25, .16]);
    }
  }
}
function mario(ctx, root, c) {
  const { s, area } = ctx;
  const h = Math.min(4.8, (area.ceiling ?? 6.0) - .4);
  for (const side of [-1, 1]) {
    const x = side * (area.width / 2 - 1.6);
    const z = -area.depth * .24;
    s.box(c.metal, x, h - .48, z, .11, 1.0, .11, root).castShadow = false;
    const flag = s.box(side === 1 ? '#e28682' : '#f6dc97',
      x + side * .48, h - .20, z, .93, .55, .09, root);
    flag.rotation.z = -.10 * side;
  }
  if (area.id === 'mushroom' || area.id === 'peachCastle') {
    for (const x of [-area.width / 2 + 3, area.width / 2 - 3]) {
      for (const z of [-area.depth / 2 + 3, area.depth / 2 - 3]) {
        const block = s.box('#efbb72', x, 3.2, z, 1.02, 1.0, 1.02, root);
        block.name = 'Mario decorative brick';
        block.castShadow = false;
        addMesh(ctx, root, round, shiny('#ffe59c', .50),
          [x, 3.35, z + .54], [.13, .13, .035]);
      }
    }
  }
}
function frozen(ctx, root, c) {
  const { s, area } = ctx;
  const color = shiny('#b8edfc', .26);
  for (const side of [-1, 1]) {
    for (const z of [-area.depth / 2 + 3, area.depth / 2 - 3]) {
      const node = new THREE.Group();
      node.position.set(side * (area.width / 2 - 2), .1, z);
      root.add(node);
      for (let i = 0; i < 4; i++) {
        const height = 1.05 + (i % 3) * .43;
        const gem = addMesh(ctx, node, crystal, color,
          [(i - 1.5) * .38, height * .52, (i % 2) * .26],
          [.23, height * .55, .24]);
        gem.rotation.y = i * .42;
      }
    }
  }
  if (area.id === 'iceHall' || area.id === 'ballroom') {
    const z = -area.depth / 2 + 1.2;
    for (let x = -area.width / 2 + 3; x < area.width / 2 - 2; x += 3) {
      s.column(c.metal, x, 2.25, z, .18, 4.5, root);
      addMesh(ctx, root, round, shiny('#d9f4ff', .33), [x, 4.58, z], [.24, .20, .24]);
    }
  }
}
const BUILDERS = { wizard, spirit, emotion, mario, frozen };
export function decorateFilmVisualPass(ctx, family) {
  if (!FAMILIES[family]?.has(ctx.area.theme)) return;
  if (ctx.area.id === 'kingsCross' || ctx.area.id === 'platform') return;
  const root = setRoot(ctx, family);
  BUILDERS[family](ctx, root, FINISH[family]);
  ctx.s.group.userData.filmVisualPass = family;
}
