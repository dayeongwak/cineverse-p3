/**
 * CINEVERSE NPC selfie set.
 * A brief visual-only photo pose uses clones of the actual rendered cast and
 * player's current outfit; it never teleports or rewrites live NPC AI.
 * Shared model geometries/materials are intentionally NOT disposed on exit.
 */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const MAX_SELFIE_GUESTS = 3;
export const SELFIE_POSES = Object.freeze(['heart', 'wave', 'cheek']);
export const SELFIE_INVITE_DISTANCE = 9;

export function nearbySelfieGuests(guests = [], position, distance = SELFIE_INVITE_DISTANCE) {
  if (!position) return [];
  const seen = new Set();
  return guests.filter(guest => {
    if (!guest || !guest.id || !guest.model?.visible || !guest.model?.parent) return false;
    const dx = guest.model.position.x - position.x;
    const dz = guest.model.position.z - position.z;
    if (Math.hypot(dx, dz) > distance || seen.has(guest.id)) return false;
    seen.add(guest.id);
    return true;
  }).sort((a, b) =>
    Math.hypot(a.model.position.x - position.x, a.model.position.z - position.z) -
    Math.hypot(b.model.position.x - position.x, b.model.position.z - position.z));
}

const safeClone = root => {
  try { return cloneSkinned(root); }
  catch (error) {
    console.warn('[CINEVERSE Selfie] 스켈레톤 복제 대신 일반 모델 복제',error);
    return root.clone(true);
  }
};

function clonedNode(sourceRoot, sourceNode, cloneRoot) {
  if (!sourceNode) return null;
  const path = [];
  for (let current = sourceNode; current && current !== sourceRoot; current = current.parent) {
    if (!current.parent) return null;
    path.unshift(current.parent.children.indexOf(current));
  }
  let target = cloneRoot;
  for (const index of path) target = target?.children[index];
  return target ?? null;
}

export const SELFIE_POSE_LABELS = Object.freeze({
  heart: '💕 두 손으로 하트',
  wave: '👋 손을 높이 들어 인사',
  cheek: '😊 양손 볼콕',
});

/**
 * Pose the actual cloned humanoid shoulder joints rather than the hand sockets:
 * in this rig, sockets are inside the animated arm, while other groups are
 * unlabelled. The face mesh is a stable anchor shared by all human actors.
 */
function findSelfieRig(model) {
  const face = model.getObjectByName('Unified smooth face');
  const head = face?.parent;
  const torso = head?.parent;
  const arms = (torso?.children ?? []).filter(child =>
    child.isGroup && Math.abs(child.position.x) > .12 &&
    child.position.y > .24 && child.position.y < .61);
  return {head, torso, arms: arms.sort((a,b)=>a.position.x-b.position.x)};
}

function addCheekAccent(head, models) {
  if (!head) return;
  const geometry = new THREE.CircleGeometry(.065, 20);
  const material = new THREE.MeshBasicMaterial({color:'#e88b9a',transparent:true,opacity:.63,
    depthWrite:false,side:THREE.DoubleSide});
  for (const side of [-1,1]) {
    const cheek = new THREE.Mesh(geometry, material);
    cheek.name='Selfie cheek pose visible blush';
    cheek.position.set(side*.15,-.065,.315);
    head.add(cheek);
  }
  models.push({geometry,material});
}

function addWaveAccent(root, index, offset, models) {
  const geometry = new THREE.TorusGeometry(.155,.023,7,24,0,Math.PI*1.65);
  const material = new THREE.MeshBasicMaterial({color:'#ffe4aa',side:THREE.DoubleSide});
  const accent = new THREE.Mesh(geometry,material);
  accent.name='Selfie waving arm golden motion accent';
  accent.position.set(offset+.42,2.24 + .045*(index%2),.36);
  accent.rotation.z=.44;
  root.add(accent);
  models.push({geometry,material});
}

function poseSelfieModel(model, index, total, pose, decorations) {
  const {head, torso, arms} = findSelfieRig(model);
  if (head) {
    head.rotation.z = pose === 'cheek' ? .14 : pose === 'heart' ? -.09 : .10;
    head.rotation.x = -.05;
  }
  if (torso) torso.rotation.z = pose === 'wave' ? -.07 : pose === 'heart' ? .04 : 0;
  // Both shoulders turn to show the pose clearly at a normal photo distance.
  const left = arms.find(arm=>arm.position.x<0);
  const right = arms.find(arm=>arm.position.x>0);
  if (pose === 'heart') {
    if (left) {left.rotation.x=-1.32;left.rotation.z=.76;}
    if (right) {right.rotation.x=-1.32;right.rotation.z=-.76;}
  } else if (pose === 'wave') {
    if (left) {left.rotation.x=-.38;left.rotation.z=-.10;}
    if (right) {right.rotation.x=-.36;right.rotation.z=2.35;}
  } else if (pose === 'cheek') {
    if (left) {left.rotation.x=-1.50;left.rotation.z=.48;}
    if (right) {right.rotation.x=-1.50;right.rotation.z=-.48;}
    addCheekAccent(head,decorations);
  }
  model.userData.selfiePose = pose;
  model.userData.selfieArmCount = arms.length;
  return {head, armCount:arms.length};
}

export function createNpcSelfieSet({ scene, player, guests = [], yaw = 0, pose = 'heart' }) {
  if (!scene?.add || !player?.obj) return null;
  const selected = guests.slice(0, MAX_SELFIE_GUESTS).filter(guest => guest.model);
  const originals = [];
  const decorations = [];
  const root = new THREE.Group();
  root.name = 'Temporary CINEVERSE NPC selfie actors';
  root.position.copy(player.pos);
  root.rotation.y = yaw;
  scene.add(root);
  const items = [{ model: player.obj, role: 'player', name: '나', source: null },
    ...selected.map(guest => ({ model: guest.model, role:'guest', name: guest.name, source:guest }))];
  const count = items.length;
  // Use an arc with the main character at the center for the two-person photo
  // and a balanced row for larger group shots.
  const spacing = count >= 4 ? .91 : 1.03;
  for (let i = 0; i < count; i++) {
    const entry = items[i];
    const sourceModel = entry.model;
    if (!sourceModel?.parent) continue;
    const actor = safeClone(sourceModel);
    // All cast members' faces are authored in the +Z direction. Lobby staff
    // (front-facing eyes at -Z) are rotated only in the temporary photo set.
    actor.position.set((i - (count - 1) / 2) * spacing, 0,
      Math.abs(i - (count - 1) / 2) * -.14);
    actor.rotation.set(0, entry.source?.lobbyStaff ? Math.PI : 0, 0);
    actor.visible = true;
    if (entry.source?.mark) {
      const marker = clonedNode(sourceModel, entry.source.mark, actor);
      if (marker) marker.visible = false;
    }
    const actorRig = poseSelfieModel(actor, i, count, pose, decorations);
    root.add(actor);
    if (pose === 'wave') addWaveAccent(root, i, actor.position.x, decorations);
    originals.push({ object: sourceModel, visible: sourceModel.visible });
    sourceModel.visible = false;
  }
  if (pose === 'heart') {
    // Small physical heart in the 3D scene, not a flat replacement for the
    // actual NPCs. Its shared parent turns with the camera-facing photo row.
    const outline = new THREE.Shape();
    outline.moveTo(0, -.18);
    outline.bezierCurveTo(-.18, -.08, -.38, .10, -.25, .25);
    outline.bezierCurveTo(-.15, .36, -.03, .29, 0, .19);
    outline.bezierCurveTo(.08, .36, .28, .34, .31, .16);
    outline.bezierCurveTo(.36, .03, .16, -.10, 0, -.18);
    const geometry = new THREE.ShapeGeometry(outline, 14);
    const material = new THREE.MeshBasicMaterial({
      color: '#ffd2e4', side: THREE.DoubleSide, transparent: true,
      opacity: .92, depthWrite:false,
    });
    for (let i = 0; i < Math.min(3, count); i++) {
      const heart = new THREE.Mesh(geometry, material);
      heart.name = 'Selfie floating pink heart';
      heart.position.set((i - (count - 1) / 2) * spacing + .38,
        2.22 + .14 * (i % 2), .36);
      heart.rotation.z = .17 * (i % 2 ? -1 : 1);
      heart.scale.setScalar(i === 0 ? .66 : .48);
      root.add(heart);
    }
    decorations.push({geometry,material});
  }
  let disposed = false;
  return {
    root,
    count,
    guestNames: selected.map(g => g.name),
    setYaw(angle) { root.rotation.y = angle; },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      // No clone geometry/material disposal: originals still own the resources.
      for (const entry of originals) entry.object.visible = entry.visible;
      root.clear();
      // Newly generated 3D sticker geometry is ours, not shared with NPCs.
      for (const item of decorations) { item.geometry.dispose(); item.material.dispose(); }
    },
  };
}

export function drawSelfieDecoration(ctx, width, height, names = [], pose = 'heart') {
  if (!ctx || width < 50 || height < 50) return;
  const f = Math.max(18, Math.round(width * .033));
  const margin = Math.round(f * 1.15);
  ctx.save?.();
  ctx.textBaseline = 'top';
  ctx.font = `700 ${f}px system-ui, sans-serif`;
  ctx.fillStyle = '#fff0f6';
  ctx.fillText(`♡  CINEVERSE SELFIE  ✦  ${SELFIE_POSE_LABELS[pose] ?? ''}`,margin,margin);
  ctx.font = `${Math.round(f * .9)}px system-ui, sans-serif`;
  ctx.fillStyle = '#ffcfda';
  ctx.fillText('♥',width - margin - 1.7 * f,margin + f*.3);
  ctx.fillText('✦',width - margin - 2.4 * f,margin + f*1.8);
  ctx.font = `600 ${Math.max(13,Math.round(f*.69))}px system-ui, sans-serif`;
  ctx.fillStyle = '#fff7e8';
  if (names.length) {
    const namesText = ['나',...names].join('  ♡  ');
    ctx.fillText(namesText.slice(0,48),margin,height - f*4.45);
  }
  ctx.restore?.();
}
