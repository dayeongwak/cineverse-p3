import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { resolve } from 'node:path';

const output=resolve('submission-output/report-scenes');
await mkdir(output,{recursive:true});
const base='http://127.0.0.1:5173/';
const server=spawn(process.execPath,['start-game.mjs'],{env:{...process.env,CI:'true'},stdio:'ignore'});
let browser=null;
const status=[];
async function ready(){
  for(let i=0;i<150;i++){
    try{const r=await fetch(base,{signal:AbortSignal.timeout(2000)});if(r.ok)return;}
    catch{}
    await sleep(500);
  }
  throw Error('Game server did not start');
}
try{
  await ready();
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});
  page.on('pageerror',e=>status.push('page error: '+e.message));
  await page.goto(base+'?e2e=1',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__CINEVERSE_TEST__?.ready,{timeout:90000});
  await sleep(2400);
  async function snap(name){
    try{await page.screenshot({path:resolve(output,name+'.png'),animations:'disabled',timeout:25000});status.push('OK '+name)}
    catch(e){status.push('ERROR '+name+' '+e.message)}
  }
  await snap('01-lobby');
  for(const [world,places] of [
    ['wizard',['kingsCross','platform','great','grounds']],
    ['mario',['mushroom','rainbow','darklands']],
    ['frozen',['ballroom','mountain','iceHall']],
  ]){
    try{
      const ok=await page.evaluate(id=>window.__CINEVERSE_TEST__.openFilm(id),world);
      if(!ok)throw Error('openFilm returned false');
      await sleep(1700);
      for(const place of places){
        try{
          const moved=await page.evaluate(id=>window.__CINEVERSE_TEST__.moveToRoom(id),place);
          if(!moved)throw Error('missing area '+place);
          await sleep(1100);
          await snap(world+'-'+place);
        }catch(err){status.push('SKIP '+world+'/'+place+': '+err.message)}
      }
    }catch(err){status.push('WORLD FAIL '+world+': '+err.message)}
  }
}catch(err){status.push('MAIN FAIL '+err.stack)}
finally{
  await writeFile(resolve(output,'status.txt'),status.join('\n'));
  await browser?.close().catch(()=>{});
  if(!server.killed)server.kill('SIGTERM');
}
console.log(status.join('\n'));
