import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompanionActivityPanel } from '../web/worlds/npc-companion-activity-panel.js';
import { createJourneyAlbum } from '../web/worlds/journey-album.js';

class FakeElement {
  constructor(tag,doc){this.tagName=tag.toUpperCase();this.doc=doc;this.children=[];this.handlers={};
    this.hidden=false;this.textContent='';this.style={};this.attributes={};this.className='';this._focus=false;}
  append(...items){this.children.push(...items);for(const item of items)item.parent=this;}
  replaceChildren(...items){this.children=[];this.append(...items);}
  get firstElementChild(){return this.children[0];}
  addEventListener(type,cb){(this.handlers[type]??=[]).push(cb);}
  setAttribute(k,v){this.attributes[k]=v;}
  focus(){this.doc.activeElement=this;this._focus=true;}
  contains(item){return item===this || this.children.some(c=>c.contains(item));}
  click(){for(const cb of this.handlers.click??[])cb({target:this});}
  get classList(){return {add:()=>{},remove:()=>{}};}
}
function mockDOM(){
  const document={activeElement:null,createElement(tag){return new FakeElement(tag,document);}};
  document.body=document.createElement('body');document.head=document.createElement('head');
  return document;
}

test('interactive dialogue accepts keyboard choices, reports result, and returns focus',()=>{
  const oldDocument=globalThis.document;
  globalThis.document=mockDOM();
  try{
    const prior=globalThis.document.createElement('button');prior.focus();
    const panel=createCompanionActivityPanel();
    const calls=[];
    assert.equal(panel.open({world:'wizard',actor:{name:'학생'},label:'도서관',
      choose:id=>{calls.push(id);return true;},skip:()=>calls.push('skip')}),true);
    assert.equal(panel.openNow,true);
    assert.equal(panel.handleKey({code:'Digit2',repeat:false}),true);
    assert.deepEqual(calls,['feather']);
    assert.equal(panel.openNow,true,'result must be readable before closing');
    panel.handleKey({code:'Enter',repeat:false});
    assert.equal(panel.openNow,false);
    assert.equal(globalThis.document.activeElement,prior);
  }finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});

test('Escape cancels selection instead of recording a reward',()=>{
  const oldDocument=globalThis.document;globalThis.document=mockDOM();
  try{
    let skipped=0;
    const panel=createCompanionActivityPanel();
    assert.equal(panel.open({world:'frozen',actor:{name:'아렌델 주민'},label:'겨울 거리',
      choose:()=>false,skip:()=>{skipped++;return true;}}),true);
    assert.equal(panel.handleKey({code:'Escape',repeat:false}),true);
    assert.equal(skipped,1);
    assert.equal(panel.openNow,false);
  }finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});

test('album persistence stores only one memory stamp per activity and preserves previous visits',()=>{
  const oldDocument=globalThis.document;globalThis.document=mockDOM();
  const storage=new Map();
  const backing={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
  try{
    const album=createJourneyAlbum({storage:backing});
    album.recordVisit('mario','mushroom');
    assert.equal(album.recordActivity({world:'mario',area:'mushroom',actorName:'키노피오',
      activityId:'star'}),true);
    assert.equal(album.recordActivity({world:'mario',area:'mushroom',actorName:'키노피오',
      activityId:'star'}),false);
    assert.equal(album.recordActivity({world:'mario',area:'mushroom',actorName:'키노피오',
      activityId:'anything'}),false);
    const reload=createJourneyAlbum({storage:backing});
    assert.equal(reload.data.visits.length,1);
    assert.equal(reload.data.activities.length,1);
    assert.equal(reload.data.activities[0].id,'star');
  }finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});
