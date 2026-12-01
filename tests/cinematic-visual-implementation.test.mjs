import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {FILM_SCENE_ARRIVALS,arrivalProfile,arrivalFov} from '../web/worlds/cinematic-arrival.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=relative=>readFileSync(resolve(root,relative),'utf8');

test('three featured places build true 3D environment geometry',()=>{
  const code=read('web/worlds/cinematic-geometry-pass.js');
  for(const fn of ['addHogwartsHallDepth','addHogwartsExteriorDepth','addPeachCastleDepth','addIceHallDepth','addArendelleCourtyardDepth']) {
    assert.match(code,new RegExp(`export function ${fn}\\(`),fn);
  }
  assert.match(code,/new THREE\.BufferGeometry\(\)/);
  assert.match(code,/new THREE\.LatheGeometry/);
  assert.match(code,/new THREE\.TubeGeometry/);
  assert.match(code,/new THREE\.InstancedMesh/);
  assert.match(code,/Pointed stone vault/);
  assert.match(code,/root\.userData\.pureDecoration=true/);
  assert.doesNotMatch(code,/s\.solid\(|s\.wall\(|colliders\.push\(/);
});

test('scene builders integrate with the selected game areas only',()=>{
  const hogwarts=read('web/worlds/layout-hogwarts.js');
  assert.match(hogwarts,/addHogwartsHallDepth\(s\.group\)/);
  assert.match(hogwarts,/addHogwartsExteriorDepth\(castle\)/);
  assert.match(hogwarts,/addGreatHallFilmArchitecture\(s\.group\)/);
  const mario=read('web/worlds/layout-mario.js');
  assert.match(mario,/addPeachCastleDepth\(root\)/);
  assert.match(mario,/PEACH_CASTLE\.rootZ/);
  const frozen=read('web/worlds/layout-frozen.js');
  assert.match(frozen,/addIceHallDepth\(s\.group\)/);
  assert.match(frozen,/addArendelleCourtyardDepth\(s\.group\)/);
  assert.match(frozen,/createElsaIcePalace/);
});

test('Elsa magic particles follow current hand-animated spell ribbons',()=>{
  const code=read('web/worlds/elsa-ice-palace.js');
  assert.match(code,/casterHandSockets/);
  assert.match(code,/getWorldPosition\(casterWorldPoint\)/);
  assert.match(code,/frostGeometry\.setDrawRange\(0, progress\)/);
  assert.match(code,/frostPositions\[i \* 3\] = linePoints\.getX\(idx\)/);
  assert.match(code,/updateHandMagic\(time\)/);
  assert.match(code,/function reset\(\)/);
  assert.match(code,/function resume\(\)/);
});

test('hero hair braids are connected 3D strands rather than stacked loose beads',()=>{
  const code=read('web/worlds/hero-silhouettes.js');
  const braid=code.slice(code.indexOf('function braidedHair('),code.indexOf('\nfunction sleeveCuffs('));
  assert.match(braid,/tube\(head,points/);
  assert.match(braid,/strandColors/);
  assert.match(braid,/taper/);
  assert.match(read('web/worlds/mario-people.js'),/Princess|continuous raised satin hem/i);
});

test('location-based cinematic camera uses restrained FOV and respects original world defaults',()=>{
  assert.ok(FILM_SCENE_ARRIVALS['wizard/대연회장']);
  assert.ok(FILM_SCENE_ARRIVALS['mario/버섯 왕국 · 피치 성 광장']);
  assert.ok(FILM_SCENE_ARRIVALS['frozen/얼음궁전 눈꽃 홀']);
  for(const [key,p] of Object.entries(FILM_SCENE_ARRIVALS)){
    const [world,...part]=key.split('/');
    const area=part.join('/');
    assert.equal(arrivalProfile(world,area),p);
    assert.ok(p.zoom < 4 && p.duration < 3);
    const fov=arrivalFov(50,world,p.duration/2,area);
    assert.ok(fov>46&&fov<50,key);
    assert.equal(arrivalFov(50,world,p.duration,area),50,key);
  }
  assert.equal(arrivalProfile('mario','none').zoom,2.25);
});
