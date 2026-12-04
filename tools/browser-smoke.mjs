/** Real Chromium integration smoke for CINEVERSE.
 * Requires: npm ci; npm install --no-save --package-lock=false playwright;
 *           npx playwright install chromium; npm run build; npm run test:e2e
 * Normal users should run `npm run dev` (stable, no HMR refresh).
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const base='http://127.0.0.1:5173/';
const logs=[];
const output=resolve(root,'test-results/browser');
await mkdir(output,{recursive:true});
let server, browser, page;

async function ready(url,timeout=90000){
  const until=Date.now()+timeout;
  while(Date.now()<until){
    try {const r=await fetch(url,{signal:AbortSignal.timeout(2000)});if(r.ok)return; } catch {}
    await sleep(450);
  }
  throw Error('Local stable server failed to start. Inspect npm build and server output.');
}
async function state(){return page.evaluate(()=>window.__CINEVERSE_TEST__?.snapshot());}
async function condition(fn,timeout=60000,label='condition',argument){
  const started=Date.now();
  let lastNote=started;
  while(Date.now()-started<timeout){
    const value=await page.evaluate(fn,argument).catch(()=>null);
    if(value)return value;
    if(Date.now()-lastNote>15000){
      console.log(`[Browser] Waiting: ${label} ${JSON.stringify(await state())}`);
      lastNote=Date.now();
    }
    await sleep(250);
  }
  throw new Error(`Timeout awaiting ${label}: ${JSON.stringify(await state().catch(()=>null))}`);
}
async function softwareRenderingPreset(){
  await page.locator('#graphics-quality').selectOption('performance',{force:true});
  // SwiftShader runs on a shared CPU rather than a GPU. Keep the full CSS
  // viewport and actual scene, but rasterize fewer pixels so capped physics
  // timesteps can advance without timing out during the glasses animation.
  const buffer=await page.evaluate(()=>window.__CINEVERSE_TEST__.setTestRenderScale(.25));
  assert.ok(buffer[0]>0 && buffer[0]<=300 && buffer[1]>0 && buffer[1]<=188,
    `Unexpected software-rendering buffer: ${buffer}`);
}
async function step(name,fn){
  console.log(`\n[Browser] ${name}`);
  await fn();
  console.log(`[Browser] OK: ${name}`);
}
try {
  server=spawn(process.execPath,['start-game.mjs'],{cwd:root,stdio:['ignore','pipe','pipe'],env:{...process.env,CI:'true'}});
  server.stdout.on('data',data=>logs.push(`[server] ${data}`));
  server.stderr.on('data',data=>logs.push(`[server error] ${data}`));
  await ready(base);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:[
    '--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
    '--enable-unsafe-swiftshader','--disable-dev-shm-usage',
  ]});
  page=await browser.newPage({viewport:{width:1200,height:750},ignoreHTTPSErrors:true});
  // Start in the existing performance preset before the first 3D frame.
  await page.addInitScript(()=>{
    try { localStorage.setItem('cineverse-graphics-quality','performance'); } catch {}
  });
  const navigations=[];
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations.push(frame.url());});
  page.on('pageerror',error=>logs.push(`[JS ERROR] ${error.stack??error}`));
  page.on('console',message=>{if(message.type()==='error')logs.push(`[console] ${message.text()}`);});
  page.on('crash',()=>logs.push('[CRASH] renderer process crashed'));
  await page.goto(`${base}?e2e=1`,{waitUntil:'domcontentloaded',timeout:90000});
  await condition(()=>window.__CINEVERSE_TEST__?.ready &&
    window.__CINEVERSE_TEST__.snapshot().startupHidden,90000,'3D game bootstrap');

  await softwareRenderingPreset();

  await step('No accidental full-page reloads during idle gameplay',async()=>{
    await sleep(5000);
    assert.equal(navigations.length,1,`Unexpected browser reload(s): ${navigations.join(' -> ')}`);
    assert.equal((await state()).world,'lobby');
  });

  await step('Cinema left-hand ticket/snack shops; right-hand movie posters',async()=>{
    const layout=await page.evaluate(()=>window.__CINEVERSE_TEST__.lobbyObjects());
    const stand=layout.filter(o=>o.name.startsWith('Left wall '));
    assert.ok(stand.some(o=>o.name.includes('BOX OFFICE')&&o.x<0),'Ticket counter missing from left');
    assert.ok(stand.some(o=>o.name.includes('POPCORN & SNACKS')&&o.x<0),'Popcorn shop missing from left');
    const posters=layout.filter(o=>o.name.startsWith('Poster-'));
    assert.ok(posters.length>=3 && posters.every(o=>o.x>21),
      `Film posters must be on right wall: ${JSON.stringify(posters)}`);
    assert.ok(!layout.some(o=>o.name==='Main Title'||o.name==='Rear theatre accent'),'Unnecessary boxes remain');
    const items=await page.evaluate(()=>window.__CINEVERSE_TEST__.itemProps());
    for(const item of items){
      assert.ok(item.x< -19&&item.x>-22,`${item.name} floating at obsolete counter x=${item.x}`);
      assert.ok(item.y>1.20&&item.y<1.30,`${item.name} not resting on countertop y=${item.y}`);
    }
  });

  await step('Walk into auditorium without needing to press E',async()=>{
    await page.evaluate(()=>window.__CINEVERSE_TEST__.place(0,-15.75));
    await page.keyboard.down('w');
    try{await condition(()=>window.__CINEVERSE_TEST__.snapshot().screening,18000,'walking entrance');}
    finally{await page.keyboard.up('w');}
    assert.equal(navigations.length,1,'Opening cinema caused a browser reload');
    assert.equal((await state()).screening,true);
  });

  await step('Film selection UI loads the Mario film world without a page reload',async()=>{
    await page.locator('.screening-chooser:not([hidden]) [data-pick="mario"]').waitFor({state:'visible',timeout:90000});
    await page.locator('.screening-chooser [data-pick="mario"]').click();
    await page.locator('.screening-chooser').waitFor({state:'hidden',timeout:90000});
    await condition(()=>window.__CINEVERSE_TEST__.snapshot().world==='mario',90000,'Mario world entry');
    assert.equal(navigations.length,1,'Entering movie world reloaded page');
  });

  await step('Actual walk-gate transition preserves world and browser document',async()=>{
    const route=await page.evaluate(()=>window.__CINEVERSE_TEST__.walkGate());
    assert.ok(route, 'Mario mushroom entry should have a walking doorway');
    // A rendered frame copies the test spawn into the real movement snapshot.
    await sleep(350);
    await page.keyboard.down('w');
    try {
      await condition(target=>window.__CINEVERSE_TEST__.snapshot().area===target,
        90000,`walking through gate to ${route.target}`,route.target);
    } finally {
      await page.keyboard.up('w');
    }
    await condition(()=>!window.__CINEVERSE_TEST__.snapshot().controlsLocked,90000,'doorway arrival settled');
    assert.equal((await state()).world,'mario');
    assert.equal(navigations.length,1,'Walking between rooms reloaded page');
  });

  await step('Rainbow Road kart enters driving mode with seated avatar',async()=>{
    const moved=await page.evaluate(()=>window.__CINEVERSE_TEST__.moveToRoom('rainbow'));
    assert.equal(moved,true,'Rainbow Road cannot be loaded');
    await condition(()=>window.__CINEVERSE_TEST__.snapshot().area==='rainbow' &&
      !window.__CINEVERSE_TEST__.snapshot().controlsLocked,90000,'Rainbow Road arrival settled');
    const mounted=await page.evaluate(()=>window.__CINEVERSE_TEST__.startKart());
    assert.equal(mounted,true,'Kart controller did not enter driving mode');
    await condition(()=>window.__CINEVERSE_TEST__.snapshot().kartDriving,90000,'kart mounted');
    await sleep(500);
    assert.equal((await state()).kartDriving,true);
    assert.equal(navigations.length,1,'Kart boarding reloaded page');
  });

  await page.screenshot({path:resolve(output,'mario-kart.png'),timeout:30000});
  for(const film of ['wizard','frozen']){
    await step(`Real cinema selection and automatic entry: ${film}`,async()=>{
      await page.goto(`${base}?e2e=1`,{waitUntil:'domcontentloaded',timeout:90000});
      await condition(()=>window.__CINEVERSE_TEST__?.ready &&
        window.__CINEVERSE_TEST__.snapshot().startupHidden,90000,'game bootstrap');
      await softwareRenderingPreset();
      await page.evaluate(()=>window.__CINEVERSE_TEST__.place(0,-15.75));
      await page.keyboard.down('w');
      try{await condition(()=>window.__CINEVERSE_TEST__.snapshot().screening,90000,'walking entrance');}
      finally{await page.keyboard.up('w');}
      await page.locator(`.screening-chooser:not([hidden]) [data-pick="${film}"]`).click({timeout:90000});
      await condition(id=>window.__CINEVERSE_TEST__.snapshot().world===id,180000,`${film} automatic entry`,film);
      await condition(()=>!window.__CINEVERSE_TEST__.snapshot().controlsLocked,90000,'world arrival settled');
      assert.equal((await state()).renderErrors,0);
      await page.screenshot({path:resolve(output,`${film}-entry.png`),timeout:30000});
    });
  }

  const errs=logs.filter(line=>line.startsWith('[JS ERROR]')||line.startsWith('[CRASH]'));
  assert.equal(errs.length,0,`Browser script/render crash: ${errs.join('\n')}`);
  console.log('\n[Browser] All CINEVERSE smoke checks passed.');
} catch(error){
  console.error('[Browser] FAILED:',error.stack??error);
  if(page){
    await page.screenshot({path:resolve(output,'failure.png'),fullPage:true,timeout:15000}).catch(()=>{});
    logs.push(`[STATE] ${JSON.stringify(await state().catch(()=>null))}`);
  }
  process.exitCode=1;
} finally {
  await writeFile(resolve(output,'browser-console.log'),logs.join('\n'),'utf8').catch(()=>{});
  await browser?.close().catch(()=>{});
  if(server && !server.killed){server.kill('SIGTERM');}
}
