#!/usr/bin/env node
/** Prints the RGB values actually used by the game art direction, not film-still measurements. */
import { FILM_COLOR_BIBLE } from '../web/worlds/film-color-bible.js';

function rgb(hex) {
  return [1,3,5].map(i => parseInt(hex.slice(i,i+2), 16));
}
function luminance(hex) {
  const linear = rgb(hex).map(x => {
    const s=x/255;
    return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;
  });
  return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}
const rows = [['world','area','background_hex','background_rgb','fog_hex','fog_rgb','light_hex','light_rgb','linear_luminance','exposure','saturation','contrast']];
for (const [world, areas] of Object.entries(FILM_COLOR_BIBLE)) {
  for (const [area, look] of Object.entries(areas)) {
    rows.push([world, area, look.background, rgb(look.background).join('/'), look.fogColor,
      rgb(look.fogColor).join('/'), look.sunColor, rgb(look.sunColor).join('/'),
      luminance(look.background).toFixed(3), look.exposure.toFixed(3),
      look.filter.saturation.toFixed(3), look.filter.contrast.toFixed(3)]);
  }
}
if (process.argv.includes('--csv')) {
  process.stdout.write(rows.map(row => row.join(',')).join('\n')+'\n');
} else {
  for (const row of rows.slice(1)) {
    process.stdout.write(`${row[0].padEnd(7)} ${row[1].padEnd(15)} bg ${row[2]} RGB(${row[3].replaceAll('/',',')}) / light ${row[6]} / Y=${row[8]}\n`);
  }
  process.stdout.write(`\nTotal: ${rows.length-1} independently-authored world/shot palettes\n`);
}
