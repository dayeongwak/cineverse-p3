import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { HOGWARTS_HOUSE_COLORS, hogwartsHouseColors, SORTED_SCHOOL_ROBE } from '../web/worlds/hogwarts-house-colors.js';
import { addHogwartsHouseUniform } from '../web/worlds/hogwarts-house-uniform.js';
import { determineHouse } from '../web/worlds/hero-adventures.js';

const source = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

// Pure tests avoid depending on WebGL or a physical browser window.
test('four houses use film-uniform colours, separate coat-of-arms animals and safe unknown values', () => {
  assert.deepEqual(Object.keys(HOGWARTS_HOUSE_COLORS).sort(),
    ['gryffindor', 'hufflepuff', 'ravenclaw', 'slytherin']);
  assert.equal(new Set(Object.values(HOGWARTS_HOUSE_COLORS).map(h => h.animal)).size, 4);
  for(const [id, colors] of Object.entries(HOGWARTS_HOUSE_COLORS)) {
    assert.equal(hogwartsHouseColors(id), colors);
    assert.match(colors.primary, /^#[a-f0-9]{6}$/i);
    assert.match(colors.secondary, /^#[a-f0-9]{6}$/i);
  }
  assert.equal(hogwartsHouseColors('none'), null);
  assert.equal(hogwartsHouseColors(null), null);
  assert.equal(hogwartsHouseColors('__proto__'), null);
  assert.equal(SORTED_SCHOOL_ROBE, '#32323C');
  assert.equal(HOGWARTS_HOUSE_COLORS.ravenclaw.secondary, '#BFCFDE');
});

test('the sorting quiz still distinguishes four house outcomes', () => {
  for(const key of Object.keys(HOGWARTS_HOUSE_COLORS)) assert.equal(determineHouse([key,key,key,key]),key);
});

test('sorting persists chosen house and requests an immediate avatar rebuild', () => {
  assert.match(source('web/worlds/hero-adventures.js'), /progress\.state\.hogwartsHouse = houseId;[\s\S]*?progress\.save\(\);[\s\S]*?cineverse-hogwarts-house-sorted/);
  assert.match(source('web/portal-travel-core.js'), /cineverse-hogwarts-house-sorted[\s\S]*?applyAvatar\(\);/);
  const avatar=source('web/worlds/player-avatar.js');
  assert.match(avatar, /appearanceSource\?\.\(\)\?\.hogwartsHouse/);
  assert.match(avatar, /state\?\.hogwartsHouse/);
  assert.match(avatar, /addHogwartsHouseUniform|hogwartsHouse: house\?\.id/);
  assert.match(source('web/worlds/people.js'), /addHogwartsHouseUniform\(torso, traits\.hogwartsHouse\)/);
});

test('King’s Cross guard is a nonmagical worker and Molly gives the real platform directions', () => {
  const crowd=source('web/worlds/world-crowds.js');
  const story=source('web/worlds/guided-story-data.js');
  const speech=source('web/worlds/conversations.js');
  assert.match(crowd, /molly-kings-cross/);
  assert.match(crowd, /킹스크로스 일반 역무원/);
  assert.doesNotMatch(crowd.match(/if \(id === 'story-wizard-staff'\) \{[\s\S]*?\}\];/m)?.[0] || '', /appearance:\s*['"]mcgonagall/);
  assert.match(story, /몰리 위즐리/);
  assert.match(story, /그런 번호는 없습니다/);
  assert.match(speech, /'story-wizard-staff'/);
  assert.match(speech, /'molly-kings-cross'/);
});

test('the procedural 3D school jumper, scarf and animal-crest mesh are built for each house', () => {
  const formerDoc = globalThis.document;
  const formerPath = globalThis.Path2D;
  class MockPath2D {
    moveTo(){} lineTo(){} quadraticCurveTo(){} closePath(){}
  }
  globalThis.Path2D=MockPath2D;
  globalThis.document={createElement(tag){
    assert.equal(tag,'canvas');
    return {width:256,height:320,getContext(){
      return {save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},ellipse(){},bezierCurveTo(){},fill(){},fillRect(){},
        translate(){},stroke(){},clip(){},fillText(){},quadraticCurveTo(){},closePath(){}};
    }};
  }};
  try {
    assert.equal(addHogwartsHouseUniform(new THREE.Group(),'bad-house'),null);
    for(const house of Object.values(HOGWARTS_HOUSE_COLORS)) {
      const parent=new THREE.Group();
      const result=addHogwartsHouseUniform(parent,house.id);
      assert.equal(result,house);
      assert.ok(parent.children.length>=12);
      const badge=parent.getObjectByName(`${house.name} animal coat of arms`);
      assert.ok(badge?.isMesh);
      assert.ok(badge.material.map?.isCanvasTexture);
      const tails=parent.children.filter(x=>x.name.includes('striped scarf tail'));
      assert.equal(tails.length,2);
      assert.ok(tails.every(x=>x.material.map?.isCanvasTexture));
      assert.ok(parent.getObjectByName(`Hogwarts ${house.name} jumper`));
      assert.ok(parent.getObjectByName(`${house.name} necktie`));
      assert.ok(parent.children.filter(x=>x.name.includes('robe lining')).length>=2);
    }
  } finally {
    globalThis.document=formerDoc;
    globalThis.Path2D=formerPath;
  }
});
