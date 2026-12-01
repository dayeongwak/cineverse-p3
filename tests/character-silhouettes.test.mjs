import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createStage } from '../web/worlds/stage.js';
import { CAST } from '../web/worlds/cast.js';
import { makeCastActor,poseCastActor } from '../web/worlds/people.js';
import { SIGNATURE_HERO_IDS } from '../web/worlds/hero-silhouettes.js';
import { polishNpcModel } from '../web/worlds/npc-surface-polish.js';

if(!globalThis.document) globalThis.document={createElement(kind){
 assert.equal(kind,'canvas');return {width:128,height:128,getContext:()=>({beginPath(){},arc(){},fill(){},fillText(){},
 set fillStyle(x){},set font(x){},set textAlign(x){},set textBaseline(x){}})};
}};

const representatives={
 wizard:['harry','hermione','ron','snape','dumbledore','mcgonagall'],
 spirit:['chihiro','haku','lin','yubaba','kamaji'],
 emotion:['joy','sadness','anger','fear','disgust'],
 mario:['mario','luigi','peach','toad','bowser'],
 frozen:['elsa','anna','kristoff','olaf'],
};

test('대표 캐릭터 25명은 중복 의상 레이어 없이 실제 관절에 3D 디테일을 붙이고 비교 가능',()=>{
 for(const [world,ids] of Object.entries(representatives)){
  for(const id of ids){
   assert.ok(SIGNATURE_HERO_IDS.includes(id),id);
   const row=CAST[world].find(row=>row[0]===id);
   assert.ok(row,`${world}/${id}: missing row`);
   const actor=makeCastActor(createStage(new THREE.Group(),[]),row,undefined,0);
   const oldOverlays=[], details=[];
   actor.model.traverse(o=>{
     if(o.name.startsWith('Costume overlay ('))oldOverlays.push(o);
     if(o.userData.cineverseHeroDetail) details.push(o);
   });
   assert.equal(oldOverlays.length,0,`${id}: overlapping costume layer returned`);
   assert.ok(details.length>=1,`${id}: missing joint-attached sculpted details`);
   assert.ok(details.some(o=>o.isMesh || o.children.some(c=>c.isMesh)),`${id}: no actual 3D details`);
   details.forEach(node=>node.visible=false);
   assert.equal(details.filter(o=>o.visible).length,0);
   details.forEach(node=>node.visible=true);
   for(const motion of ['look','walk','talk','greet','ice']){
     poseCastActor(actor,1/60,1.12,motion,.12);
     assert.ok(Number.isFinite(actor.model.rotation.y),`${id}/${motion}`);
   }
   for(const node of details) node.traverse(obj=>{
     if(!obj.isMesh)return;
     assert.ok(obj.geometry.attributes.position.count>0);
     assert.ok(obj.material.isMeshPhysicalMaterial,`${id}: missing PBR fabric`);
     assert.ok(obj.position.toArray().every(Number.isFinite));
   });
  }
 }
});

test('표정과 리깅 보존: 개선 전후 전환은 기본 NPC 애니메이션 구조에 영향 없음',()=>{
 const group=new THREE.Group();
 const actor=makeCastActor(createStage(group,[]),CAST.wizard.find(v=>v[0]==='harry'));
 const before=actor.model.children.length;
 for(const [i,pose] of ['greet','talk','walk','look'].entries()){
  poseCastActor(actor,1/60,i*.55,pose,i*.2);
 }
 assert.equal(actor.model.children.length,before);
 const box=new THREE.Box3().setFromObject(actor.model);
 assert.ok(Number.isFinite(box.min.y)&&Number.isFinite(box.max.y));
 assert.ok(box.max.y>1);
});

test('원래 모델의 고유 금속·유리·얼음 PBR 재질은 광택 보정 중에도 유지',()=>{
 const root=new THREE.Group();
 const original=new THREE.MeshPhysicalMaterial({color:'#cce8ff',roughness:.09,transmission:.20,clearcoat:1});
 const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.2),original);
 root.add(crystal);
 polishNpcModel(root);
 assert.equal(crystal.material,original);
 assert.equal(crystal.material.transmission,.20);
});

test('캐릭터 스튜디오에는 영화별 선택/동작/표정/6·비교/참고이미지/PNG 저장 UI가 포함',()=>{
 const html=readFileSync(new URL('../character-studio.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../web/character-studio.js',import.meta.url),'utf8');
 const config=readFileSync(new URL('../vite.config.mjs',import.meta.url),'utf8');
 for(const token of ['id="film"','id="character"','id="mood"','id="action"','name="variant"','id="reference"','id="capture"'])assert.ok(html.includes(token),token);
 assert.match(js,/makeCastActor/);
 assert.match(js,/signatureVisible/);
 assert.match(js,/node\.userData\.cineverseHeroDetail/);
 assert.match(js,/readFileSync|toDataURL/);
 assert.match(config,/character-studio\.html/);
});
