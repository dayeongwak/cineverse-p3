import test from 'node:test';
import assert from 'node:assert/strict';
import { createCinemaScreeningRoom } from '../web/cinema-screening-room.js';

function mockBrowser() {
  const oldDocument=globalThis.document,oldWindow=globalThis.window;
  const buttons=()=>[];
  const elements=new Map();
  const context=new Proxy({}, {get:(target,key)=>{
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    if(key==='measureText')return()=>({width:20});
    return Reflect.get(target,key)??(()=>{});
  }});
  const create=(tag)=>({
    tagName:tag.toUpperCase(),style:{},dataset:{},hidden:true,addEventListener(){},
    querySelector(sel){if(!elements.has(sel))elements.set(sel,{textContent:'',value:'19',dataset:{},addEventListener(){}});return elements.get(sel);},
    querySelectorAll:buttons,
    getContext(){return context;},
  });
  globalThis.window={innerWidth:1200,innerHeight:800,addEventListener(){}};
  globalThis.document={
    getElementById:()=>null,createElement:create,
    head:{append(){}},body:{dataset:{},append(){}},
  };
  return()=>{globalThis.document=oldDocument;globalThis.window=oldWindow;};
}

test('real 3D auditorium opens, changes films, reacts to saved story, and enters exact film world',()=>{
  const restore=mockBrowser();
  try {
    const fakeCanvas={addEventListener(){}};
    const theater=createCinemaScreeningRoom({canvas:fakeCanvas});
    assert.equal(theater.openNow,false);
    const save={guidedStory:{wizard:4,mario:3,frozen:2},hogwartsHouse:'gryffindor',marioKongAlly:true};
    theater.setProgressReader(()=>save);
    theater.open('wizard');
    assert.equal(theater.selectedFilm,'wizard');
    assert.equal(theater.openNow,true);
    for(let t=0;t<140;t++)assert.equal(theater.update(1/60),null);
    assert.ok(theater.scene.getObjectByName('Living Film / wizard (actual 3D geometry)'));
    assert.ok(theater.scene.getObjectByName('50 cinema seat cushions'));
    theater.open('frozen');
    assert.equal(theater.selectedFilm,'frozen');
    assert.equal(theater.handleKey({code:'Tab',preventDefault(){}}),true);
    assert.equal(theater.lens,'wire');
    theater.enter();
    let next=null;
    for(let i=0;i<200;i++)next=theater.update(.02)??next;
    assert.equal(next,'frozen');
    assert.equal(theater.openNow,false);
    theater.open('mario');
    theater.handleKey({code:'Escape'});
    assert.equal(theater.openNow,false);
  } finally {restore();}
});
