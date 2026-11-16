import { wizardArt } from './art-hogwarts.js';
import { spiritArt } from './art-spirited.js';
import { emotionArt } from './art-emotion.js';
import { animalArt } from './art-zootopia.js';
import { frozenArt } from './art-frozen.js';

const scenery={wizard:wizardArt,spirit:spiritArt,emotion:emotionArt,animal:animalArt,frozen:frozenArt};

export function decorateFilm(ctx,world){
  scenery[world]?.[ctx.area.id]?.(ctx);
}
