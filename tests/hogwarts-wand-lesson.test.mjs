import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDED_STORIES, guidedCurrent } from '../web/worlds/guided-story-data.js';

const source = path => readFileSync(new URL(`../web/${path}`, import.meta.url), 'utf8');

test('Hogwarts wand lesson is appended to the original storyline and old saves remain compatible', () => {
  const chapters = GUIDED_STORIES.wizard.chapters;
  assert.equal(chapters.at(-1).id,'wand');
  assert.equal(chapters.at(-1).area,'charms');
  assert.equal(chapters.at(-1).actor,'flitwick');
  assert.equal(chapters.at(-1).game.type,'wand');
  assert.equal(guidedCurrent({guidedStory:{wizard:4}},'wizard').chapter.id, 'flight');
  assert.equal(guidedCurrent({guidedStory:{wizard:5}},'wizard').chapter.id, 'wand');
  assert.equal(chapters.at(-2).nextArea, 'charms');
});

test('Flitwick and Harry demonstrate, player casts three spells in a live 3D classroom', () => {
  const guided=source('worlds/guided-story.js');
  const controller=source('worlds/hogwarts-wand-magic.js');
  const core=source('portal-travel-core.js');
  const crowded=source('worlds/world-crowds.js');
  const layout=source('worlds/layout-hogwarts.js');
  assert.match(guided,/playWand\('teacher', 'leviosa'/);
  assert.match(guided,/playWand\('harry', 'lumos'/);
  assert.match(guided,/playWand\('player', question\[3\]/);
  assert.match(guided,/scene\.round\+\+/);
  assert.match(controller,/handSocket/);
  assert.match(controller,/avatar\.hand\.add\(playerWand\)/);
  assert.match(controller,/wandOrigin\(\)/);
  assert.match(controller,/feather\.position\.y = target\.y/);
  assert.match(controller,/shield\.visible/);
  assert.match(core,/room\.wandLesson = createHogwartsWandMagic/);
  assert.match(core,/current\.wandLesson\.update\(dt, time\)/);
  assert.match(core,/room\?\.wandLesson\?\.poseCamera\(camera\)/);
  assert.match(crowded,/'harry-charms'/);
  assert.match(layout,/Hogwarts wand lesson feather/);
});

test('Effects are transient, and do not build 3D objects in the render loop', () => {
  const controller=source('worlds/hogwarts-wand-magic.js');
  assert.match(controller,/function cancel\(\)/);
  assert.match(controller,/avatar\?\.action\(null\)/);
  assert.match(controller,/new THREE\.BufferGeometry\(\)/);
  assert.match(controller,/new THREE\.Points\(/);
  assert.match(controller,/new THREE\.Line\(/);
  assert.doesNotMatch(controller,/setInterval|requestAnimationFrame/);
  assert.doesNotMatch(controller,/s\.solid\(/);
});
