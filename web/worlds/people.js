import { enhanceAnimatedCharacter } from './character-sculpt-pass.js';
import * as THREE from 'three';
import { CAST } from './cast.js';
import { PROACTIVE_IDS } from './dialogue-personality.js';
import { pushOut } from '../physics.js';
import { FACES, addCharacterDetails } from './looks.js';
import { luggage, suitcase } from './journey-props.js';
import { makeMarioCharacter } from './mario-people.js';
import { polishNpcModel } from './npc-surface-polish.js';
import { addHeroCharacterArt } from './hero-character-art.js';
import { addHeroSilhouette } from './hero-silhouettes.js';
import { buildCharacterMaterial, detectCharacterTheme, inferCharacterRole } from './character-materials.js';
import { createSmoothFace } from './smooth-face.js';
import { makePlayerSleeve, makePlayerTrouser, makePlayerShoe, playerBottomColor,
  stylePlayerCostume, stylePlayerHair } from './player-beauty-pass.js';
import { addHogwartsHouseUniform } from './hogwarts-house-uniform.js';
import { adjustFeaturedHuman } from './focused-cast-proportions.js';
import { applyOriginalCastModel } from './original-cast-models.js';
import { advanceDialoguePerformance, situationCue } from './dialogue-performance.js';
import { ambientGreeting } from './ambient-moments.js';
import { eligibleFriendlyVisitor, greetingAction } from './npc-relationship-behavior.js';

const INK = '#282230';
const WALK_DIST = 2.25;
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const TURN_BLEND = (dt) => 1 - Math.exp(-10 * dt);

// A single smooth torso surface for featured humans. Compared with the old
// stretched sphere this has real shoulders, chest taper and waist volume,
// without another layer of costume stickers. Shared geometry, no updates.
const featuredTorsoGeometry = new THREE.LatheGeometry([
  [0, -.47], [.60, -.46], [.77, -.34], [.77, -.15],
  [.75, .06], [.84, .26], [1.0, .48], [.88, .56],
  [.51, .67], [0, .72],
].map(([r,y]) => new THREE.Vector2(r,y)), 24);
const featuredTorsoIds = new Set(['harry','hermione','ron','elsa','anna','mcgonagall','snape']);

const playerTorsoGeometry = new THREE.LatheGeometry([
  [0, -.49], [.56, -.48], [.70, -.36], [.76, -.18],
  [.78, .06], [.88, .30], [.99, .54], [.86, .67],
  [.48, .79], [0, .84],
].map(([r,y]) => new THREE.Vector2(r,y)), 28);

function joint(parent, x, y, z) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  parent.add(pivot);
  return pivot;
}

export function makeModel(s, id, species, colors, height, traits = {}) {
  const style = traits.style;
  const playerLike = !!traits.playerAvatar || String(id).startsWith('player-');
  const cuteAvatar = !!traits.cuteAvatar || playerLike;
  const face = style ? {
    width: { round: .312, soft: .275, slim: .241 }[style.face],
    length: style.face === 'slim' ? .359 : style.face === 'round' ? .300 : .322,
    iris: style.eyeColor,
    eyes: style.eyes === 'wide' ? 1.22 : style.eyes === 'almond' ? .96 : 1.06,
    irisSize: style.eyes === 'wide' ? 1.1 : 1,
    nose: cuteAvatar ? .76 : 1,
    freckles: cuteAvatar && style.face === 'round',
  } : FACES[id] || {};
  const [outfit, skin, hair] = colors;
  const root = new THREE.Group();
  root.name = 'NPC position';
  const figure = joint(root, 0, 0, 0);
  const size = height / 2.25;
  figure.scale.setScalar(size);
  const torso = joint(figure, 0, .95, 0);
  const head = joint(torso, 0, .84, 0);
  const eyes = [], brows = [];
  let mouth = null;
  let smoothFace = null;
  let dressSkirt = null;
  const shoulders = [];
  const gloves = [];
  const legs = [];
  const workProps = new Map();
  const { cone, column, glow } = s;
  const theme = detectCharacterTheme(id, style, species);
  const applyCharacterSurface = (color, object) => {
    if (!object?.isMesh) return object;
    const role = inferCharacterRole(color, { outfit, skin, hair,
      shoeColor: style?.shoeColor, eyeColor: style?.eyeColor });
    object.material = buildCharacterMaterial(s, color, {
      id, species, style, traits, theme, role, outfit, skin, hair,
    });
    return object;
  };
  const ball = (color, ...args) => applyCharacterSurface(color, s.ball(color, ...args));
  const box = (color, ...args) => applyCharacterSurface(color, s.box(color, ...args));
  let width = species === 'anger' ? .55 : species === 'sadness' ? .47 : species === 'fear' ? .30 : .35;
  if (cuteAvatar && species === 'human') width *= .86;
  if (species === 'joy') width = .28;
  if (['harry', 'hermione', 'ron'].includes(id)) width = .302;
  if (species === 'kamaji' || species === 'olaf') width = .43;
  if (traits.wide) width *= 1.49;
  if (traits.headScale) head.scale.setScalar(traits.headScale);
  if (cuteAvatar && species === 'human' && !traits.headScale) head.scale.setScalar(1.035);
  if (species === 'human' && !playerLike) adjustFeaturedHuman(id, head);

  if (species === 'shadow') {
    const material = new THREE.MeshPhysicalMaterial({ color: outfit, transparent: true, opacity: .73, roughness: .92, transmission: .04, clearcoat: .08, depthWrite: false });
    ball(outfit, 0, .03, 0, .34, .63, .25, torso).material = material;
    ball(skin, 0, .12, .025, .25, .32, .23, head).material = material;
    ball(outfit, 0, .34, .012, .30, .078, .27, head).material = material;
  } else if (species === 'spiritMask' || species === 'troll') {
    const troll = species === 'troll';
    ball(outfit, 0, -.22, 0, .43, .57, .30, torso);
    ball(skin, 0, -.08, .049, .31, .37, .26, head);
    ball(hair, 0, -.16, .212, .114, .103, .095, .095, head);
    for (const side of [-1, 1]) {
      ball(hair, side * .25, .144, .079, .103, .18, .088, head);
      ball(INK, side * .083, .029, .291, .024, .045, .018, head);
      ball(outfit, side * .29, -.17, 0, .11, .30, .14, torso);
    }
    if (troll) for (let i = 0; i < 7; i++)ball('#64816c', (i - 3) * .085, .225 + .026 * (i % 3), .04, .092, .093, .091, head);
  } else if (species === 'noface') {
    ball(outfit, 0, .15, 0, .43, 1.03, .36, torso);
    ball(skin, 0, .15, .278, .23, .33, .084, head);
    for (const x of [-.084, .084]) {
      ball(INK, x, .19, .357, .026, .044, .017, head);
      box(hair, x, .03, .358, .047, .092, .026, head);
    }
    ball(INK, 0, -.049, .361, .042, .029, .022, head);
    for (const x of [-.108, .108]) {
      const mark = ball(hair, x, .277, .355, .041, .016, .011, head);
      mark.rotation.z = x * 2;
    }
  } else if (species === 'olaf') {
    ball(skin, 0, .47, 0, .40, .46, .39, figure);
    ball(skin, 0, .15, 0, .31, .34, .31, torso);
    ball(skin, 0, .02, 0, .33, .43, .30, head);
    for (const x of [-.10, .10]) {
      ball('#fff9ed', x, .115, .255, .085, .095, .08, head);
      ball(INK, x + .025, .118, .323, .037, .041, .024, head);
    }
    const carrot = cone('#f89938', 0, .035, .39, .084, .36, head);
    carrot.rotation.x = Math.PI / 2;
    ball(INK, 0, -.149, .266, .161, .064, .049, head);
    box('#fffbec', 0, -.098, .306, .091, .068, .039, head);
    for (let i = 0; i < 3; i++) {
      const branch = box(hair, (i - 1) * .12, .45, 0, .035, .25, .038, head);
      branch.rotation.z = (1 - i) * .31;
      ball(INK, 0, -.28 + i * .28, i === 0 ? .355 : .306, .054, .053, .036, torso);
    }
  } else if (species === 'sven') {
    torso.position.set(0, 1.11, -.20);
    head.position.set(0, .54, .60);
    ball(outfit, 0, 0, 0, .47, .49, .78, torso);
    ball(skin, 0, .01, .42, .34, .46, .48, torso);
    ball(skin, 0, .04, .11, .34, .35, .39, head);
    ball(hair, 0, -.10, .35, .23, .19, .24, head);
    ball(INK, 0, -.076, .532, .103, .067, .056, head);
    for (const side of [-1, 1]) {
      ball('#faf2df', side * .17, .14, .40, .083, .112, .052, head);
      ball(INK, side * .172, .13, .446, .031, .068, .026, head);
      for (let i = 0; i < 3; i++) {
        const antler = box('#89786b', side * (.25 + i * .12), .31 + i * .11, 0, .059, .31, .066, head);
        antler.rotation.z = side * (-.24 + i * .19);
      }
      for (const z of [-.57, .31]) {
        const leg = joint(figure, side * .27, .92, z);
        ball(outfit, 0, -.34, 0, .107, .45, .12, leg);
        box(INK, 0, -.83, .04, .18, .18, .24, leg);
        legs.push(leg);
      }
    }
    box('#764b46', 0, 0, .22, .72, .80, .18, torso);
  } else {
    const headWidth = face.width || (species === 'anger' ? .370 : traits.largeHead ? .43 : .275);
    const headLength = face.length || (species === 'anger' ? .315 : .33);
    const headDepth = species === 'anger' ? .289 : headWidth * .96;
    if (species === 'anger') {
      box(outfit, 0, .06, 0, .86, .82, .47, torso);
    } else {
      if (species === 'human' && (playerLike || featuredTorsoIds.has(id))) {
        const torsoGeometry = playerLike ? playerTorsoGeometry : featuredTorsoGeometry;
        const torsoWidth = playerLike ? width * 1.02 : width;
        const torsoHeight = playerLike ? .94 : 1;
        const torsoDepth = playerLike ? .28 : .25;
        const torsoY = playerLike ? .075 : 0;
        const garment = s.mesh(torsoGeometry, s.paint(outfit), 0, torsoY, 0,
          torsoWidth, torsoHeight, torsoDepth, torso);
        applyCharacterSurface(outfit, garment);
        garment.name = playerLike ? 'Tailored costume contour' : 'Smooth tailored torso silhouette';
        if (playerLike) {
          // The seamless skinned silhouette supplies the hip transition; no
          // separate ellipsoid is needed underneath the clothes.
        }
      } else {
        ball(outfit, 0, .13, 0, cuteAvatar && species === 'human' ? width * .94 : width,
          cuteAvatar && species === 'human' ? .56 : .59,
          species === 'joy' ? .17 : .25, torso);
      }
    }
    // One continuous head mesh, with nose/cheeks/jaw sculpted in the vertex
    // surface. Eyes, brows, freckles and mouth are embedded in its albedo.
    // No face spheres, stuck-on brow boxes, duplicate jaw or mouth patches.
    const skinMaterial = buildCharacterMaterial(s, skin, {
      id, species, style, traits, theme, role: 'skin', outfit, skin, hair,
    });
    smoothFace = createSmoothFace({
      head, width: headWidth, length: headLength, depth: headDepth,
      skin, hair, eyeColor: style?.eyeColor ?? traits.eyeColor ?? face.iris ?? INK,
      eyes: style?.eyes ?? traits.eyeShape ?? (face.eyes > 1.10 ? 'wide' : face.eyes < .95 ? 'almond' : 'soft'),
      eyebrows: style?.eyebrows ?? traits.eyebrows ?? 'soft',
      hairStyle: style?.hair ?? (traits.longHair ? 'long' : 'short'),
      freckles: Boolean(face.freckles), nose: face.nose || 1,
      player: playerLike, material: skinMaterial, id,
    });
    if (playerLike && species === 'human') {
      ball(skin, 0, -.14, .006, headWidth * .18, .12, headWidth * .17, head);
      stylePlayerHair({ head, style, hairColor: hair, faceWidth: headWidth,
        faceLength: headLength, faceDepth: headDepth });
    }
    // Glasses/hat/hair accessories are allowed to have physical volume,
    // unlike facial features. They remain attached to the original head joint.
    const eyeFront = species === 'anger' ? .30 : headWidth*.96;
    const eyeSpace = species === 'anger' ? .151 : headWidth*.385;
    if (traits.glasses && id !== 'harry') {
      for (const x of [-eyeSpace, eyeSpace]) {
        const rim = new THREE.TorusGeometry(.086, .010, 7, 20);
        s.mesh(rim, s.paint('#393541'), x, .126, eyeFront + .024, 1, 1, 1, head);
      }
      box('#383640', 0, .133, eyeFront + .033, .081, .019, .026, head);
    }
    if (traits.scar && id !== 'harry') {
      const scar = box('#a96252', .079, .277, eyeFront*.88, .018, .080, .019, head);
      scar.rotation.z = .55;
    }
    if (traits.longHair || traits.pony || traits.bun || traits.braid) {
      const hairLength = traits.longHair ? .36 : .21;
      ball(hair, 0, .062, -.170, .253, hairLength, .146, head);
      if (traits.pony || traits.bun) ball(hair, 0, traits.bun ? .36 : .14, -.254, .146, traits.bun ? .13 : .26, .135, head);

    }

    if (traits.beard) ball(hair, 0, -.207, eyeFront - .058, .139, .21, .105, head);
    if (traits.hat) {
      column(outfit, 0, .34, 0, .345, .045, head);
      if (traits.hat === 'witch') cone(outfit, -.025, .57, 0, .214, .47, head);
      else ball(outfit, 0, .36, -.018, .28, .105, .27, head);
    }
    if (traits.cloak && !playerLike) {
      const cape = box(outfit, 0, -.103, -.218, width * 1.94, 1.00, .061, torso);
      cape.rotation.x = -.14;
    }
    if (traits.dress) {
      const skirt = new THREE.CylinderGeometry(width * .66, width * 1.55, .85, 15);
      dressSkirt = s.mesh(skirt, s.paint(outfit), 0, .43, 0, 1, 1, 1, figure);
      dressSkirt.name = playerLike ? 'Player dress - animated seated folds' : 'Long dress skirt';
    }
    if (traits.scarf && !playerLike) {
      box(traits.scarf, 0, .615, .155, .194, .088, .224, torso);
      box(traits.scarf, .008, .433, .258, .075, .369, .04, torso);
    }
    if (traits.badge) ball('#d5b267', .155, .43, .218, .055, .064, .026, torso);
    if (traits.apron) box(traits.apron, 0, .095, .217, .29, .49, .086, torso);
    if (style && traits.vest && !playerLike) {
      for (const side of [-1, 1]) {
        const panel = box(traits.vest, side * .112, .178, .211, .205, .544, .107, torso);
        panel.rotation.z = side * .06;
      }
    }
    if (style && traits.trim && !traits.vest && !playerLike) {
      box(traits.trim, 0, .152, .244, .037, .782, .034, torso);
      for (const x of [-.13, .13]) box(traits.trim, x, -.013, .222, .104, .042, .057, torso);
    }
    if (playerLike && species === 'human') {
      stylePlayerCostume({ torso, style, scope: theme, outfit, traits });
      if (theme === 'wizard' && traits.hogwartsHouse) {
        addHogwartsHouseUniform(torso, traits.hogwartsHouse);
      }
    }
  }

  if (species !== 'sven') {
    for (const side of [-1, 1]) {
      const shoulder = joint(torso, side * (playerLike && species === 'human' ? width * .82 : width), playerLike && species === 'human' ? .43 : .40, 0);
      shoulders.push(shoulder);
      const sleeve = species === 'olaf' ? hair : ['joy', 'disgust'].includes(species) ? skin : outfit;
      if (playerLike && species === 'human') {
        makePlayerSleeve(shoulder, outfit, side, color => buildCharacterMaterial(s, color,
          { id, species, style, traits, theme, role: 'outfit', outfit, skin, hair }));
      } else {
        const arm = ball(sleeve, 0, -.235, 0, species === 'olaf' ? .027 : species === 'joy' ? .070 : .098, .29, .093, shoulder);
        arm.rotation.z = side * .12;
      }
      if (playerLike && species === 'human') {
        ball(species === 'olaf' ? hair : skin, side * .010, -.53, .020, .070, .085, .068, shoulder);
      } else {
        ball(species === 'olaf' ? hair : skin, side * .018, -.51, .018, .079, .095, .075, shoulder);
      }
      // The coronation outfit begins with real gloves. Elsa removes one on the mountain.
      if (id === 'elsa' && species === 'human') {
        gloves.push(ball('#344775', side * .018, -.51, .021, .083, .103, .079, shoulder));
      }
      if (species === 'kamaji') for (let i = 0; i < 2; i++) {
        const extra = ball(outfit, side * (.13 + i * .10), -.20 - i * .145, -.041, .085, .29, .072, shoulder);
        extra.rotation.z = side * (.61 + i * .22);
        ball(skin, side * (.29 + i * .22), -.39 - i * .035, -.007, .068, .084, .062, shoulder);
      }
      if (species !== 'noface') {
        const leg = joint(figure, side * (playerLike && species === 'human' ? width * .36 : width * .48), playerLike && species === 'human' ? .80 : .76, 0);
        legs.push(leg);
        if (playerLike && species === 'human') {
          const trouserColor = playerBottomColor(theme, outfit, style);
          makePlayerTrouser(leg, trouserColor, color => buildCharacterMaterial(s, color,
            { id, species, style, traits, theme, role: 'outfit', outfit: color, skin, hair }));
          makePlayerShoe(leg, style?.shoeColor ?? '#353039');
        } else {
          ball(species === 'olaf' ? skin : '#34353e', 0, -.29, 0, .095, .351, .104, leg);
          box(style?.shoeColor ?? (species === 'olaf' ? skin : '#353039'), 0, -.66, .05, .19, .15, .29, leg);
        }
      }
    }
  }

  // Removed extra sticker-like facial and costume pieces: sculpted face is the source of truth.
  // Per-film recognizable silhouettes and authored physical costume details.
  addHeroCharacterArt(id, { figure, torso, head });
  // Removed second costume overlay; it duplicated capes, skirts and hair.
  // Preserve the actual joints; avoid attaching yet another sleeve layer.

  const hand = shoulders[1] || torso;
  const handSocket = joint(hand, .017, shoulders.length ? -.51 : .19, .118);
  // The left hand is also exposed for two-handed cinematic spells.
  const leftHandSocket = joint(shoulders[0] || torso, -.017, shoulders.length ? -.51 : .19, .118);
  function prop(action, build) {
    if (style) return;
    const g = joint(hand, .017, shoulders.length ? -.51 : .19, .118);
    build(g);
    g.visible = false;
    workProps.set(action, g);
  }
  prop('wand', g => { const wand = box('#b09576', 0, -.034, .063, .032, .34, .032, g); wand.rotation.x = .68; glow('#e9a1ff', 0, -.166, -.045, .049, g); });
  prop('book', g => { box('#75504d', -.086, .015, .099, .235, .162, .054, g); box('#f0dac0', -.086, .024, .127, .204, .139, .034, g); });
  prop('write', g => { box('#bdab88', -.065, .027, .095, .20, .17, .05, g); box('#eee0be', -.069, .034, .134, .162, .13, .021, g); });
  if (!traits.equipment) {
    prop('carry', g => {
      if (species === 'human') suitcase(s, g, -.062, -.221, .11, '#82604b', .39);
      else {
        box('#ad9874', -.10, .008, .05, .28, .23, .27, g);
        box('#7a614e', -.10, .125, .05, .063, .018, .28, g);
      }
    });
  }
  prop('scrub', g => box('#d1a66e', 0, .012, .04, .19, .077, .117, g));
  prop('stoke', g => box('#8e7260', 0, -.175, .017, .046, .48, .045, g));
  prop('lever', g => box('#aeb7ba', 0, -.07, .036, .048, .22, .052, g));
  prop('eat', g => ball('#b8754e', 0, .023, .05, .101, .077, .107, g));
  prop('trade', g => box('#a88e63', 0, .026, .06, .187, .152, .186, g));
  prop('memory', g => glow(species === 'sadness' ? '#9ad8ff' : '#ffe18d', 0, .047, .09, .114, g));
  prop('offer', g => glow('#eac379', 0, .054, .06, .088, g));
  prop('ice', g => { s.mesh(new THREE.OctahedronGeometry(.155), s.paint('#b4edff', true), 0, .048, .072, 1, 1.32, 1, g); });

  let visibleProp = null;

  function pose(dt, action, time, stride, holding = false, mood = 'calm', intensity = 1, speaking = true) {
    const beat = Math.sin(time * 4.9);
    const turn = TURN_BLEND(dt);
    let arm = 0;
    let lean = 0;
    let lift = 0;
    switch (action) {
      case 'wand': arm = -.94 - beat * .27; break;
      case 'ice': arm = -1.08 - beat * .23; lift = Math.max(0, beat) * .019; break;
      case 'book': arm = -1.26; lean = .16; break;
      case 'reach': arm = -.97; lean = .58; lift = -.10; break;
      case 'pour': arm = -1.37; lean = .18; break;
      case 'drink': arm = -2.02; lean = -.06; break;
      case 'throw': arm = -1.83 + beat * .34; lean = .09; break;
      case 'write': arm = -.94 + beat * .13; lean = .26; break;
      case 'eat': arm = (style ? -1.96 : -1.29) + beat * .15; lean = .11; break;
      case 'scrub': arm = -.75 + beat * .43; lean = .54; break;
      case 'stoke': arm = -.45 + beat * .53; lean = .36; break;
      case 'lever': arm = -1.20 + beat * .22; lean = .09; break;
      case 'carry': arm = -1.10; lean = .04; break;
      case 'memory': arm = -1.23 + beat * .091; break;
      case 'trade':
      case 'offer': arm = -.85 + beat * .15; break;
      case 'greet': arm = -1.42 + beat * .32; break;
      case 'argue': arm = -.89 + beat * .29; lean = .13; break;
      case 'talk': arm = -.31 + beat * .14; break;
      case 'nod': arm = -.24 + beat * .065; break;
      case 'explain': arm = -.93 + beat * .23; lean = .085; break;
      case 'ponder': arm = -1.64; lean = -.065; break;
      case 'comfort': arm = -.77 + beat * .10; lean = .15; break;
      case 'celebrate': arm = -2.20 + beat * .22; lift = Math.max(0, beat) * .034; break;
      case 'startle': arm = -1.53; lean = -.22; lift = .036; break;
      case 'shelter': arm = -1.85 + beat * .07; lean = -.12; break;
      case 'shiver': arm = -1.12 + beat * .08; lean = .045 + beat * .018; break;
      case 'yawn': arm = -1.44 + beat * .03; lean = .08; break;
      case 'laugh': arm = -.80 + beat * .18; lean = .05; lift = Math.abs(beat) * .024; break;
      case 'bow': arm = -.21; lean = .24; break;
      case 'shake': arm = -.70 + beat * .14; lean = -.07; break;
      case 'plead': arm = -1.18 + beat * .095; lean = -.12; break;
      case 'graze': lean = .45; break;
      case 'haul': lean = .10; break;
      case 'ride': arm = -.74; lean = .07; lift = -.36 * size; break;
      case 'screening-seat': arm = -.29; lean = .055; lift = -.36 * size; break;
      case 'kart-seat': arm = -1.05; lean = .12; lift = -.36 * size; break;
      case 'lounge-seat': arm = -.27; lean = -.035; lift = -.16 * size; break;
      case 'screening-glasses': arm = -1.65; lean = -.02; lift = -.36 * size; break;
      default: break;
    }

    if (traits.equipment && (action === 'carry' || action === 'walk')) arm = -.72;
    const walk = action === 'walk' ? Math.sin(stride * 5.3 / size) : 0;
    const lerpTo = (a, b) => a + (b - a) * turn;
    legs.forEach((leg, i) => {
      const target = ['ride','screening-seat','screening-glasses','kart-seat'].includes(action) ? -1.16 : action === 'lounge-seat' ? -1.30 : walk * (i % 2 ? -.40 : .40);
      leg.rotation.x = lerpTo(leg.rotation.x, target);
      // Player-only toe clearance during swing; keep the physical player
      // position unchanged so stairs, doors and Rainbow Road remain stable.
      if (playerLike && species === 'human') {
        const swing = action === 'walk' ? Math.max(0, walk * (i ? -1 : 1)) : 0;
        leg.position.y = lerpTo(leg.position.y, .80 + swing * .018);
      }
    });
    shoulders.forEach((shoulder, i) => {
      const pushing = traits.equipment && (action === 'carry' || action === 'walk');
      const acting = ['celebrate','startle','comfort','plead','laugh','bow'].includes(action);
      const swing = pushing ? arm : (acting ? arm * (i ? 1 : .83) : (i ? arm : arm * .46)) + (i ? walk * .33 : -walk * .33);
      const idleSway = playerLike && action === 'idle' ? .027 * Math.sin(time * 1.18 + i * 1.1) : 0;
      shoulder.rotation.x = lerpTo(shoulder.rotation.x,
        holding && i === 1 && (action === 'idle' || action === 'walk') ? -.86 : swing + idleSway);
      const open = ['explain','comfort','celebrate','startle'].includes(action) ? .38 :
        action === 'plead' ? -.09 : action === 'shake' ? .06 : action === 'greet' ? .23 : 0;
      shoulder.rotation.z = lerpTo(shoulder.rotation.z, (i ? 1 : -1) * (.10 + open * intensity));
    });
    // Subtle breathing in place; keep the skeleton and foot contact unchanged.
    const resting = action === 'idle' || action === 'look' || action === 'talk' || action === 'greet';
    torso.scale.y = lerpTo(torso.scale.y,
      resting ? 1 + .006*Math.sin(time*(playerLike ? 1.52 : 1.39)) : 1);
    torso.rotation.x = lerpTo(torso.rotation.x, lean);
    torso.rotation.z = lerpTo(torso.rotation.z, action === 'walk' ? walk * .016 :
      Math.sin(time * (playerLike ? 1.63 : 1.27)) * (playerLike ? .022 : .017));
    const nod = action === 'nod' || action === 'explain' || action === 'comfort' || action === 'bow';
    const no = action === 'shake';
    const idleAttention = !playerLike && (action === 'idle' || action === 'look');
    const conversationalAttention = !playerLike && ['talk','greet','offer','explain'].includes(action);
    const glance = idleAttention ? Math.sin(time*.64)*.18 + Math.sin(time*.23)*.07 :
      conversationalAttention ? Math.sin(time*1.31)*.055 : 0;
    head.rotation.x = lerpTo(head.rotation.x, (action === 'look' ? beat * .081 : lean * .16) +
      (nod ? (.10 + .075 * Math.sin(time * 4.7)) * intensity :
        action === 'ponder' ? -.16 : action === 'startle' ? -.16 : action === 'plead' ? .12 : 0) +
      (idleAttention ? .021*Math.sin(time*.91) : conversationalAttention ? -.016 : 0));
    head.rotation.y = lerpTo(head.rotation.y,
      no ? Math.sin(time * 5.2) * .24 * intensity :
      action === 'ponder' ? .13 : playerLike && action === 'idle' ? Math.sin(time*.68)*.028 : glance);
    head.rotation.z = lerpTo(head.rotation.z, action === 'ponder' ? -.08 :
      action === 'comfort' ? .075 : action === 'plead' ? -.06 :
      playerLike && action === 'idle' ? Math.sin(time * .83) * .012 : 0);
    figure.position.y = lift + Math.abs(walk) * .014 * size;
    if (dressSkirt && playerLike) {
      // Gather the fabric over the thighs in a seated pose. The original
      // long vertical cone otherwise extends through the cushion and gives
      // the illusion that the avatar is hovering above the sofa.
      const k = action === 'lounge-seat' ? 1 : 0;
      dressSkirt.scale.x = lerpTo(dressSkirt.scale.x, 1 + .12 * k);
      dressSkirt.scale.y = lerpTo(dressSkirt.scale.y, 1 - .43 * k);
      dressSkirt.scale.z = lerpTo(dressSkirt.scale.z, 1 + .44 * k);
      dressSkirt.position.y = lerpTo(dressSkirt.position.y, .43 + .075 * k);
      dressSkirt.position.z = lerpTo(dressSkirt.position.z, .14 * k);
      dressSkirt.rotation.x = lerpTo(dressSkirt.rotation.x, -.38 * k);
    }

    const blink = Math.max(.13, 1 - .91 * Math.exp(-((time % 4.17 - .23) ** 2) * 980));
    const emotion = mood;
    const alarm = emotion === 'nervous' || emotion === 'excited' || emotion === 'surprised' || emotion === 'curious';
    const joy = emotion === 'happy' || emotion === 'excited' || emotion === 'relieved';
    for (const gaze of eyes) gaze.scale.y = blink * (alarm ? 1.20 : emotion === 'sad' ? .79 : emotion === 'focused' ? .83 : 1);
    for (const [index, { node, angle, y }] of brows.entries()) {
      const expressive = emotion === 'angry' ? -.33 : emotion === 'sad' ? -.13 : alarm ? .14 : 0;
      node.rotation.z = lerpTo(node.rotation.z, angle + (index ? 1 : -1) * expressive);
      node.position.y = lerpTo(node.position.y, y + (alarm ? .024 : joy ? .009 : 0));
    }
    if (mouth) {
      const lipMoving = speaking && ['talk', 'offer', 'argue', 'nod', 'explain', 'ponder', 'comfort', 'laugh', 'plead', 'shake'].includes(action);
      const smile = joy || ['greet', 'eat'].includes(action);
      const surprised = alarm || action === 'ice';
      const xTarget = smile ? .094 : surprised ? .046 : emotion === 'sad' ? .051 : .063;
      const yTarget = lipMoving ? .015 + Math.abs(beat) * .025
        : action === 'eat' ? .026 + Math.abs(beat) * .02
          : surprised ? .037 : smile ? .025 : emotion === 'angry' ? .009 : .014;
      mouth.scale.x = lerpTo(mouth.scale.x, xTarget);
      mouth.scale.y = lerpTo(mouth.scale.y, yTarget);
      mouth.position.y = lerpTo(mouth.position.y, smile ? -.075 : emotion === 'sad' ? -.098 : -.084);
    }

    smoothFace?.update(speaking ? action : 'look', mood, time);

    const propNow = workProps.get(action);
    if (propNow !== visibleProp) {
      if (visibleProp) visibleProp.visible = false;
      if (propNow) propNow.visible = true;
      visibleProp = propNow;
    }
    if (propNow && action === 'ice') propNow.scale.setScalar(.76 + .24 * beat);
  }

  if (traits.lantern) {
    const lamp = joint(root, .62, height * .43, .18);
    box('#876d55', 0, .15, 0, .24, .067, .25, lamp);
    glow('#efb66d', 0, 0, 0, .133, lamp);
    for (const x of [-.104, .104]) box('#876d55', x, .012, 0, .035, .31, .15, lamp);
    box('#705b50', 0, -.161, 0, .25, .063, .24, lamp);
  }
  // Upgrade the *visible* costume/hair/limb surfaces with self-authored GLBs.
  // Keep every parent joint, animated expression and hand socket intact.
  if (species === 'human') applyOriginalCastModel(id, {
    head, torso, figure, arms: shoulders, legs, face: smoothFace?.face,
    gloves, customizable: playerLike || Boolean(style),
  });
  return { root, pose, handSocket, handSockets: [leftHandSocket, handSocket], gloves };
}

export function makeCastActor(s, row, stops = row[7], index = 0) {
  const [id, name, role, species, colors, height, speed, , line, traits = {}] = row;
  const { root: model, pose, handSocket = null, handSockets = [], gloves = [] } = traits.mario
    ? makeMarioCharacter(s, traits.mario, height)
    : makeModel(s, traits.appearance ?? id, species, colors, height, traits);
  if (traits.equipment) {
    const { animal } = luggage(s, model, traits.equipment, traits.variant ?? 0);
    if (animal) s.effects.push(time => { animal.rotation.y = .19 * Math.sin(time * 1.36 + index); });
  }
  polishNpcModel(model);
  model.name = 'NPC-' + id;
  model.position.set(stops[0][0], .025, stops[0][1]);
  model.rotation.y = stops[0][4] || 0;
  const mark = s.mark(model);
  mark.position.y = height + .26;
  return {
    id, name, role, model, pose, handSocket, handSockets, gloves, stops, line, speed, mark, height,
    stop: 0, next: 1, wait: stops[0][2], stride: 0, phase: index * .42, action: stops[0][3] || 'look'
  };
}

const PERSONALITY = Object.freeze({
  joy: 'happy', sadness: 'sad', anger: 'angry', fear: 'nervous',
  disgust: 'angry', chihiro: 'nervous', ron: 'happy',
  anna: 'happy', olaf: 'happy', peach: 'happy', toad: 'happy',
  mario: 'happy', luigi: 'nervous', bowser: 'angry',
});

export function npcMoodFor(id, action) {
  if (action === 'ice' || action === 'wand') return 'excited';
  if (['greet', 'offer', 'eat', 'trade'].includes(action)) return 'happy';
  if (action === 'argue') return 'angry';
  if (action === 'reach') return 'surprised';
  return PERSONALITY[id] ?? 'calm';
}

export function poseCastActor(actor, dt, time, action, yaw) {
  actor.model.rotation.y += angleDelta(actor.model.rotation.y, yaw) * TURN_BLEND(dt);
  const cue = advanceDialoguePerformance(actor, dt);
  // Residents repeat their activity for many frames: classify the context only
  // when it actually changes, not for every NPC on every render frame.
  const previous = actor._actingContext;
  const ambient = previous?.activity === actor.activity && previous?.action === action
    ? previous.cue : situationCue(actor.id, actor.activity, action);
  if (previous?.activity !== actor.activity || previous?.action !== action)
    actor._actingContext = { activity: actor.activity, action, cue: ambient };
  const context = cue ?? ambient;
  const friendlyMood = (actor.friendshipWelcomeUntil ?? 0) > time
    ? (actor.friendshipWelcomeLevel >= 3 ? 'excited' : 'happy') : null;
  const ambientReaction = !cue?.active && (actor.contextReactionUntil ?? 0) > time &&
    !actor.followingPlayer && ['look','idle','greet'].includes(action) ? actor.contextReaction : null;
  const expression = cue?.mood ?? ambientReaction?.mood ?? friendlyMood ?? actor.mood ?? context?.mood ?? npcMoodFor(actor.id, action);
  // After closing a conversation, let a walking NPC move its legs normally
  // while the last facial expression fades out; never create sliding feet.
  const traveling = ['walk','drive','ride','ice','wand','throw'].includes(action);
  const gesture = traveling && !cue?.active ? action : cue?.gesture ?? ambientReaction?.action ?? (
    (action === 'look' || action === 'idle') && context?.gesture ? context.gesture : action
  );
  actor.action = cue?.active ? gesture : action;
  actor.pose(dt, gesture, time + actor.phase, actor.stride, false,
    expression, cue?.intensity ?? 1);
}

export function createCast(s, worldId, routes, extras = [], managed = new Set(),
  {areaId = '', readBondLevel = () => 0} = {}) {
  const selection = [...CAST[worldId].filter(([id]) => !managed.has(id) && (!routes || routes[id])), ...extras];
  const residents = selection.map((row, index) => makeCastActor(s, row, routes?.[row[0]] ?? row[7], index));
  for (const actor of residents) {
    // A quest stand-in must not appear in portal previews or duplicate the
    // real NPC until guided-story explicitly activates it in this room.
    if (actor.id.startsWith('story-standin-')) actor.model.visible = false;
    s.group.add(actor.model);
  }
  let actors = residents;
  let conversation = null;
  let marked = null;
  const greeted = new Set();
  let activeSeconds = 0;
  let lastApproach = -100;
  let lastCastTime = 0;
  let approachActor = null;
  const nextFriendlyHello = new Map();
  const bondLevel = actor => {
    try { return Math.max(0, Math.min(3, Number(readBondLevel(actor.id)) || 0)); }
    catch { return 0; }
  };

  function findClosest(pos, floor = 0) {
    let closest = null;
    let best = WALK_DIST;
    for (const actor of actors) {
      if ((actor.floor ?? 0) !== floor || !actor.model.visible) continue;
      const distance = Math.hypot(actor.model.position.x - pos.x, actor.model.position.z - pos.z);
      if (distance < best) { best = distance; closest = actor; }
    }
    return closest;
  }

  function speak(actor) {
    conversation = actor;
    // Player-initiated conversations always win over an approaching greeting.
    if (approachActor === actor) approachActor = null;
    if (actor?.id) {
      greeted.add(actor.id);
      nextFriendlyHello.set(actor.id, lastCastTime + 85);
      lastApproach = lastCastTime;
    }
  }
  function close() {
    conversation = null;
    if (marked) marked.mark.visible = false;
    marked = null;
  }

  function update(dt, time, playerPosition, floor = 0, {busy = false} = {}) {
    if (Number.isFinite(time)) lastCastTime = time;
    for (const actor of residents) {
      // The optional walking companion owns movement until the walk ends.
      // Dialogue remains authoritative when the player talks to the companion.
      if (actor.followingPlayer && actor !== conversation) continue;
      const { model, stops } = actor;
      let yaw = model.rotation.y;
      let action;
      if (actor === conversation && playerPosition) {
        yaw = Math.atan2(playerPosition.x - model.position.x, playerPosition.z - model.position.z);
        action = 'talk';
      } else if (actor === approachActor && playerPosition && !busy && !conversation) {
        // Pause the patrol while greeting. Without this branch the patrol
        // would pull the NPC back on every frame and cause visible jitter.
        const dx = playerPosition.x - model.position.x;
        const dz = playerPosition.z - model.position.z;
        const distance = Math.hypot(dx, dz);
        yaw = Math.atan2(dx, dz);
        if (distance > 2.35 && distance < 7.2) {
          const step = Math.min(dt * 1.65, distance - 2.30);
          const next = model.position.clone();
          next.x += dx / distance * step;
          next.z += dz / distance * step;
          pushOut(next, .31, s.colliders ?? []);
          actor.stride += Math.hypot(next.x - model.position.x, next.z - model.position.z);
          model.position.copy(next);
          action = 'walk';
        } else {
          action = greetingAction(bondLevel(actor));
          if (distance >= 7.2) approachActor = null;
        }
      } else if (actor.wait > 0) {
        actor.wait = Math.max(0, actor.wait - dt);
        yaw = stops[actor.stop][4] ?? yaw;
        action = stops[actor.stop][3] || 'look';
        // Background residents acknowledge nearby visitors occasionally,
        // without popping open a dialogue window or interrupting story roles.
        if (actor.model.visible && !actor.id.startsWith('story-') &&
            ['look', 'greet', 'book', 'eat'].includes(action)) {
          const greeting = busy || conversation ? null : ambientGreeting(actor, playerPosition, time);
          if (greeting) { action = greeting.action; yaw = greeting.yaw; }
        }
      } else {
        const [x, z, wait] = stops[actor.next];
        const dx = x - model.position.x, dz = z - model.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance > .0001) yaw = Math.atan2(dx, dz);
        const move = Math.min(distance, dt * actor.speed);
        actor.stride += move;
        action = 'walk';
        if (move >= distance) {
          model.position.x = x;
          model.position.z = z;
          actor.stop = actor.next;
          actor.next = (actor.next + 1) % stops.length;
          actor.wait = wait;
        } else {
          model.position.x += dx * (move / distance);
          model.position.z += dz * (move / distance);
        }
      }
      poseCastActor(actor, dt, time, action, yaw);
    }
    if (playerPosition && !conversation) {
      activeSeconds += dt;
      const canTalk = !busy && (typeof document === 'undefined' || (
        !document.body?.classList.contains('movie-photo-active') &&
        !document.body?.classList.contains('guided-story-active') &&
        !document.body?.classList.contains('cineverse-dialogue-open') &&
        !document.body?.classList.contains('frozen-story-open') &&
        document.getElementById('world-tools-overlay')?.hidden !== false &&
        document.getElementById('help-panel')?.hidden !== false &&
        document.getElementById('world-map-overlay')?.hidden !== false &&
        document.querySelector('.world-dialogue')?.hidden !== false
      ));
      if (approachActor && (!canTalk || approachActor.followingPlayer ||
          !approachActor.model?.visible || !approachActor.model?.parent ||
          (approachActor.floor ?? 0) !== floor)) {
        approachActor = null;
      }
      if (!approachActor && canTalk && activeSeconds > 2.5 &&
          time - lastApproach > 18) {
        const near = actors.filter(actor => {
          const oldGreeting = PROACTIVE_IDS.has(actor.id) && !greeted.has(actor.id);
          const friend = eligibleFriendlyVisitor(actor, worldId, areaId,
            bondLevel(actor), time, nextFriendlyHello.get(actor.id) ?? 0);
          return (oldGreeting || friend) && !actor.followingPlayer &&
            (actor.floor ?? 0) === floor && actor.model.visible && actor.model.parent;
        }).map(actor => ({
          actor,
          distance: Math.hypot(actor.model.position.x - playerPosition.x,
            actor.model.position.z - playerPosition.z),
          friendship: bondLevel(actor),
        })).filter(entry => entry.distance >= 2.0 && entry.distance < 5.1)
          .sort((a,b) => (b.friendship >= 2 ? 1 : 0) - (a.friendship >= 2 ? 1 : 0) ||
            a.distance - b.distance)[0];
        if (near) approachActor = near.actor;
      }
      if (approachActor && canTalk) {
        const actor = approachActor;
        const gap = Math.hypot(actor.model.position.x - playerPosition.x,
          actor.model.position.z - playerPosition.z);
        if (gap < 2.5 && typeof CustomEvent !== 'undefined' &&
          typeof globalThis.dispatchEvent === 'function') {
          greeted.add(actor.id);
          lastApproach = time;
          const level = bondLevel(actor);
          nextFriendlyHello.set(actor.id, time + 85);
          actor.friendshipWelcomeUntil = time + 2;
          actor.friendshipWelcomeLevel = level;
          approachActor = null;
          // A greeting is a gentle hint, not an interrupting modal.
          // E remains the only way to start the dialogue.
          globalThis.dispatchEvent(new CustomEvent('movie-worlds-npc-invitation', {
            detail: { actor, level }
          }));
        } else if (gap > 7.2 || !actor.model.parent) {
          approachActor = null;
        }
      }
    }
    if (playerPosition) {
      const closest = conversation ?? findClosest(playerPosition, floor);
      if (closest !== marked) {
        if (marked) marked.mark.visible = false;
        if (closest) closest.mark.visible = true;
        marked = closest;
      }
    }
  }

  return {
    get actors() { return actors; },
    setVisitors(visitors) {
      if (actors.length === residents.length + visitors.length
        && visitors.every((actor, index) => actors[residents.length + index] === actor)) return;
      actors = visitors.length ? [...residents, ...visitors] : residents;
    },
    findClosest, speak, close, update,
  };
}