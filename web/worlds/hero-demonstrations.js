// Short, non-scoring demonstrations performed by the *existing* scheduled NPC.
// The script only describes positions and poses; it never changes mission records.
const META = Object.freeze({
  quidditch: { title: '해리의 퀴디치 슛 시범', actor: '해리', duration: 8.2,
    hint: '빛나는 골대 가까이 날아간 뒤 F로 공을 던져 봐.' },
  chores: { title: '치히로의 수건 정리 시범', actor: '치히로', duration: 7.8,
    hint: '빛나는 수건을 순서대로 찾아 E로 정리해 봐.' },
  memoryPuzzle: { title: '기쁨이의 기억 정리 시범', actor: '기쁨이', duration: 7.8,
    hint: '노란색부터 차례로 빛나는 기억 구슬을 E로 활성화해 봐.' },
  jump: { title: '마리오의 점프 시범', actor: '마리오', duration: 8.0,
    hint: '발판 위에서 Space를 눌러 다음 발판에 착지해 봐.' },
  kart: { title: '피치의 카트 출발 시범', actor: '피치', duration: 7.5,
    hint: '레인보우 로드에서 카트에 올라 한 바퀴 완주해 봐.' },
  icePuzzle: { title: '엘사의 눈꽃 마법 시범', actor: '엘사', duration: 7.8,
    hint: '얼음 궁전의 결정 세 개를 순서대로 E로 활성화해 봐.' },
});

export function demonstrationInfo(type) { return META[type] ?? null; }

function point(x, y, z, action = 'walk') { return { x, y, z, action }; }

// All coordinates refer to the corresponding film room (not world space).
// Locations come from the same definitions as the playable activities.
export function buildDemonstration(type, { stations = {}, platforms = [], hoops = [], player } = {}) {
  const info = demonstrationInfo(type);
  if (!info) return null;
  let points;
  if (type === 'quidditch') {
    const h = hoops[0];
    if (!h) return null;
    points = [point(h.x - 2.9, Math.max(.8, h.y - 1.0), h.z + 5.1, 'ride'),
      point(h.x - 1.25, h.y - .45, h.z + 2, 'ride'),
      point(h.x + 1.25, h.y - .35, h.z + .6, 'throw')];
  } else if (type === 'jump') {
    if (platforms.length < 3) return null;
    points = platforms.slice(0, 3).map((p, i) =>
      point(p.x + .60, p.y + .03, p.z + .45, i === 2 ? 'greet' : 'walk'));
  } else if (type === 'kart') {
    const p = player?.pos;
    if (!p) return null;
    points = [point(p.x + 1.2, .6, p.z + 2.0, 'ride'),
      point(p.x + 1.8, .6, p.z - 2.0, 'ride'),
      point(p.x + 1.2, .6, p.z - 5.0, 'greet')];
  } else {
    const specs = stations[type]?.stations;
    if (!specs || specs.length < 2) return null;
    const action = { chores: 'scrub', memoryPuzzle: 'memory', icePuzzle: 'ice' }[type];
    points = [point(specs[0].x + 1, .025, specs[0].z + .65, action),
      point(specs[0].x + .60, .025, specs[0].z + .60, action),
      point(specs[1].x + .75, .025, specs[1].z + .60, action)];
  }
  return { type, ...info, points };
}

export function sampleDemonstration(script, time) {
  if (!script || !Number.isFinite(time)) return null;
  const elapsed = Math.max(0, Math.min(time, script.duration));
  const ratio = elapsed / script.duration;
  const segments = script.points.length - 1;
  const segment = Math.min(segments - 1, Math.floor(ratio * segments));
  const u = Math.max(0, Math.min(1, ratio * segments - segment));
  const ease = u * u * (3 - 2 * u);
  const from = script.points[segment], to = script.points[segment + 1];
  const jump = script.type === 'jump' ? Math.sin(u * Math.PI) * 1.14 : 0;
  const x = from.x + (to.x - from.x) * ease;
  const y = from.y + (to.y - from.y) * ease + jump;
  const z = from.z + (to.z - from.z) * ease;
  const moving = Math.hypot(to.x - from.x, to.z - from.z) > .05 && u < .94;
  return {
    x, y, z,
    yaw: Math.atan2(to.x - from.x, to.z - from.z),
    action: script.type === 'jump' && moving ? 'reach'
      : script.type === 'quidditch' ? (ratio > .82 ? 'throw' : 'ride')
      : script.type === 'kart' ? 'ride'
      : moving && !['icePuzzle','memoryPuzzle','chores'].includes(script.type) ? 'walk'
      : to.action,
    activity: script.title,
    stride: elapsed * 2.3,
    progress: ratio,
    finished: time >= script.duration,
  };
}
