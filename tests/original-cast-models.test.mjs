import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ids = ['harry','hermione','ron','elsa','anna','mario','luigi','peach'];
function glbJSON(id) {
  const file = path.join(root,'assets/models/original-cast',`${id}.glb`);
  assert.ok(existsSync(file),`missing ${id}`);
  const bytes=readFileSync(file);
  assert.equal(bytes.toString('utf8',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  assert.equal(bytes.toString('utf8',16,20),'JSON');
  const length=bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.toString('utf8',20,20+length));
  return {json,bytes};
}

test('eight independent authored GLB character models have all animation attachment nodes',()=>{
  for(const id of ids) {
    const {json,bytes}=glbJSON(id);
    assert.ok(bytes.length>50000,`${id} missing high-resolution meshes`);
    assert.ok(bytes.length<500000,`${id} unusually large asset`);
    const names = new Set(json.nodes.map(n=>n.name));
    for(const name of ['Head','Torso','Figure','ArmL','ArmR','LegL','LegR'])
      assert.ok(names.has(name),`${id} missing ${name}`);
    assert.ok(json.meshes?.length>=12,`${id} lacks independent 3D parts`);
  }
});

test('models contain only authored geometry and no external movie images or textures',()=>{
  for(const id of ids) {
    const {json}=glbJSON(id);
    assert.ok(!json.images || json.images.length===0,`${id} unexpectedly embeds imported images`);
    assert.ok(!json.extensionsUsed?.some(ext=>/KHR_draco|KHR_texture_basisu/.test(ext)));
    assert.ok(json.materials.every(m=>m.pbrMetallicRoughness?.baseColorFactor?.length===4));
  }
});

test('glb replacement keeps expression, joint transform, prop sockets and fallback',()=>{
  const loader=readFileSync(path.join(root,'web/worlds/original-cast-models.js'),'utf8');
  const people=readFileSync(path.join(root,'web/worlds/people.js'),'utf8');
  const mario=readFileSync(path.join(root,'web/worlds/mario-people.js'),'utf8');
  assert.match(loader,/child !== face/);
  assert.match(loader,/fetchScene\(actorId\)\.then/);
  assert.match(loader,/\.catch\(error =>/);
  assert.match(loader,/originalCast.*off/);
  assert.match(people,/applyOriginalCastModel\(id/);
  assert.match(mario,/applyOriginalCastModel\(id/);
  assert.match(loader,/gloves\?\.\[1\]/);
});

test('generator and asset provenance are preserved for P3 project contribution',()=>{
  const generator=readFileSync(path.join(root,'tools/generate_original_cast.py'),'utf8');
  const credits=readFileSync(path.join(root,'ASSETS.md'),'utf8');
  assert.match(generator,/trimesh/);
  assert.match(credits,/original-cast/);
  assert.match(credits,/직접 제작/);
});
