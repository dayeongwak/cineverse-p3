import * as THREE from 'three';

/**
 * A small, deterministic 3D wand show in the existing Charms classroom.
 * Visual effects are created once per room, never allocated per frame.
 * The story guide controls the sequence; this controller only animates it.
 */
export const WAND_SPELLS = Object.freeze({
  lumos: Object.freeze({ label: '루모스 · 지팡이 빛', color: '#fff1b5', targetY: 2.25 }),
  leviosa: Object.freeze({ label: '윙가르디움 레비오사 · 깃털 부유', color: '#b8cfff', targetY: 2.90 }),
  protego: Object.freeze({ label: '프로테고 · 방어막', color: '#87e9f8', targetY: 2.40 }),
});

export const WAND_CAST_DURATION = 3.2;
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function createHogwartsWandMagic({ room, player, avatar }) {
  const root = new THREE.Group();
  root.name = '호그와트 지팡이 마법 시연';
  room.group.add(root);

  const lineCount = 40;
  const beamArray = new Float32Array(lineCount * 3);
  const beamGeometry = new THREE.BufferGeometry();
  beamGeometry.setAttribute('position', new THREE.BufferAttribute(beamArray, 3));
  const beamMaterial = new THREE.LineBasicMaterial({
    color: '#b8cfff', transparent: true, opacity: .92, depthWrite: false,
    toneMapped: false, blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Line(beamGeometry, beamMaterial);
  beam.name = '지팡이 끝에서 나오는 주문 광선';
  beam.frustumCulled = false;
  beam.visible = false;
  root.add(beam);

  // WebGL line width is often only one pixel. Add a translucent 3D core so
  // the cast remains visible even from the classroom's wide camera angle.
  const coreMaterial = new THREE.MeshBasicMaterial({
    color: '#b8cfff', transparent: true, opacity: .26, depthWrite: false,
    toneMapped: false, blending: THREE.AdditiveBlending,
  });
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(.045, .025, 1, 8), coreMaterial);
  beamCore.name = '굵게 보이는 주문 광선';
  beamCore.castShadow = false;
  beamCore.visible = false;
  root.add(beamCore);
  const beamDirection = new THREE.Vector3();
  const beamMidpoint = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  const glowMaterial = new THREE.MeshBasicMaterial({
    color: '#fff1b5', transparent: true, opacity: .95, depthWrite: false,
    toneMapped: false, blending: THREE.AdditiveBlending,
  });
  const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 10), glowMaterial);
  tipGlow.name = '지팡이 끝 마법 빛';
  tipGlow.visible = false;
  root.add(tipGlow);

  const impactMaterial = new THREE.MeshBasicMaterial({
    color: '#b8cfff', transparent: true, opacity: .88, depthWrite: false,
    toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const impactRing = new THREE.Mesh(new THREE.TorusGeometry(.38, .027, 6, 40), impactMaterial);
  impactRing.name = '주문 충돌 파동';
  impactRing.visible = false;
  root.add(impactRing);

  const shieldMaterial = new THREE.MeshPhysicalMaterial({
    color: '#9eebfb', emissive: '#47d3f8', emissiveIntensity: .26,
    transparent: true, opacity: .26, roughness: .15, metalness: .08,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.02, 18, 12,
    0, Math.PI * 2, 0, Math.PI * .58), shieldMaterial);
  shield.name = '프로테고 반구형 방어막';
  shield.rotation.x = Math.PI / 2;
  shield.position.set(0, 1.96, -6.15);
  shield.visible = false;
  root.add(shield);

  const trailCount = 30;
  const trailArray = new Float32Array(trailCount * 3);
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailArray, 3));
  const trailMaterial = new THREE.PointsMaterial({
    color: '#d9eaff', size: .10, sizeAttenuation: true,
    transparent: true, opacity: .84, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparkles = new THREE.Points(trailGeometry, trailMaterial);
  sparkles.name = '지팡이 주문 잔광';
  sparkles.frustumCulled = false;
  sparkles.visible = false;
  root.add(sparkles);

  // Use the player's real hand attachment, not a disembodied floating wand.
  const playerWand = new THREE.Group();
  playerWand.name = '플레이어 주문 지팡이';
  const wandWood = new THREE.MeshPhysicalMaterial({
    color: '#51362e', roughness: .72, metalness: .02,
  });
  const wandAccent = new THREE.MeshPhysicalMaterial({
    color: '#bd9869', roughness: .5, metalness: .2,
  });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.010, .022, .43, 8), wandWood);
  stem.position.set(0, -.16, .09);
  stem.rotation.x = -.23;
  playerWand.add(stem);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.027, .034, .13, 8), wandAccent);
  handle.position.set(0, -.36, .12);
  handle.rotation.x = -.23;
  playerWand.add(handle);
  playerWand.visible = false;

  const feather = room.group.getObjectByName('Hogwarts wand lesson feather');
  const featherBase = feather?.position.clone();
  const teacher = caster => room.cast?.actors?.find(actor =>
    actor.id === (caster === 'harry' ? 'harry-charms' : 'flitwick') && actor.model.visible);
  const position = new THREE.Vector3();
  const startPoint = new THREE.Vector3();
  const targetPoint = new THREE.Vector3();
  const teacherFallback = new THREE.Vector3(.3, 1.45, .12);
  const localHandTip = new THREE.Vector3(0, -.26, .13);

  let playing = null;
  let elapsed = 0;
  let done = null;
  let timer = 0;

  function resetFeather() {
    if (!feather) return;
    feather.userData.wandLessonActive = false;
    if (featherBase) feather.position.copy(featherBase);
    feather.rotation.z = .42;
  }
  function hide() {
    beam.visible = beamCore.visible = tipGlow.visible = impactRing.visible = shield.visible = sparkles.visible = false;
    playerWand.visible = false;
  }
  function cancel() {
    const wasPlayer = playing?.caster === 'player';
    playing = null;
    done = null;
    elapsed = 0;
    hide();
    if (wasPlayer) avatar?.action(null);
    resetFeather();
  }
  function play({ caster = 'teacher', spell = 'leviosa', onComplete } = {}) {
    if (playing || !WAND_SPELLS[spell]) return false;
    if ((caster === 'teacher' || caster === 'harry') && !teacher(caster)) return false;
    if (caster === 'player' && !avatar?.hand) return false;
    playing = { caster, spell };
    elapsed = 0;
    done = typeof onComplete === 'function' ? onComplete : null;
    beamMaterial.color.set(WAND_SPELLS[spell].color);
    coreMaterial.color.set(WAND_SPELLS[spell].color);
    glowMaterial.color.set(WAND_SPELLS[spell].color);
    impactMaterial.color.set(WAND_SPELLS[spell].color);
    trailMaterial.color.set(WAND_SPELLS[spell].color);
    if (caster === 'player') {
      avatar.hand.add(playerWand);
      playerWand.visible = true;
      avatar.action('wand');
    }
    resetFeather();
    if (feather) feather.userData.wandLessonActive = true;
    return true;
  }
  function wandOrigin() {
    const npcCaster = playing?.caster === 'teacher' || playing?.caster === 'harry';
    const model = npcCaster ? teacher(playing.caster) : null;
    const socket = npcCaster ? model?.handSocket : avatar?.hand;
    const fallbackRoot = npcCaster ? model?.model : player?.obj;
    if (socket) {
      socket.updateWorldMatrix(true, false);
      startPoint.copy(localHandTip);
      socket.localToWorld(startPoint);
    } else if (fallbackRoot) {
      fallbackRoot.updateWorldMatrix(true, false);
      startPoint.copy(teacherFallback);
      fallbackRoot.localToWorld(startPoint);
    } else startPoint.set(.3, 1.45, -2.0);
    room.group.updateWorldMatrix(true, false);
    room.group.worldToLocal(startPoint);
    return startPoint;
  }
  function spellTarget(t) {
    if (playing?.spell === 'leviosa') {
      targetPoint.set(0, 1.85 + ease((t - .6) / 1.9) * 2.05, -6.98);
    } else if (playing?.spell === 'lumos') {
      targetPoint.set(0, 2.0, -6.98);
    } else {
      targetPoint.set(0, 2.0, -6.15);
    }
    return targetPoint;
  }
  function animate(dt, time) {
    if (!playing) return false;
    elapsed = Math.min(WAND_CAST_DURATION, elapsed + Math.max(0, Math.min(.08, dt)));
    timer += Math.max(0, dt);
    const t = elapsed;
    if (playing.caster === 'teacher' || playing.caster === 'harry') {
      const actor = teacher(playing.caster);
      if (actor) {
        // The normal NPC schedule is still authoritative. Only pose is
        // overridden after it updates for the short magic demonstration.
        actor.pose(dt, 'wand', time + actor.phase, 0, false, 'excited');
      }
    }
    const origin = wandOrigin();
    const target = spellTarget(t);
    const live = t > .48 && t < 2.94;
    tipGlow.visible = t > .18;
    tipGlow.position.copy(origin);
    tipGlow.scale.setScalar(.75 + .32 * Math.sin(time * 8.1) ** 2);
    tipGlow.material.opacity = Math.min(.96, ease((t - .18) / .35)) * (1 - ease((t - 2.72) / .45));
    beam.visible = live && playing.spell !== 'lumos';
    beamCore.visible = beam.visible;
    if (beamCore.visible) {
      beamDirection.subVectors(target, origin);
      const length = beamDirection.length();
      beamMidpoint.addVectors(origin, target).multiplyScalar(.5);
      beamCore.position.copy(beamMidpoint);
      beamCore.scale.set(1, Math.max(.001, length), 1);
      beamCore.quaternion.setFromUnitVectors(worldUp, beamDirection.normalize());
      coreMaterial.opacity = .26 * (1 - ease((t - 2.24) / .62));
    }
    impactRing.visible = live;
    sparkles.visible = live;
    shield.visible = playing.spell === 'protego' && t > 1.0 && t < 2.96;
    shield.scale.setScalar(.65 + ease((t - 1) / .8) * .45);
    shield.material.opacity = .23 * (1 - ease((t - 2.3) / .6));
    impactRing.position.copy(target);
    impactRing.scale.setScalar(.4 + ease((t - .5) / 1.25) * 2.2);
    impactRing.rotation.y = time * .6;
    impactRing.material.opacity = .75 * (1 - ease((t - 2.1) / .9));
    if (feather && playing.spell === 'leviosa') {
      feather.position.y = target.y;
      feather.rotation.y = time * 1.3;
    }
    if (live) {
      const revealed = Math.max(2, Math.round(lineCount * ease((t - .48) / .78)));
      for (let i = 0; i < lineCount; i++) {
        const k = i / (lineCount - 1);
        const arch = .68 * Math.sin(Math.PI * k);
        beamArray[i * 3] = origin.x + (target.x - origin.x) * k + Math.sin(k * 15 + time * 9) * .07 * k;
        beamArray[i * 3 + 1] = origin.y + (target.y - origin.y) * k + arch;
        beamArray[i * 3 + 2] = origin.z + (target.z - origin.z) * k + Math.cos(k * 13 - time * 10) * .06 * k;
      }
      beamGeometry.attributes.position.needsUpdate = true;
      beamGeometry.setDrawRange(0, revealed);
      for (let i = 0; i < trailCount; i++) {
        const k = ((i * .19 + time * .44) % 1);
        const wobble = .16 + (i % 5) * .04;
        trailArray[i * 3] = origin.x + (target.x - origin.x) * k + Math.cos(i * 2.4 + time * 5) * wobble;
        trailArray[i * 3 + 1] = origin.y + (target.y - origin.y) * k + .66 * Math.sin(Math.PI * k)
          + Math.sin(i * 1.7 + time * 4) * wobble;
        trailArray[i * 3 + 2] = origin.z + (target.z - origin.z) * k + Math.sin(i * 2.1 + time * 5) * wobble;
      }
      trailGeometry.attributes.position.needsUpdate = true;
      beamMaterial.opacity = .72 * (1 - ease((t - 2.24) / .62));
      trailMaterial.opacity = .82 * (1 - ease((t - 2.22) / .65));
    }
    if (elapsed >= WAND_CAST_DURATION) {
      const callback = done;
      cancel();
      callback?.();
    }
    return true;
  }
  function poseCamera(camera) {
    if (!playing || elapsed > 2.65) return false;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    // Frame the real casting character AND the reacting practice feather.
    position.set(5.75, 3.25, 4.4);
    camera.position.lerp(position, .12);
    camera.lookAt(.6, 1.85, -5.4);
    return true;
  }
  return {
    play, cancel, update: animate, poseCamera,
    get active() { return !!playing; },
    get caster() { return playing?.caster ?? null; },
    get spell() { return playing?.spell ?? null; },
  };
}
