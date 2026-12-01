import { FIXTURES } from './fixture-catalog.js';

function isStorage(spec) {
  return ['cabinet', 'chest', 'drawer'].includes(spec.kind);
}

// Never change FIXTURES records here. They are shared by mission prompts,
// persistence and the actual interactive 3D fixture controller.
function decorateStorage(ctx, world) {
  const { area, s } = ctx;
  for (const spec of FIXTURES[world]?.filter(f => f.area === area.id && isStorage(f)) ?? []) {
    const x = spec.x;
    const z = spec.z;
    if (![x, z].every(Number.isFinite)) continue;
    const color = world === 'spirit' ? '#885a4c' : world === 'frozen' ? '#c6b5aa'
      : world === 'emotion' ? '#807dba' : world === 'mario' ? '#d6ac7e' : '#8c7661';
    const direction = x >= 0 ? 1 : -1;
    const display = s.box(color, x + direction * .25, 1.1, z, .17, 2.20, 1.50);
    display.name = 'Storage furniture matching existing fixture';
    display.castShadow = false;
    s.box('#e1ceb2', x, .15, z, 1.05, .21, 1.30).castShadow = false;
    s.box('#d8c39d', x, 2.22, z, 1.25, .13, 1.50).castShadow = false;
  }
}

export function enhanceSceneFixtures(ctx) {
  const { theme } = ctx.area;
  const world = theme.startsWith('spirit') ? 'spirit'
    : theme.startsWith('mario') ? 'mario'
    : ['inside', 'mind', 'darkMind'].includes(theme) ? 'emotion'
    : ['snow', 'ice', 'arendelle', 'royals', 'oaken'].includes(theme) ? 'frozen'
    : 'wizard';
  decorateStorage(ctx, world);
}
