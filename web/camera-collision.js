import * as THREE from 'three';

// The near plane needs space too, even if the camera origin is inside the wall.
const CLEARANCE = .34;

export function cameraBounds(min, max) {
  return new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max));
}

export function createCameraClip() {
  const ray = new THREE.Ray();
  const inside = new THREE.Box3();
  const solid = new THREE.Box3();
  const hit = new THREE.Vector3();

  return function clipCamera(position, target, space, colliders, floorY=0) {
    inside.copy(space).expandByScalar(-CLEARANCE);
    inside.clampPoint(target, ray.origin);
    ray.direction.subVectors(position, ray.origin);
    const length = ray.direction.length();
    if (length < .001) return;
    ray.direction.multiplyScalar(1 / length);
    let allowed = length;
    if (ray.intersectBox(inside, hit)) allowed = Math.min(length, hit.distanceTo(ray.origin) - .045);

    for (const collider of colliders) {
      if (collider.height <= floorY + .18) continue;
      const bounds = collider.type === 'box' ? collider : {
        lo: [collider.c[0] - collider.r, collider.c[1] - collider.r],
        hi: [collider.c[0] + collider.r, collider.c[1] + collider.r],
      };
      solid.min.set(bounds.lo[0] - .12, floorY, bounds.lo[1] - .12);
      solid.max.set(bounds.hi[0] + .12, collider.height + .12, bounds.hi[1] + .12);
      if (solid.containsPoint(ray.origin)) continue;
      if (ray.intersectBox(solid, hit)) {
        allowed = Math.min(allowed, hit.distanceTo(ray.origin) - .065);
      }
    }

    ray.at(Math.max(.045, allowed), position);
    inside.clampPoint(position, position);
  };
}
