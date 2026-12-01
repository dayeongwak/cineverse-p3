/**
 * W10L1: BVH + AABB broad phase (adapted from the class bvh.py lab).
 * The source lab groups triangles in xyz. Our walking game colliders are
 * already 2D xz AABBs / circles; BVH separates these collider objects.
 * Only the candidate list is filtered: exact collision remains unchanged.
 * No dependency on THREE, WebGL, canvas or the browser.
 */
export function colliderBounds(c) {
  if (c?.type === 'box' && Array.isArray(c.lo) && Array.isArray(c.hi)) {
    return [Math.min(c.lo[0], c.hi[0]), Math.min(c.lo[1], c.hi[1]),
      Math.max(c.lo[0], c.hi[0]), Math.max(c.lo[1], c.hi[1])];
  }
  if (c?.type === 'circle' && Array.isArray(c.c) && Number.isFinite(c.r)) {
    return [c.c[0] - c.r, c.c[1] - c.r, c.c[0] + c.r, c.c[1] + c.r];
  }
  return null;
}

export function aabbOverlapXZ(a, b) {
  return a[0] <= b[2] && b[0] <= a[2] &&
    a[1] <= b[3] && b[1] <= a[3];
}

/** Build a deterministic binary BVH, with safeguards for identical centroids. */
export function buildColliderBVH(colliders, { leafSize = 4 } = {}) {
  const items = (colliders ?? []).map((collider, index) => ({
    collider, index, bounds: colliderBounds(collider),
  })).filter(x => x.bounds?.every(Number.isFinite));
  const size = Math.max(1, Math.trunc(leafSize));
  function create(rows, level = 0) {
    if (!rows.length) return null;
    const bounds = [Infinity, Infinity, -Infinity, -Infinity];
    for (const row of rows) {
      bounds[0] = Math.min(bounds[0], row.bounds[0]);
      bounds[1] = Math.min(bounds[1], row.bounds[1]);
      bounds[2] = Math.max(bounds[2], row.bounds[2]);
      bounds[3] = Math.max(bounds[3], row.bounds[3]);
    }
    const node = { bounds, level, count: rows.length, left: null, right: null, items: null };
    if (rows.length <= size) { node.items = rows; return node; }
    // Exactly as in the W10 lab: choose the longest extent and split at its middle.
    const axis = bounds[2] - bounds[0] >= bounds[3] - bounds[1] ? 0 : 1;
    const center = (bounds[axis] + bounds[axis + 2]) / 2;
    let left = rows.filter(r => (r.bounds[axis] + r.bounds[axis + 2]) / 2 <= center);
    let right = rows.filter(r => (r.bounds[axis] + r.bounds[axis + 2]) / 2 > center);
    if (!left.length || !right.length) {
      const sorted = rows.slice().sort((a, b) =>
        (a.bounds[axis] + a.bounds[axis + 2]) - (b.bounds[axis] + b.bounds[axis + 2]) || a.index - b.index);
      const middle = Math.floor(rows.length / 2);
      left = sorted.slice(0, middle);
      right = sorted.slice(middle);
    }
    node.left = create(left, level + 1);
    node.right = create(right, level + 1);
    return node;
  }
  return create(items);
}

/** Search a query AABB and count visited nodes, for classroom comparisons. */
export function queryColliderBVH(root, query, stats = null) {
  const found = [];
  function visit(node) {
    if (!node) return;
    if (stats) stats.nodes = (stats.nodes ?? 0) + 1;
    if (!aabbOverlapXZ(node.bounds, query)) return;
    if (node.items) {
      for (const item of node.items) {
        if (stats) stats.candidates = (stats.candidates ?? 0) + 1;
        if (aabbOverlapXZ(item.bounds, query)) found.push(item);
      }
    } else {
      visit(node.left);
      visit(node.right);
    }
  }
  visit(root);
  // Preserve original ordering for systems that resolve walls sequentially.
  found.sort((a, b) => a.index - b.index);
  return found.map(x => x.collider);
}

/** W10 lab: visualize nodes at a single depth. Include leaves above that depth. */
export function colliderBVHNodesAtLevel(root, level) {
  const nodes = [];
  const visit = node => {
    if (!node) return;
    if (node.level >= level || node.items) nodes.push(node);
    else { visit(node.left); visit(node.right); }
  };
  visit(root);
  return nodes;
}

export function colliderBVHDepth(root) {
  return !root ? 0 : root.items ? root.level :
    Math.max(colliderBVHDepth(root.left), colliderBVHDepth(root.right));
}
