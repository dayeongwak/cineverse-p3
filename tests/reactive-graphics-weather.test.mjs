import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { weatherFor, validWeatherMode, weatherLighting, createReactiveWeather } from '../web/worlds/reactive-weather.js';
import { contextualReaction, spellWitnessCue, isNearbySpellWitness, createContextNpcReactions } from '../web/worlds/context-npc-reactions.js';

test('날씨는 3개 영화의 실내/야외, 시각, 레인보우 로드를 구별한다', () => {
  assert.equal(weatherFor('lobby', 'cinema', false, 18, 'rain'), 'clear');
  assert.equal(weatherFor('wizard', 'great', true, 18, 'rain'), 'clear');
  assert.equal(weatherFor('wizard', 'grounds', false, 18), 'rain');
  assert.equal(weatherFor('wizard', 'grounds', false, 13), 'breeze');
  assert.equal(weatherFor('frozen', 'forest', false, 13), 'snow');
  assert.equal(weatherFor('mario', 'rainbow', false, 13), 'clear');
  assert.equal(weatherFor('mario', 'mushroom', false, 13), 'breeze');
  assert.equal(weatherFor('mario', 'mushroom', false, 13, 'snow'), 'snow');
  assert.equal(validWeatherMode('unexpected'), 'auto');
});

test('비와 눈은 영화별 조명과 안개에 별도의 배율을 적용한다', () => {
  assert.ok(weatherLighting('rain').sun < weatherLighting('snow').sun);
  assert.ok(weatherLighting('rain').fog > 1);
  assert.equal(weatherLighting('clear').fog, 1);
});

test('날씨 3D 인스턴스는 실내/로비에서는 숨겨지고 장면에 드로콜을 쌓지 않는다', () => {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#aabbcc', .01);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  const weather = createReactiveWeather({ scene, sun, readHour: () => 18 });
  const p = new THREE.Vector3(1,0,3);
  const current = weather.update(.016, {world:'wizard',area:'grounds'},p,{floorY:0,quality:'quality'});
  assert.equal(current.kind, 'rain');
  assert.equal(weather.meshes.rain.visible, true);
  assert.equal(weather.meshes.rain.count, 112);
  assert.equal(weather.meshes.puddles.count, 11);
  assert.equal(weather.meshes.ripples.count, 20);
  assert.ok(sun.intensity < 2);
  weather.update(.016, {world:'wizard',area:'great'},p,{indoor:true,floorY:0});
  assert.equal(weather.meshes.rain.count, 0);
  assert.equal(weather.meshes.puddles.count, 0);
  weather.update(.016, {world:'lobby',area:'cinema'},p,{floorY:0});
  assert.equal(weather.current.kind, 'clear');
  weather.dispose();
  assert.ok(!scene.children.some(child => child.name.startsWith('CG ·')));
});

test('렌더 품질을 낮추면 강수 파티클만 줄이고 PBR 물웅덩이는 생략한다', () => {
  const scene = new THREE.Scene();
  const weather = createReactiveWeather({scene,readHour:()=>18});
  weather.update(.016,{world:'wizard',area:'grounds'},new THREE.Vector3(),{quality:'performance',floorY:0});
  assert.ok(weather.meshes.rain.count > 0 && weather.meshes.rain.count < 112);
  assert.equal(weather.meshes.puddles.count,0);
  assert.equal(weather.meshes.ripples.count,0);
  weather.setMode('snow');
  weather.update(.016,{world:'wizard',area:'grounds'},new THREE.Vector3(),{quality:'quality',floorY:0});
  assert.equal(weather.meshes.snow.count,90);
  assert.equal(weather.meshes.rain.count,0);
  weather.dispose();
});

test('반응은 배경 주민에게만 발생하며 스토리·동행은 방해하지 않는다', () => {
  const resident = {id:'wizard-grounds-villager-2',wait:1,model:{visible:true}};
  assert.equal(contextualReaction('wizard','grounds',resident,'rain',18,2).action,'shelter');
  assert.equal(contextualReaction('wizard','grounds',resident,'snow',18,2).action,'shiver');
  assert.equal(contextualReaction('wizard','grounds',resident,'clear',22,2).action,'yawn');
  assert.equal(contextualReaction('wizard','grounds',resident,'rain',18,2,true),null);
  assert.equal(contextualReaction('wizard','grounds',{...resident,followingPlayer:true},'rain',18,2),null);
  assert.equal(contextualReaction('wizard','grounds',{...resident,id:'harry'},'rain',18,2),null);
  assert.equal(contextualReaction('wizard','grounds',resident,'rain',18,20),null);
});

test('마법을 직접 본 주변 주민만 놀라거나 환호한다', () => {
  const actor={id:'wizard-grounds-resident-1',model:{visible:true,position:new THREE.Vector3(1,0,1)}};
  assert.ok(isNearbySpellWitness(actor,'wizard','grounds',{x:0,z:0}));
  assert.equal(isNearbySpellWitness(actor,'wizard','library',{x:0,z:0}),false);
  assert.equal(isNearbySpellWitness({...actor,followingPlayer:true},'wizard','grounds',{x:0,z:0}),false);
  assert.equal(spellWitnessCue('lumos').action,'celebrate');
  assert.equal(spellWitnessCue('expelliarmus').action,'startle');
});

test('NPC 상황 반응 컨트롤러는 대화 중 반응을 즉시 지운다', () => {
  const reactions=createContextNpcReactions();
  const actor={id:'wizard-grounds-resident-1',model:new THREE.Group(),
    contextReaction:{action:'shiver'},contextReactionUntil:30};
  reactions.update({actors:[actor],world:'wizard',area:'grounds',player:{x:0,z:0},seconds:10,busy:true,room:{}});
  assert.equal(actor.contextReactionUntil,0);
});

test('기존 겨울왕국 GPU 눈을 재사용하며 수동으로 맑음을 선택하면 숨긴다', () => {
  const scene=new THREE.Scene();
  const world=new THREE.Group();world.name='World-frozen';scene.add(world);
  const room=new THREE.Group();room.name='Location-forest';world.add(room);
  const authored=new THREE.Object3D();authored.name='Arendelle snowfall';room.add(authored);
  const weather=createReactiveWeather({scene,readHour:()=>12});
  weather.update(.02,{world:'frozen',area:'forest'},new THREE.Vector3(),{floorY:0});
  assert.equal(authored.visible,true);
  assert.equal(weather.meshes.snow.count,0);
  weather.setMode('clear');
  weather.update(.02,{world:'frozen',area:'forest'},new THREE.Vector3(),{floorY:0});
  assert.equal(authored.visible,false);
  weather.setMode('snow');
  weather.update(.02,{world:'frozen',area:'forest'},new THREE.Vector3(),{floorY:0});
  assert.equal(authored.visible,true);
  weather.dispose();
});

test('실제 3D NPC 손동작 및 마법 시전 이벤트를 게임 루프에서 연결한다', async () => {
  const fs = await import('node:fs/promises');
  const root=new URL('../web/',import.meta.url);
  const [main,core,people,spells] = await Promise.all([
    'main.js','portal-travel-core.js','worlds/people.js','worlds/hogwarts-spellbook.js',
  ].map(f=>fs.readFile(new URL(f,root),'utf8')));
  assert.match(main,/dayNight\.update\([\s\S]*?reactiveWeather\.update\(/);
  assert.match(main,/setWeatherReader/);
  assert.match(core,/contextNpcReactions\.update\(/);
  assert.match(core,/cineverse-spell-cast/);
  for(const action of ['shelter','shiver','yawn']) assert.match(people,new RegExp(`case '${action}'`));
  assert.match(spells,/new CustomEvent\('cineverse-spell-cast'/);
});

test('3D 말풍선과 마법 목격 동작은 배경 주민에게만 표시되며 대화 중 지워진다', () => {
  const prior=globalThis.document;
  globalThis.document={createElement(tag) {
    assert.equal(tag,'canvas');
    return {width:0,height:0,getContext(){return {
      clearRect(){},beginPath(){},roundRect(){},fill(){},stroke(){},fillText(){},
      set fillStyle(v){},set strokeStyle(v){},set lineWidth(v){},
      set textAlign(v){},set textBaseline(v){},set font(v){},
    };}};
  }};
  try {
    const controller=createContextNpcReactions();
    const room={};
    const actor={id:'wizard-grounds-villager-2',model:new THREE.Group(),height:1.8,wait:3,phase:0};
    controller.update({actors:[actor],room,world:'wizard',area:'grounds',weather:'rain',hour:17,player:{x:0,z:0},seconds:16});
    assert.equal(actor.contextReaction.action,'shelter');
    assert.ok(actor.model.children.find(x=>x.isSprite)?.visible);
    controller.update({actors:[actor],room,world:'wizard',area:'grounds',weather:'rain',hour:17,player:{x:0,z:0},seconds:16.2,busy:true});
    assert.equal(actor.model.children.find(x=>x.isSprite)?.visible,false);
    controller.onSpell('lumos','wizard','grounds',{x:0,z:0},30);
    controller.update({actors:[actor],room,world:'wizard',area:'grounds',weather:'clear',hour:12,player:{x:0,z:0},seconds:30.1});
    assert.equal(actor.contextReaction.action,'celebrate');
  } finally { if(prior === undefined) delete globalThis.document; else globalThis.document=prior; }
});
