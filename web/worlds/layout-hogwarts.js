import { addGreatHallCraftPass } from './film-hero-craft-pass.js';
import { addTalkingSortingHat } from './talking-sorting-hat.js';

import * as THREE from 'three';
import { trainBody } from './train-boarding.js';
import { addHogwartsFilmArchitecture, addGreatHallFilmArchitecture } from './film-reference-architecture.js';
import { addHogwartsHallDepth, addHogwartsExteriorDepth } from './cinematic-geometry-pass.js';
import { addGreatHallHeroDetails } from './hero-scene-detail-pass.js';
import { addGreatHallFilmMaterialPass } from './film-hero-material-pass.js';
import { buildKingsCrossRailway, buildMagicPlatformRailway, STATION_RAIL_OPENINGS } from './railway-set.js';
import { area, end as gate, link, layout, stop } from './layout-model.js';
import {
  archFrame, archShape, cabinet, carpet, chandelier, facade, house,
  panel, paving, pole, propMarker, round, table, tree, water
} from './architecture.js';

function privet(ctx) {
  const { s } = ctx;
  paving(ctx, 0, 0, 5.7, ctx.area.depth, '#6e6c69');
  for (const x of [-10, 10]) for (const z of [-7, 5]) {
    house(ctx, x, z, 5.8, 4.3, 4.5, { wall: '#9c7665', roof: '#61534e', texture: 'brick' });
    s.box('#75856a', x, .69, z + 3.9, 5.81, 1.18, .64);
  }
  propMarker(ctx, '프리벳가 4번지', -10, -7);
  pole(ctx, 4.20, 3, 3.95, '#ffe6ba');
}

function london(ctx) {
  const { s } = ctx;
  paving(ctx, 0, 0, 6, 26, '#67666a');
  for (const x of [-10.4, 10.4]) for (const [i, z] of [-8.4, 1.0, 9.35].entries()) {
    house(ctx, x, z, 5.05, 4.3, 5.22 + i * .52, { wall: i % 2 ? '#a48473' : '#8b7771', roof: '#53545c', texture: 'brick' });
  }
  facade(ctx, 'alley', { width: 14, height: 6.4, color: '#7b665b' });
  propMarker(ctx, '리키 콜드런 뒷문', 0, -9.1);
  for (const x of [-4, 4]) pole(ctx, x, 7.0, 3.45);
}

function alley(ctx) {
  const { s } = ctx;
  paving(ctx, 0, 0, 6.35, 24, '#857463');
  for (const [i, z] of [-7.9, 0.3, 7.9].entries()) {
    const aside = [-8.7, 8.7];
    for (const [j, x] of aside.entries()) {
      house(ctx, x, z, 4.36, 4.39, 5.23 + ((i + j) % 3) * .5, { wall: ['#907568', '#8d767c', '#927859'][(i + j) % 3], roof: '#554959', texture: 'brick' });
    }
  }
  facade(ctx, 'bank', { width: 9.7, height: 7.76, color: '#b4ac9b', roof: '#77726d' });
  for (const x of [-3.75, 3.75]) pole(ctx, x, 3.4, 2.65);
}

function wands(ctx) {
  const { s } = ctx;
  cabinet(ctx, 0, -5.65, 9.3, { rows: 6 });
  cabinet(ctx, -4.35, -2.7, 2.4, { rows: 4 });
  table(ctx, 1.85, -2.55, 3.57, 1.05, 1.1);
  for (let i = 0; i < 8; i++) s.box(i % 2 ? '#b6936b' : '#86674d', .51 + i * .38, 1.17, -2.48, .256, .071, .64);
  chandelier(ctx, 0, 3.9, -1, 1.28);
  carpet(ctx, 0, 3.1, 3.56, 7.4, '#9c6260');
}

function bank(ctx) {
  const { s } = ctx;
  carpet(ctx, 0, 1.9, 4.3, 14.6, '#84605c');
  for (const x of [-5.6, 5.6]) {
    for (const z of [-5.1, -1, 3.2, 7.35]) {
      s.column('#d7c8b4', x, 3.96, z, .38, 7.92);
      table(ctx, x * .78, z, 2.23, 1.11, 1.3, '#8d7a65');
    }
  }
  for (const z of [-4.2, 1.2, 6.0]) chandelier(ctx, 0, 5.25, z, 1.71);
  propMarker(ctx, '은행 카운터', 5.6, -1);
}

function train(ctx, engine = true) {
  const { s } = ctx;
  const z = engine ? -5.2 : 4;
  s.box('#534b4d', 0, .078, z, ctx.area.width - .6, .12, 3.85);
  const sleepers = Array.from({ length: 24 }, (_, i) => [-ctx.area.width / 2 + 1.2 + i * (ctx.area.width - 2.4) / 23, .13, z]);
  s.repeatBoxes('#786257', [.53, .105, 2.43], sleepers, true);
  for (const off of [-1.0, 1]) s.box('#a19a92', 0, .188, z + off, ctx.area.width - .5, .071, .069);
  for (const x of (engine ? [] : [-11, -4.74])) {
    s.wall('#802f36', x, 1.69, z, 5.77, 2.72, 2.43);
    s.box('#584953', x, 3.15, z, 5.92, .26, 2.62);
    for (let i = 0; i < 5; i++) {
      const window = s.box('#ecbf90', x - 1.99 + i * .95, 1.96, z + 1.239, .71, .66, .064);
      window.material = s.paint('#d5a77d', true);
    }
  }
  if (engine) {
    const boiler = s.column('#993a3e', -7.18, 1.66, z, 1.14, 4.79);
    boiler.rotation.z = Math.PI / 2;
    s.solid(-7.18, z, 4.79, 2.43, 2.8);
    trainBody(ctx, -7.18, z, 4.79, 2.43);
    s.column('#3b383e', -8.33, 2.88, z, .33, 1.28);
    s.particles({ color: '#f3e2d9', count: 30, size: .23, opacity: .29, origin: [-8.33, 3.32, z], span: [1.4, 2.51, 1.23], speed: .16, up: true });
  }
  for (const x of [-9, 0, 9]) pole(ctx, x, 3.1, 3.72);
  propMarker(ctx, '열차', 5.6, z);
}

function kingsCross(ctx) {
  buildKingsCrossRailway(ctx);
}

function enchantedPlatform(ctx) {
  // The two interactive coaches are built in createTrainBoards().
  // Do not add a third overlapping, noninteractive old train body here.
  buildMagicPlatformRailway(ctx);
}

function hogsmeade(ctx) {
  train(ctx);
  house(ctx, -8.9, 6.3, 4.9, 3.9, 3.43, { wall: '#987d65', roof: '#575663' });
  for (const [x, z] of [[6.2, 7.6], [10.2, 4.9], [-11, -9.8]]) tree(ctx, x, z, 1.86);
}

function boathouse(ctx) {
  const { s } = ctx;
  for (const side of [-1, 1]) {
    water(ctx, side * 8.64, -4.0, 12.55, 13.3, '#526c86');
    for (const z of [-6.6, -3.1, 4.1]) {
      const boat = round(ctx, '#73564c', side * 4.63, .40, z, 1.54, .46, 3.02, .23);
      boat.rotation.y = side * .16;
      s.glow('#efd098', side * 4.63, .86, z - .4, .107);
    }
    tree(ctx, side * 7.56, 7.0, 2.8);
  }
  paving(ctx, 0, 4.3, 4.6, 13, '#8c8372');
  for (let i = 0; i < 16; i++)s.box('#826a56', 0, .075, -10 + i * .74, 4.35, .134, .706);
  for (const x of [-2.22, 2.22]) for (const z of [-8.8, -4.8, -.84]) pole(ctx, x, z, 1.61);
  propMarker(ctx, '신입생이 타는 나룻배', 0, -9.85);
}

function lake(ctx) {
  const { s } = ctx;
  for (const x of [-10.25, 10.25]) water(ctx, x, 0, 15.1, ctx.area.depth - 2.0, '#546d89');
  paving(ctx, 0, 0, 4.97, ctx.area.depth, '#776e5e');
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 === 0 ? -1 : 1) * 6.47, z = -9 + i * 5.7;
    const boat = round(ctx, '#73564c', x, .41, z, 1.39, .49, 3.41, .22);
    boat.rotation.y = i * .39;
    s.glow('#fde0a6', x, .89, z - .48, .12);
  }
  facade(ctx, 'entry', { width: 15, height: 9.7, color: '#86776b', roof: '#514a60', levels: 3 });
  for (const x of [-12.1, -7.9, 7.9, 12.1]) {
    const h = Math.abs(x) > 10 ? 10.7 : 13.4;
    s.column('#796c64', x, h / 2, -12.2, 1.39, h);
    s.cone('#514a5c', x, h + 1.61, -12.2, 1.77, 3.58);
  }
}

function entry(ctx) {
  const { s } = ctx;
  carpet(ctx, 0, -.8, 3.4, 18, '#97736b');
  for (const x of [-8.6, 8.6]) for (const z of [-5.15, 0, 5.15]) {
    s.column('#ae9b86', x, 4.4, z, .434, 8.8);
    s.box('#977c65', x, .17, z, 1.0, .35, .81);
    s.glow('#fbce80', x * .95, 3.06, z, .135);
  }
  for (const x of [-4.05, 4.05]) chandelier(ctx, x, 5.32, -5.0, 1.4);
}

function greatHall(ctx) {
  const { s } = ctx;
  carpet(ctx, 0, 0, 3.1, 22.0, '#65514c', '#a58a74');
  for (const [i, x] of [-7.1, -3.55, 3.55, 7.1].entries()) {
    table(ctx, x, -.28, 1.24, 15.2, .91);
    for (const side of [-1, 1]) {
      const bench = s.box('#47332b', x + side * .94, .47, -.28, .36, .111, 14.95);
      bench.castShadow = false;
    }
    const plates = Array.from({ length: 15 }, (_, j) => [x, .953, -7.04 + j * .97]);
    s.repeatBoxes('#c4ad89', [.43, .052, .32], plates);
    s.box(['#944c48', '#53776e', '#526883', '#c19c63'][i], x, 4.59, -13.51, 1.41, 3.18, .171);
  }
  table(ctx, 0, -10.23, 12.8, 1.61, 1.08);
  const moonlight = s.paint('#526f8c', true);
  for (const x of [-10.77, 10.77]) for (const z of [-8.9, -3.7, 1.5, 6.7]) {
    const root = new THREE.Group();
    root.position.set(x, 1.81, z);
    root.rotation.y = -Math.sign(x) * Math.PI / 2;
    s.group.add(root);
    const w = 2.35, h = 5.64;
    archFrame(ctx, root, w, h, '#9f8a72', .23);
    s.mesh(archShape(w, h), moonlight, 0, 0, -.02, 1, 1, 1, root).castShadow = false;
    for (const shift of [-.64, 0, .64]) {
      s.box('#514f59', shift, 2.35, .063, .062, 4.70, .057, root);
    }
    for (const y of [.66, 1.60, 2.54, 3.48, 4.42]) {
      s.box('#514f59', 0, y, .072, 2.29, .064, .057, root);
    }
  }
  for (let i = 0; i < 33; i++) {
    const x = -7.65 + (i % 7) * 2.53, z = -8.3 + Math.floor(i / 7) * 3.8, y = 5 + (i % 4) * .38;
    const candle = s.column('#f0deaf', x, y, z, .044, .43);
    const fire = s.glow('#ffc274', x, y + .256, z, .074);
    candle.castShadow = false;
    s.effects.push(time => { fire.position.y = y + .256 + Math.sin(time * 4 + i) * .012; });
  }
  for (let i = 0; i < 53; i++) {
    const x = -8.7 + (i * 1.421) % 17.4, z = -12.9 + (i * 1.785) % 25.8;
    s.glow(i % 4 ? '#a3bacb' : '#e4d0ac', x, 9.92, z, .023 + (i % 3) * .016);
  }
  propMarker(ctx, '교수석', 0, -10.2);
  // Bright floating wax candles: two instanced draw calls, zero new lights.
  addGreatHallFilmArchitecture(s.group);
  addHogwartsHallDepth(s.group);
  addGreatHallHeroDetails(s.group, s.effects);
  addGreatHallFilmMaterialPass(s.group);
  addGreatHallCraftPass(s.group);
  addTalkingSortingHat(ctx);
}

function library(ctx) {
  const { s } = ctx;
  for (const z of [-8, -4.2, -.1, 4.3]) {
    cabinet(ctx, -6.48, z, 4.9, { rows: 6 });
    cabinet(ctx, 6.48, z, 4.9, { rows: 6 });
  }
  table(ctx, -3.35, 7.7, 2.60, 1.55, .99);
  table(ctx, 3.35, 7.7, 2.60, 1.55, .99);
  for (const x of [-3.35, 3.35]) s.box('#d9c39f', x, 1.04, 7.7, .58, .069, .57);
  for (const z of [-4.8, 2.2, 8.36]) chandelier(ctx, 0, 5.2, z, 1.25);
  propMarker(ctx, '서가 열람 통로', 0, 0);
}

function charms(ctx) {
  for (const x of [-5, 5]) for (const z of [-5, 0, 5]) table(ctx, x, z, 2.44, 1.31);
  table(ctx, 0, -7.25, 3.8, 1.32);
  const feather = ctx.s.ball('#ede5ce', 0, 1.78, -6.98, .092, .37, .061);
  feather.rotation.z = .42;
  feather.name = 'Hogwarts wand lesson feather';
  ctx.s.effects.push(t => {
    if (feather.userData.wandLessonActive) return;
    feather.position.y = 1.8 + .47 * Math.sin(t * 1.5);
    feather.rotation.y = t * .6;
  });
  chandelier(ctx, 0, 4.3, 0, 1.43);
  propMarker(ctx, '부유 주문 연습대', 0, -7.1);
}

function potions(ctx) {
  const { s } = ctx;
  cabinet(ctx, 0, -9.2, 13, { rows: 5, books: false });
  for (const x of [-5.6, 5.6]) for (const z of [-5.3, -.4, 4.3]) {
    table(ctx, x, z, 2.15, 1.8, .97);
    s.column('#454148', x, 1.30, z, .52, .65);
    s.column('#a4a979', x, 1.629, z, .43, .038);
  }
  s.particles({ color: '#d9c08c', count: 24, size: .22, opacity: .29, origin: [-5.6, 1.63, -5.3], span: [.93, 2.62, .93], speed: .21, up: true });
  for (const x of [-5.82, 5.82]) pole(ctx, x, 7.3, 2.55);
}

function chamber(ctx) {
  const { s } = ctx;
  carpet(ctx, 0, 0, 3.5, 11.1, '#6f535c');
  const mirror = new THREE.Group();
  mirror.position.set(0, 0, -6.24);
  s.group.add(mirror);
  const surface = s.mesh(archShape(2.58, 4.71),
    new THREE.MeshPhysicalMaterial({ color: '#a1b8cf', metalness: .73, roughness: .13, clearcoat: .90 }),
    0, 0, .16, 1, 1, 1, mirror);
  surface.name = '소망의 거울';
  archFrame(ctx, mirror, 2.58, 4.71, '#c6a477', .37);
  s.wall('#8d7763', 0, .128, -6.25, 2.78, .26, .81);
  for (const x of [-4.26, 4.26]) pole(ctx, x, -3.1, 3.06);
  propMarker(ctx, '소망의 거울', 0, -5.8);
}

function corridor(ctx) {
  const { s } = ctx;
  for (const x of [-5.18, 5.18]) for (const z of [-4.2, .1, 4.5]) pole(ctx, x, z, 2.54);
  const body = round(ctx, '#71645f', 1.7, 1.03, -5.19, 2.36, 1.78, 1.95, .42);
  body.castShadow = true;
  for (let i = 0; i < 3; i++) {
    const x = .74 + i * .90;
    s.ball('#866f61', x, 1.82, -4.31, .53, .55, .46);
    s.ball('#a58c74', x, 1.66, -3.98, .26, .24, .25);
    for (const side of [-1, 1]) s.ball('#4e4242', x + side * .16, 1.92, -3.95, .045);
  }
  s.solid(1.7, -5.16, 2.42, 1.97, 2.29);
  propMarker(ctx, '플러피와 함정문', 1.53, -5.3);
}

function stairs(ctx) {
  const { s } = ctx;
  const floors = ctx.area.floors;
  const stairSpecs = [
    { from: 0, to: 1, x: -4.37, z: 8.76, yaw: 0, length: 18.10, steps: 24 },
    { from: 1, to: 2, x: 4.36, z: -9.34, yaw: Math.PI, length: 18.10, steps: 24 },
  ];
  for (const [i, y] of floors.entries()) {
    const z = i === 1 ? -10.36 : 10.22;
    s.box('#a29684', 0, y - .11, z, ctx.area.width - .41, .22, 5.67);
    s.box('#9d8068', 0, y + .062, z, 14.1, .11, 4.83);
    if (i > 0) {
      const railZ = i === 1 ? -7.55 : 7.50;
      for (const x of [-8, 0, 8]) {
        s.box('#aa967b', x, y + .48, railZ, 2.64, .90, .16);
      }
    }
    for (const x of [-10.8, 10.8]) for (const z of [-6.3, -1.4, 3.5]) {
      panel(ctx, { x, y: y + 1.91, z, w: 1.07, h: 1.72, face: x < 0 ? Math.PI / 2 : -Math.PI / 2, color: '#ac8967' });
      const figure = s.ball(i === 1 ? '#9b6f60' : '#76887f', x * .986, y + 1.96, z, .061, .46, .28);
      figure.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
  for (const spec of stairSpecs) {
    const root = new THREE.Group();
    root.position.set(spec.x, floors[spec.from], spec.z);
    root.rotation.y = spec.yaw;
    s.group.add(root);
    const tread = spec.length / spec.steps;
    const rise = (floors[spec.to] - floors[spec.from]) / spec.steps;
    for (let i = 0; i < spec.steps; i++) {
      s.box(i % 3 ? '#a29380' : '#afa18c', 0, (i + 1) * rise - .113, -(i + .5) * tread, 2.38, .23, tread + .028, root);
      if (i % 3 === 0) for (const x of [-1.10, 1.10]) {
        s.column('#866c55', x, (i + 1) * rise + .43, -(i + .5) * tread, .045, .87, root);
      }
    }
    const climb = Math.atan(rise / tread);
    for (const x of [-1.13, 1.13]) {
      const rail = s.box('#886f57', x, (floors[spec.to] - floors[spec.from]) / 2 + .91, -spec.length / 2,
        .089, .105, Math.hypot(spec.length, floors[spec.to] - floors[spec.from]), root);
      rail.rotation.x = climb;
    }
    spec.root = root;
  }
  ctx.stairs = {
    floors, links: stairSpecs, decks: [null,
      { x: [-11.8, 11.8], z: [-12.99, -7.56] }, { x: [-11.8, 11.8], z: [7.52, 12.99] },
    ]
  };
  propMarker(ctx, '회전 계단', 0, 7.0);
}

function keysRoom(ctx) {
  const { s } = ctx;
  const keys = [];
  for (let i = 0; i < 23; i++) {
    const x = -7.5 + (i * 2.799) % 15, y = 2.2 + (i % 6) * .51, z = -7 + (i * 3.111) % 13.5;
    const body = s.box('#d8b47c', x, y, z, .058, .33, .073);
    keys.push({ body, x, y, z, i });
    for (const off of [-1, 1]) {
      const wing = s.ball('#d2c7b8', 0, .104, off * .142, .026, .11, .17, body);
      wing.scale.set(.64, .67, .85);
    }
  }
  s.effects.push(t => {
    for (const k of keys) {
      k.body.position.set(k.x + Math.sin(t * 1.4 + k.i) * .64, k.y + .33 * Math.sin(t * 2 + k.i), k.z);
      k.body.rotation.y = t * .9 + k.i;
    }
  });
  carpet(ctx, 0, 0, 3.2, 13.8, '#726168');
}

function chess(ctx) {
  const { s } = ctx;
  for (const parity of [0, 1]) {
    const positions = [];
    for (let x = 0; x < 8; x++)for (let z = 0; z < 8; z++)if ((x + z) % 2 === parity) {
      positions.push([-5.43 + x * 1.55, .052, -5.43 + z * 1.55]);
    }
    s.repeatBoxes(parity ? '#63575e' : '#cec0b2', [1.53, .051, 1.53], positions);
  }
  for (const [i, [x, z]] of [[-5, -5], [-2, -4], [2, -4], [5, -5], [-5, 3], [4, 3]].entries()) {
    const color = i < 4 ? '#626269' : '#bab0a2';
    s.column(color, x, .54, z, .46, 1.08);
    s.column(color, x, 1.56, z, .31, 1.36);
    s.ball(color, x, 2.28, z, .366, .47, .31);
    s.solid(x, z, 1, 1, 2.7);
  }
}

function relic(ctx) {
  const { s } = ctx;
  carpet(ctx, 0, 0, 3.28, 10.9, '#6d5260');
  s.column('#a78e75', 0, .64, -2.58, .7, 1.29);
  s.solid(0, -2.58, 1.4, 1.4, 1.3);
  const ruby = s.mesh(new THREE.OctahedronGeometry(.23), s.paint('#d25162', true), 0, 1.66, -2.58, 1, .82, 1);
  s.effects.push(t => { ruby.rotation.y = t * .54; ruby.position.y = 1.66 + .055 * Math.sin(t * 1.7); });
  for (const x of [-4.2, 4.2]) pole(ctx, x, -2.1, 2.85);
  propMarker(ctx, '마법사의 돌', 0, -2.58, '#df7f82');
}

function grounds(ctx) {
  const {s}=ctx;
  for (const [x, z] of [[-15, -9], [-11, 6], [11, -10], [14, 7], [-14, 10]]) tree(ctx, x, z, 2.4);
  paving(ctx, 0, 0, 3.5, ctx.area.depth, '#9b9473');
  // Readable three-dimensional Hogwarts silhouette behind the existing real
  // entrance gate: asymmetric heights, side walls and faceted pitched roofs.
  // Everything is outside the walkable court; no invisible colliders or extra
  // point lights are added, and the gate remains the only entrance trigger.
  const castle=new THREE.Group();
  castle.name='Hogwarts exterior massing';
  s.group.add(castle);
  for(const side of [-1,1]){
    const h=side<0?8.8:10.2;
    const x=side*10.7;
    s.box('#897b70',x,h*.5,-17.3,6.4,h,5.4,castle,'stone');
    s.box('#b6a38c',x,h+.09,-17.3,6.5,.2,5.5,castle,'stone');
    s.roof(side<0?'#4f4c59':'#555364',x,h+1.14,-17.3,6.7,2.15,5.7,castle);
    const tx=side*(side<0?15.2:16.1);
    const th=side<0?14.2:16.1;
    s.column('#80736b',tx,th*.5,-18.9,1.26,th,castle,'stone');
    s.cone('#4d5264',tx,th+1.78,-18.9,1.55,3.5,castle);
    // Recessed, warm windows in the side wings (not glowing blobs).
    for(const xx of [x-side*1.35,x+side*.85])for(const y of [3.3,5.65]){
      const pane=s.box('#d2b381',xx,y,-14.54,.35,.82,.07,castle,'glass');
      pane.castShadow=false;
      s.box('#665c5a',xx,y,-14.47,.04,.86,.08,castle,'wood').castShadow=false;
    }
  }

  // Central keep and usable ceremonial arch. The playable entrance is the
  // existing automatic gate to 'entry', now on the courtyard's north side.
  // The central keep is split around the doorway, not a solid wall blocking it.
  for(const side of [-1,1]) {
    s.box('#88786f',side*3.28,5.5,-17.8,3.25,11.0,6.3,castle,'stone');
    s.box('#b8a690',side*3.28,11.12,-17.8,3.3,.22,6.42,castle,'stone');
  }
  s.box('#88786f',0,8.65,-17.8,3.35,4.7,6.3,castle,'stone');
  s.roof('#545564',0,12.6,-17.8,10.3,2.8,6.8,castle);
  // Shallow forward stone arch and carved columns frame the functional doors.
  const entranceArch=new THREE.Group();
  entranceArch.name='Hogwarts main entrance arch';
  entranceArch.position.set(0,0,-14.20);
  castle.add(entranceArch);
  archFrame(ctx,entranceArch,3.9,5.05,'#bba68c',.28);
  for(const side of [-1,1]) {
    s.column('#aa9581',side*2.28,2.08,-14.14,.33,4.16,castle,'stone');
    s.box('#cdb89b',side*2.28,4.27,-14.14,.88,.34,.65,castle,'stone');
    s.box('#a9967f',side*2.28,.24,-14.10,.93,.48,.67,castle,'stone');
  }
  // Pointed lancet windows on each side of the door.
  for(const xx of [-3.18,3.18])for(const y of [3.62,6.14,8.52]){
    const pane=s.box('#c5ad8b',xx,y,-14.53,.54,1.20,.08,castle,'glass');
    pane.castShadow=false;
    s.box('#635b5d',xx,y,-14.47,.07,1.22,.10,castle,'stone');
  }
  s.box('#7f736c',0,15.8,-18.5,3.3,6.0,3.1,castle,'stone');
  s.cone('#4d5162',0,19.8,-18.5,1.8,4.5,castle);
  for(const sx of [-5.1,5.1]){
    s.column('#85776f',sx,10.0,-18.1,.98,9.0,castle,'stone');
    s.cone('#4c5160',sx,14.8,-18.1,1.18,3.2,castle);
  }
  addHogwartsFilmArchitecture(castle);
  addHogwartsExteriorDepth(castle);
  // The gate and door leaves were created by roomBoundary() and remain
  // interactive; this surrounding facade does not intercept the doorway.
  facade(ctx, 'entry', { width: 14, height: 8.8 });
  const entranceGate=ctx.area.gates.find(g=>g.target==='entry');
  const entranceDoor=(s.group.userData.autoDoors??[]).find(d=>d.gate===entranceGate);
  if(entranceDoor){
    for(const hinge of entranceDoor.hinges??[])hinge.name='호그와트 정문 자동문';
  }
}

function hut(ctx) {
  house(ctx, -6.5, -3.55, 7.5, 5.9, 4.77, { wall: '#998874', roof: '#645854', texture: 'stone' });
  facade(ctx, 'hutRoom', { width: 8.6, height: 5.7, levels: 1 });
  for (const [x, z] of [[-10, -7], [-8, 7], [9, 7], [9, -7]]) tree(ctx, x, z, 2.04);
  for (let i = 0; i < 6; i++)ctx.s.ball('#c9875c', 3.1 + i * .66, .34, 4.1, .28, .33, .27);
}

function hutRoom(ctx) {
  table(ctx, 0, -3.8, 5.0, 2.2, 1.1);
  cabinet(ctx, 4.89, -5.35, 3.05, { rows: 4, books: false });
  ctx.s.wall('#807367', -3.75, 1.29, -5.9, 2.38, 2.6, 1.31);
  ctx.s.glow('#eeac68', -3.75, .55, -5.11, .40);
  pole(ctx, -4.3, 1, 2.34);
}

function forest(ctx) {
  for (let i = 0; i < 25; i++) {
    const side = i % 2 ? -1 : 1, z = -ctx.area.depth / 2 + 2.3 + (i * 2.338) % (ctx.area.depth - 4.2);
    tree(ctx, side * (3.8 + (i * 1.173) % 7.4), z, 1.55 + (i % 5) * .41);
  }
  paving(ctx, 0, 0, 3.38, ctx.area.depth, '#757762');
}

function quidditch(ctx) {
  const { s } = ctx;
  paving(ctx, 0, 0, 18.5, 22, '#75896a');
  for (const x of [-12.2, 12.2]) for (const [i, z] of [-8.2, 0, 8.2].entries()) {
    const h = 4.71 + i * .57;
    s.wall('#8b785f', x, h / 2, z, 2.13, h, 2.65);
    s.roof(['#9b635c', '#687a8b', '#9a895c'][i], x, h + .84, z, 2.55, 1.76, 3.1);
    s.box('#baaa86', x, h - .69, z + 1.36, 1.12, .76, .1);
  }
  for (const z of [-10.6, 10.6]) for (const [i, x] of [-4.05, 0, 4.05].entries()) {
    const h = i === 1 ? 7.11 : 5.64;
    s.column('#ad946e', x, h / 2, z, .091, h);
    s.mesh(new THREE.TorusGeometry(.78, .093, 10, 32), s.paint('#d4b57f'), x, h, z, 1, 1, 1);
  }
}

const expressDoors = [-.7, 5.35].map(x => ({ x, z: -5.2, length: 5.77, depth: 2.43 }));

export const hogwartsLayout = layout('kingsCross', [
  area('privet', '프리벳가 4번지', [31, 25], [0, 4], 'london', privet),
  area('london', '런던 거리', [32, 26], [1, 4], 'london', london),
  area('alley', '다이애건 앨리', [29, 27], [1, 3], 'alley', alley),
  area('wands', '올리밴더 가게', [13, 15], [0, 3], 'library', wands, { indoor: true }),
  area('bank', '그린고트 은행', [19, 22], [0, 2], 'school', bank, { indoor: true, ceiling: 9.3 }),
  area('kingsCross', '킹스크로스', [88, 45], [2, 4], 'train', kingsCross, { indoor: true, ceiling: 8.5, spawn: [30.4, 10.0], walkHeight: .36, camera: [30.4, 3.8, 14], railOpenings: { N: STATION_RAIL_OPENINGS, S: STATION_RAIL_OPENINGS } }),
  area('platform', '9와 ¾번 승강장', [33, 26], [3, 4], 'train', enchantedPlatform, { indoor: true, ceiling: 8.6, trainDoors: expressDoors, walkHeight: .36, railOpenings: { E: [{ offset: -5.2, width: 3.80 }], W: [{ offset: -5.2, width: 3.80 }] } }),
  area('station', '호그스미드역', [33, 27], [4, 4], 'lake', hogsmeade, { trainDoors: expressDoors }),
  area('launch', '검은 호수 남쪽 선착장', [30, 23], [5, 4], 'lake', boathouse),
  area('lake', '검은 호수 성 아래 선착장', [38, 29], [4, 3], 'lake', lake),
  area('entry', '호그와트 입구 홀', [23, 26], [4, 2], 'school', entry, { indoor: true, ceiling: 9.0 }),
  area('great', '대연회장', [22, 28], [5, 2], 'school', greatHall, {
    indoor: true, ceiling: 10.5, cast: {
      harry: [stop(-1.68, 3.4, 'book'), stop(-1.68, -3.7, 'wand')],
      ron: [stop(5.32, 4.7, 'eat'), stop(5.32, -3.31, 'eat')],
      mcgonagall: [stop(7.95, -10.2, 'wand'), stop(7.95, -6.75, 'look')],
      dumbledore: [stop(-7.97, -10.2, 'book'), stop(-7.97, -6.77, 'look')],
    }
  }),
  area('stairs', '움직이는 대계단', [24, 26], [4, 1], 'school', stairs,
    { indoor: true, ceiling: 13.9, floors: [0, 4.4, 8.8], floorLabels: ['1층', '2층', '3층'] }),
  area('library', '호그와트 도서관', [23, 22], [3, 0], 'library', library,
    {
      indoor: true, floorLabel: '2층', cast: {
        hermione: [stop(1.85, -5.6, 'book'), stop(1.85, .3, 'book')],
        pince: [stop(-3.1, 3.9, 'book'), stop(-3.1, -4.2, 'carry')],
      }
    }),
  area('charms', '마법 주문 교실', [19, 20], [2, 0], 'school', charms,
    { indoor: true, floorLabel: '2층', cast: { flitwick: [stop(2.2, -5.2, 'wand'), stop(2.2, .8, 'wand')] } }),
  area('dungeon', '지하 마법 약 교실', [22, 22], [5, 3], 'dungeon', potions,
    { indoor: true, floorLabel: '지하', cast: { snape: [stop(-2.8, -5.45, 'stoke'), stop(-2.8, 3.4, 'write')] } }),
  area('corridor', '3층 금지된 복도', [18, 19], [5, 1], 'dungeon', corridor, { indoor: true, floorLabel: '3층' }),
  area('mirror', '소망의 거울 방', [14, 17], [6, 2], 'school', chamber, { indoor: true }),
  area('keys', '날아다니는 열쇠 방', [20, 20], [6, 1], 'dungeon', keysRoom, { indoor: true, floorLabel: '지하' }),
  area('chess', '마법사 체스 방', [24, 22], [6, 0], 'dungeon', chess, { indoor: true, floorLabel: '지하' }),
  area('relic', '마법사의 돌 제단', [16, 15], [5, 0], 'dungeon', relic, { indoor: true, floorLabel: '지하' }),
  area('grounds', '호그와트 교정', [36, 29], [3, 2], 'forest', grounds),
  area('hut', '해그리드 오두막 앞', [27, 23], [2, 2], 'forest', hut),
  area('hutRoom', '해그리드 오두막 내부', [15, 16], [1, 2], 'library', hutRoom, { indoor: true }),
  area('forest', '금지된 숲', [30, 32], [2, 1], 'forest', forest),
  area('pitch', '퀴디치 경기장', [33, 31], [3, 1], 'forest', quidditch),
], [
  link(gate('privet', 'E'), gate('london', 'W')),
  link(gate('london', 'N'), gate('alley', 'S'), { style: 'brick' }),
  link(gate('london', 'E'), gate('kingsCross', 'W'), { style: 'gate', width: 3.6 }),
  link(gate('alley', 'W', 2.9), gate('wands', 'S'), { style: 'gate' }),
  link(gate('alley', 'N'), gate('bank', 'S'), { style: 'gate', width: 4 }),
  link(gate('kingsCross', 'N', 30.4), gate('platform', 'S', 0, { style: 'passage' }), { style: 'brick', effect: 'magic', width: 2.73 }),
  link(gate('platform', 'E', -5.2), gate('station', 'S'), { style: 'rail', mode: 'ride', label: '호그와트 급행열차', effect: 'train' }),
  link(gate('station', 'N', -11.8), gate('launch', 'S'), { width: 3.53 }),
  link(gate('launch', 'N'), gate('lake', 'S'), { style: 'boat', mode: 'ride', label: '검은 호수 나룻배', effect: 'boat' }),
  link(gate('lake', 'N'), gate('entry', 'S'), { style: 'gate', width: 4.3 }),
  link(gate('entry', 'E', 1), gate('great', 'S'), { style: 'gate', width: 4.4 }),
  link(gate('entry', 'N', -4.37), gate('stairs', 'S', -4.37), { style: 'gate', width: 3.2 }),
  link(gate('entry', 'W', -5.1), gate('dungeon', 'S'), { style: 'gate', width: 2.5 }),
  link(gate('entry', 'W', 5.1), gate('grounds', 'N', 0), { style: 'gate', width: 3.9 }),
  link(gate('stairs', 'N', -4.37, { floor: 1, floorY: 4.4 }), gate('library', 'S'), { style: 'gate', width: 3.04 }),
  link(gate('library', 'W', 0), gate('charms', 'E'), { style: 'gate', width: 3.04 }),
  link(gate('stairs', 'S', 4.36, { floor: 2, floorY: 8.8 }), gate('corridor', 'S'), { style: 'gate', width: 3.04 }),
  link(gate('corridor', 'E', 0), gate('mirror', 'S'), { style: 'gate' }),
  link(gate('corridor', 'N', 0), gate('keys', 'S'), { style: 'trap', mode: 'ride', label: '함정문을 지나 지하로', effect: 'lift' }),
  link(gate('keys', 'N'), gate('chess', 'S'), { style: 'gate', width: 3.1 }),
  link(gate('chess', 'N'), gate('relic', 'S'), { style: 'gate', width: 3.1 }),
  link(gate('grounds', 'W', 4), gate('hut', 'E'), { width: 3.8 }),
  link(gate('hut', 'W', 1.4), gate('hutRoom', 'S'), { style: 'gate', width: 2.3 }),
  link(gate('hut', 'N', 1.7), gate('forest', 'S'), { width: 3.24 }),
  link(gate('grounds', 'W', -6), gate('pitch', 'S'), { width: 4.41 }),
]);
