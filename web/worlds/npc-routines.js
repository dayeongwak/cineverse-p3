
import * as THREE from 'three';
import { CAST } from './cast.js';
import { NPC_DUTIES } from './npc-duties.js';
import { makeCastActor, poseCastActor } from './people.js';
import { findWalkPath } from './walk-path.js';
import { createNpcWorkstations } from './npc-workstations.js';
import { destinationWithParticle } from './korean-direction.js';
import { advanceGiftOffer } from './npc-gifts.js';

const HOUR_SECONDS = 9;
const SHIFT_SECONDS = 6 * HOUR_SECONDS;
const GROUND = .025;

export const EMOTION_OPERATORS = Object.freeze({
  joy: 'joy',
  sadness: 'sadness',
  anger: 'anger',
  anxiety: 'fear',
  curiosity: 'joy',
  fear: 'fear',
  disgust: 'disgust',
});

export const EMOTION_CONSOLE_POINTS = Object.freeze({
  joy: [-2.55, -.65],
  sadness: [-3.48, -.65],
  anger: [.80, -.65],
  fear: [2.10, -.65],
  disgust: [3.10, -.65],
});

const CUE_DURATION = 6.2;
const GUIDE_SPEED = 3.05;
const GUIDE_RADIUS = 0.33;
const GUIDE_REPATH_INTERVAL = 0.45;

// NPC의 일정한 걸음 속도 및 목표 초과 이동 방지
export function advanceGuideXZ(
  current,
  target,
  dt,
  speed = GUIDE_SPEED
) {
  const dx = target.x - current.x;
  const dz = target.z - current.z;
  const distance = Math.hypot(dx, dz);

  if (distance < 0.001 || dt <= 0) {
    return {
      x: current.x,
      z: current.z,
      moved: 0,
    };
  }

  const moved = Math.min(
    distance,
    Math.max(0, Math.min(dt, .08)) * speed
  );

  return {
    x: current.x + dx / distance * moved,
    z: current.z + dz / distance * moved,
    moved,
  };
}

export function emotionControlState(
  base,
  actorId,
  seconds
) {
  const target = EMOTION_CONSOLE_POINTS[actorId];
  if (!target) return base;

  const t = THREE.MathUtils.clamp(
    seconds,
    0,
    CUE_DURATION
  );

  const arriving = THREE.MathUtils.smoothstep(
    t, 0, 1.55
  );

  const leaving = 1 - THREE.MathUtils.smoothstep(
    t, 4.65, CUE_DURATION
  );

  const weight = Math.min(arriving, leaving);
  const [x, z] = target;

  const walking = t < 1.55 || t > 4.65;

  const activity =
    t < 1.55
      ? '감정 통제 콘솔로 이동 중'
      : t < 3.85
        ? '라일리의 감정을 조절하는 중'
        : t < 4.65
          ? '라일리의 반응을 살피는 중'
          : '기존 업무로 복귀 중';

  return {
    ...base,
    x: THREE.MathUtils.lerp(base.x, x, weight),
    z: THREE.MathUtils.lerp(base.z, z, weight),
    yaw: walking
      ? t > 4.65
        ? Math.atan2(base.x - x, base.z - z)
        : Math.atan2(x - base.x, z - base.z)
      : Math.PI,
    action: walking ? 'walk' : t < 3.85 ? 'lever' : 'look',
    stride: (base.stride ?? 0) + t * 2.0,
    activity,
  };
}

const actions = {
  walk: '이동 중',
  book: '책을 읽는 중',
  wand: '주문 연습 중',
  eat: '간식을 먹는 중',
  scrub: '청소 중',
  carry: '물건을 옮기는 중',
  stoke: '보일러를 돌보는 중',
  lever: '장치를 조작하는 중',
  write: '기록 중',
  memory: '기억 정리 중',
  argue: '이야기하는 중',
  trade: '물건을 살피는 중',
  offer: '손을 내미는 중',
  greet: '인사하는 중',
  ice: '얼음 마법을 쓰는 중',
  graze: '풀을 뜯는 중',
  haul: '얼음 운반 준비 중',
  look: '주변을 살피는 중',
};

export function describeActivity(actor) {
  return actor.activity ??
    actions[actor.action] ??
    actor.role;
}

export function filmClock(time) {
  const minutes =
    (360 + Math.floor(time / HOUR_SECONDS * 6) * 10) %
    (24 * 60);

  const twoDigits = value =>
    String(value).padStart(2, '0');

  return (
    twoDigits(Math.floor(minutes / 60)) +
    ':' +
    twoDigits(minutes % 60)
  );
}

function passageRoute(layout, from, to, rides) {
  const queue = [{ area: from, gates: [] }];
  const visited = new Set([from]);

  for (const { area, gates } of queue) {
    if (area === to) return gates;

    for (const gate of layout.byId[area].gates) {
      const arrival = layout.byId[gate.target].gates.find(
        next => next.key === gate.key
      );

      if (
        visited.has(gate.target) ||
        gate.floor !== 0 ||
        arrival.floor !== 0
      ) {
        continue;
      }

      if (
        gate.mode === 'ride' &&
        !rides.includes(gate.effect)
      ) {
        continue;
      }

      visited.add(gate.target);
      queue.push({
        area: gate.target,
        gates: [...gates, gate],
      });
    }
  }

  return null;
}

function gatePoint(gate) {
  const inset = gate.mode === 'ride' ? .66 : .52;

  return new THREE.Vector3(
    gate.x - inset * gate.dx,
    GROUND,
    gate.z - inset * gate.dz
  );
}

function makeShift(
  from,
  to,
  row,
  layout,
  roomFor,
  rides
) {
  const gates = passageRoute(
    layout, from.area, to.area, rides
  );

  if (!gates) return null;

  let time = 0;
  let distance = 0;

  const steps = [];
  // Reuse the actual collision mesh only for rooms that already exist.
  // Unvisited areas are lightweight layout-only paths until their first visit.
  // This prevents navigation plans from generating the whole world at once.
  const planRoom = id => roomFor(id) ?? {
    area: layout.byId[id], colliders: [],
  };
  let room = planRoom(from.area);
  let point = new THREE.Vector3(
    from.x, GROUND, from.z
  );

  const speed = row[6] * 1.13;
  const radius = THREE.MathUtils.clamp(
    row[5] * .19,
    .26,
    .47
  );

  function walk(destination) {
    if (
      point.distanceToSquared(destination) < .000001
    ) {
      return true;
    }

    const colliders = room.colliders.filter(
      c => (c.level ?? 0) === 0
    );

    const path = findWalkPath(
      point,
      destination,
      room.area,
      colliders,
      radius
    );

    if (!path) return false;

    for (const next of path) {
      const length = point.distanceTo(next);

      if (length < .0001) continue;

      const duration = length / speed;

      const yaw = Math.atan2(
        next.x - point.x,
        next.z - point.z
      );

      steps.push({
        start: time,
        end: time + duration,
        area: room.area.id,
        from: point,
        to: next,
        yaw,
        distance,
        length,
      });

      time += duration;
      distance += length;
      point = next;
    }

    return true;
  }

  for (const gate of gates) {
    if (!walk(gatePoint(gate))) return null;

    if (gate.mode === 'ride') {
      const duration = 2.2;

      steps.push({
        start: time,
        end: time + duration,
        area: room.area.id,
        ride: gate.effect,
        target: gate.target,
      });

      time += duration;
    }

    room = planRoom(gate.target);

    const arrival = room.area.gates.find(
      next => next.key === gate.key
    );

    point = gatePoint(arrival);
  }

  if (
    !walk(new THREE.Vector3(to.x, GROUND, to.z))
  ) {
    return null;
  }

  return {
    steps,
    time,
    rate: Math.max(
      1,
      time / (SHIFT_SECONDS - 8)
    ),
  };
}

function sample(record, time) {
  const clock = Math.max(
    0,
    time - record.delay - record.paused
  );

  const shift = Math.floor(clock / SHIFT_SECONDS);
  const index = shift % record.duties.length;

  const plan = record.plans?.[index];

  if (!plan) {
    return record.duties[0];
  }

  const target = record.duties[index];
  const progress =
    (clock % SHIFT_SECONDS) * plan.rate;

  if (
    shift === 0 ||
    progress >= plan.time
  ) {
    return target;
  }

  const step = plan.steps.find(
    step => progress < step.end
  );

  if (!step) return target;

  if (step.ride) {
    return {
      area: step.area,
      ride: true,
      activity: '승강기를 타고 ' +
        destinationWithParticle(record.layout.byId[step.target].name) +
        ' 이동 중',
    };
  }

  const t = (progress - step.start) /
    (step.end - step.start);

  return {
    area: step.area,
    x: THREE.MathUtils.lerp(
      step.from.x, step.to.x, t
    ),
    z: THREE.MathUtils.lerp(
      step.from.z, step.to.z, t
    ),
    yaw: step.yaw,
    action: 'walk',
    activity:
      step.area === target.area
        ? '업무 자리로 이동 중'
        : '이동 중 · 목적지 ' +
        record.layout.byId[target.area].name,
    stride: step.distance + step.length * t,
  };
}

export function createNpcRoutines(
  worldId,
  layout,
  baseRoster,
  roomFor
) {
  const definitions = NPC_DUTIES[worldId];

  const records = Object.entries(definitions).map(
    ([id, duties], index) => ({
      id,
      duties,
      layout,
      row: CAST[worldId].find(
        row => row[0] === id
      ),
      delay: 1.1 * index,
      paused: 0,
      actor: null,
      rides: worldId === 'spirit'
        ? ['lift']
        : [],
    })
  );

  const managed = new Set(
    Object.keys(definitions)
  );

  const roster = new Map();

  let version = 0;
  let ready = false;
  let shownRoom = null;
  let lastTime;

  let guideId = null;
  let guideDestination = null;
  let guideLastArea = null;

  // 매 프레임 새 경로를 계산하지 않도록 저장
  const guideRoutes = new Map();

  function nextGuideGate(fromArea) {
    if (
      !guideDestination ||
      guideDestination === fromArea
    ) {
      return null;
    }

    const visited = new Set([fromArea]);

    const queue = [{
      area: fromArea,
      first: null,
    }];

    for (const item of queue) {
      for (const gate of layout.byId[item.area].gates) {
        if (visited.has(gate.target)) continue;

        visited.add(gate.target);

        const first = item.first ?? gate;

        if (gate.target === guideDestination) {
          return first;
        }

        queue.push({
          area: gate.target,
          first,
        });
      }
    }

    return null;
  }

  function leadPosition(room, player) {
    const gate = nextGuideGate(room.area.id);

    if (!gate) {
      const point = {
        great: [0, -7.8],
        pitch: [0, 10],
        jungle: [0, 9],
        rainbow: [0, 19],
        library: [0, 4],
        baths: [1, 4],
        bridge: [-2, 5],
        headquarters: [0, 0],
        peachCastle: [0, 5],
        market: [0, 5],
        iceHall: [0, 3],
      }[room.area.id];

      if (!point) {
        return {
          x: player.x - 1.2,
          z: player.z + 1.2,
        };
      }

      const [x, z] = point;
      const dx = x - player.x;
      const dz = z - player.z;
      const length = Math.hypot(dx, dz);

      return length > 3
        ? {
          x: player.x + dx / length * 2.3,
          z: player.z + dz / length * 2.3,
        }
        : { x, z };
    }

    const x = gate.x - gate.dx * 1.15;
    const z = gate.z - gate.dz * 1.15;

    const dx = x - player.x;
    const dz = z - player.z;
    const length = Math.hypot(dx, dz);

    return length > 2.0
      ? {
        x: player.x + dx / length * 2.1,
        z: player.z + dz / length * 2.1,
      }
      : { x, z };
  }

  const stations = new WeakMap();
  const fixtureVersions = new WeakMap();

  function workspace(room) {
    if (!stations.has(room)) {
      stations.set(
        room,
        createNpcWorkstations(room, worldId)
      );
    }

    return stations.get(room);
  }

  // 주변 소품 사용에 가장 가까운 NPC 하나가 반응
  function noticeFixture(room, time) {
    const event = room.group.userData.fixtureEvent;

    if (
      !event ||
      fixtureVersions.get(room) === event.serial
    ) {
      return;
    }

    fixtureVersions.set(
      room,
      event.serial
    );

    let nearest = null;
    let best = 5.5;

    for (const record of records) {
      if (
        !record.actor ||
        record.area !== room.area.id
      ) {
        continue;
      }

      const p = record.actor.model.position;
      const gap = Math.hypot(
        p.x - event.x,
        p.z - event.z
      );

      if (gap < best) {
        best = gap;
        nearest = record;
      }
    }

    if (nearest) {
      nearest.reactionUntil = time + 2.2;
      nearest.reactionRoom = room.area.id;
      nearest.reactionText =
        `${event.name} 사용을 보고 반응하는 중`;
    }
  }

  function updateRoster(states) {
    let changed = false;

    for (const [record, state] of states) {
      if (
        record.area !== state.area ||
        record.activity !== state.activity
      ) {
        changed = true;
      }

      record.area = state.area;
      record.activity = state.activity;
    }

    if (!changed) return;

    for (const [id, npcs] of baseRoster) {
      roster.set(
        id,
        npcs.filter(
          npc => !managed.has(npc.id)
        )
      );
    }

    for (const record of records) {
      roster.get(record.area).push({
        id: record.id,
        name: record.row[1],
        activity: record.activity,
      });
    }

    version++;
  }

  function prepare() {
    if (ready) return;

    for (const record of records) {
      const duties = record.duties;

      const plans = duties.map((duty, index) => {
        try {
          return makeShift(
            duties[(index + duties.length - 1) % duties.length],
            duty,
            record.row,
            layout,
            roomFor,
            record.rides
          );
        } catch (error) {
          // A faulty optional NPC route must not block the player from entering
          // a complete film world. The NPC retains its original duty fallback.
          console.warn(`[Movie Worlds] NPC 이동 경로 준비 생략: ${worldId}/${record.id}`, error);
          return null;
        }
      });

      if (plans.every(Boolean)) {
        record.plans = plans;
      }
    }

    ready = true;
  }

  function update(
    room,
    dt,
    time,
    speaker = null,
    player = null
  ) {
    const elapsed =
      lastTime === undefined
        ? 0
        : Math.max(0, time - lastTime);

    lastTime = time;

    if (shownRoom !== room) {
      shownRoom?.cast.setVisitors([]);
      shownRoom = room;
      guideRoutes.clear();
    }

    noticeFixture(room, time);

    const work = workspace(room);
    const visitors = [];

    const cue =
      worldId === 'emotion' &&
        room.area.id === 'headquarters'
        ? room.group.userData.emotionCue
        : null;

    if (cue && !Number.isFinite(cue.startedAt)) {
      cue.startedAt = time;
    }

    const cueTime = cue
      ? Math.max(0, time - cue.startedAt)
      : Infinity;

    const cueActor = cue
      ? EMOTION_OPERATORS[cue.emotion]
      : null;

    const states = records.map(record => {
      const talking =
        !!speaker && speaker === record.actor;

      const reacting =
        !talking &&
        record.reactionRoom === room.area.id &&
        record.reactionUntil > time;

      const scene =
        room.group.userData.heroScene?.id === record.id
          ? room.group.userData.heroScene
          : null;

      const guiding =
        !scene &&
        guideId === record.id &&
        player !== null;

      const planned = sample(record, time);

      if (
        record.returning &&
        (
          planned.area !== room.area.id ||
          planned.ride
        )
      ) {
        record.returning = false;
      }

      const returning = Boolean(
        record.returning &&
        !guiding &&
        !talking &&
        !reacting &&
        !scene
      );

      const controlling =
        !talking &&
        !scene &&
        !guiding &&
        record.id === cueActor &&
        cueTime < CUE_DURATION &&
        planned.area === room.area.id &&
        !planned.ride;

      if (
        talking ||
        reacting ||
        scene ||
        guiding ||
        returning ||
        controlling
      ) {
        record.paused += elapsed;
      }

      const ahead = guiding
        ? leadPosition(room, player)
        : null;

      const baseline = scene
        ? {
          area: room.area.id,
          x: scene.x,
          y: scene.y,
          z: scene.z,
          yaw: scene.yaw,
          action: scene.action,
          stride: scene.stride,
          activity: scene.activity,
        }
        : guiding
          ? {
            area: room.area.id,
            action: 'greet',
            x: ahead.x,
            z: ahead.z,
            yaw: Math.atan2(
              player.x - ahead.x,
              player.z - ahead.z
            ),
            activity: '플레이어를 목적지로 안내 중',
          }
          : planned;

      const state = controlling
        ? emotionControlState(
          baseline,
          record.id,
          cueTime
        )
        : baseline;

      if (
        state.area !== room.area.id ||
        state.ride
      ) {
        work.hide(record.id);
        record.actor?.model.removeFromParent();
        return [record, state];
      }

      const actor = record.actor ??=
        makeCastActor(
          room.s,
          record.row,
          undefined,
          record.delay
        );

      const newlyAdded =
        actor.model.parent !== room.group;

      if (newlyAdded) {
        room.group.add(actor.model);
        actor.mark.visible = false;
        actor.model.rotation.y = state.yaw;
      }

      if (guiding || returning) {
        // 방이 바뀐 경우만 순간 이동
        const inNewRoom =
          guiding &&
          (
            newlyAdded ||
            (
              guideLastArea !== null &&
              guideLastArea !== room.area.id
            )
          );

        if (inNewRoom) {
          actor.model.position.set(
            state.x,
            GROUND,
            state.z
          );
          guideRoutes.delete(record.id);
        }

        if (!talking && !inNewRoom) {
          const current = actor.model.position;

          const desired = new THREE.Vector3(
            state.x,
            GROUND,
            state.z
          );

          let route = guideRoutes.get(record.id);

          const changed =
            !route ||
            route.destination.distanceToSquared(desired) >
            .85;

          if (
            changed ||
            time - route.updatedAt >=
            GUIDE_REPATH_INTERVAL
          ) {
            const start = new THREE.Vector3(
              current.x,
              GROUND,
              current.z
            );

            const colliders =
              room.colliders.filter(
                c => (c.level ?? 0) === 0
              );

            const path = findWalkPath(
              start,
              desired,
              room.area,
              colliders,
              GUIDE_RADIUS
            );

            route = {
              destination: desired,
              points: path ?? [],
              updatedAt: time,
              reachable: Boolean(path),
            };

            guideRoutes.set(record.id, route);
          }

          if (route.reachable) {
            while (
              route.points.length > 1 &&
              Math.hypot(
                route.points[0].x - current.x,
                route.points[0].z - current.z
              ) < .20
            ) {
              route.points.shift();
            }

            const point =
              route.points[0] ??
              route.destination;

            const step = advanceGuideXZ(
              current,
              point,
              dt
            );

            current.x = step.x;
            current.z = step.z;
            actor.stride += step.moved;
          }
        }

        if (guiding) {
          guideLastArea = room.area.id;
        }

        if (
          returning &&
          Math.hypot(
            actor.model.position.x - state.x,
            actor.model.position.z - state.z
          ) < .20
        ) {
          record.returning = false;
          guideRoutes.delete(record.id);
        }
      } else {
        guideRoutes.delete(record.id);
        actor.model.position.set(
          state.x,
          scene?.y ?? GROUND,
          state.z
        );
      }

      actor.activity = reacting
        ? record.reactionText
        : state.activity;

      actor.mood = reacting
        ? 'surprised'
        : null;

      if (!guiding && !returning) {
        actor.stride = state.stride ?? 0;
      }

      actor.mark.visible = guiding;

      const looking =
        (talking || reacting) && player;

      const yaw = looking
        ? Math.atan2(
          player.x - actor.model.position.x,
          player.z - actor.model.position.z
        )
        : state.yaw;

      const offering = advanceGiftOffer(
        actor,
        dt
      );

      const action = scene
        ? scene.action
        : offering
          ? 'offer'
          : talking
            ? 'talk'
            : controlling
              ? state.action
              : reacting
                ? 'greet'
                : guiding
                  ? (
                    guideRoutes.get(record.id)
                      ?.reachable !== false &&
                      Math.hypot(
                        actor.model.position.x - state.x,
                        actor.model.position.z - state.z
                      ) > .22
                      ? 'walk'
                      : 'greet'
                  )
                  : returning
                    ? record.returning
                      ? 'walk'
                      : state.action
                    : state.action;

      const route = guideRoutes.get(record.id);
      const waypoint =
        route?.points?.[0] ?? state;

      const heading =
        (guiding || returning) &&
          action === 'walk'
          ? Math.atan2(
            waypoint.x - actor.model.position.x,
            waypoint.z - actor.model.position.z
          )
          : yaw;

      poseCastActor(
        actor,
        dt,
        time,
        action,
        heading
      );

      work.update(
        actor,
        action,
        state,
        time
      );

      visitors.push(actor);

      return [
        record,
        talking || reacting || controlling
          ? {
            ...state,
            activity: actor.activity,
          }
          : state,
      ];
    });

    room.cast.setVisitors(visitors);
    updateRoster(states);
  }

  updateRoster(
    records.map(
      record => [record, record.duties[0]]
    )
  );

  return {
    managed,
    roster,
    prepare,
    update,

    setGuide(id, destination = null) {
      if (
        id !== null &&
        (
          !managed.has(id) ||
          !layout.byId[destination]
        )
      ) {
        return false;
      }

      // 안내가 끝나면 일과 장소로 자연스럽게 복귀
      if (guideId && guideId !== id) {
        const previous = records.find(
          record => record.id === guideId
        );

        if (previous?.actor) {
          previous.returning = true;
        }
      }

      const selected = records.find(
        record => record.id === id
      );

      if (selected) {
        selected.returning = false;
      }

      guideId = id;
      guideDestination =
        id === null ? null : destination;

      guideLastArea = null;
      guideRoutes.clear();

      return true;
    },

    get guideId() {
      return guideId;
    },

    get version() {
      return version;
    },
  };
}
