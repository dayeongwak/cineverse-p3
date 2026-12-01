import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { emotionLayout } from '../web/worlds/layout-emotion.js';
import { getMemoryOrbStore } from '../web/worlds/inside-out-memory-system.js';
import { missionStatus } from '../web/worlds/film-missions.js';
import { blendedRileyLookDirection } from '../web/worlds/riley-view.js';

function scene(id) {
  const base=emotionLayout.byId[id];
  const group=new THREE.Group();
  const s=createStage(group,[]);
  s.label=()=>new THREE.Sprite();
  return { area:base,s,group,features:[],interactables:[],theme:{} };
}

test('성격섬은 핵심 기억에 반응하는 다섯 개의 애니메이션 장치를 갖는다',()=>{
  const ctx=scene('islands');
  ctx.area.build(ctx);
  const lights=[];
  ctx.group.traverse(obj=>{if(obj.name.endsWith('핵심 기억 빛'))lights.push(obj);});
  assert.equal(lights.length,5);
  assert.equal(ctx.interactables.filter(entry=>typeof entry.label==='function').length,5);
  assert.ok(ctx.interactables.some(entry=>typeof entry.label==='function'));
  ctx.s.effects.forEach(fn=>fn(1));
  assert.ok(lights.every(light=>!light.visible));
  const store=getMemoryOrbStore();
  const item=store.capture({shotIndex:0,emotion:'joy'});
  assert.ok(item);
  store.send(item.id);
  store.markArrived(item.id);
  store.setCore(item.id);
  ctx.s.effects.forEach(fn=>fn(3));
  assert.equal(lights.filter(light=>light.visible).length,1);
  store.remove(item.id);
});

test('비활성 세계의 추가 미션 패널은 노출하지 않음',()=>{
  const state={emotionTogether:false,memories:[],sceneQuests:[]};
  const status=missionStatus('emotion',state);
  assert.equal(status,null,'현재 활성 3개 영화 외의 미션 패널은 표시하지 않음');
  assert.ok(getMemoryOrbStore().mission().archived>=0);
});

test('복수 감정 화면 재생은 기쁨과 슬픔 사이 카메라 시점/색을 혼합한다',()=>{
  const joy=blendedRileyLookDirection({joy:1},1.2,.5);
  const sad=blendedRileyLookDirection({sadness:1},1.2,.5);
  const mixed=blendedRileyLookDirection({joy:.5,sadness:.5},1.2,.5);
  assert.ok(mixed.pitch<joy.pitch && mixed.pitch>sad.pitch);
  assert.notEqual(mixed.color,joy.color);
  assert.ok(Number.isFinite(mixed.fov));
});
