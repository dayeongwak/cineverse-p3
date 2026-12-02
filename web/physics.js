// Collision, a bouncing ball, and mouse picking with rays.
//
// Colliders live on the ground plane (x, z), because characters only walk:
//   { type: 'box', lo: [x, z], hi: [x, z], height }      from an AABB (houses, cars, fences)
//   { type: 'circle', c: [x, z], r, height }            a trunk (trees)
import * as THREE from 'three';
import { pushOut, moveCircleSwept } from './collision-core.js';
export { pushOut, moveCircleSwept };

// Move a circle (pos.xz, radius) out of every collider. Sliding along walls comes
// for free: only the component into the wall is removed.

export class Ball {
  static RADIUS = 0.18;      // m
  static GRAVITY = 9.8;      // m/s^2
  static BOUNCE = 0.55;      // restitution on the ground
  static WALL_BOUNCE = 0.5;  // restitution on walls
  static ROLL_DRAG = 2.5;    // 1/s, rolling friction while on the ground

  constructor(mesh) {
    this.mesh = mesh;          // the sphere that gets drawn
    this.vel = new THREE.Vector3();
    this.held = true;          // in someone's hand or mouth: physics off
    this.onHit = [];           // observers: f(ball, kind, speed), kind is 'ground' or 'wall'
    mesh.position.set(0, -10, 0);
  }
  get pos() { return this.mesh.position; }
  get speed() { return this.vel.length(); }
  get resting() { return !this.held && this.pos.y <= Ball.RADIUS + 1e-3 && this.speed < 0.6; }

  throw(start, velocity) { this.pos.copy(start); this.vel.copy(velocity); this.held = false; }
  holdAt(p) { this.held = true; this.vel.set(0, 0, 0); this.pos.copy(p); }
  dropAt(p) { this.held = false; this.vel.set(0, 0, 0); this.pos.set(p.x, Ball.RADIUS, p.z); }

  update(dt, colliders) {
    if (this.held) return;
    // semi-implicit Euler: update velocity first, then position
    this.vel.y -= Ball.GRAVITY * dt;
    this.pos.addScaledVector(this.vel, dt);
    const p = this.pos;
    if (p.y < Ball.RADIUS) {                       // ground
      p.y = Ball.RADIUS;
      if (this.vel.y < 0) {
        if (this.vel.y < -0.8) for (const f of this.onHit) f(this, 'ground', -this.vel.y);
        this.vel.y = -this.vel.y * Ball.BOUNCE;
        if (this.vel.y < 0.4) this.vel.y = 0;
      }
    }
    if (p.y <= Ball.RADIUS + 1e-3) {               // rolling
      const k = Math.exp(-Ball.ROLL_DRAG * dt);
      this.vel.x *= k; this.vel.z *= k;
      if (Math.hypot(this.vel.x, this.vel.z) < 0.05) { this.vel.x = 0; this.vel.z = 0; }
    }
    for (const c of colliders) {                   // walls: push out and reflect
      if (p.y > c.height) continue;
      const bx = p.x, bz = p.z;
      pushOut(p, Ball.RADIUS, [c]);
      const mx = p.x - bx, mz = p.z - bz, n = Math.hypot(mx, mz);
      if (n > 1e-9) {
        const nx = mx / n, nz = mz / n, vn = this.vel.x * nx + this.vel.z * nz;
        if (vn < 0) {
          if (vn < -0.8) for (const f of this.onHit) f(this, 'wall', -vn);
          this.vel.x -= (1 + Ball.WALL_BOUNCE) * vn * nx;
          this.vel.z -= (1 + Ball.WALL_BOUNCE) * vn * nz;
        }
      }
    }
  }
}

// ------------------------------------------------------------ picking
// World-space ray through pixel (mx, my). Pixel y grows downward.
export function mouseRay(mx, my, width, height, camera) {
  const ndc = new THREE.Vector2((2 * mx) / width - 1, 1 - (2 * my) / height);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  return ray.ray;
}

// Slab method: distance to the first hit, or null (THREE.Ray.intersectBox does the same).
export function rayAABB(ray, box) {
  const hit = ray.intersectBox(box, new THREE.Vector3());
  return hit ? hit.distanceTo(ray.origin) : null;
}

export function rayGround(ray, height = 0) {
  if (Math.abs(ray.direction.y) < 1e-9) return null;
  const t = (height - ray.origin.y) / ray.direction.y;
  return t > 0 ? t : null;
}
