import { joinedDoorTransform, doorwayVistaDistance } from './room-vista.js';
import { isArrivalClear } from './navigation-safety.js';
import { buildColliderBVH } from './collider-bvh.js';

/**
 * Pair-of-doors coordinate frame: all walk-through views are the SAME 3D
 * scenery, seen from opposite sides. Do not use this for ferries, train rides,
 * magical portals, or Peach Castle's special inner-plaza entrance.
 */
export function physicalDoorView(world, sourceId, from, destinationId, to) {
  if (!from || !to || from.target !== destinationId || to.target !== sourceId ||
      from.key !== to.key || from.mode !== 'walk' || to.mode !== 'walk') return null;
  if (!doorwayVistaDistance(world,sourceId,from) ||
      !doorwayVistaDistance(world,destinationId,to)) return null;
  return joinedDoorTransform(to,from); // source-local -> destination-local
}

export function transformViewHeading(yaw, transform) {
  if (!Number.isFinite(yaw) || !Number.isFinite(transform?.yaw)) return null;
  const angle=yaw+transform.yaw;
  return Math.atan2(Math.sin(angle),Math.cos(angle));
}

export function transformDoorPoint(point, transform) {
  if (!point || !transform || ![point.x,point.z].every(Number.isFinite)) return null;
  const c=Math.cos(transform.yaw),s=Math.sin(transform.yaw);
  return {
    x:c*point.x+s*point.z+transform.x,
    z:-s*point.x+c*point.z+transform.z,
  };
}

/**
 * Keep the lateral position a visitor had when entering, so left-side railings,
 * buildings and scenery remain on the same side after the room swap. The
 * collision test always runs first; on obstruction the original safe-room
 * arrival stays in charge.
 */
export function continuousDoorArrival({world, source, destination, from, to,
    position, colliders, radius=.35}) {
  const transform=physicalDoorView(world,source?.id,from,destination?.id,to);
  if (!transform || !source || !destination || !position) return null;
  // Matching door heights are aligned by joinedDoorTransform's Y offset;
  // destination floor can differ (Hogwarts stairs, Ice Palace balcony).
  const mapped=transformDoorPoint(position,transform);
  if (!mapped) return null;
  const floor=to.floor??0;
  const lateral=(mapped.x-to.x)*to.dz-(mapped.z-to.z)*to.dx;
  const halfWidth=Math.max(0,(to.width??2.8)/2-radius-.18);
  const shifted=Math.max(-halfWidth,Math.min(halfWidth,lateral));
  const colliderIndex=(colliders?.length??0)>=12?buildColliderBVH(colliders):null;
  const offsets=[shifted,shifted-.32,shifted+.32,shifted-.75,shifted+.75,0];
  for(const inset of [1.28,1.68,2.05,2.8,3.6,4.8]) {
    for(const offset of offsets) {
      if (Math.abs(offset)>halfWidth+.001) continue;
      const x=to.x-to.dx*inset+to.dz*offset;
      const z=to.z-to.dz*inset-to.dx*offset;
      if (isArrivalClear(destination,colliders,x,z,radius,floor,colliderIndex)) {
        return {
          x,z,floor,safe:true,continuous:true,
          floorY: floor===0 && Number.isFinite(destination.walkHeight)
            ? destination.walkHeight : (to.floorY??destination.floors?.[floor]??0),
          heading:transform.yaw,
        };
      }
    }
  }
  return null;
}
