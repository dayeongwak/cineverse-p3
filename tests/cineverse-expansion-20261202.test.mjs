import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../web/worlds/world-economy.js',import.meta.url),'utf8')
  .replace("import { ITEMS } from './item-models.js';",'const ITEMS = [];');
const m=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const init=(coins=2000)=>m.normalizeEconomy({coins,shopOwned:['canvas','craftKit','treasureLens','curatorLamp'],
  equippedTools:['treasureLens','curatorLamp'],dioramas:{wizard:true,mario:true,frozen:true},
  collectibles:{'wizard-parchment':8,'wizard-stone':8,'wizard-candle':8,
    'mario-brick':8,'mario-gear':8,'mario-coin':8,
    'frozen-snow':8,'frozen-glass':8,'frozen-ribbon':8} },{});
test('a lens reveals one bounded room relic, never rewards same location twice',()=>{
  const s=init(0);
  const reward=m.discoverFilmRelic(s,'wizard','great');
  assert.equal(reward?.coins,35);
  assert.equal(m.discoverFilmRelic(s,'wizard','great'),null);
  assert.equal(s.filmRelics.length,1);
  assert.equal(m.discoverFilmRelic(s,'spirit','great'),null);
});
test('relic requires purchased equipped scanner',()=>{
  const s=m.normalizeEconomy({coins:2000,shopOwned:['canvas','treasureLens']},{});
  assert.equal(m.discoverFilmRelic(s,'frozen','iceHall'),null);
  s.equippedTools=['treasureLens'];
  assert.ok(m.discoverFilmRelic(s,'frozen','iceHall'));
});
test('fully upgraded miniatures spend coins and parts, include selectable light',()=>{
  const s=init();
  const before=s.coins;
  for(let i=1;i<=3;i++){
    const result=m.expandDiorama(s,'wizard');assert.equal(result.ok,true);
    assert.equal(s.dioramaDecor.wizard,i);
  }
  assert.ok(s.coins<before);
  assert.equal(m.expandDiorama(s,'wizard').ok,false);
  assert.equal(m.changeDioramaLight(s,'wizard','frost').ok,true);
  const persisted=m.normalizeEconomy(s,{});
  assert.equal(persisted.dioramaDecor.wizard,3);
  assert.equal(persisted.dioramaLight.wizard,'frost');
});
test('repeatable challenges award record and tier medals only once',()=>{
  const s=init(0);
  const a=m.grantMiniGameReward(s,'mario',55,'fresh-game-a');
  assert.ok(a?.newRecord);assert.equal(s.miniMedals.mario,1);
  const b=m.grantMiniGameReward(s,'mario',96,'fresh-game-b');
  assert.equal(b.newMedal,2);
  const c=m.grantMiniGameReward(s,'mario',90,'fresh-game-c');
  assert.equal(c.newRecord,false);assert.equal(c.newMedal,0);
  assert.equal(m.grantMiniGameReward(s,'mario',96,'fresh-game-b'),null);
});
test('shop inventory lists improved gallery lighting gear',()=>{
  const s=m.normalizeEconomy({coins:1000},{});
  assert.ok(m.buyProduct(s,'curatorLamp').ok);
  assert.ok(m.inventoryEntries(s).some(x=>x.id==='curatorLamp'));
});
