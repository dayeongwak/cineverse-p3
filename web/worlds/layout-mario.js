import { addPeachCastleCraftPass } from './film-hero-craft-pass.js';

import * as THREE from 'three';
import { area, end, layout, link, stop } from './layout-model.js';
import { archFrame, archShape, carpet, propMarker, round } from './architecture.js';
import { barrel, contactShade, emblem, flag, mushroomCrown, ribbonStar, waterfall } from './mario-props.js';
import { buildRainbowTrack } from './mario-kart.js';
import { PEACH_CASTLE } from './peach-castle-entry.js';
import { addPeachFilmArchitecture } from './film-reference-architecture.js';
import { addPeachThroneFilmMaterialPass } from './film-hero-material-pass.js';
import { addPeachCastleDepth } from './cinematic-geometry-pass.js';
import { addPeachCastleHeroDetails } from './hero-scene-detail-pass.js';
import { decoratePeachThrone, buildPeachGallery, buildPeachTraining, buildBowserKeep } from './mario-royal-expansion.js';

const white = '#fff9f3';
const stone = '#f4d7e6';
const coral = '#e34b74';
const forest = '#277f51';
const warmGold = '#f0b54c';
const grass = '#35a844';

function blocks(ctx, width, depth, x, z, palette, topY = .018) {
  const cells = palette.map(() => []);
  for (let i = 0; i < width; i++)for (let j = 0; j < depth; j++) {
    const px = x + (i - (width - 1) / 2) * .97, pz = z + (j - (depth - 1) / 2) * .91;
    cells[(3 * i + j * 2 + (i * j) % 3) % palette.length].push([px, topY, pz]);
  }
  cells.forEach((row, i) => { if (row.length) ctx.s.repeatBoxes(palette[i], [.953, .031, .896], row); });
}

function turret(ctx, root, x, y, z, r, h, roofColor = coral) {
  const { s } = ctx;
  s.column(stone, x, y + h * .45, z, r, h * .90, root);
  s.column('#dfbd97', x, y + .184, z, r * 1.09, .368, root);
  s.column(white, x, y + h * .84, z, r * 1.12, .205, root);
  s.column(stone, x, y + h * .924, z, r * 1.13, .245, root);
  const roof = s.mesh(new THREE.LatheGeometry([
    [0, 0], [r * 1.142, 0], [r, .21], [r * .623, h * .24], [r * .24, h * .48], [.035, h * .67],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 30), s.paint(roofColor), x, y + h * .98, z, 1, 1, 1, root);
  roof.material.roughness = .52;
  s.column('#ffcf75', x, y + h * 1.65, z, .049, .61, root);
  flag(s, root, x, y + h * 1.70 + .42, z, '#dc587c', r * .96);
  s.box('#6d658b', x, y + h * .59, z + r * .989, .256, .72, .047, root);
  s.box(white, x, y + h * .598, z + r * 1.007, .04, .70, .053, root);
}


function palaceWindow(ctx, root, x, y, z, {
  width = .82,
  height = 1.56,
  rotationY = 0,
  color = '#8ed0ff',
} = {}) {
  const { s } = ctx;
  const pane = new THREE.Group();
  pane.position.set(x, y, z);
  pane.rotation.y = rotationY;
  root.add(pane);
  const glass = s.mesh(archShape(width, height), s.paint(color, true), 0, 0, 0, 1, 1, 1, pane);
  glass.castShadow = false;
  // The window now sits within a raised stone jamb instead of appearing as a
  // blue sticker on the exterior wall. The arch is decorative, not collidable.
  archFrame(ctx, pane, width, height, '#f8e8c7', .12);
  s.box('#d7baa3', 0, -.06, .075, width + .42, .12, .19, pane).castShadow=false;
  s.box(white, 0, height * .38, .034, .07, height * .72, .05, pane).castShadow=false;
  s.box(white, 0, height * .44, .034, width * .81, .06, .05, pane).castShadow=false;
}

function battlements(s, root, { x = 0, z = 0, y = 0, span = 5, depth = .42, count = 7, axis = 'x', color = white }) {
  if (count < 2) count = 2;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1) - .5;
    const px = axis === 'x' ? x + t * span : x;
    const pz = axis === 'z' ? z + t * span : z;
    s.box(color, px, y, pz, axis === 'x' ? .48 : depth, .34, axis === 'x' ? depth : .48, root);
  }
}

function castleFront(ctx) {
  const { s } = ctx;
  const root = new THREE.Group();
  root.name = 'Peach Castle plaza palace';
  root.position.set(0, 0, PEACH_CASTLE.rootZ);
  s.group.add(root);

  // Thin visual footing, NOT an invisible collider spanning the entire palace.
  // The old large solid made the doorway/side paths physically inaccessible.
  s.box('#d8c29b', 0, .045, .8, 22.8, .09, 14.4, root).castShadow = false;
  s.box('#f6e9d7', 0, .095, .8, 21.8, .025, 13.4, root).castShadow = false;
  s.box('#ceb38e', 0, .018, .8, 23.8, .036, 15.4, root).castShadow = false;

  for (const side of [-1, 1]) {
    // Long side wings so the castle reads as a full 3D building from oblique views.
    s.box(stone, side * 5.85, 2.12, .05, 6.2, 4.24, 8.8, root);
    s.solid(side * 5.85, PEACH_CASTLE.rootZ + .05, 6.2, 8.8, 4.24);
    s.box('#e1c49f', side * 5.85, .36, .05, 6.3, .72, 8.96, root);
    s.box(white, side * 5.85, 4.42, .05, 6.24, .31, 8.9, root);
    s.roof('#de5463', side * 5.85, 5.15, .10, 6.7, 1.4, 9.1, root);

    // Corner towers: front and rear.
    turret(ctx, root, side * 9.85, 0, 4.45, 1.36, 5.72);
    s.solid(side * 9.85, PEACH_CASTLE.rootZ + 4.45, 2.52, 2.52, 5.72);
    turret(ctx, root, side * 9.85, 0, -4.35, 1.36, 5.72);
    s.solid(side * 9.85, PEACH_CASTLE.rootZ - 4.35, 2.52, 2.52, 5.72);
    // Mid towers connect the keep to the wings.
    turret(ctx, root, side * 4.15, 2.85, -3.55, .97, 3.08, '#e26b75');

    // Front windows.
    palaceWindow(ctx, root, side * 4.65, 2.6, 4.52);
    palaceWindow(ctx, root, side * 6.85, 2.6, 4.52);
    // Side windows.
    palaceWindow(ctx, root, side * 8.82, 2.5, 1.55, { rotationY: side * Math.PI / 2, width: .70, height: 1.44 });
    palaceWindow(ctx, root, side * 8.82, 2.5, -1.35, { rotationY: side * Math.PI / 2, width: .70, height: 1.44 });
    palaceWindow(ctx, root, side * 8.82, 2.5, -4.45, { rotationY: side * Math.PI / 2, width: .70, height: 1.44 });
    // Rear windows.
    palaceWindow(ctx, root, side * 5.25, 2.6, -4.32, { rotationY: Math.PI });
    palaceWindow(ctx, root, side * 6.95, 2.6, -4.32, { rotationY: Math.PI });

    battlements(s, root, { x: side * 5.85, z: 4.22, y: 4.73, span: 5.6, count: 8 });
    battlements(s, root, { x: side * 5.85, z: -4.22, y: 4.73, span: 5.6, count: 8 });
  }

  // Central keep with full depth.
  s.box(stone, 0, 5.1, -.72, 7.6, 5.8, 7.45, root);
  // Central keep lower walls leave a real passage-sized gap at the entrance.
  for (const side of [-1, 1]) {
    s.box(stone, side * 2.78, 1.27, 3.05, 1.95, 2.54, .66, root);
    s.solid(side * 2.78, PEACH_CASTLE.rootZ + 3.05, 1.95, .66, 2.54);
    s.box(stone, side * 3.64, 1.27, -.75, .30, 2.54, 7.3, root);
    s.solid(side * 3.64, PEACH_CASTLE.rootZ - .75, .30, 7.3, 2.54);
  }
  s.box(stone, 0, 1.27, -4.14, 7.6, 2.54, .55, root);
  s.solid(0, PEACH_CASTLE.rootZ - 4.14, 7.6, .55, 2.54);
  s.box('#e3c7a5', 0, 2.25, 1.55, 7.72, .88, 3.0, root);
  s.box(white, 0, 7.9, -.62, 7.75, .34, 7.6, root);
  s.roof('#e05f70', 0, 8.92, -.72, 8.5, 2.25, 8.25, root);
  s.column('#f1c769', 0, 10.38, -.74, .11, .66, root);
  const crest = emblem(s, root, '♛', '#c85584', 0, 6.18, 3.12, 1.06);
  crest.name = 'Peach Castle crest';

  // Front gate and recessed porch.
  const porch = new THREE.Group();
  porch.position.set(0, 0, 4.18);
  root.add(porch);
  // Keep the castle entry flush with the plaza floor: the previous raised block
  // looked like a step and made the doorway feel visually disconnected.
  s.box('#e8d7bc', 0, .055, .55, 5.4, .11, 1.26, porch);
  s.box('#f3e8d0', 0, .095, .55, 4.72, .03, .96, porch).castShadow = false;
  archFrame(ctx, porch, 4.38, 3.58, '#fff1ce', .24);
  // Dark inner vestibule gives the arch actual depth behind the open leaves.
  const vestibule = s.box('#80666b', 0, 1.34, -.36, 3.85, 2.65, .07, porch);
  vestibule.castShadow = false;
  s.box('#b28d7a', 0, 2.79, .11, 4.08, .19, .94, porch).castShadow = false;
  const doorMaterial = new THREE.MeshPhysicalMaterial({ color: '#8c4a2f', roughness: .52, clearcoat: .14 });
  const castleDoorHinges=[];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 1.89, .1, .15);
    hinge.rotation.y = 0; // closed at first; opens on approach
    porch.add(hinge);
    castleDoorHinges.push(hinge);
    const door = s.mesh(new THREE.BoxGeometry(1, 1, 1), doorMaterial, -side * .88, 1.26, 0, 1.76, 2.52, .14, hinge);
    door.name = 'Peach castle oak door';
    door.castShadow = false;
    for (const y of [.65, 1.91]) {
      const panel = s.box('#b36d45', -side * .88, y, .082, 1.30, .86, .032, hinge, 'wood');
      panel.castShadow = false;
      s.box('#d2a35c', -side * .88, y, .106, 1.18, .042, .016, hinge, 'metal').castShadow = false;
    }
    const knob = s.ball('#f4d38e', -side * 1.46, 1.20, .12, .082, .082, .04, hinge);
    knob.castShadow = false;
    const latch = s.box('#c99d63', -side * 1.34, 1.20, .10, .16, .028, .014, hinge, 'metal');
    latch.castShadow = false;
  }
  (s.group.userData.autoDoors??=[]).push({
    gate:{x:PEACH_CASTLE.doorX,z:PEACH_CASTLE.useZ,floor:0},
    kind:'hinge',hinges:castleDoorHinges,open:0
  });
  s.box('#eee0c2', 0, .03, .28, 3.76, .04, .74, porch).castShadow = false;

  // Rear volume so the castle still looks complete from behind.
  s.box(stone, 0, 2.12, -5.15, 12.8, 4.24, 2.5, root);
  s.solid(0, PEACH_CASTLE.rootZ - 5.15, 12.8, 2.5, 4.24);
  s.box(white, 0, 4.42, -5.15, 12.76, .31, 2.48, root);
  battlements(s, root, { x: 0, z: -5.15, y: 4.72, span: 11.9, count: 14 });
  palaceWindow(ctx, root, -2.0, 2.55, -6.44, { width: .76, height: 1.42, rotationY: Math.PI });
  palaceWindow(ctx, root, 2.0, 2.55, -6.44, { width: .76, height: 1.42, rotationY: Math.PI });

  // Central side windows for full silhouette when circling the plaza.
  palaceWindow(ctx, root, -3.92, 5.28, 1.8, { rotationY: -Math.PI / 2, width: .72, height: 1.48 });
  palaceWindow(ctx, root, -3.92, 5.28, -1.9, { rotationY: -Math.PI / 2, width: .72, height: 1.48 });
  palaceWindow(ctx, root, 3.92, 5.28, 1.8, { rotationY: Math.PI / 2, width: .72, height: 1.48 });
  palaceWindow(ctx, root, 3.92, 5.28, -1.9, { rotationY: Math.PI / 2, width: .72, height: 1.48 });

  for (const side of [-1, 1]) {
    s.column(warmGold, side * 3.15, .42, 5.05, .21, .84, root);
    s.glow('#ffe7b2', side * 3.15, 1.04, 5.05, .22, root);
    // Royal planters make the entry unmistakable without obstructing the way.
    s.column('#d6b692', side * 5.2, .29, 5.75, .62, .57, root);
    s.ball('#68aa70', side * 5.2, .87, 5.75, .58, .68, .56, root).castShadow = false;
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      s.ball(i % 2 ? '#ffd6de' : '#fff1af',
        side * 5.2 + Math.cos(angle) * .35, 1.12,
        5.75 + Math.sin(angle) * .35, .09, .09, .09, root).castShadow = false;
    }
  }

  // Wrap-around walks so the castle is visually grounded in the square.
  for (const side of [-1, 1]) {
    s.box('#ead2ad', side * 14.0, .045, -.15, 2.6, .055, 12.8, root).castShadow = false;
  }
  s.box('#ead2ad', 0, .045, -7.45, 24.7, .055, 2.0, root).castShadow = false;

  // Layered pink-and-cream movie silhouette without changing colliders/doors.
  addPeachFilmArchitecture(root);
  addPeachCastleDepth(root);
  addPeachCastleHeroDetails(root, s.effects);

  // Location markers are metadata only; no giant floating labels in the view.
  propMarker(ctx, '피치 성 정문 · E로 입장', PEACH_CASTLE.doorX, PEACH_CASTLE.useZ, '#ffc1d9');
}

function cottage(ctx, x, z, accent, spots, yaw) {
  const { s } = ctx;
  const root = new THREE.Group();
  root.name = 'Mushroom house';
  root.position.set(x, 0, z);
  root.rotation.y = yaw;
  s.group.add(root);
  s.solid(x, z, 3.66, 3.58, 2.8);
  contactShade(root, .13, .039, .24, 5.0, 4.65);
  s.ball('#d5b38a', 0, .933, 0, 1.83, 1.66, 1.6, root);
  s.column('#d5a875', 0, .135, 0, 1.60, .27, root);
  mushroomCrown(s, root, 0, 2.1, -.04, 2.32, 1.65, accent, spots);
  const door = s.mesh(archShape(.79, 1.38), s.paint('#a7654e'), 0, .12, 1.548, 1, 1, 1, root);
  door.castShadow = false;
  const surround = new THREE.Group();
  surround.position.set(0, .12, 1.55);
  root.add(surround);
  archFrame(ctx, surround, .80, 1.28, '#d6a56e', .115);
  s.ball('#e4b04f', .212, .59, 1.588, .050, .059, .028, root);
  for (const side of [-1, 1]) {
    s.ball('#f0be7d', side * 1.07, 1.14, 1.236, .44, .43, .13, root);
    s.ball('#80cde3', side * 1.07, 1.14, 1.328, .309, .290, .046, root);
    s.box('#fff4ce', side * 1.07, 1.14, 1.373, .044, .51, .042, root);
  }
  return root;
}

function aerialLandscape(ctx) {
  const { s } = ctx;
  for (const [i, x, y, z, scale] of [
    [0, -26, 2, -24, 3.3], [1, 24, 4, -28, 4.0], [2, -15, 3, -36, 2.9],
    [3, 14, 8, -48, 3.72], [4, -34, 7, -43, 3.7], [5, 34, 2, -22, 3.9],
  ]) {
    const island = new THREE.Group();
    island.position.set(x, y, z);
    s.group.add(island);
    const sides = ['#689b5c', '#579c58', '#4a8d54'];
    s.ball(sides[i % 3], 0, -scale * .56, 0, scale, scale * .95, scale * .84, island);
    s.ball('#64b64a', 0, .015, 0, scale * 1.05, scale * .224, scale * .85, island);
    s.column('#ead7b0', -.11, scale * .56, 0, scale * .15, scale * .82, island);
    mushroomCrown(s, island, 0, scale * .97, 0, scale * .53, scale * .50, i % 2 ? '#f69e69' : '#ed7785', '#fef0c6');
    if (i < 4) waterfall(s, x + scale * .56, y - scale * .75, z + scale * .68, scale * .31, scale * 2.03);
  }
  for (const [i, x, y, z] of [[0, 8, 14, -31], [1, -16, 16, -34], [2, -28, 10, -20], [3, 28, 15, -39]]) {
    const puffs = new THREE.Group();
    puffs.position.set(x, y, z);
    s.group.add(puffs);
    for (let j = 0; j < 5; j++) {
      s.ball('#f8f1df', (j - 2) * 1.13, Math.sin(j * .93) * .61, 0, 1.77, .75 + Math.sin(j) * .14, 1.05, puffs).castShadow = false;
    }
    s.effects.push(t => { puffs.position.x = x + Math.sin(t * .25 + i) * .86; });
  }
}

function flowerBeds(ctx) {
  const { s } = ctx;
  for (const side of [-1, 1]) {
    for (const z of [5.0, -3.6]) {
      const x = side * 16.5;
      s.column('#bc9b72', x, .19, z, .92, .38);
      s.column('#eac9a1', x, .40, z, .98, .08);
      s.ball('#328c38', x, .57, z, .83, .35, .79);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, gx = x + Math.sin(a) * .61, gz = z + Math.cos(a) * .61;
        s.glow(['#ffdc78', '#ff9cb6', '#fcf3c3'][i % 3], gx, .76, gz, .112).castShadow = false;
      }
    }
  }
}

function village(ctx) {
  const { s } = ctx;
  // Central radial plaza is a floor treatment, not a collection of blockers.
  blocks(ctx, 8, 39, 0, -.15, ['#bd8547', '#d39b54', '#b97737', '#ce9550']);
  blocks(ctx, 38, 4, 0, 3.65, ['#c48a48', '#ba7c3b', '#d09a57']);
  // Peach crest mosaic and warm paving bands anchor the approach.
  s.column('#fff0cd', 0, .027, 3.0, 2.34, .025).castShadow = false;
  s.column('#f0bbc6', 0, .050, 3.0, 1.87, .018).castShadow = false;
  s.column('#f8d77f', 0, .064, 3.0, 1.07, .013).castShadow = false;
  for (const side of [-1, 1]) {
    s.box('#e7b88a', side * 4.12, .035, 2.1, .17, .055, 13.1).castShadow = false;
    for (const z of [-1.6, 2.4, 6.4, 10.1]) {
      s.box('#fff0c9', side * 4.12, .061, z, .36, .03, .36).castShadow = false;
    }
  }
  castleFront(ctx);
  cottage(ctx, -12.73, 7.4, '#e52636', '#f9dfa8', .65);
  cottage(ctx, 12.14, 8.46, '#2676e3', '#f1dba5', -.84);
  cottage(ctx, -17.3, -4.95, '#ef911f', '#f3dfaa', 1.25);
  cottage(ctx, 17.1, -6.52, '#9855cd', '#eed39a', -.96);
  cottage(ctx, -18.55, -11.18, '#e15a42', '#f0d3a0', .91);
  for (const [x, z, color] of [[-17.6, 11.0, '#fb814e'], [17.0, 11.6, '#e95d76'], [17.5, -10.4, '#f2b75a']]) {
    s.column('#e2d3ae', x, 1.12, z, .41, 2.24);
    mushroomCrown(s, s.group, x, 2.27, z, 1.51, 1.22, color, '#fff0cb');
    s.solid(x, z, .88, .88, 2.24);
  }
  flowerBeds(ctx);
  round(ctx, '#bc824e', -6.12, .391, 6.80, 1.39, .78, .77, .12);
  s.solid(-6.12, 6.80, 1.39, .77, .782);
  const x = 9.8, z = 1.4;
  s.column('#c59576', x, .235, z, 2.04, .47);
  s.column('#edce8e', x, .508, z, 1.98, .10);
  s.column('#5ecbd9', x, .572, z, 1.84, .038).material = s.paint('#73d8e6', true);
  s.ball('#80d4e4', x, .947, z, .88, .06, .88).material = s.paint('#a0edee', true);
  s.column('#e6b98a', x, .89, z, .35, .64);
  s.glow('#d4fcf5', x, 1.35, z, .16);
  s.solid(x, z, 4.04, 4.04, .84);
  s.particles({ color: '#d5fff6', count: 35, size: .115, opacity: .7, origin: [x, .64, z], span: [1.75, 1.21, 1.31], speed: .83 });
  propMarker(ctx, '버섯 마을 분수', x, z, '#86e6ed');
  for (const side of [-1, 1]) {
    for (const z of [9.93, -3.06]) {
      const postX = side * (8.0 + (z < 0 ? 1.44 : 0));
      s.column('#bc8c68', postX, 1.26, z, .099, 2.52);
      s.glow('#fff1ae', postX, 2.59, z, .103);
      flag(s, s.group, postX, 2.83, z, side < 0 ? '#e95665' : '#f2b554', .78);
    }
  }
}

function throneRoom(ctx) {
  const { s } = ctx;
  for (const side of [-1, 1]) {
    for (const z of [-8.22, -3.58, 1.18, 6.0]) {
      s.column('#ead0c4', side * 10.45, 2.97, z, .403, 5.95);
      s.column(white, side * 10.45, .24, z, .632, .48);
      s.column('#ddbd86', side * 10.45, 5.86, z, .621, .232);
      s.solid(side * 10.45, z, 1.24, 1.24, 5.95);
      const pane = new THREE.Group();
      pane.position.set(side * 13.12, 2.0, z);
      pane.rotation.y = -side * Math.PI / 2;
      s.group.add(pane);
      archFrame(ctx, pane, 2.6, 4.6, '#fff0b9', .18);
      s.mesh(archShape(2.6, 4.62), s.paint('#5bb3ec', true), 0, 0, .021, 1, 1, 1, pane);
      for (const stripe of [-.84, 0, .84]) s.box('#f8e4ce', stripe, 1.83, .036, .075, 3.64, .053, pane);
      ribbonStar(s, 0, 3.28, .081, .50, '#fff1a6', pane);
      s.box('#3f65a0', side * 12.5, 6.85, z, .36, 2.1, 2.78);
    }
  }
  carpet(ctx, 0, 1.03, 4.1, 21.2, '#be3457', '#eec587');
  s.box('#f0daaf', 0, .11, -9.69, 7.65, .22, 4.64);
  s.box('#bc95a3', 0, .26, -10.43, 6.36, .30, 3.46);
  for (const x of [-2.46, 2.46]) {
    s.column('#dab277', x, .93, -10.43, .13, 1.15);
    s.glow('#ffe7a0', x, 1.68, -10.43, .22);
  }
  const throne = s.group;
  s.box('#da9e60', 0, 1.25, -10.87, 2.07, 1.08, 1.40, throne);
  round(ctx, '#db6d94', 0, 2.31, -11.31, 1.68, 2.44, .34, .24);
  round(ctx, '#f3a5c5', 0, 1.48, -10.65, 1.64, .31, 1.18, .12);
  ribbonStar(s, 0, 3.01, -11.121, .44, '#fff1b8', throne);
  s.solid(0, -10.88, 2.11, 1.38, 3.53);
  s.label('피치 성 알현실', 0, 4.9, -12.78, 7.1, '#fff0d1');
  propMarker(ctx, '피치의 왕좌', 0, -10.7, '#edabd4');
  decoratePeachThrone(ctx);
  addPeachThroneFilmMaterialPass(s.group);
  addPeachCastleCraftPass(s.group);
}

function jungle(ctx) {
  const { s } = ctx;
  // A single ground layer behind the arena. Avoid overlapping thin tile
  // meshes at almost the same Y, which made the floor shimmer (Z-fighting).
  s.box('#9a7855', 0, -.065, 1, 6.2, .08, 31.0).castShadow = false;
  for (let i = 0; i < 11; i++) {
    const x = -27 + i * 5.45, z = -24 - i % 3 * 3.3, h = 5.2 + (i * 2.6) % 6.4;
    s.ball(i % 2 ? '#619864' : '#58916a', x, 2.8, z, 5.8, h, 4.6).castShadow = false;
    s.ball('#77b779', x - 1.71, 1.22 + h * .84, z + .6, 3.4, 2.28, 2.8).castShadow = false;
  }
  for (const [x, z, h] of [[-15, -4, 8.15], [-14, 9, 6.62], [14, -6.4, 7.4], [14.3, 8.4, 8.91], [-11.7, -12.45, 8.3], [10.9, -12.45, 9.2]]) {
    s.column('#805234', x, h / 2, z, .73, h);
    const crown = s.ball('#237d42', x, h - .35, z, 3.12, 2.28, 2.46);
    crown.castShadow = false;
    s.ball('#4ca33c', x + .84, h + .66, z + .6, 2.25, 1.53, 1.88).castShadow = false;
    for (const side of [-1, 1]) {
      const root = s.box('#9b6e43', x + side * .94, .24, z, 1.92, .45, .47);
      root.rotation.y = side * .35;
    }
    s.solid(x, z, 1.47, 1.47, h);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (8.9 + i % 3 * 1.1), z = -13 + i * 3.2;
      const bush = s.ball(i % 2 ? '#61af62' : forest, x, .43, z, 1.21, .67, 1.00);
      bush.castShadow = false;
      s.ball('#e8bf54', x + .43, .75, z + .42, .17, .254, .17);
    }
  }
  const span = 13.0, depth = 10.2;
  s.box('#a36541', 0, -.019, -3.1, span, .056, depth);
  // A calm timber deck replaces the overlapping patchwork tile layers.
  // Top of base = Y .009; plank bottoms = Y .014, so no Z-fighting.
  // Instancing keeps the stadium floor to three draw calls.
  const deckShades = ['#c79666', '#d3a270', '#bd895c'];
  const deckRows = deckShades.map(() => []);
  for (let row = 0; row < 11; row++) {
    deckRows[row % deckShades.length].push([0, .0415, -7.62 + row * .91]);
  }
  deckRows.forEach((positions, index) => {
    s.repeatBoxes(deckShades[index], [12.78, .055, .85], positions);
  });
  for (const side of [-1, 1]) {
    for (const z of [-7.47, 1.66]) {
      s.column('#85593b', side * 6.9, 2.08, z, .35, 4.2);
      s.column('#deb179', side * 6.9, 3.18, z, .4, .27);
      s.solid(side * 6.9, z, .78, .78, 4.2);
      flag(s, s.group, side * 6.9, 4.48, z, side < 0 ? '#e26259' : '#eeae60', 1.11);
    }
    for (const z of [4.44, 5.63, 6.69]) barrel(s, s.group, side * 5.24, .49, z, .47);
    for (let tier = 0; tier < 4; tier++) {
      const x = side * (8.56 + tier * .76), h = .43 + tier * .43;
      s.box('#885f44', x, h * .5, -3.99, .78, h, 8.92);
      s.box('#be8a58', x, h + .054, -3.99, .82, .108, 8.99);
    }
    s.solid(side * 9.7, -3.99, 3.08, 8.99, 1.9);
  }
  s.box('#6f563f', 0, 4.24, -7.55, 14.23, .581, .75);
  emblem(s, s.group, 'DK', '#853731', 0, 4.10, -7.12, 1.42);
  for (const x of [-14.5, 14.52]) {
    s.box('#777f63', x, 2.69, -15.69, 5.03, 5.38, 3.58);
    waterfall(s, x, 3.56, -13.80, 3.23, 6.90);
    s.ball('#73bcb5', x, .11, -11.65, 2.60, .18, 1.45);
  }
  propMarker(ctx, '콩 왕국 경기장', 0, -2.1, '#f0c17c');
}

function rainbow(ctx) {
  const { s } = ctx;
  buildRainbowTrack(ctx);
  s.box('#372d60', 0, -.062, 26.55, 13.55, .216, 18.45);
  blocks(ctx, 13, 17, 0, 27.8, ['#7a6cc1', '#8070c7', '#6e61af', '#877ac7']);
  for (const side of [-1, 1]) {
    for (const z of [18.40, 21.76, 25.12, 28.49, 31.9]) {
      s.column('#d3b3ef', side * 6.43, .43, z, .085, .86);
      s.glow('#f2ddfc', side * 6.43, .93, z, .147);
    }
  }
  for (const [i, x, y, z, r] of [[0, -35, 7, -26, 7.8], [1, 34, 13, -33, 5.6], [2, -33, 17, -45, 4.6], [3, 25, 14, 22, 3.5]]) {
    const planet = s.ball(['#9463d4', '#f093ae', '#667fd9', '#7ec5e8'][i], x, y, z, r, r, r);
    planet.material = s.paint(['#925ad3', '#f2a2c2', '#7387e1', '#6cbad9'][i], true);
    planet.castShadow = false;
    if (i === 0 || i === 1) {
      const ring = s.mesh(new THREE.RingGeometry(r * 1.21, r * 1.61, 64), new THREE.MeshBasicMaterial({
        color: i === 0 ? '#d6aafb' : '#ffe1b5', transparent: true, opacity: .64, side: THREE.DoubleSide,
      }), x, y, z, 1, 1, 1);
      ring.rotation.set(1.14, i ? .69 : -.4, .31);
      ring.castShadow = false;
    }
  }
  const points = [];
  for (let i = 0; i < 200; i++) {
    const a = i * 2.399963 + Math.sin(i) * .16, radius = 32 + (i * .59) % 41;
    points.push(Math.sin(a) * radius, -7 + i * .613 % 36, Math.cos(a) * radius);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const starField = new THREE.Points(stars, new THREE.PointsMaterial({ color: '#f6e8ff', size: .162 }));
  s.group.add(starField);
}

function darkLands(ctx) {
  const { s } = ctx;
  const lava = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 coord;
      void main(){
        float wave=sin(coord.x*35.+coord.y*18.+time*1.6);
        float n=cos(coord.y*31.-time*1.8+wave*1.7);
        float hot=pow(max(0.,1.-abs(wave*.63+n*.46)*2.6),3.);
        gl_FragColor=vec4(mix(vec3(.52,.046,.034),vec3(1.,.56,.055),hot*.83),1.);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
  const pool = s.mesh(new THREE.PlaneGeometry(38, 30.9), lava, 0, .007, 0, 1, 1, 1);
  pool.rotation.x = -Math.PI / 2;
  pool.castShadow = false;
  s.effects.push(t => { lava.uniforms.time.value = t; });
  for (const side of [-1, 1]) {
    if (side < 0) {
      // A return route from Bowser's airship crosses the western lava field.
      // The previous one-piece 31m lava collider sealed the entire doorway,
      // so the opposite view existed but the walk-through was impossible.
      for (const z of [-8.85, 8.85]) {
        s.solid(side * 11.88, z, 14.32, 13.3, 0);
        s.box('#523e53', side * 4.8, .34, z, .89, .67, 13.3);
      }
      const airshipBridge=s.box('#584151', -11.85, .109, 0, 14.9, .165, 4.4);
      airshipBridge.castShadow=false;
      for (const railZ of [-2.17, 2.17]) {
        s.box('#a37a72', -11.85, .36, railZ, 14.9, .46, .19).castShadow=false;
      }
    } else {
      s.solid(side * 11.88, 0, 14.32, 31, 0);
      s.box('#523e53', side * 4.8, .34, 0, .89, .67, 31);
    }
    for (let i = 0; i < 9; i++) {
      const x = side * (6.7 + (i % 3) * 4.05), z = -13.8 + i * 3.44, h = 1.6 + (i * 1.8) % 3.56;
      const rock = s.mesh(new THREE.CylinderGeometry(.73, 1.0, h, 6), s.paint('#513e54'), x, h * .49, z, 1.27, 1, 1.47);
      rock.rotation.y = i * .72;
      s.glow('#ff9b59', side * 5.26, .69, z, .115);
    }
  }
  blocks(ctx, 9, 34, 0, 0, ['#786373', '#88717b', '#6c5367', '#936c70']);
  const black = '#45334a', red = '#9d4450';
  for (const x of [-5.94, 5.94]) {
    s.column(black, x, 2.61, -13.36, 2.44, 5.24);
    s.column(red, x, 5.25, -13.36, 2.60, .504);
    s.cone('#583149', x, 6.88, -13.36, 2.35, 2.8);
    s.glow('#ff9159', x, 5.49, -12.35, .247);
    s.box(black, x, 1.4, -12.74, 4.71, 2.86, 2.02);
  }
  s.box(black, 0, 4.67, -14.55, 9.08, 3.34, 1.4);
  // Keep entrance leaves closed until the player approaches the fortress.
  const fortressDoorHinges=[];
  for (const sign of [-1, 1]) {
    const hinge=new THREE.Group();
    hinge.position.set(sign*2.55,0,-13.71);
    s.group.add(hinge);
    const door=s.box('#342b32',-sign*1.18,1.65,0,2.38,3.18,.18,hinge);
    door.name='Bowser fortress automatic door';
    fortressDoorHinges.push(hinge);
  }
  (s.group.userData.autoDoors??=[]).push({
    gate:{x:0,z:-13.12,floor:0},kind:'hinge',hinges:fortressDoorHinges,open:0
  });
  for (const x of [-2.35, -1.22, 1.22, 2.35]) s.cone('#f1cb99', x, 3.80, -13.67, .30, .74).rotation.z = Math.PI;
  s.particles({ color: '#ffae77', count: 76, size: .122, opacity: .65, origin: [0, .45, 1.3], span: [24, 4.5, 25], up: true, speed: .38 });
  propMarker(ctx, '쿠파의 요새', 0, -12.46, '#ffa275');
}

const pipe = { style: 'pipe', mode: 'ride', effect: 'pipe', width: 3.05 };

export const marioLayout = layout('mushroom', [
  area('mushroom', '버섯 왕국 · 피치 성 광장', [42, 36], [1, 1], 'marioMeadow', village, {
    spawn: [0, 8.72], framing: { pitch: .145, distance: 9.05 }, camera: [0, 5.8, 13.2], cameraLook: [0, 4.4, -12], cast: {
      toad: [stop(2.05, 7.78, 'greet', 0), stop(2.05, 4.95, 'greet')],
      mario: [stop(-2.16, 5.05, 'look', 0), stop(-2.16, 2.78, 'greet')],
    },
  }),
  area('peachCastle', '피치 성 알현실', [27, 26], [1, 0], 'marioCastle', throneRoom, {
    indoor: true, ceiling: 10.8, spawn: [0, 8.83], entryInset: 4.15, framing: { pitch: .14, distance: 7.45 }, cast: {
      peach: [stop(1.98, -6.36, 'greet', 0), stop(2.08, -8.12, 'write', 0)],
    },
  }),
  area('jungle', '정글 왕국 · 콩 경기장', [36, 34], [2, 1], 'marioJungle', jungle, {
    spawn: [0, 10.94], cast: {
      dk: [stop(1.79, .16, 'greet', 0), stop(2.55, 1.82, 'look', 0)],
    },
  }),
  area('rainbow', '레인보우 로드', [240, 190], [3, 0], 'marioSpace', rainbow, {
    spawn: [.14, 27.50], platform: [13.6, 24, 0, 25], walkBounds: { x: [-6.24, 6.24], z: [13.86, 35.77] },
    cast: { pitToad: [stop(-3.23, 21.70, 'trade', 0), stop(-3.23, 23.8, 'look', 0)] },
  }),
  area('darklands', '다크 랜드 · 쿠파 요새', [38, 31], [3, 2], 'marioVolcano', darkLands, {
    spawn: [0, 9.63], cast: {
      bowser: [stop(0, -6.57, 'argue', 0), stop(0, -8.68, 'look', 0)],
      koopa: [stop(-2.34, 1.25, 'carry', 0), stop(-2.34, 5.66, 'look', Math.PI)],
      luigi: [stop(2.35, -1.75, 'look', 0), stop(2.35, 1.94, 'greet', 0)],
    },
  }),
  area('peachGallery', '피치 성 왕실 갤러리', [26, 24], [0, 0], 'marioCastle', buildPeachGallery, {
    indoor: true, ceiling: 8.0, spawn: [0, 7.0], framing: { pitch: .18, distance: 7.2 },
  }),
  area('peachTraining', '피치의 훈련장', [28, 24], [0, 1], 'marioMeadow', buildPeachTraining, {
    spawn: [0, 7.0], framing: { pitch: .24, distance: 9.0 },
  }),
  area('bowserKeep', '쿠파 성 왕좌 홀', [30, 26], [4, 2], 'marioVolcano', buildBowserKeep, {
    indoor: true, ceiling: 8.1, spawn: [0, 9.7], framing: { pitch: .19, distance: 8.2 },
  }),
], [
  link(end('mushroom', 'N'), end('peachCastle', 'S'), { width: 5.24, style: 'gate' }),
  link(end('mushroom', 'E', 3.65), end('jungle', 'W', 7.25), pipe),
  link(end('jungle', 'S', 4.35), end('rainbow', 'S'), pipe),
  link(end('jungle', 'E', .95), end('darklands', 'S'), pipe),
  link(end('peachCastle', 'N', 8.0), end('peachGallery', 'S', 8.0), { width: 3.6, style: 'gate' }),
  link(end('mushroom', 'W', 5.0), end('peachTraining', 'E', 4.0), { width: 4.0, style: 'gate' }),
  link(end('darklands', 'N'), end('bowserKeep', 'S'), { width: 4.2, style: 'gate' }),
]);
