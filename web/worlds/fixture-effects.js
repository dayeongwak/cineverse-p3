import * as THREE from 'three';

// 장식만 바뀌는 레버가 아니라, 스위치를 켜면 해당 공간에 3D 변화가 생긴다.
// 모든 효과는 소품의 로컬 좌표계에 배치되어 세계 간 이동 시 섞이지 않는다.
const REACTIONS = {
  'charms-lever': 'spell',
  'boiler-lever': 'steam',
  'emotion-panel': 'memory',
  'jungle-lever': 'flag',
  'ice-switch': 'ice',
};

function shape(parent, geometry, color, at, options = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? .3,
    metalness: options.metalness ?? .06,
    transparent: Boolean(options.transparent),
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? color,
    emissiveIntensity: options.emissiveIntensity ?? .38,
    side: THREE.DoubleSide,
    depthWrite: !options.transparent,
  });
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...at);
  object.castShadow = false;
  object.receiveShadow = false;
  parent.add(object);
  return object;
}

function glitter(parent, color, count, radius, height) {
  const particles = [];
  const geometry = new THREE.OctahedronGeometry(.055, 0);
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const r = radius * (.35 + (i % 5) / 7);
    const point = shape(parent, geometry, color,
      [Math.cos(angle) * r, height + (i % 4) * .18, Math.sin(angle) * r],
      { emissiveIntensity: 1 });
    particles.push({ point, angle, r, index: i });
  }
  return particles;
}

export function installFixtureEffects(room, spec, root, getLevel) {
  const reaction = REACTIONS[spec.id];
  if (!reaction) return;

  const effect = new THREE.Group();
  effect.name = 'Active effect - ' + spec.id;
  root.add(effect);

  const color = {
    spell: '#bd90fa', steam: '#d9f6ff', memory: '#f9c0f6',
    flag: '#ffd06a', ice: '#a5edff',
  }[reaction];
  const light = new THREE.PointLight(color, 0, 5, 2);
  light.position.set(0, 1.35, -.45);
  effect.add(light);

  const pieces = [];
  const sparks = [];
  let banner = null;

  if (reaction === 'spell') {
    const crystal = shape(effect, new THREE.OctahedronGeometry(.36, 1),
      '#c2a7ff', [0, 1.58, -.48], { emissiveIntensity: 1.1 });
    pieces.push(crystal);
    sparks.push(...glitter(effect, '#fff0c7', 11, .85, 1.0));
  }

  if (reaction === 'steam') {
    // 투명한 증기 입자가 보일러 스위치를 조작할 때 위로 솟아오른다.
    for (let i = 0; i < 9; i++) {
      const puff = shape(effect, new THREE.SphereGeometry(.15, 8, 6),
        '#ecf7ff', [0, .65, -.5],
        { transparent: true, opacity: .3, emissiveIntensity: .05, roughness: 1 });
      pieces.push(puff);
    }
  }

  if (reaction === 'memory') {
    const colors = ['#ffdc87', '#9dcbff', '#ffa0a9', '#b0f5dc', '#d6afff'];
    for (let i = 0; i < 5; i++) {
      const orb = shape(effect, new THREE.SphereGeometry(.17, 12, 10),
        colors[i], [0, 1.33, -.48], { emissiveIntensity: .9 });
      pieces.push(orb);
    }
    const ring = shape(effect, new THREE.TorusGeometry(.72, .045, 8, 40),
      '#fff0d4', [0, 1.23, -.48], { emissiveIntensity: .9 });
    ring.rotation.x = Math.PI / 2;
    pieces.push(ring);
  }

  if (reaction === 'flag') {
    // 카트 트랙과 별개로, 정글 레버를 올리면 체크포인트 깃발이 올라간다.
    const pole = shape(effect, new THREE.CylinderGeometry(.035, .035, 2.4, 9),
      '#c1c6bb', [-.5, 1.28, -.57], { emissiveIntensity: 0, metalness: .5 });
    pieces.push(pole);
    const cloth = new THREE.Shape();
    cloth.moveTo(0, 0);
    cloth.lineTo(.89, -.24);
    cloth.lineTo(0, -.53);
    cloth.closePath();
    banner = shape(effect, new THREE.ShapeGeometry(cloth),
      '#f5ca58', [-.5, 2.35, -.57], { roughness: .7, emissiveIntensity: .18 });
    pieces.push(banner);
    sparks.push(...glitter(effect, '#ffe8a5', 6, .6, 1.2));
  }

  if (reaction === 'ice') {
    // 활성화한 동안 실제 결정 메시가 아래에서 자라 올라온다.
    const geometry = new THREE.OctahedronGeometry(.25, 0);
    for (const [i, x, z, height] of [
      [0, -.54, -.52, 1.1], [1, -.18, -.70, 1.57],
      [2, .20, -.48, 1.23], [3, .57, -.63, .91],
    ]) {
      const crystal = shape(effect, geometry,
        i % 2 ? '#d1f6ff' : '#8adbed', [x, 0, z],
        { metalness: .12, emissiveIntensity: .42 });
      crystal.userData.crystalHeight = height;
      pieces.push(crystal);
    }
    sparks.push(...glitter(effect, '#effbff', 8, .76, 1.14));
  }

  room.s.effects.push(time => {
    const level = THREE.MathUtils.clamp(Number(getLevel()) || 0, 0, 1);
    effect.visible = level > .004;
    if (!effect.visible) return;

    light.intensity = level * (1.3 + .12 * Math.sin(time * 3));

    if (reaction === 'spell') {
      const crystal = pieces[0];
      crystal.rotation.y = time * .9;
      crystal.rotation.z = .22 * Math.sin(time * .85);
      crystal.position.y = 1.55 + .11 * Math.sin(time * 2);
      crystal.scale.setScalar(.5 + level * .5);
    }

    if (reaction === 'steam') {
      for (const [i, puff] of pieces.entries()) {
        const phase = (time * (.37 + i % 3 * .09) + i / pieces.length) % 1;
        puff.position.set(
          Math.sin(time * 1.2 + i * 2.4) * .26,
          .45 + phase * 1.8,
          -.42 + Math.cos(i * 2.1) * .22
        );
        puff.scale.setScalar(level * (.7 + phase * 1.8));
        puff.material.opacity = level * .32 * (1 - phase);
      }
    }

    if (reaction === 'memory') {
      for (let i = 0; i < 5; i++) {
        const angle = time * 1.3 + i * Math.PI * 2 / 5;
        pieces[i].position.set(
          Math.cos(angle) * .55,
          1.3 + .2 * Math.sin(time * 2.5 + i),
          -.48 + Math.sin(angle) * .55
        );
        pieces[i].scale.setScalar(.35 + level * .65);
      }
      pieces[5].rotation.z = time * .23;
      pieces[5].scale.setScalar(.5 + level * .5);
    }

    if (reaction === 'flag' && banner) {
      banner.position.y = .49 + 1.86 * level;
      banner.rotation.y = Math.sin(time * 2.1) * .17;
      banner.scale.x = .6 + .4 * level;
    }

    if (reaction === 'ice') {
      for (const [i, crystal] of pieces.entries()) {
        const height = crystal.userData.crystalHeight;
        crystal.scale.set(.9, level * height * (1 + .035 * Math.sin(time * 2 + i)), .9);
        crystal.position.y = .18 + .31 * height * level;
        crystal.rotation.y = (i % 2 ? -.19 : .16) + Math.sin(time * .35 + i) * .035;
      }
    }

    for (const { point, angle, r, index } of sparks) {
      point.position.y = .72 + (index % 5) * .17 + .18 * Math.sin(time * 2.7 + angle);
      point.position.x = Math.cos(angle + time * .35) * r;
      point.position.z = -.5 + Math.sin(angle + time * .35) * r;
      point.scale.setScalar(level * (.4 + .6 * Math.abs(Math.sin(time * 1.6 + index))));
    }
  });
}
