import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CINEMA_FILMS, createCinemaExhibits } from '../web/cinema-exhibits.js';
import { createStoryCinematicDirector } from '../web/worlds/story-cinematic-director.js';

function fakeDOM(run) {
  const old=globalThis.document;
  const body={children:[],append(...nodes){this.children.push(...nodes);}};
  function node(tag){
    return {
      tag,style:{},hidden:false,children:[],textContent:'',events:{},
      append(...items){this.children.push(...items);},
      replaceChildren(...items){this.children=[...items];},
      addEventListener(type,fn){this.events[type]=fn;},
      setAttribute(){},focus(){},
      querySelector(which){return which==='button'?this.children.find(c=>c.tag==='button'):null;},
      click(){this.events.click?.();},
    };
  }
  globalThis.document={body,activeElement:null,
    createElement(tag){
      if(tag!=='canvas')return node(tag);
      const ctx={
        createLinearGradient(){return {addColorStop(){}};},
        createRadialGradient(){return {addColorStop(){}};},
        clearRect(){},fillRect(){},strokeRect(){},beginPath(){},arc(){},stroke(){},fill(){},
        fillText(){},save(){},restore(){},translate(){},rotate(){},
        moveTo(){},lineTo(){},closePath(){},
      };
      return {tag,width:0,height:0,getContext(){return ctx;}};
    },
    createTextNode(text){return {tag:'#text',textContent:text};},
  };
  try{return run(body);}finally{globalThis.document=old;}
}

test('활성 영화 3편의 제작 연도·감독·공식 페이지·저작권 안내 제공',()=>{
  assert.equal(CINEMA_FILMS.length,3);
  assert.deepEqual(CINEMA_FILMS.map(f=>f.id),['wizard','mario','frozen']);
  for(const film of CINEMA_FILMS){
    assert.ok(film.year>=2000&&film.year<=2025);
    assert.ok(film.director&&film.production&&film.rights&&film.synopsis);
    assert.ok(film.official.startsWith('https://'));
  }
});

test('로비의 포스터 3장 생성과 가까운 E 선택이 실제 DOM 정보창을 연다',()=>fakeDOM(()=>{
  const lobby=new THREE.Group();lobby.visible=true;
  lobby.userData.cinemaStaff=[];
  const exhibits=createCinemaExhibits(lobby);
  assert.equal(exhibits.posters.length,3);
  assert.ok(lobby.getObjectByName('Poster-wizard'));
  assert.ok(lobby.getObjectByName('Poster-mario'));
  assert.ok(lobby.getObjectByName('Poster-frozen'));
  const near=exhibits.nearest({x:23.37,z:-8.1});
  assert.match(near.label,/슈퍼 마리오/);
  near.run();
  assert.equal(exhibits.openNow,true);
  assert.equal(exhibits.handleKey({code:'Escape',repeat:false}),true);
  assert.equal(exhibits.openNow,false);
}));

test('3D 포스터는 화면 클릭 레이캐스트로 반응한다',()=>fakeDOM(()=>{
  const lobby=new THREE.Group();lobby.visible=true;
  const exhibits=createCinemaExhibits(lobby);
  const film=CINEMA_FILMS[0];
  const camera=new THREE.PerspectiveCamera(60,1,.1,100);
  camera.position.set(0,4.2,0);camera.lookAt(film.x,4.2,film.z);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  lobby.updateMatrixWorld(true);
  const canvas={getBoundingClientRect(){return {left:0,top:0,width:200,height:200};}};
  assert.equal(exhibits.handleClick(100,100,camera,canvas),true);
  assert.equal(exhibits.openNow,true);
  exhibits.close();
}));

test('직원 3명은 업무별로 다른 선택지와 원래 자세 복원을 제공한다',()=>fakeDOM(()=>{
  const lobby=new THREE.Group();lobby.visible=true;
  const staff=[];
  for(const id of ['ticket','guide','snack']){
    const arm=new THREE.Group(),group=new THREE.Group();
    staff.push({id,arm,group});
  }
  lobby.userData.cinemaStaff=staff;
  const exhibits=createCinemaExhibits(lobby);
  for(const id of ['ticket','guide','snack']){
    assert.equal(exhibits.showStaff(id),true);
    assert.equal(exhibits.openNow,true);
    exhibits.close();
  }
  exhibits.update(.2);
  assert.equal(staff[0].arm.rotation.z,0);
}));

test('3D 스토리 감독은 실제 NPC의 대화 동작과 카메라를 갱신하고 종료 시 메시를 정리한다',()=>{
  const group=new THREE.Group();
  const actorModel=new THREE.Group();actorModel.position.set(1,.025,-1);
  let posed=0;
  const actor={id:'anna',name:'안나',height:1.85,model:actorModel,
    phase:0,stride:0,pose(){posed++;}};
  const room={group,cast:{actors:[actor]}};
  const player={pos:new THREE.Vector3(),obj:new THREE.Group()};
  const ctx={room,player};
  const director=createStoryCinematicDirector();
  director.begin(ctx,'frozen');director.cue(1,'안나');director.update(.016,ctx);
  assert.ok(group.getObjectByName('StorySceneLive3DCue'));
  director.stageActors(.016,1,ctx);
  assert.ok(posed>0);
  const camera=new THREE.PerspectiveCamera(60,1,.1,100);
  camera.position.set(0,2,7);
  assert.equal(director.poseCamera(camera,()=>{},ctx,1),true);
  director.end();
  assert.equal(group.getObjectByName('StorySceneLive3DCue'),undefined);
});
