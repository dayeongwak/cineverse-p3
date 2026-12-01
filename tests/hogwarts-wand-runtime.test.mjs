import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A geometry/motion smoke test without a WebGL context; it does not claim
// to validate final rendering, lighting or a real browser session.
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  copy(p) { return this.set(p.x, p.y, p.z); }
  add(p) { this.x += p.x; this.y += p.y; this.z += p.z; return this; }
  addVectors(a, b) { return this.set(a.x + b.x, a.y + b.y, a.z + b.z); }
  multiplyScalar(s) { return this.set(this.x * s, this.y * s, this.z * s); }
  subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() { const n = this.length() || 1; return this.multiplyScalar(1 / n); }
}
class Object3D {
  constructor(geometry, material) {
    this.position = new Vec3();
    this.rotation = { x: 0, y: 0, z: 0 };
    this.scale = new Vec3(1, 1, 1);
    this.scale.setScalar = value => { this.scale.set(value, value, value); return this.scale; };
    this.quaternion = { setFromUnitVectors() {} };
    this.children = []; this.visible = true; this.userData = {};
    this.geometry = geometry; this.material = material;
  }
  add(item) { item.parent = this; this.children.push(item); }
  updateWorldMatrix() {}
  localToWorld(position) { let parent = this; while (parent) { position.add(parent.position); parent = parent.parent; } return position; }
  worldToLocal(position) { const stack=[];let parent=this;while(parent){stack.push(parent);parent=parent.parent;}
    for (const part of stack) position.subVectors(position, new Vec3(part.position.x, part.position.y, part.position.z)); return position; }
  getObjectByName(name) { if (this.name === name) return this;
    for (const child of this.children) { const hit = child.getObjectByName?.(name); if (hit) return hit; }
    return null; }
}
class Geometry { constructor() { this.attributes = {}; }
  setAttribute(name, value) { this.attributes[name] = value; return this; }
  setDrawRange(start, count) { this.drawRange = [start, count]; }
}
class Attribute { constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.needsUpdate = false; } }
class Mat { constructor(options) { Object.assign(this, options); this.color = { set() {} }; } }
const MockThree = {
  Group: Object3D, Mesh: Object3D, Line: Object3D, Points: Object3D, Vector3: Vec3,
  BufferGeometry: Geometry, BufferAttribute: Attribute,
  SphereGeometry: Geometry, CylinderGeometry: Geometry, TorusGeometry: Geometry,
  LineBasicMaterial: Mat, MeshBasicMaterial: Mat, MeshPhysicalMaterial: Mat, PointsMaterial: Mat,
  AdditiveBlending: 2, DoubleSide: 2,
};
const source=readFileSync(new URL('../web/worlds/hogwarts-wand-magic.js', import.meta.url),'utf8')
  .replace("import * as THREE from 'three';",'const THREE = globalThis.__mockHogwartsThree;');
globalThis.__mockHogwartsThree = MockThree;
const { createHogwartsWandMagic, WAND_CAST_DURATION } =
  await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source));

function harness() {
  const group=new MockThree.Group();
  const feather=new MockThree.Mesh();
  feather.name='Hogwarts wand lesson feather';feather.position.set(0, 1.78, -6.98);
  group.add(feather);
  const castEvents=[];
  const actor = name => ({id:name,model:new MockThree.Group(),handSocket:new MockThree.Group(),
    pose(){castEvents.push(name);},phase:.1});
  const flitwick=actor('flitwick'),harry=actor('harry-charms');
  group.add(flitwick.model); flitwick.model.add(flitwick.handSocket);
  group.add(harry.model); harry.model.add(harry.handSocket);
  const room={group,cast:{actors:[flitwick,harry]}};
  const actions=[];
  const avatar={hand:new MockThree.Group(),action: name=>actions.push(name)};
  const player={obj:new MockThree.Group()};
  group.add(player.obj);player.obj.add(avatar.hand);
  const lesson=createHogwartsWandMagic({room,player,avatar});
  return {lesson,group,feather,actions,castEvents};
}

for (const caster of ['teacher','harry','player']) {
  test(`${caster} casts a real timed spell and cleans up afterward`,()=>{
    const h=harness();
    let completed=0;
    const kind=caster==='teacher'?'leviosa':caster==='harry'?'lumos':'protego';
    assert.equal(h.lesson.play({caster,spell:kind,onComplete(){completed++;}}),true);
    assert.equal(h.lesson.play({caster,spell:kind}),false,'concurrent casts must not overlap');
    let visual=false;
    for (let i=0; i<55; i++) {
      h.lesson.update(.07,i*.07);
      if (h.group.getObjectByName('지팡이 끝 마법 빛')?.visible) visual=true;
    }
    assert.equal(visual,true,'wand glow must be visible during casting');
    assert.equal(h.lesson.active,false);
    assert.equal(completed,1);
    assert.equal(h.feather.userData.wandLessonActive,false);
    assert.equal(h.lesson.caster,null);
    if (caster==='player') assert.deepEqual(h.actions,['wand',null]);
    if (caster==='teacher'||caster==='harry') assert.ok(h.castEvents.includes(caster==='teacher'?'flitwick':'harry-charms'));
  });
}

test('The spell animation remains within one short cinematic and is cancellable',()=>{
  const h=harness();
  assert.ok(WAND_CAST_DURATION >= 2 && WAND_CAST_DURATION <= 5);
  assert.equal(h.lesson.play({caster:'player',spell:'leviosa'}),true);
  h.lesson.update(.1,.1);
  h.lesson.cancel();
  assert.equal(h.lesson.active,false);
  assert.equal(h.feather.userData.wandLessonActive,false);
  assert.equal(h.group.getObjectByName('지팡이 끝에서 나오는 주문 광선')?.visible,false);
});
