import * as THREE from 'three';
import { createStage } from './stage.js';
import { mushroomCrown } from './mario-props.js';

export const ITEMS = [
  { id: 'popcorn', portable: true, icon: '🍿', world: 'lobby', area: 'cinema', name: '팝콘', verb: '먹기', pose: 'eat', x: 12.83, y: 1.19, z: 7.76, time: 1.32 },
  { id: 'juice', portable: true, icon: '🧃', world: 'lobby', area: 'cinema', name: '과일 음료', verb: '마시기', pose: 'drink', x: 16.20, y: 1.19, z: 7.76, time: 1.44 },
  { id: 'library-book', world: 'wizard', area: 'library', name: '마법책', verb: '펼쳐 보기', pose: 'book', x: -3.35, y: 1.06, z: 7.7, time: 2.2 },
  { id: 'practice-wand', world: 'wizard', area: 'charms', name: '연습용 지팡이', verb: '휘두르기', pose: 'wand', x: 0, y: .99, z: -7.25, time: 1.24 },
  { id: 'bath-bucket', world: 'spirit', area: 'baths', name: '약탕 물통', verb: '물 붓기', pose: 'pour', x: 3.02, y: .04, z: -3.49, time: 1.45 },
  { id: 'memory-orb', world: 'emotion', area: 'headquarters', name: '휴대용 기억 구슬', verb: '빛 켜기', pose: 'memory', x: -5.31, y: .84, z: -.46, time: 1.62 },
  { id: 'mushroom-snack', world: 'mario', area: 'mushroom', name: '버섯 머핀', verb: '먹기', pose: 'eat', x: -6.12, y: .79, z: 6.80, time: 1.34 },
  { id: 'snowball', world: 'frozen', area: 'market', name: '눈덩이', verb: '던지기', pose: 'throw', x: -2.71, y: .11, z: 5.74, time: 1.03 },
  // Dialogue-only gifts do not appear on the ground until an NPC gives them.
  { id: 'gift-feather', world: 'wizard', area: 'charms', gift: true, name: '마법 연습 깃털', verb: '마법 빛내기', pose: 'memory', x: 0, y: 0, z: 0, time: 1.30 },
  { id: 'gift-towel', world: 'spirit', area: 'baths', gift: true, name: '치히로의 수건', verb: '닦기', pose: 'scrub', x: 0, y: 0, z: 0, time: 1.24 },
  { id: 'gift-memory', world: 'emotion', area: 'headquarters', gift: true, name: '기쁨의 기억 구슬', verb: '기억 비추기', pose: 'memory', x: 0, y: 0, z: 0, time: 1.42 },
  { id: 'gift-mushroom', world: 'mario', area: 'mushroom', gift: true, costCoins: 2, name: '키노피오 버섯 간식', verb: '먹기', pose: 'eat', x: 0, y: 0, z: 0, time: 1.32 },
  { id: 'gift-snowflake', world: 'frozen', area: 'iceHall', gift: true, name: '엘사의 눈꽃 결정', verb: '빛내기', pose: 'memory', x: 0, y: 0, z: 0, time: 1.40 },
];

export function itemModel(spec) {
  const root = new THREE.Group();
  root.name = 'Item ' + spec.id;
  const s = createStage(root, []);
  const { box, ball, column, cone, glow } = s;
  const model = { root };
  switch (spec.id) {
    case 'popcorn': {
      const cup = new THREE.CylinderGeometry(.16, .11, .27, 16);
      s.mesh(cup, s.paint('#c84962'), 0, .135, 0, 1, 1, 1);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        box('#f4dfc2', Math.sin(a) * .135, .129, Math.cos(a) * .135, .041, .228, .016).rotation.y = a;
      }
      model.serving = new THREE.Group();
      model.serving.position.y = .28;
      root.add(model.serving);
      for (let i = 0; i < 23; i++) {
        const a = i * 2.399, r = .143 * Math.sqrt(i / 23);
        ball(i % 4 ? '#ffedb3' : '#e1aa65', Math.cos(a) * r, .029 + i % 3 * .022, Math.sin(a) * r,
          .038, .045, .037, model.serving);
      }
      break;
    }
    case 'juice': {
      // Clear plastic cup, colored fruit drink, straw and small citrus slice.
      const cupMat = new THREE.MeshPhysicalMaterial({
        color: '#e9f7ff', transparent: true, opacity: .53,
        depthWrite: false, roughness: .12, clearcoat: 1,
      });
      s.mesh(new THREE.CylinderGeometry(.145, .108, .29, 20, 1, true),
        cupMat, 0, .155, 0, 1, 1, 1);
      s.mesh(new THREE.CylinderGeometry(.125, .101, .238, 20),
        new THREE.MeshPhysicalMaterial({
          color: '#f48768', transparent: true, opacity: .89,
          roughness: .23, clearcoat: .8,
        }), 0, .137, 0, 1, 1, 1);
      column('#f5f9ec', 0, .293, 0, .145, .020);
      const straw = column('#7ac7b7', .066, .371, -.004, .012, .25);
      straw.rotation.z = -.18;
      const orange = s.mesh(new THREE.TorusGeometry(.066, .013, 6, 20),
        s.paint('#ffdd7e'), -.080, .312, .055, 1, 1, 1);
      orange.rotation.x = .57;
      for (let i = 0; i < 4; i++) {
        const seed = ball('#ffeaba', -.02 + (i % 2) * .035,
          .079 + Math.floor(i / 2) * .045, .109,
          .016, .012, .009);
        seed.castShadow = false;
      }
      break;
    }
    case 'library-book': {
      const cover = '#60537c';
      box('#b99367', 0, .052, 0, .041, .081, .36);
      box(cover, -.123, .020, 0, .235, .043, .35);
      box('#f2d6aa', -.119, .059, 0, .226, .048, .332);
      const page = new THREE.Group();
      page.position.set(0, .082, 0);
      page.name = 'Book hinge';
      root.add(page);
      box(cover, -.118, .015, 0, .241, .032, .356, page);
      box('#f5dfad', -.118, -.009, 0, .226, .017, .329, page);
      for (let i = 0; i < 6; i++) {
        box('#9d735c', -.119, -.019, -.112 + i * .042, .157, .003, .008, page);
        box('#916c52', -.120, .088, -.112 + i * .042, .139, .003, .008);
      }
      box('#cba775', -.118, .033, 0, .159, .006, .109, page);
      model.cover = page;
      break;
    }
    case 'practice-wand': {
      column('#75533e', 0, .11, 0, .037, .22).rotation.z = -.10;
      s.mesh(new THREE.CylinderGeometry(.011, .027, .35, 10), s.paint('#b18452'), .024, .351, 0, 1, 1, 1)
        .rotation.z = -.10;
      const sparks = new THREE.Group();
      root.add(sparks);
      sparks.position.set(.04, .56, 0);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.399;
        glow(i % 3 ? '#d3b2f9' : '#ffe3a2', Math.cos(a) * .125, (i % 4 - 1) * .047, Math.sin(a) * .125, .025, sparks);
      }
      sparks.visible = false;
      model.sparks = sparks;
      break;
    }
    case 'bath-bucket': {
      s.mesh(new THREE.CylinderGeometry(.185, .144, .242, 18, 1, true),
        new THREE.MeshStandardMaterial({ color: '#a77851', side: THREE.DoubleSide, roughness: .73 }), 0, .137, 0, 1, 1, 1);
      column('#6c5145', 0, .026, 0, .151, .039);
      for (const y of [.063, .217]) {
        const hoop = s.mesh(new THREE.TorusGeometry(y > .14 ? .176 : .153, .012, 6, 24), s.paint('#785747'), 0, y, 0, 1, 1, 1);
        hoop.rotation.x = Math.PI * .5;
      }
      s.mesh(new THREE.TorusGeometry(.154, .014, 7, 18, Math.PI), s.paint('#533f3c'), 0, .241, 0, 1, 1, 1);
      model.liquid = column('#7ccdda', 0, .207, 0, .162, .008);
      model.splash = new THREE.Group();
      model.splash.name = "Bucket water pour";
      root.add(model.splash);
      for (let i = 0; i < 11; i++)glow('#a3e0e7', Math.sin(i * 2.2) * .07, -i * .042, .16 + i * .029, .032 - i * .0016, model.splash);
      model.splash.visible = false;
      break;
    }
    case 'memory-orb': {
      ball('#5e8299', 0, .036, 0, .126, .035, .126);
      const core = ball('#9ad3e4', 0, .18, 0, .132, .132, .132);
      core.material = new THREE.MeshPhysicalMaterial({ color: '#92dbe6', roughness: .22, clearcoat: .9, emissive: '#559ad1', emissiveIntensity: .54 });
      model.core = core;
      break;
    }
    case 'mushroom-snack': {
      column('#d5a576', 0, .075, 0, .118, .15);
      model.serving = new THREE.Group();
      root.add(model.serving);
      mushroomCrown(s, model.serving, 0, .173, 0, .156, .111, '#e06460', '#fff0d3');
      break;
    }
    case 'gift-feather': {
      const shaft = column('#e5d5bb', 0, .15, 0, .012, .29);
      shaft.rotation.z = -.23;
      for (let i = 0; i < 9; i++) {
        const y = .10 + i * .031;
        const width = .069 * (1 - i / 10);
        const feather = ball('#faf3da', -.035 - i * .003, y, 0, width, .026, .014);
        feather.rotation.z = -.20;
      }
      model.core = ball('#e6b9ff', -.054, .34, .0, .042, .040, .040);
      model.core.material = new THREE.MeshStandardMaterial({ color: '#d9b3ff', emissive: '#b586f3', emissiveIntensity: .54 });
      break;
    }
    case 'gift-towel': {
      model.towel = new THREE.Group();
      root.add(model.towel);
      box('#fff2df', 0, .08, 0, .34, .095, .24, model.towel);
      box('#eeddd0', 0, .138, 0, .32, .025, .25, model.towel);
      for (const x of [-.12, .12]) box('#d6958b', x, .155, 0, .022, .01, .23, model.towel);
      break;
    }
    case 'gift-memory': {
      const stand = column('#6a82a8', 0, .045, 0, .125, .09);
      const orb = ball('#ffefa6', 0, .18, 0, .14, .14, .14);
      orb.material = new THREE.MeshPhysicalMaterial({ color: '#fff1ae', roughness: .14, clearcoat: 1, emissive: '#efba6c', emissiveIntensity: .54 });
      model.core = orb;
      break;
    }
    case 'gift-mushroom': {
      column('#eed8b3', 0, .08, 0, .092, .16);
      model.serving = new THREE.Group();
      root.add(model.serving);
      mushroomCrown(s, model.serving, 0, .18, 0, .163, .116, '#e55853', '#fff0df');
      break;
    }
    case 'gift-snowflake': {
      const crystal = s.mesh(new THREE.OctahedronGeometry(.15, 1),
        new THREE.MeshPhysicalMaterial({ color: '#b8f3ff', roughness: .12, metalness: .05, transparent: true, opacity: .9, emissive: '#73cde9', emissiveIntensity: .54 }),
        0, .20, 0, 1, .95, 1);
      for (let i = 0; i < 6; i++) {
        const branch = box('#ebfcff', Math.cos(i * Math.PI / 3) * .12, .20, Math.sin(i * Math.PI / 3) * .12, .045, .033, .24);
        branch.rotation.y = i * Math.PI / 3;
      }
      model.core = crystal;
      break;
    }
    case 'snowball': {
      const iceBall = s.mesh(new THREE.IcosahedronGeometry(.143, 2), s.paint('#eef5fc'), 0, .143, 0, 1, 1, 1);
      iceBall.material.roughness = .88;
      break;
    }
  }
  return model;
}