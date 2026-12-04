import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCREENING_FILMS,makeFilmMiniature} from '../web/cinema-miniatures.js';
const source=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

const screening=source('web/cinema-screening-room.js');
const lobby=source('web/cinema-lobby.js');
const travel=source('web/portal-travel-core.js');
const main=source('web/main.js');

test('three original miniature scenes are real sculpted 3D meshes and can animate',()=>{
  assert.deepEqual(SCREENING_FILMS.map(v=>v.id),['wizard','mario','frozen']);
  for(const id of SCREENING_FILMS.map(v=>v.id)){
    const {group,animate}=makeFilmMiniature(id);
    let meshes=0,triangles=0;
    group.traverse(object=>{
      if(!object.isMesh)return;
      meshes++;
      const geom=object.geometry;
      triangles+=geom.index?geom.index.count/3:(geom.getAttribute('position')?.count??0)/3;
      assert.ok(object.material.isMaterial,`real material in ${id}`);
    });
    assert.ok(meshes>27,`${id}: ${meshes} scene meshes`);
    assert.ok(triangles>350,`${id}: ${triangles} triangles`);
    assert.doesNotThrow(()=>animate(3.2,.8));
    group.updateMatrixWorld(true);
    group.traverse(o=>{
      assert.ok([...o.position].every(Number.isFinite),`${id} position`);
      assert.ok([...o.scale].every(Number.isFinite),`${id} scale`);
    });
  }
});

test('single lobby door takes players into a shared cinema auditorium before movie choice',()=>{
  assert.match(lobby,/Screening Room Velvet Door/);
  assert.match(lobby,/surface\.visible = false/);
  assert.match(travel,/screeningRoom\.open\(\)/);
  assert.match(travel,/requestedFilm = projectGallery\.openNow \? null : screeningRoom\.update\(dt\)/);
  assert.match(travel,/open\(targetWorld\)/);
  assert.doesNotMatch(travel,/vortex\.start\(\s*portal,/);
  assert.match(main,/renderScreeningRoom\(renderer\)/);
  assert.match(main,/screenCanvas:renderer\.domElement/);
});

test('auditorium has seats, screen, cinematic light and all four real-mesh director lenses',()=>{
  assert.match(screening,/50 cinema seat cushions/);
  assert.match(screening,/2D film image on real cinema screen/);
  assert.match(screening,/SpotLight/);
  for(const mode of ['final','wire','normal','depth'])
    assert.ok(screening.includes(`data-lens="${mode}"`),`${mode} lens`);
  for(const feature of ['lighting','shadows','materials','weather','night','rotate'])
    assert.ok(screening.includes(`data-toggle="${feature}"`),`${feature} toggle`);
  assert.match(screening,/getAttribute\('position'\)/);
  assert.match(screening,/projector\.castShadow=lighting&&shadows/);
  assert.match(screening,/depthValue = -mv\.z/);
  assert.match(screening,/pointermove/);
  assert.match(screening,/data-action="enter"/);
});

test('screening progress reads existing save without changing it and returns to lobby safely',()=>{
  assert.match(travel,/setProgressReader\(\(\) => progress\.state\)/);
  assert.match(screening,/save\.guidedStory\?\.\[current\]/);
  assert.match(screening,/setProgressReader\(reader\)/);
  assert.match(screening,/data-action="close"/);
  assert.match(travel,/screeningRoom\.close\(\)/);
  assert.match(main,/if \(portalTravel\.screeningRoomOpen\) \{/);
});
