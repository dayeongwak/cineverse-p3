import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { chooseSocialPair, createNpcSocialLife, socialBeat } from '../web/worlds/npc-social-life.js';

function buildActor(group, id, x, z, action = 'look', wait = 5) {
  const model = new THREE.Group();
  model.position.set(x, .025, z);
  group.add(model);
  const handSocket = new THREE.Group();
  handSocket.position.set(0, .8, .2);
  model.add(handSocket);
  const actor = {
    id, name: id, model, height: 1.65, wait, action,
    handSocket, stride: 0, pose: () => {},
  };
  return actor;
}

test('background social pairing excludes cast leads, moving actors, and far-away crowd', () => {
  const group = new THREE.Group();
  const a = buildActor(group, 'mario-mushroom-0', 0, 0);
  const b = buildActor(group, 'mario-mushroom-1', 1.7, 0);
  const lead = buildActor(group, 'peach', .2, 0);
  const otherArea = buildActor(group, 'mario-jungle-2', 1, 0);
  assert.equal(chooseSocialPair([a,b,lead,otherArea], 'mario', 'mushroom', { x:0,z:1 }).type, 'exchange');
  b.action = 'walk';
  assert.equal(chooseSocialPair([a,b,lead], 'mario','mushroom',{x:0,z:1}), null);
  b.action = 'look';
  assert.equal(chooseSocialPair([a,b], 'mario','mushroom',{x:50,z:50}), null);
});

test('NPC moment has a short greeting, exchange, then finishes without moving NPCs', () => {
  const group = new THREE.Group();
  const a = buildActor(group, 'frozen-market-0', 0, 0);
  const b = buildActor(group, 'frozen-market-1', 1.6, 0);
  const room = { group, area:{id:'market'}, cast:{actors:[a,b]} };
  const life = createNpcSocialLife(room, 'frozen');
  const player = {x:.8,z:1.2};
  life.update(.016, 0, player);
  life.update(.016, 5.6, player);
  assert.equal(life.current?.type, 'exchange');
  life.update(.016, 6.5, player);
  assert.ok(group.children.find(child => child.name === 'NPC shared parcel'));
  life.update(.016, 7.5, player);
  assert.equal(group.children.find(child => child.name === 'NPC shared parcel').visible, true);
  assert.deepEqual([a.model.position.x, b.model.position.x],[0,1.6]);
  life.update(.016, 10, player);
  assert.equal(life.current, null);
  assert.equal(group.children.find(child => child.name === 'NPC shared parcel').visible, false);
  life.dispose();
  assert.equal(group.children.find(child => child.name === 'NPC shared parcel'), undefined);
});

test('social beats are finite and cancellation while dialogue is active is immediate', () => {
  assert.equal(socialBeat(-1,'chat'),null);
  assert.equal(socialBeat(.2,'chat').a,'greet');
  assert.equal(socialBeat(2,'chat').a,'talk');
  assert.equal(socialBeat(2,'exchange').gift,true);
  assert.equal(socialBeat(5,'exchange'),null);
  const group = new THREE.Group();
  const a=buildActor(group,'wizard-great-0',0,0,'eat');
  const b=buildActor(group,'wizard-great-1',1.7,0,'eat');
  const life=createNpcSocialLife({group,area:{id:'great'},cast:{actors:[a,b]}},'wizard');
  life.update(.016,0,{x:1,z:1});
  life.update(.016,6,{x:1,z:1});
  assert.ok(life.current);
  life.update(.016,6.1,{x:1,z:1},{busy:true});
  assert.equal(life.current,null);
  life.dispose();
});

test('player foot swing is a small visual offset and never changes root position', async () => {
  const { createStage } = await import('../web/worlds/stage.js');
  const { makeModel } = await import('../web/worlds/people.js');
  const stage = createStage(new THREE.Group(), []);
  const model = makeModel(stage, 'player-lobby', 'human',
    ['#b695d8','#eabd95','#9d653e'], 1.77,
    { style: {face:'soft', eyes:'wide', hair:'bob', shoeColor:'#353039'},
      playerAvatar:true, cuteAvatar:true });
  const pant = model.root.getObjectByName('Continuous tapered trouser');
  assert.ok(pant);
  const leg = pant.parent;
  const before = model.root.position.clone();
  model.pose(1,'walk',1,.17,false,'calm');
  assert.ok(leg.position.y > .80 && leg.position.y < .84);
  assert.ok(model.root.position.equals(before));
  model.pose(1,'idle',2,.17,false,'calm');
  assert.ok(Math.abs(leg.position.y - .80) < 1e-5);
});
