import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  photoFrameCrop, photoSubjects, PHOTO_LOOKS, PHOTO_WORLD_DEFAULTS,
  createCinematicPhotoMode,
} from '../web/worlds/cinematic-photo.js';

class Vec3 {
  constructor(x=0,y=0,z=0) { this.x=x; this.y=y; this.z=z; }
  clone() { return new Vec3(this.x,this.y,this.z); }
  copy(v) { this.x=v.x; this.y=v.y; this.z=v.z; return this; }
  add(v) { this.x+=v.x; this.y+=v.y; this.z+=v.z; return this; }
  set(x,y,z) { this.x=x; this.y=y; this.z=z; return this; }
  lerp(v,t) { this.x+=(v.x-this.x)*t; this.y+=(v.y-this.y)*t; this.z+=(v.z-this.z)*t; return this; }
}

class MockElement {
  constructor(tag) {
    this.tag=tag; this.children=[]; this.style={}; this.hidden=false;
    this.className=''; this.textContent=''; this.value=''; this.handlers={};
  }
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=[...children];}
  setAttribute(){}
  addEventListener(name,fn){this.handlers[name]=fn;}
  click(){this.handlers.click?.();}
  remove(){}
}

function fakeDocument() {
  const doc={
    head:new MockElement('head'), body:new MockElement('body'),
    createElement(tag) {
      const element = new MockElement(tag);
      if(tag==='canvas'){
        element.getContext=()=>({
          drawImage(...args){ doc.lastCrop=args; },
          fillRect(){}, fillText(){}, filter:'none',
        });
        element.toDataURL=()=> 'data:image/png;base64,AA==';
      }
      if(tag==='a') doc.lastLink=element;
      return element;
    },
  };
  const values = new Set();
  doc.body.classList={ add: x=>values.add(x), remove: x=>values.delete(x), contains:x=>values.has(x) };
  return doc;
}

test('photo crop matches wide and portrait aspect ratios', () => {
  assert.deepEqual(photoFrameCrop(1920,1080), {sx:0,sy:0,sw:1920,sh:1080});
  assert.deepEqual(photoFrameCrop(1024,768,'wide'), {sx:0,sy:96,sw:1024,sh:576});
  const portrait=photoFrameCrop(1920,1080,'portrait');
  assert.equal(portrait.sh,1080);
  assert.equal(portrait.sw,864);
  assert.equal(portrait.sx,528);
  assert.equal(photoFrameCrop(0,1080),null);
});

test('photo targets use only existing nearby game objects', () => {
  const player={x:0,z:0};
  const context={targets:[
    {kind:'npc',name:'엘사',x:2,z:3},
    {kind:'npc',name:'엘사',x:2,z:3},
    {kind:'place',name:'얼음 궁전',x:8,z:5},
    {kind:'npc',name:'멀리 있는 주민',x:55,z:30},
  ]};
  const result=photoSubjects(context,player,{x:1,z:1,visible:true});
  assert.deepEqual(result.map(x=>x.name), ['내 캐릭터','동행 펫','엘사','얼음 궁전']);
  const withoutPet=photoSubjects(context,player,{x:1,z:1,visible:false});
  assert.equal(withoutPet.some(x=>x.kind==='pet'),false);
});

test('camera mode holds gameplay input, captures PNG and restores FOV', () => {
  const previous=globalThis.document, previousWindow=globalThis.window;
  globalThis.window={innerWidth:1280,innerHeight:800,addEventListener(){}};
  const doc=fakeDocument();
  globalThis.document=doc;
  try {
    const camera={position:new Vec3(),fov:50,lookAt(v){this.aim=v.clone();},updateProjectionMatrix(){},updateMatrixWorld(){}};
    const renderer={domElement:{style:{},width:1920,height:1080},toneMappingExposure:1};
    const player={pos:new Vec3(0,0,0),cameraHeight:1.65};
    const pet={root:{position:new Vec3(1,0,1),visible:true},openNow:false};
    const room={world:'frozen',area:'iceHall',floorY:0,hidden:false,targets:[{kind:'npc',name:'엘사',x:2,z:4}]};
    const portalTravel={petContext:room,controlsLocked:false,adjustCamera(){}};
    const photo=createCinematicPhotoMode({renderer,camera,player,companion:pet,portalTravel});
    assert.equal(photo.openMode({yaw:0,pitch:.2,dist:7}),true);
    assert.equal(photo.active,true);
    assert.equal(photo.subjects.length,3);
    assert.equal(renderer.domElement.style.filter, PHOTO_LOOKS.winter.filter);
    photo.handleKey({code:'KeyE',repeat:false});
    assert.equal(photo.selectedSubject,'pet');
    photo.update(camera,.033,1.03);
    assert.equal(camera.fov,44);
    assert.ok(camera.position.z>0);
    assert.equal(photo.saveShot(),true);
    assert.match(doc.lastLink.download,/MovieWorlds_frozen_iceHall_\d+\.png/);
    assert.ok(doc.lastCrop?.length===9);
    photo.handleKey({code:'KeyO',repeat:false});
    assert.equal(photo.active,false);
    assert.equal(camera.fov,50);
    assert.equal(renderer.domElement.style.filter,'');
    assert.equal(doc.body.classList.contains('movie-photo-active'),false);
    portalTravel.controlsLocked=true;
    assert.equal(photo.openMode({yaw:0,pitch:0,dist:9}),false);
    assert.equal(Object.keys(PHOTO_LOOKS).length,4);
  } finally { globalThis.document=previous;globalThis.window=previousWindow; }
});

test('is wired to main render loop and first-run launcher', async () => {
  const main=await readFile(new URL('../web/main.js',import.meta.url),'utf8');
  assert.match(main,/createCinematicPhotoMode/);
  assert.match(main,/photoMode\.update\(camera, dt/);
  assert.match(main,/locked = portalTravel\.controlsLocked \|\| portalTravel\.screeningRoomOpen \|\| companion\.openNow \|\| photoMode\.active/);
  assert.match(main,/e\.code === 'KeyO'/);
  const launcher=await readFile(new URL('../START-MOVIE-WORLDS.cmd',import.meta.url),'utf8');
  assert.match(launcher,/call npm\.cmd ci/);
  const runner=await readFile(new URL('../start-game.mjs',import.meta.url),'utf8');
  assert.match(runner,/'scene\.json'/);
  assert.match(runner,/'assets'/);
});


test('every film has a fitting default photograph grade without adding render passes',()=>{
  assert.deepEqual(Object.keys(PHOTO_WORLD_DEFAULTS),['lobby','wizard','spirit','emotion','mario','frozen']);
  for(const look of Object.values(PHOTO_WORLD_DEFAULTS)) assert.ok(PHOTO_LOOKS[look]);
});
