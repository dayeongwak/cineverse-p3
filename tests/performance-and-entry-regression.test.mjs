import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function source(path) { return readFileSync(new URL(path, import.meta.url), 'utf8'); }

test('NPC routes cannot instantiate unvisited 3D rooms during world entry', () => {
  const travel = source('../web/portal-travel-core.js');
  const routines = source('../web/worlds/npc-routines.js');
  assert.match(travel, /id => world\.rooms\.get\(id\)/);
  assert.doesNotMatch(travel, /id => getRoom\(world, id\)/);
  assert.match(routines, /const planRoom = id => roomFor\(id\) \?\?/);
  assert.match(routines, /const plans = duties\.map\(\(duty, index\) => \{/);
  assert.match(routines, /catch \(error\) \{[\s\S]*?NPC 이동 경로 준비 생략/);
});

test('Spirited Away and other worlds have transaction-style entry recovery', () => {
  const travel = source('../web/portal-travel-core.js');
  assert.match(travel, /function open\(world\) \{[\s\S]*?try \{[\s\S]*?world\.routines\.prepare\(\)/);
  assert.match(travel, /\[Movie Worlds\].*입장 실패:/);
  assert.match(travel, /try \{ returnToCinema\(\); \}/);
  assert.match(travel, /if \(room\) room\.group\.visible = false/);
});

test('Portal previews are staggered and cheaper to render', () => {
  const previews = source('../web/portal-views.js');
  assert.match(previews, /PREVIEW_WIDTH = 240/);
  assert.match(previews, /PREVIEW_HEIGHT = 360/);
  assert.match(previews, /\(frameCount - 1\) % 8 === 0/);
  assert.match(previews, /renderer\.shadowMap\.autoUpdate = false/);
  assert.match(previews, /renderer\.shadowMap\.autoUpdate = oldShadowAutoUpdate/);
});

test('Avoid frame-by-frame allocation of pet targets and unbounded HUD measuring', () => {
  const travel = source('../web/portal-travel-core.js');
  const hud = source('../web/hud-layout.js');
  assert.match(travel, /lastPetTargetsAt >= 0\.5/);
  assert.match(travel, /targets: petTargets/);
  assert.match(hud, /lastHudLayout/);
  assert.match(hud, /90 - \(performance\.now\(\) - lastHudLayout\)/);
});

test('NPC can plan between unvisited rooms with layout-only data', () => {
  const raw = source('../web/worlds/npc-routines.js');
  const start = raw.indexOf('function passageRoute(');
  const stop = raw.indexOf('function sample(');
  assert.ok(start > 0 && stop > start);
  const vector = class {
    constructor(x=0,y=0,z=0) { this.x=x; this.y=y; this.z=z; }
    distanceTo(v) { return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z); }
    distanceToSquared(v) { return (this.x-v.x)**2+(this.y-v.y)**2+(this.z-v.z)**2; }
  };
  const run = new Function('THREE','findWalkPath','GROUND','SHIFT_SECONDS',
    `${raw.slice(start, stop)}\nreturn makeShift;`);
  const makeShift = run({Vector3: vector, MathUtils:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v))}},
    (_from, to) => [to], .025, 54);
  const aGate = {key:'ab',target:'b',floor:0,mode:'walk',x:0,z:-9,dx:0,dz:-1};
  const bGate = {key:'ab',target:'a',floor:0,mode:'walk',x:0,z:9,dx:0,dz:1};
  const layout = {byId:{a:{id:'a',width:30,depth:25,gates:[aGate]},
    b:{id:'b',width:30,depth:25,gates:[bGate]}}};
  const lookedUp=[];
  const plan = makeShift({area:'a',x:1,z:3}, {area:'b',x:1,z:1},
    {[5]:1.6, [6]:2.1}, layout, id=>{lookedUp.push(id);return undefined;}, []);
  assert.ok(plan && plan.steps.length > 0);
  assert.deepEqual(lookedUp, ['a','b']);
  assert.ok(Number.isFinite(plan.time) && plan.time > 0);
});
