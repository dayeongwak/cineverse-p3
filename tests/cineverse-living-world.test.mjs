import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { cameraLookAhead } from '../web/worlds/camera-composition.js';
import { ambientGreeting } from '../web/worlds/ambient-moments.js';
import { createFootprintTrails, supportsSnowFootprints, footstepVolume } from '../web/worlds/footprint-trails.js';
import { ambienceFor, createFilmAmbientSparkles } from '../web/worlds/film-ambient-sparkles.js';
import { normalizeJourneyAlbum } from '../web/worlds/journey-album.js';
import { albumAreaLabel } from '../web/worlds/album-location-labels.js';

const source = path => fs.readFileSync(new URL(`../${path}`,import.meta.url),'utf8');

test('look-ahead is bounded and suppresses teleports, locks and invalid time', () => {
  assert.deepEqual(cameraLookAhead(2,0,.016),{x:0,z:0});
  assert.deepEqual(cameraLookAhead(.05,0,.016,true),{x:0,z:0});
  assert.deepEqual(cameraLookAhead(.05,0,0),{x:0,z:0});
  assert.ok(cameraLookAhead(.06,.02,.016).x > 0);
  assert.ok(Math.hypot(...Object.values(cameraLookAhead(.25,.25,.016)))<=.321);
});

test('background residents greet politely without opening an interaction', () => {
  const actor={id:'resident-one',wait:3,model:{position:{x:1,z:1}}};
  assert.equal(ambientGreeting(actor,{x:2,z:2},20)?.action,'greet');
  assert.equal(ambientGreeting(actor,{x:2,z:2},20.5)?.action,'greet');
  assert.equal(ambientGreeting(actor,{x:2,z:2},22),null);
  assert.equal(ambientGreeting(actor,{x:2,z:2},23),null);
  assert.equal(ambientGreeting(actor,{x:2,z:2},50)?.action,'greet');
  assert.equal(ambientGreeting(actor,{x:2,z:2},51,true),null);
});

test('snow footprints appear only in Frozen outdoor scenes and recycle instances', () => {
  assert.equal(supportsSnowFootprints('frozen','forest'),true);
  assert.equal(supportsSnowFootprints('frozen','iceHall',true),false);
  assert.equal(supportsSnowFootprints('wizard','forest'),false);
  assert.ok(footstepVolume('frozen','forest')<footstepVolume('mario','rainbow'));
  const scene=new THREE.Scene();
  const trails=createFootprintTrails(scene,8);
  assert.equal(trails.mesh.count,8);
  trails.update(.016,{x:0,y:0,z:0},{world:'frozen',area:'forest',floorY:0});
  trails.update(.2,{x:.55,y:0,z:0},{world:'frozen',area:'forest',floorY:0});
  assert.equal(trails.mesh.visible,true);
  trails.update(.016,{x:0,y:0,z:0},{world:'mario',area:'mushroom',floorY:0});
  assert.equal(trails.mesh.visible,false);
  trails.dispose();
  assert.equal(scene.children.includes(trails.mesh),false);
});

test('ambient film particles use one instanced mesh and hide in performance mode', () => {
  assert.equal(ambienceFor('mario','rainbow'),null);
  assert.ok(ambienceFor('wizard','great')?.count>0);
  assert.ok(ambienceFor('frozen','iceHall')?.count>0);
  const scene=new THREE.Scene();
  const glints=createFilmAmbientSparkles(scene);
  glints.update(.016,{world:'wizard',area:'great'},{x:0,y:0,z:0},'auto');
  assert.equal(glints.mesh.visible,true);
  assert.ok(glints.mesh.count<=18);
  glints.update(.016,{world:'wizard',area:'great'},{x:0,y:0,z:0},'performance');
  assert.equal(glints.mesh.visible,false);
  glints.dispose();
});

test('journal rejects unknown worlds and overlong injected photos', () => {
  const clean=normalizeJourneyAlbum({visits:[
    {world:'wizard',area:'great',date:'2026-11-30'},
    {world:'wizard',area:'great',date:'2026-11-30'},
    {world:'fake',area:'foo'},
  ],photos:[{world:'frozen',area:'iceHall',image:'',name:'빛나는 궁전'},
    {world:'wizard',area:'great',image:'javascript:alert(1)',name:'hack'}]});
  assert.equal(clean.visits.length,1);
  assert.equal(clean.photos.length,1);
  assert.equal(clean.photos[0].name,'빛나는 궁전');
  assert.equal(albumAreaLabel('wizard','great'),'대연회장');
  assert.equal(albumAreaLabel('frozen','iceHall'),'얼음궁전 눈꽃 홀');
});

test('CINEVERSE widgets connect photo snapshots, world visits and the central menu', () => {
  assert.match(source('web/worlds/cinematic-photo.js'),/cineverse-photo-saved/);
  assert.match(source('web/main.js'),/journeyAlbum\.recordVisit\(filmScope, filmArea\)/);
  assert.match(source('web/clean-hud.js'),/cineverse-open-album/);
  assert.match(source('web/main.js'),/footprintTrails\.update/);
  assert.match(source('web/worlds/people.js'),/ambientGreeting\(actor, playerPosition, time\)/);
  assert.match(source('web/worlds/conversation-panel.js'),/cineverse-npc-met/);
  assert.match(source('web/main.js'),/journeyAlbum\.recordEncounter/);
});
