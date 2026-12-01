/** F9 classroom debugging overlay - W08 transforms / W09 projection / W10 BVH.
 * No performance cost except a short event listener when disabled.
 * Displays level-by-level BVH boxes as in W10 Lab 1_bvh_boxes.py.
 */
import * as THREE from 'three';
import { buildColliderBVH, colliderBVHDepth, colliderBVHNodesAtLevel } from './worlds/collider-bvh.js';

export function createCgLectureInspector({ scene, camera, player, getRoomKey, isBusy }) {
  const container = new THREE.Group();
  container.name = 'W10 BVH box visualization (debug only)';
  container.visible = false;
  scene.add(container);
  const color = new THREE.Color('#49e9e8');
  const panel = document.createElement('aside');
  panel.hidden = true;
  panel.setAttribute('aria-label', '컴퓨터그래픽스 강의 원리 시각화');
  panel.style.cssText = 'position:fixed;z-index:120;left:12px;top:12px;max-width:310px;'+
    'pointer-events:none;color:#f0fbff;background:#0f223ce8;padding:10px 12px;'+
    'border:1px solid #70c4d5aa;border-radius:10px;font:12px/1.6 monospace;white-space:pre-line';
  document.body.append(panel);
  let open = false, level = 2, key = '', root = null, count = 0, maxLevel = 0, lastUpdate = 0;
  const ndc = new THREE.Vector3();
  function clearBoxes() {
    while (container.children.length) {
      const child = container.children[0];
      container.remove(child);
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
  }
  function rebuild() {
    clearBoxes();
    const colliders = player.colliders ?? [];
    root = buildColliderBVH(colliders);
    count = colliders.length;
    maxLevel = colliderBVHDepth(root);
    level = Math.min(level, maxLevel);
    const nodes = colliderBVHNodesAtLevel(root, level).slice(0, 64);
    for (const node of nodes) {
      const [x0, z0, x1, z1] = node.bounds;
      // W10 lab uses aabb_min/max; these 2D xz colliders are extruded in y.
      const aabb = new THREE.Box3(new THREE.Vector3(x0, .02, z0),
        new THREE.Vector3(x1, 1.75, z1));
      const helper = new THREE.Box3Helper(aabb, color);
      helper.material.depthTest = true;  // W10: Z-buffer hides boxes behind walls.
      helper.material.transparent = true;
      helper.material.opacity = .6;
      container.add(helper);
    }
    return nodes.length;
  }
  function redraw() {
    panel.hidden = !open;
    container.visible = open;
    if (open) rebuild();
  }
  function handleKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return false;
    if (e.code === 'F9' && (!isBusy() || open)) {
      open = !open;
      key = getRoomKey();
      redraw();
      return true;
    }
    if (!open) return false;
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
      level = Math.max(0, Math.min(maxLevel, level + (e.code === 'BracketRight' ? 1 : -1)));
      rebuild();
      return true;
    }
    return false;
  }
  function update(t) {
    if (!open || t - lastUpdate < .25) return;
    lastUpdate = t;
    const newKey = getRoomKey();
    if (newKey !== key || count !== (player.colliders?.length ?? 0)) {
      key = newKey;
      rebuild();
    }
    // W09 viewing pipeline: model->world->view->NDC (project does the chain).
    ndc.copy(player.pos).project(camera);
    const inside = Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && ndc.z >= -1 && ndc.z <= 1;
    panel.textContent = `F9 · 수업 개념 시각화 (닫기 F9)\n` +
      `W08 계층 변환: 그룹 → 월드행렬\n` +
      `W09 플레이어 NDC: (${ndc.x.toFixed(2)}, ${ndc.y.toFixed(2)}, ${ndc.z.toFixed(2)})\n` +
      `W09 화면 안: ${inside ? '예' : '아니오'}\n` +
      `W10 BVH: ${count}개 충돌체 / 깊이 ${maxLevel}\n` +
      `상자 표시 단계: ${level} / ${maxLevel}   [ 와 ] 로 변경\n` +
      `연한 청록색 선 = 충돌 AABB 계층 (실제 벽은 아님)`;
  }
  return { handleKey, update, get open() { return open; } };
}
