import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { resolve } from 'node:path';
const dir=resolve('submission-output/report-scenes');
await mkdir(dir,{recursive:true});
const base='http://127.0.0.1:5173/';
const server=spawn(process.execPath,['start-game.mjs'],{env:{...process.env,CI:'true'},stdio:'ignore'});
const status=[];
async function ready(){
 for(let i=0;i<120;i++){try{if((await fetch(base,{signal:AbortSignal.timeout(1600)})).ok)return}catch{} await sleep(500)}
 throw Error('Game server unreachable');
}
async function screenshotWorld(world,places){
 let browser,page;
 try {
   browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
   page=await browser.newPage({viewport:{width:1120,height:630},deviceScaleFactor:1});
   page.on('pageerror',e=>status.push('PAGE ERROR '+world+': '+e.message));
   await page.goto(base+'?e2e=1',{waitUntil:'domcontentloaded',timeout:80000});
   await page.waitForFunction(()=>window.__CINEVERSE_TEST__?.ready,{timeout:85000});
   await sleep(850);
   if(world==='lobby')await snap(page,'01-lobby');
   else {
     if(!await page.evaluate(id=>window.__CINEVERSE_TEST__.openFilm(id),world))throw Error('Film failed to open');
     await sleep(1000);
     for(const area of places){
       try {
         if(!await page.evaluate(id=>window.__CINEVERSE_TEST__.moveToRoom(id),area)){status.push('NO AREA '+area);continue}
         await sleep(800);
         await snap(page,world+'-'+area);
       } catch(err){status.push('SKIP '+world+'-'+area+': '+err.message);break}
     }
   }
 } catch(err){status.push('FAIL '+world+': '+err.message)}
 finally{await page?.close().catch(()=>{});await browser?.close().catch(()=>{})}
}
async function snap(page,name){
  try{
    await page.screenshot({path:resolve(dir,name+'.jpg'),type:'jpeg',quality:78,animations:'disabled',timeout:20000});
    status.push('OK '+name);
  }catch(e){status.push('ERROR '+name+' '+e.message);throw e}
}
try{
 await ready();
 // Independent browser sessions avoid exhausting one renderer with three heavy GL worlds.
 for(const [world,places] of [
  ['lobby',[]],
  ['mario',['mushroom','rainbow','darklands']],
  ['frozen',['ballroom','mountain','iceHall']],
  ['wizard',['great','grounds','platform']],
 ])await screenshotWorld(world,places);
}
catch(err){status.push('MAIN FAIL '+err.message)}
finally{await writeFile(resolve(dir,'status.txt'),status.join('\n'));if(!server.killed)server.kill('SIGTERM')}
console.log(status.join('\n'));
