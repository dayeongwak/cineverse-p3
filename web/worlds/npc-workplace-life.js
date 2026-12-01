import { createNpcWorkstations } from './npc-workstations.js';
import { poseCastActor } from './people.js';

// Ambient crowd members use actual animated workstations, not just a static pose.
// At most ONE background resident per room uses this optional display at a time.
// Scheduled cast and story fixtures remain owned by their original systems.
const TASK_ACTIONS = new Set(['book', 'write', 'eat', 'trade', 'scrub', 'lever']);
const RANGE = 13;

export function chooseWorkplaceActor(actors, world, area, player, exclude = []) {
  if (!player) return null;
  const prefix = `${world}-${area}-`;
  let best = null, score = Infinity;
  for (const actor of actors) {
    if (!actor?.id?.startsWith(prefix) || exclude.includes(actor) ||
        actor.followingPlayer || (actor.floor ?? 0) !== 0 ||
        !actor.model?.parent || !actor.model.visible || actor.wait < 2 ||
        !TASK_ACTIONS.has(actor.action)) continue;
    const distance = Math.hypot(actor.model.position.x - player.x,
      actor.model.position.z - player.z);
    if (distance < RANGE && distance < score) { best = actor; score = distance; }
  }
  return best;
}

export function createNpcWorkplaceLife(room, world) {
  const workstations = createNpcWorkstations(room, world);
  let worker = null;
  let action = null;
  let nextSelect = 0;

  function reset() {
    if (worker) workstations.hide(worker.id);
    worker = null;
    action = null;
  }

  function update(dt, time, player, { busy = false, exclude = [] } = {}) {
    if (busy || !player || !Number.isFinite(time)) { reset(); return; }
    // Selecting the nearest qualified worker is cheap but not necessary each frame.
    if (!worker || time >= nextSelect || !worker.model?.visible || worker.wait < .6 ||
        worker.followingPlayer || exclude.includes(worker) || !TASK_ACTIONS.has(worker.action)) {
      const chosen = chooseWorkplaceActor(room.cast?.actors ?? [], world, room.area.id,
        player, exclude);
      if (chosen !== worker) reset();
      worker = chosen;
      nextSelect = time + 2;
      action = worker?.action ?? null;
    }
    if (!worker) return;
    if (action !== worker.action) {
      workstations.hide(worker.id);
      action = worker.action;
    }
    if (!TASK_ACTIONS.has(action) || worker.wait < .6 || worker.followingPlayer) {
      reset(); return;
    }
    // Do not set interaction state or move the NPC: only visualize its ongoing work.
    const p = worker.model.position;
    workstations.update(worker, action, {
      x: p.x, z: p.z, yaw: worker.model.rotation.y,
    }, time);
    poseCastActor(worker, dt, time, action, worker.model.rotation.y);
  }

  return { update, reset, dispose: reset, get current() { return worker; } };
}
