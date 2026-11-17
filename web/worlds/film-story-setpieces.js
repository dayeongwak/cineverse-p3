
import * as THREE from 'three';

// 영화별 대표 장소에 배치되는 가벼운 시네마틱 세트.
// 모든 효과는 천장/벽 쪽에만 배치하며 충돌체나 저장 데이터를 건드리지 않는다.
const TAU = Math.PI * 2;
const cases = new Set([
  'wizard/platform', 'spirit/station', 'emotion/headquarters',
  'mario/peachCastle', 'frozen/iceHall',
]);

function glow(s, parent, color, x, y, z, radius) {
  const orb = s.glow(color, x, y, z, radius, parent);
  orb.castShadow = false;
  orb.receiveShadow = false;
  return orb;
}

export function installFilmStorySetpieces(room, world) {
  const key = `${world}/${room.area.id}`;
  if (!cases.has(key)) return false;

  // createLocation()의 장식 단계에서는 room.group이 아직 따로 전달되지
  // 않는다. room.s.group을 사용해야 실제 월드와 테스트 양쪽에서 동작한다.
  const s = room.s;
  const sceneGroup = s.group;
  const name = `Film story visual scene ${key}`;
  if (sceneGroup.getObjectByName(name)) return false;

  const root = new THREE.Group();
  root.name = name;
  sceneGroup.add(root);

  if (key === 'wizard/platform') {
    // 승강장 천장에 떠 있는 기차 출발 시계와 회전하는 마법 불꽃.
    root.position.set(0, 6.25, -8.5);
    const ring = s.mesh(new THREE.TorusGeometry(.9, .085, 10, 36),
      s.paint('#d8b46e', true), 0, 0, 0, 1, 1, 1, root);
    ring.castShadow = false;
    s.ball('#393244', 0, 0, -.07, .7, .7, .10, root);
    s.box('#f0d7a1', 0, .20, .11, .060, .43, .05, root);
    s.box('#f0d7a1', .20, -.06, .11, .40, .060, .05, root);
    const sparks = Array.from({ length: 9 }, (_, i) => {
      const a = i * TAU / 9;
      return glow(s, root, '#f7d9a4', Math.cos(a) * .67,
        Math.sin(a) * .67, .16, .044);
    });
    s.effects.push(time => {
      root.rotation.z = Math.sin(time * .27) * .024;
      sparks.forEach((orb, i) => {
        const a = i * TAU / sparks.length + time * .18;
        orb.position.set(Math.cos(a) * .67, Math.sin(a) * .67, .16);
        orb.scale.setScalar(.035 + .010 * (1 + Math.sin(time * 2 + i)));
      });
    });
  } else if (key === 'spirit/station') {
    // 물 위 기차역의 흔들리는 등불과 따뜻한 불빛.
    root.position.set(0, 4.5, -7);
    const lamps = [-3, 0, 3].map(x => {
      const hanger = new THREE.Group();
      hanger.position.x = x;
      root.add(hanger);
      s.column('#66524f', 0, -.53, 0, .026, 1.0, hanger);
      const caseMesh = s.box('#99514c', 0, -1.07, 0, .66, .83, .43, hanger);
      caseMesh.castShadow = false;
      s.box('#ffc88f', 0, -1.08, .232, .50, .62, .024, hanger);
      const flame = glow(s, hanger, '#ffcc8b', 0, -1.08, .29, .16);
      return { hanger, flame };
    });
    s.effects.push(time => lamps.forEach(({ hanger, flame }, i) => {
      hanger.rotation.z = Math.sin(time * .70 + i * .85) * .035;
      flame.scale.setScalar(.14 + .02 * Math.sin(time * 2.2 + i));
    }));
  } else if (key === 'emotion/headquarters') {
    // 감정 통제실의 핵심 기억 구슬과 감정에 반응하는 회전 고리.
    root.position.set(0, 6.60, -7.5);
    const ring = s.mesh(new THREE.TorusGeometry(1.20, .075, 12, 48),
      s.paint('#dca9e2', true), 0, 0, 0, 1, 1, 1, root);
    ring.castShadow = false;
    const colors = ['#f8dc7e', '#a4d8f7', '#f8a1ad', '#bbcc88', '#c9a6ec'];
    const orbs = colors.map(color => glow(s, root, color, 0, 0, .06, .18));
    s.effects.push(time => {
      const cue = sceneGroup.userData.emotionCue;
      const active = Boolean(cue?.emotion && Number.isFinite(cue.startedAt) &&
        time - cue.startedAt < 6.2);
      ring.rotation.y = time * (active ? .65 : .25);
      ring.rotation.x = Math.sin(time * .42) * .18;
      orbs.forEach((orb, i) => {
        const a = time * (active ? .96 : .45) + i * TAU / 5;
        orb.position.set(Math.cos(a) * .90, Math.sin(a) * .90,
          .20 * Math.sin(a * 1.7));
        orb.scale.setScalar((active ? .20 : .155) + .017 * Math.sin(time * 2.5 + i));
      });
    });
  } else if (key === 'mario/peachCastle') {
    // 피치의 왕좌 뒤에 떠 있는 별. 바닥에 작은 큐브를 놓지 않는다.
    root.position.set(0, 6.05, -10.1);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? .87 : .40;
      if (!i) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    star.closePath();
    const face = s.mesh(new THREE.ExtrudeGeometry(star, {
      depth: .10, bevelEnabled: true,
      bevelSize: .035, bevelThickness: .035, bevelSegments: 1,
    }), new THREE.MeshStandardMaterial({
      color: '#f3cb71', metalness: .25, roughness: .29,
      emissive: '#bc8b3d', emissiveIntensity: .30,
    }), 0, 0, 0, 1, 1, 1, root);
    const gleams = Array.from({ length: 6 }, (_, i) => {
      const a = i * TAU / 6;
      return glow(s, root, '#fff0bb', Math.cos(a), Math.sin(a), .20, .065);
    });
    s.effects.push(time => {
      face.rotation.y = Math.sin(time * .68) * .38;
      face.position.y = Math.sin(time * 1.25) * .12;
      gleams.forEach((orb, i) => {
        const a = i * TAU / gleams.length + time * .23;
        orb.position.set(Math.cos(a) * 1.08, Math.sin(a) * 1.08, .16);
        orb.scale.setScalar(.045 + .02 * (1 + Math.sin(time * 1.8 + i)));
      });
    });
  } else if (key === 'frozen/iceHall') {
    // 얼음궁전 천장에 눈꽃 결정이 자라나는 듯한 층별 회전 효과.
    root.position.set(0, 7.15, -7.8);
    const snow = new THREE.Group();
    root.add(snow);
    const cyan = new THREE.MeshPhysicalMaterial({
      color: '#c6efff', metalness: .08, roughness: .16,
      transparent: true, opacity: .83,
      emissive: '#7ac3ed', emissiveIntensity: .23,
      depthWrite: false,
    });
    const shards = Array.from({ length: 6 }, (_, i) => {
      const a = i * TAU / 6;
      const shard = s.mesh(new THREE.OctahedronGeometry(.52, 0), cyan,
        Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0,
        .23, 1.75, .23, snow);
      shard.rotation.z = a - Math.PI / 2;
      shard.castShadow = false;
      return shard;
    });
    const heart = glow(s, snow, '#e2faff', 0, 0, .18, .22);
    s.effects.push(time => {
      snow.rotation.z = time * .12;
      snow.rotation.y = Math.sin(time * .40) * .20;
      const pulse = 1 + .12 * Math.sin(time * 1.0);
      shards.forEach(shard => { shard.scale.y = 1.75 * pulse; });
      heart.scale.setScalar(.19 + .035 * Math.sin(time * 1.6));
    });
  }

  return true;
}
