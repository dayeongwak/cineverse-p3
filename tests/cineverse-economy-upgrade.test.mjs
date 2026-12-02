import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Economy's core logic can be unit-tested without a browser/WebGL context.
const source = readFileSync(new URL('../web/worlds/world-economy.js', import.meta.url), 'utf8')
 .replace("import { ITEMS } from './item-models.js';",'const ITEMS = [];');
const mod = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const initial = (coins=10000) => mod.normalizeEconomy({coins},{});

test('all pets share one upgrade level and pay increasing prices exactly once',()=>{
 const s=initial();
 assert.equal(mod.nextPetUpgrade(s).price,90);
 for(let level=1;level<=4;level++){
   const cost=mod.nextPetUpgrade(s).price;
   const before=s.coins;
   assert.equal(mod.buyProduct(s,'petUpgrade').ok,true);
   assert.equal(s.petUpgradeLevel,level);
   assert.equal(s.coins,before-cost);
 }
 assert.equal(mod.nextPetUpgrade(s),null);
 assert.equal(mod.buyProduct(s,'petUpgrade').ok,false);
});

test('permanent items equip safely; changing bag unlocks larger consumable pockets',()=>{
 const s=initial();
 assert.equal(mod.suppliesCapacity(s),2);
 assert.equal(mod.buyProduct(s,'petTreat').ok,true);
 assert.equal(mod.buyProduct(s,'luckyFilm').ok,true);
 assert.equal(mod.buyProduct(s,'petTreat').ok,false);
 assert.equal(mod.buyProduct(s,'leather').ok,true);
 assert.equal(mod.suppliesCapacity(s),4);
 assert.equal(mod.buyProduct(s,'petTreat').ok,true);
 assert.equal(mod.buyProduct(s,'explorerCompass').ok,true);
 assert.ok(mod.inventoryEntries(s).some(x=>x.id==='explorerCompass'));
 assert.ok(mod.inventoryEntries(s).some(x=>x.id==='petTreat'&&x.quantity===2));
});

test('one-time visit and pet discovery rewards cannot be farmed',()=>{
 const s=initial(0);
 const a=mod.applyDiscoveryReward(s,'visit','wizard','greatHall');
 assert.ok(a?.coins>0);
 assert.equal(mod.applyDiscoveryReward(s,'visit','wizard','greatHall'),null);
 const b=mod.applyDiscoveryReward(s,'pet','wizard','greatHall','place:Secret Book');
 assert.ok(b?.coins>0);
 assert.equal(mod.applyDiscoveryReward(s,'pet','wizard','greatHall','place:Secret Book'),null);
 assert.ok(mod.applyDiscoveryReward(s,'visit','frozen','iceHall'));
});

test('owned upgrades, supplies and equipped gear persist when saves normalize',()=>{
 const s=mod.normalizeEconomy({petUpgradeLevel:3,petBoostUses:2,coinBonusUses:3,coins:700,
  shopOwned:['canvas','petLantern','leather'],bagStyle:'leather',equippedGear:'petLantern',
  supplies:{petTreat:2,luckyFilm:1}},{});
 assert.equal(s.petUpgradeLevel,3);
 assert.equal(s.equippedGear,'petLantern');
 assert.equal(s.petBoostUses,2);
 assert.equal(mod.suppliesCount(s),3);
 assert.equal(mod.consumePetScanCharge(s),true);
 assert.equal(s.petBoostUses,1);
});

test('money cannot go below zero on purchases',()=>{
 const s=initial(0);
 for(const id of ['petUpgrade','luckyCharm','petTreat','leather']){
  assert.equal(mod.buyProduct(s,id).ok,false);
  assert.equal(s.coins,0);
 }
});

test('pet species all use the same targeting algorithm',async()=>{
 const m=await import('../web/worlds/pet-abilities.js');
 const targets=[{kind:'item',name:'마법책',x:4,z:0},{kind:'npc',name:'해리',x:6,z:0}];
 const base=m.choosePetHint('dog','wizard',targets,{x:0,z:0},15);
 for(const species of ['cat','bunny','fox','penguin'])
  assert.deepEqual(m.choosePetHint(species,'wizard',targets,{x:0,z:0},15),base);
 assert.equal(m.choosePetHint('dog','wizard',targets,{x:0,z:0},2),null);
});

test('reward-enhancing gear and consumables work only on new discoveries',()=>{
 const s=initial(0);
 s.equippedGear='luckyCharm';
 s.coinBonusUses=2;
 const reward=mod.applyDiscoveryReward(s,'pet','mario','peachCastle','npc:Princess');
 assert.equal(reward.coins,Math.round(14*1.4*1.5));
 assert.equal(s.coinBonusUses,1);
 assert.equal(mod.applyDiscoveryReward(s,'pet','mario','peachCastle','npc:Princess'),null);
 assert.equal(s.coinBonusUses,1);
});

test('max level and malformed old save data are clamped safely',()=>{
 const s=mod.normalizeEconomy({coins:-8,petUpgradeLevel:999,petBoostUses:1000,
  equippedGear:'petLantern',shopOwned:['canvas','not-real','petUpgrade'],
  supplies:{petTreat:100,luckyFilm:-3}},{});
 assert.equal(s.coins,0);
 assert.equal(s.petUpgradeLevel,4);
 assert.equal(s.equippedGear,null);
 assert.equal(s.petBoostUses,24);
 assert.equal(s.supplies.petTreat,12);
 assert.equal(s.supplies.luckyFilm,0);
});
