import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NPC_CONVERSATION_MEMORY_KEY, createNpcConversationMemory,
  normalizeNpcConversationMemories, recalledConversation,
} from '../web/worlds/npc-conversation-memory.js';
import {createConversationPanel} from '../web/worlds/conversation-panel.js';

const storage = () => {
  const rows = new Map();
  return {rows, getItem:key=>rows.get(key)??null, setItem:(key,value)=>rows.set(key,value)};
};
const actor = {id:'mario',name:'마리오',role:'모험가',line:'어서 와!'};
const lastQuestion = '카트는 어디에 있어?';

test('only explicitly selected topics and chosen activities are saved per NPC/world', () => {
  const s=storage();const mem=createNpcConversationMemory({storage:s});
  assert.equal(mem.get('mario','mario').topics.length,0);
  assert.equal(mem.rememberTopic('mario',actor,lastQuestion),true);
  assert.equal(mem.rememberTopic('mario',actor,'피치 성에는 어떻게 들어가?'),true);
  assert.equal(mem.rememberTopic('mario',actor,lastQuestion),true);
  assert.deepEqual(mem.get('mario','mario').topics,['피치 성에는 어떻게 들어가?',lastQuestion]);
  assert.deepEqual(mem.get('frozen','mario').topics,[]);
  assert.deepEqual(mem.get('mario','luigi').topics,[]);
  assert.equal(mem.rememberActivity({world:'mario',actorId:'mario',activityId:'star',area:'mushroom'}),true);
  assert.equal(mem.get('mario','mario').activity.id,'star');
  assert.equal(mem.rememberActivity({world:'wizard',actorId:'mario',activityId:'star',area:'hall'}),false);
  assert.equal(mem.rememberActivity({world:'mario',actorId:'mario',activityId:'unknown',area:'mushroom'}),false);
  const next=createNpcConversationMemory({storage:s});
  assert.deepEqual(next.get('mario','mario'),mem.get('mario','mario'));
  assert.ok(s.rows.get(NPC_CONVERSATION_MEMORY_KEY));
});

test('damaged and oversized save data is sanitized, while old saves remain untouched',()=>{
  const raw={'mario/mario':{topics:['첫 질문','첫 질문','둘째 질문','셋째 질문','넷째 질문','\n'.repeat(130)],
    activity:{id:'coin',area:'mushroom'}},
   'bad/world/key':{topics:['가짜 질문']},
   'wizard/npc':{topics:[4,{},''],activity:{id:'coin',area:'hall'}}};
  assert.deepEqual(normalizeNpcConversationMemories(raw),{
    'mario/mario':{topics:['둘째 질문','셋째 질문','넷째 질문'],activity:{id:'coin',area:'mushroom'}}
  });
  const s=storage();s.rows.set(NPC_CONVERSATION_MEMORY_KEY,'{invalid');
  assert.deepEqual(createNpcConversationMemory({storage:s}).get('mario','mario').topics,[]);
  s.rows.set('cineverse-resident-bonds-v1','legacy friendships');
  s.rows.set('cineverse-journey-album-v1','legacy album');
  const mem=createNpcConversationMemory({storage:s});
  mem.rememberTopic('mario',actor,lastQuestion);
  assert.equal(s.rows.get('cineverse-resident-bonds-v1'),'legacy friendships');
  assert.equal(s.rows.get('cineverse-journey-album-v1'),'legacy album');
});

test('NPC recalls only real authored questions; activities use real catalog descriptions',()=>{
  const rows=[[lastQuestion,'정글 왕국의 남쪽 파이프를 타면 돼.','어떻게 운전해?','앞으로 가속해.']];
  const good=recalledConversation({topics:[lastQuestion],activity:{id:'star',area:'mushroom'}},rows,'mario','mushroom');
  assert.deepEqual(good.topic,rows[0]);
  assert.match(good.summary,/여기서.*반짝이는 별 배지 고르기/);
  assert.match(good.activityReply,/함께 골랐어/);
  const fake=recalledConversation({topics:['묻지 않은 질문'],activity:{id:'fake',area:'mushroom'}},rows,'mario');
  assert.equal(fake.topic,null);assert.equal(fake.activity,null);assert.equal(fake.summary,'');
  const another=recalledConversation({topics:[lastQuestion],activity:null},rows,'frozen');
  assert.match(another.summary,/카트는 어디에 있어/);
});

class FakeElement {
  constructor(tag,doc){this.tagName=tag.toUpperCase();this.doc=doc;this.children=[];this.listeners=new Map();this.hidden=false;this.textContent='';this.parent=null;this.classList={add(){},remove(){}};}
  setAttribute(k,v){this[k]=v;}
  append(...children){for(const item of children){item.parent=this;this.children.push(item);}}
  replaceChildren(...children){this.children=[];this.append(...children);}
  addEventListener(type,callback){this.listeners.set(type,callback);}
  focus(){this.doc.activeElement=this;}
  get firstElementChild(){return this.children[0];}
  click(){this.listeners.get('click')?.();}
  contains(item){for(let node=item;node;node=node.parent)if(node===this)return true;return false;}
}
function withPanel(cb) {
  const beforeDoc=globalThis.document, beforeEvents=globalThis.addEventListener;
  const doc={activeElement:null,createElement(tag){return new FakeElement(tag,doc);}};
  doc.body=new FakeElement('body',doc);
  try{
    globalThis.document=doc;globalThis.addEventListener=()=>{};
    cb(doc);
  } finally {globalThis.document=beforeDoc;globalThis.addEventListener=beforeEvents;}
}
function findAndClick(buttons,text) {
  for(let page=0;page<12;page++) {
    const found=buttons.children.find(button => button.children[1]?.textContent.includes(text));
    if(found){found.click();return true;}
    const next=buttons.children.find(button => /다른 주제|다음 주제/.test(button.children[1]?.textContent??''));
    if(!next)break;
    next.click();
  }
  return false;
}

test('dialogue records real questions, then offers contextual continuation on next meeting',()=>{
  withPanel(doc=>{
    const s=storage(),mem=createNpcConversationMemory({storage:s});
    const create=()=>createConversationPanel(()=>[],{
      getWorld:()=> 'mario',getMemory:a=>mem.get('mario',a.id),
      rememberTopic:(a,question)=>mem.rememberTopic('mario',a,question),
    });
    const one=create();one.open(actor,()=>{});
    let card=doc.body.children.find(el=>el.className.includes('cineverse-dialogue'));
    let choices=card.children.find(el=>el.className==='world-dialogue-buttons');
    assert.equal(findAndClick(choices,lastQuestion),true);
    assert.ok(mem.get('mario','mario').topics.includes(lastQuestion));
    one.close();
    const two=create();two.open(actor,()=>{});
    card=doc.body.children.filter(el=>el.className?.includes('cineverse-dialogue')).at(-1);
    choices=card.children.find(el=>el.className==='world-dialogue-buttons');
    const line=card.children.find(el=>el.tagName==='P');
    assert.match(line.textContent,/카트는 어디에 있어/);
    assert.equal(findAndClick(choices,'지난 이야기 이어가기'),true);
    assert.match(line.textContent,/정글 왕국/);
    assert.equal(findAndClick(choices,'어떻게 운전해?'),true);
    assert.match(line.textContent,/방향/);
    assert.equal(findAndClick(choices,'다른 얘기를 할래'),true);
    assert.doesNotMatch(line.textContent,/전에.*카트는 어디에 있어/);
    two.close();
  });
});

test('only this NPC remembers selected activities and can revisit that moment',()=>{
  withPanel(doc=>{
    const s=storage(),mem=createNpcConversationMemory({storage:s});
    mem.rememberActivity({world:'mario',actorId:'mario',activityId:'star',area:'mushroom'});
    const panel=createConversationPanel(()=>[],{
      getWorld:()=> 'mario',getMemory:a=>mem.get('mario',a.id),
    });
    panel.open(actor,()=>{});
    const card=doc.body.children.find(el=>el.className?.includes('cineverse-dialogue'));
    const choices=card.children.find(el=>el.className==='world-dialogue-buttons');
    const line=card.children.find(el=>el.tagName==='P');
    assert.equal(findAndClick(choices,'함께한 추억'),true);
    assert.match(line.textContent,/별 모양 배지/);
    panel.close();
  });
});
