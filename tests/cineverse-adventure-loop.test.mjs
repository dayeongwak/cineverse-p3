import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// No WebGL required: exercise the same pure functions used by the game UI.
const src=readFileSync(new URL('../web/worlds/world-economy.js',import.meta.url),'utf8')
  .replace("import { ITEMS } from './item-models.js';",'const ITEMS=[];');
const m=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const state=(coins=6000)=>m.normalizeEconomy({coins},{ });

test('existing save migration adds new collections and keeps old balances',()=>{
  const old={coins:120,petUpgradeLevel:2,shopOwned:['canvas','petLantern'],
    equippedGear:'petLantern',supplies:{petTreat:1}};
  const s=m.normalizeEconomy(old,{});
  assert.equal(s.coins,120);assert.equal(s.petUpgradeLevel,2);
  assert.deepEqual(s.equippedTools,['petLantern']);
  assert.equal(s.collectibles['wizard-crystal'],0);
  assert.equal(s.dioramas.frozen,false);
});

test('all three movies have normal and rare materials and unique recipes',()=>{
  for(const world of ['wizard','mario','frozen']){
    assert.equal(m.COLLECTIBLES[world].length,4);
    assert.ok(m.COLLECTIBLES[world][3].rare);
    assert.equal(Object.keys(m.DIORAMA_RECIPES[world].materials).length,3);
  }
});

test('pet fetch rewards are deterministic and never duplicate on the same target',()=>{
  const s=state();
  const reward=m.collectWorldLoot(s,'wizard','greatHall:item:마법책','pet');
  assert.equal(reward.overflow,false);
  assert.ok(reward.count>=1);
  assert.equal(m.collectWorldLoot(s,'wizard','greatHall:item:마법책','pet'),null);
  assert.equal(m.lootCount(s),reward.count);
});

test('item selling removes a physical collectible and adds exact coins',()=>{
  const s=state(0);s.collectibles['mario-coin']=3;
  const value=m.COLLECTIBLES.mario[2].price;
  assert.equal(m.sellCollectible(s,'mario-coin',2).coins,value*2);
  assert.equal(s.collectibles['mario-coin'],1);
  assert.equal(s.coins,value*2);
  assert.equal(m.sellCollectible(s,'mario-coin',2).ok,false);
});

test('upgrade purchases deduct money and all pet species use same levels',()=>{
  const s=state();
  const start=s.coins;
  assert.equal(m.buyPetSkill(s,'carry').ok,true);
  assert.equal(s.petSkills.carry,1);
  assert.equal(s.coins,start-75);
  for(let i=0;i<2;i++)assert.equal(m.buyPetSkill(s,'carry').ok,true);
  assert.equal(m.buyPetSkill(s,'carry').ok,false);
  assert.equal(m.petSkillLevel(s,'speed'),0);
});

test('tools can be bought and equipped and old effects work',()=>{
  const s=state();assert.equal(m.buyProduct(s,'treasureLens').ok,true);
  s.equippedTools.push('treasureLens');
  assert.equal(m.hasGear(s,'treasureLens'),true);
  assert.ok(m.inventoryEntries(s).some(v=>v.id==='treasureLens'&&v.equipped));
});

test('crafting requires materials, tools and price with NO double crafting',()=>{
  const s=state();const recipe=m.DIORAMA_RECIPES.frozen;
  for(const [id,n] of Object.entries(recipe.materials))s.collectibles[id]=n;
  assert.equal(m.craftDiorama(s,'frozen').ok,false);
  m.buyProduct(s,'craftKit');m.buyProduct(s,'magicCamera');s.equippedTools.push('magicCamera');
  const before=s.coins;
  const r=m.craftDiorama(s,'frozen');assert.equal(r.ok,true);
  assert.equal(s.coins,before-Math.round(recipe.coins*.8));
  assert.equal(s.dioramas.frozen,true);
  assert.equal(m.craftDiorama(s,'frozen').ok,false);
});

test('skill minigames repeat, record best and generate guaranteed rare materials',()=>{
  const s=state();
  const a=m.grantMiniGameReward(s,'wizard',90,'cine-session-1');
  assert.equal(a.score,90);assert.equal(s.miniRecords.wizard.plays,1);
  assert.equal(m.grantMiniGameReward(s,'wizard',90,'cine-session-1'),null);
  m.grantMiniGameReward(s,'wizard',67,'cine-session-2');
  m.grantMiniGameReward(s,'wizard',72,'cine-session-3');
  assert.equal(s.collectibles['wizard-crystal'],1);
  assert.equal(s.miniRecords.wizard.best,90);
});

test('full bag converts finds to coins instead of losing progression',()=>{
  const s=state(0);
  s.collectibles['wizard-parchment']=12;
  const r=m.collectWorldLoot(s,'wizard','greatHall:item:secret','pet');
  assert.equal(r.overflow,true);assert.ok(r.coins>0);
  assert.equal(m.lootCount(s),12);
});

test('minigame reward refuses invalid scores or duplicate sessions',()=>{
  const s=state(0);
  assert.equal(m.grantMiniGameReward(s,'wizard',999,'cine-invalid'),null);
  assert.equal(m.grantMiniGameReward(s,'insideout',99,'cine-invalid'),null);
  assert.equal(m.grantMiniGameReward(s,'wizard',90,'x'),null);
  assert.equal(s.coins,0);
});

test('pet/player cooperative chest is unique by film and area',()=>{
  const s=state();
  const first=m.openSecretCache(s,'wizard','greatHall');
  assert.equal(first.coins,48);assert.equal(first.item.id,'wizard-crystal');
  assert.equal(m.openSecretCache(s,'wizard','greatHall'),null);
  assert.ok(m.openSecretCache(s,'wizard','tower'));
});

test('camera kit makes unique sellable photos, with no photo farming',()=>{
  const s=state();
  assert.equal(m.developFilmPhoto(s,{world:'wizard',area:'greatHall',subject:'Harry'}),null);
  assert.equal(m.buyProduct(s,'magicCamera').ok,true);
  s.equippedTools.push('magicCamera');
  const photo=m.developFilmPhoto(s,{world:'wizard',area:'greatHall',subject:'Harry'});
  assert.ok(photo);assert.equal(m.developFilmPhoto(s,{world:'wizard',area:'greatHall',subject:'Harry'}),null);
  const before=s.coins;
  const sold=m.sellFilmPhoto(s,photo.key);
  assert.equal(sold.ok,true);assert.equal(s.coins,before+photo.price);
  assert.equal(m.developFilmPhoto(s,{world:'wizard',area:'greatHall',subject:'Harry'}),null);
});
