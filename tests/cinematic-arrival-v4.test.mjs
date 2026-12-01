import test from 'node:test';
import assert from 'node:assert/strict';
import { ARRIVAL_PROFILES, arrivalEnvelope, arrivalFov, createCinematicArrival } from '../web/worlds/cinematic-arrival.js';

function setup() {
  const events = new EventTarget();
  const host = { children: [], append(element) { this.children.push(element); } };
  const original = globalThis.document;
  globalThis.document = { createElement(tag) { return { tag, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, remove() { this.removed = true; } }; } };
  const camera = { fov: 50, projections: 0, updateProjectionMatrix() { this.projections++; } };
  const director = createCinematicArrival({ camera, host, events, motionQuery: {matches: false} });
  function arrive(world) { const event = new Event('movie-worlds-location'); event.detail = {world}; events.dispatchEvent(event); }
  function cleanup() { director.dispose(); globalThis.document = original; }
  return {camera, host, events, director, arrive, cleanup};
}

test('the five film worlds have finite, restrained arrival lens choices', () => {
  assert.deepEqual(Object.keys(ARRIVAL_PROFILES), ['wizard','spirit','emotion','mario','frozen']);
  for (const [name, p] of Object.entries(ARRIVAL_PROFILES)) {
    assert.ok(p.duration > 1 && p.duration < 3, name);
    assert.ok(p.zoom >= 2 && p.zoom < 4, name);
    assert.ok(arrivalFov(50, name, p.duration / 2) >= 46);
    assert.equal(arrivalFov(50, name, p.duration), 50);
  }
});

test('arrival lens envelope begins and ends without a camera jump', () => {
  assert.equal(arrivalEnvelope(-1,2),0);
  assert.equal(arrivalEnvelope(0,2),0);
  assert.ok(arrivalEnvelope(1,2) > .999);
  assert.equal(arrivalEnvelope(2,2),0);
  assert.equal(arrivalEnvelope(Infinity,2),0);
});

test('world travel triggers a brief, recoverable FOV ease without camera orbit or position changes', () => {
  const s = setup();
  try {
    s.arrive('wizard');
    assert.equal(s.director.active, true);
    for (let i=0;i<76;i++) s.director.update(.016);
    assert.ok(s.camera.fov > 46 && s.camera.fov < 50, s.camera.fov);
    for (let i=0;i<260;i++) s.director.update(.016);
    assert.equal(s.director.active, false);
    assert.equal(s.camera.fov, 50);
    assert.ok(s.camera.projections > 0);
    assert.equal(s.host.children.length, 1);
    assert.equal(s.host.children[0].attrs['aria-hidden'], 'true');
  } finally { s.cleanup(); }
});

test('photo mode owns camera FOV, and story dialogue cancels cinematic motion', () => {
  const s = setup();
  try {
    s.arrive('frozen');
    for(let i=0;i<60;i++) s.director.update(.016);
    s.camera.fov = 41;
    s.director.update(.016,{photoActive:true});
    assert.equal(s.camera.fov,41);
    assert.equal(s.director.active,false);
    for(let i=0;i<180;i++) s.director.update(.016);
    assert.equal(s.camera.fov,50);
    s.arrive('mario');
    s.director.update(.016,{storyActive:true});
    assert.equal(s.director.active,false);
    assert.equal(s.host.children[0].style.opacity, '0.000');
  } finally { s.cleanup(); }
});

test('reduced-motion preference suppresses lens and letterbox completely', () => {
  const events = new EventTarget();
  const original = globalThis.document;
  globalThis.document = {createElement() { return {style:{},setAttribute(){},remove(){}};}};
  const camera = {fov:50,updateProjectionMatrix(){ throw new Error('unexpected'); }};
  const director = createCinematicArrival({camera,host:{append(){}},events,motionQuery:{matches:true}});
  try {
    const e = new Event('movie-worlds-location'); e.detail={world:'spirit'}; events.dispatchEvent(e);
    director.update(.016);
    assert.equal(director.active,false);
    assert.equal(camera.fov,50);
  } finally {director.dispose();globalThis.document=original;}
});

test('returning to the cinema cancels arrival without modifying character movement', () => {
  const s=setup();
  try {
    s.arrive('wizard');
    for(let i=0;i<48;i++) s.director.update(.016,{inWorld:true});
    assert.ok(s.camera.fov < 50);
    s.director.update(.016,{inWorld:false});
    assert.equal(s.director.active,false);
    for(let i=0;i<170;i++) s.director.update(.016,{inWorld:false});
    assert.equal(s.camera.fov,50);
  } finally {s.cleanup();}
});
