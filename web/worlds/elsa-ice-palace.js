import * as THREE from 'three';

// Elsa's castle is assembled once per mountain visit, then its already-created
// meshes are revealed in stages. No meshes, materials or lights are allocated
// in the animation loop. The original palace gate stays traversable.
import { ELSA_CASTLE_DURATION, ELSA_CASTLE_SAVE_KEY, castlePhase } from './elsa-castle-timeline.js';
export { ELSA_CASTLE_DURATION, ELSA_CASTLE_SAVE_KEY, castlePhase } from './elsa-castle-timeline.js';

const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const growth = (time, begin, length) => ease((time - begin) / length);
const tint = (color, emissive = '#23436c', metalness = .12) =>
  new THREE.MeshPhysicalMaterial({ color, metalness, roughness: .16,
    clearcoat: .94, clearcoatRoughness: .085, envMapIntensity: 1.12,
    emissive, emissiveIntensity: .10 });

function buildStatus() {
  if (!document.getElementById('elsa-palace-style')) {
    const css = document.createElement('style');
    css.id = 'elsa-palace-style';
    css.textContent = `
      #elsa-palace-status {
        position:fixed; z-index:29; pointer-events:none;
        left:50%; top:clamp(90px,20vh,170px);
        transform:translateX(-50%);
        width:min(310px,calc(100vw - 28px)); box-sizing:border-box;
        padding:12px 16px; border:1px solid #b9ebffb5;
        border-radius:14px; color:#e9faff; text-align:center;
        background:linear-gradient(130deg,#15243bf5,#24466fe6);
        box-shadow:0 10px 36px #05101d65;
        font:600 12px/1.6 system-ui,'Malgun Gothic',sans-serif;
        backdrop-filter:blur(9px);
      }
      /* During Elsa's real-time construction, keep the stage and skyline clear. */
      body.frozen-castle-building #elsa-palace-status{
        left:12px;top:auto;bottom:14px;transform:none;
        width:min(228px,calc(100vw - 24px));padding:7px 10px;
        border-radius:9px;background:#142c46ad;border-color:#c6eaff72;
        box-shadow:0 5px 16px #06132945;backdrop-filter:blur(5px);
        font-size:11px;line-height:1.35;text-align:left
      }
      body.frozen-castle-building #elsa-palace-status .elsa-title{font-size:11px}
      body.frozen-castle-building #elsa-palace-status .elsa-track{margin-top:5px;height:4px}
      #elsa-palace-status[hidden]{display:none!important}
      #elsa-palace-status .elsa-title{font-size:14px;color:#fbffff}
      #elsa-palace-status .elsa-track{height:5px;margin-top:9px;
        border-radius:99px;overflow:hidden;background:#87acc34a}
      #elsa-palace-status .elsa-fill{height:100%;width:100%;transform:scaleX(0);
        transform-origin:left;background:linear-gradient(90deg,#77e8ff,#e3faff);
        border-radius:99px}
      @media(max-height:550px){#elsa-palace-status{top:10px;padding:6px 11px;
        width:min(240px,calc(100vw - 24px));font-size:10px}
        #elsa-palace-status .elsa-title{font-size:11px}}
    `;
    document.head.append(css);
  }
  const panel = document.createElement('aside');
  panel.id = 'elsa-palace-status';
  panel.hidden = true;
  panel.setAttribute('role', 'status');
  const heading = document.createElement('div');
  heading.className = 'elsa-title';
  heading.textContent = '❄ 엘사의 얼음 궁전 만들기';
  const detail = document.createElement('div');
  detail.textContent = '마법을 준비하는 중';
  const bar = document.createElement('div');
  bar.className = 'elsa-track';
  const fill = document.createElement('div');
  fill.className = 'elsa-fill';
  bar.append(fill);
  panel.append(heading, detail, bar);
  document.body.append(panel);
  return { panel, detail, fill };
}

/** Creates a realtime, replayable 3D ice-castle-building performance.
 * @param {{s:object,facade:THREE.Group}} options
 */
export function createElsaIcePalace({ s, facade }) {
  const root = new THREE.Group();
  root.name = 'Elsa castle construction - realtime';
  s.group.add(root);
  const palette = {
    frost: tint('#7bd6f4'), white: tint('#e7fbff', '#74b6d8'),
    sapphire: tint('#4aa6df'), lilac: tint('#998ad9', '#554e9d'),
    trim: tint('#b4ecff', '#337cb5'),
  };
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCylinder = new THREE.CylinderGeometry(.78, 1, 1, 8, 1);
  const unitCone = new THREE.ConeGeometry(1, 1, 8);
  const unitCrystal = new THREE.OctahedronGeometry(1, 0);
  const pieces = [];
  const reveal = (geometry, material, x, bottom, z, width, height, depth, start, duration, kind = 'rise') => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, bottom, z);
    mesh.castShadow = false; // keep this cinematic inexpensive even with 5 worlds
    mesh.receiveShadow = true;
    mesh.visible = false;
    root.add(mesh);
    pieces.push({ mesh, x, bottom, z, width, height, depth, start, duration, kind });
    return mesh;
  };

  // 1. A six-pointed snowflake spreads along the mountain floor.
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const x = Math.sin(angle) * 2.4;
    const z = -9.8 + Math.cos(angle) * 2.4;
    const beam = reveal(unitBox, palette.white, x, .085, z,
      .095, .052, 5.2, .18 + i * .31, 1.0, 'stretch');
    beam.rotation.y = angle;
    for (const sign of [-1, 1]) {
      const branch = reveal(unitBox, palette.frost,
        Math.sin(angle) * 3.1 + Math.sin(angle + sign * .65) * .42,
        .105, -9.8 + Math.cos(angle) * 3.1 + Math.cos(angle + sign * .65) * .42,
        .075, .04, 1.16, 1.45 + i * .20, .72, 'stretch');
      branch.rotation.y = angle + sign * .65;
    }
  }
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1 + i * 2.0, .043, 5, 56), palette.trim);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, .135 + i * .02, -9.8);
    ring.castShadow = false;
    ring.visible = false;
    root.add(ring);
    rings.push(ring);
  }

  // 2. The staircase sweeps upwards behind the existing playable doorway.
  for (let i = 0; i < 13; i++) {
    const z = -14.45 - i * .38;
    const rise = .17 + i * .21;
    const width = 4.6 + i * .24;
    reveal(unitBox, i % 2 ? palette.white : palette.frost, 0,
      0, z, width, rise, .46, 3.9 + i * .21, .88);
    if (i % 2 === 0) {
      for (const sign of [-1, 1]) {
        reveal(unitCrystal, palette.lilac, sign * (width / 2 + .13), rise,
          z, .24, .8 + i * .027, .24, 4.3 + i * .23, .72);
      }
    }
  }

  // 3. Tall palace walls and translucent-looking, faceted ice columns.
  for (const sign of [-1, 1]) {
    reveal(unitBox, palette.sapphire, sign * 5.8, 0, -17.6,
      5.6, 9.2, 2.4, 8.0 + (sign + 1) * .5, 2.9);
    reveal(unitBox, palette.frost, sign * 3.9, 0, -20.1,
      3.3, 10.2, 2.25, 9.2 + (sign + 1) * .38, 2.6);
    for (let level = 0; level < 3; level++) {
      const h = 2.9 + level * 2.35;
      const pane = reveal(unitBox, palette.white, sign * 5.9,
        h, -16.29, .9, 1.45, .09, 10.3 + level * .48, .7);
      pane.rotation.y = sign * .08;
    }
    for (const x of [4.25, 8.8]) {
      const xx = sign * x;
      const size = x > 8 ? 10.4 : 13.1;
      reveal(unitCylinder, palette.frost, xx, 0, -15.5,
        1.65, size, 1.65, 8.6 + x * .16, 2.9);
      reveal(unitCylinder, palette.sapphire, xx, size - .26, -15.5,
        2.00, .44, 2.00, 12.2 + x * .06, .55);
      const apex = reveal(unitCone, x > 8 ? palette.lilac : palette.white,
        xx, size, -15.5, 1.70, x > 8 ? 4.8 : 5.9, 1.7,
        13.6 + x * .18, 2.65);
      apex.rotation.y = Math.PI / 8;
    }
  }
  reveal(unitBox, palette.sapphire, 0, 0, -19.5,
    4.8, 12.1, 4.2, 10.2, 3.4);
  reveal(unitCylinder, palette.white, 0, 11.7, -19.5,
    2.25, 3.7, 2.25, 14.6, 2.2);
  reveal(unitCone, palette.lilac, 0, 15.0, -19.5,
    2.35, 7.5, 2.35, 16.4, 3.0);
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 2.0;
    reveal(unitCrystal, palette.white, x, 10.0 + Math.cos(j) * 1.4,
      -17.0, .34, 1.4, .34, 18.1 + j * .19, 1.2);
  }

  // Faceted ice ribs and prismatic window fins read as a crystalline
  // structure rather than plain rectangular walls. They grow on the same
  // timeline as the palace and require no lights or new frame allocations.
  const icePrism = new THREE.CylinderGeometry(.76, 1.0, 1, 6, 1);
  for (const side of [-1, 1]) {
    for (const [i, x] of [3.1, 5.1, 7.55].entries()) {
      const xx = side * x;
      const height = 7.0 + i * 1.10;
      const fin = reveal(icePrism, i === 1 ? palette.white : palette.trim,
        xx, .45, -16.12, .35, height, .34, 9.2 + i * .66, 2.8);
      fin.rotation.y = Math.PI / 6;
      const crystalTop = reveal(unitCrystal, palette.white,
        xx, height + .35, -16.12, .48, 1.95, .48, 13.0 + i * .75, 1.65);
      crystalTop.rotation.y = Math.PI / 4;
    }
    for (const level of [0, 1, 2]) {
      const y = 3.4 + level * 2.4;
      const xx = side * 4.60;
      // Slim diamond inlays keep the scene transparent and readable.
      const pane = reveal(unitCrystal, palette.white, xx, y, -14.32,
        .52, .95, .20, 11.8 + level * .80, 1.2);
      pane.rotation.y = Math.PI / 4;
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.65;
    const apex = reveal(unitCrystal, palette.trim, x, 9.6, -14.92,
      .30, .95 + (2-Math.abs(i-2))*.30, .31, 17.2 + i*.30, 1.45);
    apex.rotation.y = Math.PI / 4;
  }

  // Crystal buttresses intersect instead of building a wall from only
  // opaque boxes. Their beveled diamond silhouettes grow with the same beats
  // as the staircase and tall spires; they do not affect door navigation.
  for (const side of [-1, 1]) {
    for (const [i, px] of [2.75, 5.85, 8.10].entries()) {
      const x = side * px;
      const tall = 5.5 + i * 2.35;
      const facet = reveal(unitCrystal, i === 1 ? palette.white : palette.trim,
        x, .40, -15.72 - i * .42, .46, tall, .56, 10.1 + i * .62, 3.10);
      facet.rotation.y = Math.PI / 4;
      const crown = reveal(unitCrystal, palette.frost,
        x, tall + .42, -15.72 - i * .42, .58, 1.42 + i * .29, .54,
        14.4 + i * .63, 2.0);
      crown.rotation.y = Math.PI / 6;
    }
    // A real diagonal roof-edge rather than an unmoving flat box.
    for (let i = 0; i < 4; i++) {
      const slant = reveal(unitCrystal, palette.white,
        side * (2.25 + i * 1.16), 9.6 + (3 - i) * .67,
        -18.10, .26, .95, .41, 16.0 + i * .34, 1.45);
      slant.rotation.z = side * .23;
    }
  }

  // Elsa's hands send two travelling ribbons towards the rising palace.
  // Line draw ranges are updated rather than rebuilding tube geometry.
  const ribbons = [];
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8 + side * .31, 1.42, 4.8),
      new THREE.Vector3(-1.0 + side * .70, 2.5, 1.2),
      new THREE.Vector3(side * 1.35, 4.1, -3.1),
      new THREE.Vector3(side * 2.1, 2.6, -8.1),
      new THREE.Vector3(side * 1.9, .55, -13.7),
    ]);
    const points = curve.getPoints(80);
    const ribbonGeometry = new THREE.BufferGeometry().setFromPoints(points);
    ribbonGeometry.setDrawRange(0, 0);
    const ribbonMaterial = new THREE.LineBasicMaterial({
      color: side < 0 ? '#9adfff' : '#e2d5ff', transparent: true,
      opacity: .85, depthWrite: false,
    });
    const ribbon = new THREE.Line(ribbonGeometry, ribbonMaterial);
    ribbon.visible = false;
    ribbon.frustumCulled = false; // animated hand origin can move beyond the static path bounds
    root.add(ribbon);
    // A sparse travelling frost trail gives the hand-to-palace stroke
    // readable physical volume, without extra lights or tube re-creation.
    const frostPositions = new Float32Array(41 * 3);
    const frostGeometry = new THREE.BufferGeometry();
    frostGeometry.setAttribute('position', new THREE.BufferAttribute(frostPositions, 3));
    frostGeometry.setDrawRange(0, 0);
    const frost = new THREE.Points(frostGeometry, new THREE.PointsMaterial({
      color: side < 0 ? '#b7f3ff' : '#f3e7ff', size: .16,
      transparent: true, opacity: .78, sizeAttenuation: true,
      depthWrite: false,
    }));
    frost.frustumCulled = false;
    frost.visible = false;
    root.add(frost);
    ribbons.push({ ribbon, ribbonGeometry, ribbonMaterial,
      frost, frostGeometry, frostPositions,
      originalPoints: points.map(p => ({x:p.x,y:p.y,z:p.z})) });
  }
  const castingRing = new THREE.Mesh(new THREE.TorusGeometry(.68, .05, 6, 40), palette.white);
  castingRing.position.set(-1.8, .11, 4.9);
  castingRing.rotation.x = Math.PI / 2;
  castingRing.castShadow = false;
  root.add(castingRing);

  // Elsa herself should visibly cast the palace-building magic.
  // These meshes stay light-weight: emissive spheres, ripple rings and a tiny
  // point cloud near each hand make the casting readable from a distance.
  let casterHandSockets = null;
  const casterWorldPoint = new THREE.Vector3();
  const casterLocalPoint = new THREE.Vector3();
  const handAnchors = [
    new THREE.Vector3(-2.18, 1.50, 4.56),
    new THREE.Vector3(-1.42, 1.56, 4.48),
  ];
  const handBursts = handAnchors.map((anchor, index) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 12),
      new THREE.MeshPhysicalMaterial({
        color: index ? '#dff3ff' : '#c5ebff',
        emissive: index ? '#d8f3ff' : '#a7ecff',
        emissiveIntensity: .95, roughness: .15, metalness: .04,
        transparent: true, opacity: .95, clearcoat: .82, clearcoatRoughness: .09,
      }));
    orb.position.copy(anchor);
    orb.castShadow = false;
    root.add(orb);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(.22, .022, 6, 28), palette.trim);
    halo.position.copy(anchor);
    halo.rotation.set(Math.PI / 2, 0, 0);
    halo.castShadow = false;
    root.add(halo);

    const ray = new THREE.Mesh(new THREE.ConeGeometry(.085, .46, 8, 1, true), palette.white);
    ray.position.copy(anchor).add(new THREE.Vector3(0, .18, -.12));
    ray.rotation.x = Math.PI;
    ray.castShadow = false;
    root.add(ray);

    const dustCoords = new Float32Array(21 * 3);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustCoords, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: index ? '#f3fbff' : '#d6f9ff', size: .08, transparent: true,
      opacity: .9, depthWrite: false, sizeAttenuation: true,
    }));
    dust.frustumCulled = false;
    dust.visible = false;
    root.add(dust);
    return { anchor, orb, halo, ray, dust, dustCoords, dustGeo };
  });

  // 4. One inexpensive points draw-call creates hundreds of light flecks.
  const count = 96;
  const coords = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coords, 3));
  const sparkles = new THREE.Points(geometry,
    new THREE.PointsMaterial({ color: '#e3faff', size: .14, transparent: true,
      opacity: .86, depthWrite: false, sizeAttenuation: true }));
  sparkles.frustumCulled = false;
  sparkles.visible = false;
  root.add(sparkles);
  const { panel, detail, fill } = buildStatus();
  let seconds = 0;
  let running = false;
  let paused = false;
  let pausePoints = [];
  let pauseIndex = 0;
  let visible = false;
  let complete = false;
  let hold = 0;
  let lastUI = -1;
  let previousPhase = -1;
  const saved = (() => {
    try { return globalThis.localStorage?.getItem(ELSA_CASTLE_SAVE_KEY) === 'built'; }
    catch { return false; }
  })();
  function writeSaved(built) {
    try {
      if (built) globalThis.localStorage?.setItem(ELSA_CASTLE_SAVE_KEY, 'built');
      else globalThis.localStorage?.removeItem(ELSA_CASTLE_SAVE_KEY);
    } catch { /* Private browsing still allows this session's animation */ }
  }
  function render(time) {
    for (const p of pieces) {
      const k = growth(time, p.start, p.duration);
      p.mesh.visible = k > .001;
      if (!p.mesh.visible) continue;
      if (p.kind === 'stretch') {
        p.mesh.scale.set(p.width, p.height, Math.max(.001, p.depth * k));
        p.mesh.position.set(p.x, p.bottom + p.height / 2, p.z);
      } else {
        p.mesh.scale.set(p.width, Math.max(.001, p.height * k), p.depth);
        p.mesh.position.set(p.x, p.bottom + p.height * k / 2, p.z);
      }
    }
    const magicTravel = growth(time, .18, 4.2);
    ribbons.forEach(({ ribbon, ribbonGeometry, ribbonMaterial }, i) => {
      ribbon.visible = time > .18 && time < 19.8;
      ribbonGeometry.setDrawRange(0, Math.max(0, Math.floor(81 * magicTravel)));
      ribbonMaterial.opacity = Math.max(.14, .8 - .025 * time + .13 * Math.sin(time * 3 + i));
    });
    castingRing.visible = time > .12 && time < 20.0;
    castingRing.scale.setScalar(.62 + Math.min(1, time * .8) * .48
      + .09 * Math.sin(time * 3.7));
    updateHandMagic(time);
    // Frost particles inherit the CURRENT hand-animated ribbon positions.
    ribbons.forEach(({ribbon,frost,frostGeometry,frostPositions,ribbonGeometry}, side) => {
      frost.visible = ribbon.visible;
      if (!frost.visible) return;
      const linePoints = ribbonGeometry.attributes.position;
      const progress = Math.max(0, Math.floor(41 * magicTravel));
      frostGeometry.setDrawRange(0, progress);
      for (let i = 0; i < progress; i++) {
        const idx = i * 2;
        const ripple = .045 * Math.sin(time * 5.2 + i * 1.75 + side);
        frostPositions[i * 3] = linePoints.getX(idx) + ripple;
        frostPositions[i * 3 + 1] = linePoints.getY(idx) + .037 * Math.cos(i * .9 + time * 4);
        frostPositions[i * 3 + 2] = linePoints.getZ(idx) - ripple;
      }
      frostGeometry.attributes.position.needsUpdate = true;
    });
    facade.scale.y = Math.max(.001, growth(time, 7.8, 7.6));
    facade.visible = facade.scale.y > .003;
    rings.forEach((ring, index) => {
      const k = growth(time, .35 + index * .6, 1.7);
      ring.visible = k > 0.001 && time < 20.8;
      ring.scale.setScalar(Math.max(.001, k));
    });
  }
  function updateHandMagic(time) {
    const active = time > .14 && time < 20.0;
    if (active && casterHandSockets?.length === 2) {
      // Follow the *posed* hands, not the old fixed world coordinates. No
      // geometry, Vector3 or material allocation occurs on the animation path.
      root.updateWorldMatrix(true, false);
      casterHandSockets.forEach((socket, i) => {
        if (!socket) return;
        socket.updateWorldMatrix(true, false);
        socket.getWorldPosition(casterWorldPoint);
        casterLocalPoint.copy(casterWorldPoint);
        root.worldToLocal(casterLocalPoint);
        handAnchors[i].copy(casterLocalPoint);
      });
      ribbons.forEach(({ ribbonGeometry, originalPoints }, i) => {
        const attr = ribbonGeometry.attributes.position;
        const start = originalPoints[0];
        const delta = handAnchors[i];
        for (let j = 0; j < originalPoints.length; j++) {
          const t = j / (originalPoints.length - 1);
          const k = (1 - t) ** 3;
          const p = originalPoints[j];
          attr.setXYZ(j, p.x + (delta.x - start.x) * k,
            p.y + (delta.y - start.y) * k, p.z + (delta.z - start.z) * k);
        }
        attr.needsUpdate = true;
      });
    }
    handBursts.forEach((burst, index) => {
      const wobble = time * (3.0 + index * .65);
      burst.orb.visible = active;
      burst.halo.visible = active;
      burst.ray.visible = active;
      burst.dust.visible = active;
      if (!active) return;
      burst.orb.scale.setScalar(1.0 + .18 * Math.sin(wobble));
      burst.orb.material.opacity = .82 + .12 * Math.sin(wobble * 1.4);
      burst.halo.scale.setScalar(1.0 + .22 * Math.sin(wobble * 1.2));
      burst.halo.rotation.z = wobble * .55;
      burst.ray.scale.set(1.0, .85 + .22 * Math.sin(wobble + .8), 1.0);
      const lift = .02 * Math.sin(wobble * .9);
      burst.orb.position.set(burst.anchor.x, burst.anchor.y + lift, burst.anchor.z);
      burst.halo.position.copy(burst.orb.position);
      burst.ray.position.set(burst.anchor.x, burst.anchor.y + .18 + lift, burst.anchor.z - .12);
      for (let i = 0; i < 21; i++) {
        const t = time * (1.9 + (i % 5) * .12) + i * .44 + index * .7;
        const radius = .05 + (i % 7) * .026;
        const drift = .08 + (i % 3) * .055;
        burst.dustCoords[i * 3] = burst.anchor.x + Math.cos(t) * radius;
        burst.dustCoords[i * 3 + 1] = burst.anchor.y + .05 + (i / 20) * .46 + Math.sin(t * 1.7) * .03;
        burst.dustCoords[i * 3 + 2] = burst.anchor.z - (i / 20) * drift + Math.sin(t * 1.3) * .04;
      }
      burst.dustGeo.attributes.position.needsUpdate = true;
    });
  }

  function setVisible(show) {
    visible = Boolean(show);
    panel.hidden = !visible || (!running && hold <= 0);
  }
  function reset() {
    seconds = 0;
    running = false;
    paused = false;
    pausePoints = [];
    pauseIndex = 0;
    complete = false;
    hold = 0;
    previousPhase = -1;
    lastUI = -1;
    render(0);
    sparkles.visible = false;
    writeSaved(false);
    setVisible(visible);
  }
  function start(options = {}) {
    if (running) return false;
    reset();
    pausePoints = (Array.isArray(options.pauseAt) ? options.pauseAt : [])
      .filter(t => Number.isFinite(t) && t > 0 && t < ELSA_CASTLE_DURATION)
      .sort((a,b) => a-b);
    running = true;
    setVisible(visible);
    return true;
  }
  function resume() {
    if (!running || !paused) return false;
    paused = false;
    return true;
  }
  function setAccent(color = 'blue') {
    const purple = color === 'violet';
    palette.trim.color.set(purple ? '#dfc2ff' : '#d5f8ff');
    palette.lilac.color.set(purple ? '#c6a1e9' : '#bcbbec');
    ribbons.forEach(({ ribbonMaterial }) => ribbonMaterial.color.set(purple ? '#e7bfff' : '#9adfff'));
  }
  function update(dt) {
    if (!running && hold <= 0) return;
    if (running && !paused) {
      const candidate = Math.min(ELSA_CASTLE_DURATION, seconds + Math.min(Math.max(dt, 0), .06));
      if (pauseIndex < pausePoints.length && candidate >= pausePoints[pauseIndex]) {
        seconds = pausePoints[pauseIndex++];
        paused = true;
      } else {
        seconds = candidate;
      }
      render(seconds);
      sparkles.visible = seconds > .45 && seconds < ELSA_CASTLE_DURATION;
      if (sparkles.visible) {
        for (let i = 0; i < count; i++) {
          const t = seconds * (0.58 + (i % 7) * .073) + i * .79;
          const angle = i * 2.39996 + t * .24;
          const radius = 2 + (i % 13) * .69;
          coords[i * 3] = Math.cos(angle) * radius;
          coords[i * 3 + 1] = 1.3 + (t % 19.0);
          coords[i * 3 + 2] = -15.0 + Math.sin(angle) * radius;
        }
        geometry.attributes.position.needsUpdate = true;
      }
      const phase = castlePhase(seconds);
      if (phase.index !== previousPhase) {
        previousPhase = phase.index;
        detail.textContent = phase.label;
      }
      if (Math.floor(seconds * 5) !== lastUI) {
        lastUI = Math.floor(seconds * 5);
        fill.style.transform = `scaleX(${(seconds / ELSA_CASTLE_DURATION).toFixed(3)})`;
      }
      if (seconds >= ELSA_CASTLE_DURATION) {
        running = false;
        complete = true;
        hold = 5;
        sparkles.visible = false;
        detail.textContent = '완성! 궁전 내부도 자유롭게 탐험해 봐';
        fill.style.transform = 'scaleX(1)';
        writeSaved(true);
      }
    } else if (!running) {
      hold = Math.max(0, hold - Math.max(0, dt));
    }
    setVisible(visible);
  }
  if (saved) {
    complete = true;
    seconds = ELSA_CASTLE_DURATION;
    render(seconds);
  } else {
    render(0);
  }
  return {
    start, update, setVisible, reset, resume, setAccent,
    setCasterHands(sockets) { casterHandSockets = Array.isArray(sockets) && sockets.length === 2 ? sockets : null; },
    get paused() { return paused; },
    get seconds() { return seconds; },
    get running() { return running; },
    get completed() { return complete; },
    get progress() { return seconds / ELSA_CASTLE_DURATION; },
  };
}
