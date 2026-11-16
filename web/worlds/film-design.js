import { wizardArt } from './art-hogwarts.js';
import { spiritArt } from './art-spirited.js';
import { emotionArt } from './art-emotion.js';
import { animalArt } from './art-zootopia.js';
import { frozenArt } from './art-frozen.js';
import { createSnowfall } from './snowfall.js';

const scenery={wizard:wizardArt,spirit:spiritArt,emotion:emotionArt,animal:animalArt,frozen:frozenArt};

export function decorateFilm(ctx,world){
  scenery[world]?.[ctx.area.id]?.(ctx);
  if(world==='frozen'&&(!ctx.area.indoor||ctx.area.openRoof)){
    const {width,depth}=ctx.area;
    const snow=createSnowfall(ctx.s.group,width+5,depth+6);
    ctx.s.effects.push(snow.update);
  }
}
