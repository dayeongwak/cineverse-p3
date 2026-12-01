import { wizardArt } from './art-hogwarts.js';
import { frozenArt } from './art-frozen.js';
import { createSnowfall } from './snowfall.js';

// Focused three-film presentation: the authored rooms and landmarks stay;
// the cumulative floating beauty/atmosphere overlays are removed. This does
// NOT change doors, NPC scripts, story triggers, gameplay or save data.
const scenery = { wizard: wizardArt, frozen: frozenArt };
export function decorateFilm(ctx, world) {
  if (!(world === 'wizard' && ctx.s.group.userData?.railwayRebuilt &&
      ['kingsCross','platform'].includes(ctx.area.id))) {
    scenery[world]?.[ctx.area.id]?.(ctx);
  }
  // One purposeful seasonal effect. Avoid weather indoors or in other films.
  if (world === 'frozen' && (!ctx.area.indoor || ctx.area.openRoof)) {
    const snow = createSnowfall(ctx.s.group, ctx.area.width + 5, ctx.area.depth + 6);
    ctx.s.effects.push(snow.update);
  }
}
