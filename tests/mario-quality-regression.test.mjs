import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filmLookFor} from '../web/worlds/graphics-director.js';
import {Color} from 'three';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url),'utf8');

class Vector3 {
  constructor(x=0,y=0,z=0){ this.x=x;this.y=y;this.z=z; }
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  clone(){return new Vector3(this.x,this.y,this.z);}
  copy(a){return this.set(a.x,a.y,a.z);}
  lerp(a,t){return this.set(this.x+(a.x-this.x)*t,this.y+(a.y-this.y)*t,this.z+(a.z-this.z)*t);}
  sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z);}
  negate(){return this.set(-this.x,-this.y,-this.z);}
  addScaledVector(v,s){return this.set(this.x+v.x*s,this.y+v.y*s,this.z+v.z*s);}
  multiplyScalar(s){return this.set(this.x*s,this.y*s,this.z*s);}
  dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}
  crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
  lengthSq(){return this.dot(this);}
  normalize(){return this.multiplyScalar(1/Math.sqrt(this.lengthSq()||1));}
  distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}
}
class Matrix4 {
  makeBasis(right,up,forward){ this.axes=[right.clone(),up.clone(),forward.clone()];return this; }
}
function testFrames(){
  const src=read('web/worlds/mario-kart.js');
  const a=src.indexOf('const trackUp =');
  const b=src.indexOf('\nfunction ribbonGeometry(',a);
  assert.ok(a!==-1 && b>a,'sampled road frame implementation exists');
  const curve={
    getPointAt(u,p){p.set(Math.cos(u*2*Math.PI)*30,u*12,Math.sin(u*2*Math.PI)*30);return p;},
    getTangentAt(u,p){p.set(-Math.sin(u*2*Math.PI)*188.5,12,Math.cos(u*2*Math.PI)*188.5);return p.normalize();},
  };
  const THREE={Vector3,Matrix4,MathUtils:{
    euclideanModulo:(n,d)=>((n%d)+d)%d,
    smoothstep:(n,a,b)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t);},
  }};
  const run=new Function('THREE','curve','SEGMENTS',src.slice(a,b)+ '\nreturn {roadFrame,putKartOnRoad,samples};');
  return run(THREE,curve,1040);
}

test('Mario Peach chest gemstone is not at mouth height or bright blue',()=>{
  const silhouette=read('web/worlds/hero-silhouettes.js');
  const peach=silhouette.slice(silhouette.indexOf("case 'peach':"),silhouette.indexOf("case 'toad':"));
  assert.match(peach,/gem\(torso,'#f2d58c',\[0,-\.035,\.287\]/);
  assert.doesNotMatch(peach,/#65b5e4/);
  assert.doesNotMatch(read('web/worlds/mario-people.js'),/peach\?'#52a9e8'/);
});

test('Mario sky grade is readable without overexposure and Rainbow Road remains dark',()=>{
  const day=filmLookFor('mario','mushroom');
  const race=filmLookFor('mario','rainbow');
  assert.ok(new Color(day.background).getHSL({}).l>new Color(race.background).getHSL({}).l);
  assert.ok(day.filter.brightness<1.1 && day.filter.brightness>.85);

});

test('Peach Castle has two visible door leaves without adding blocking colliders',()=>{
  const layout=read('web/worlds/layout-mario.js');
  assert.match(layout,/Peach castle oak door/);
  assert.match(layout,/for \(const side of \[-1, 1\]\) \{\n    const hinge/);
  const region=layout.slice(layout.indexOf('// ACTUAL VISIBLE ENTRY'),layout.indexOf("  for (const side of [-1, 1]) {\n    s.column(warmGold",layout.indexOf('// ACTUAL VISIBLE ENTRY')));
  assert.doesNotMatch(region,/s\.solid\(/);
});

test('Kart pose samples the same track segments as the rendered road and constructs a proper 3D basis',()=>{
  const {roadFrame,putKartOnRoad,samples}=testFrames();
  assert.equal(samples.length,1041);
  const p=new Vector3(),forward=new Vector3(),left=new Vector3();
  for(const u of [0,.013,.17,.345,.499,.77,.998]){
    roadFrame(u,p,forward,left);
    assert.ok(Math.abs(forward.dot(left)) < .00001,`cross-axis near orthogonal at ${u}`);
    const root={position:new Vector3(),quaternion:{setFromRotationMatrix(matrix){this.axes=matrix.axes;}}};
    putKartOnRoad(root,p,forward,left,.5);
    const [right,up,fwd]=root.quaternion.axes;
    assert.ok(Math.abs(right.dot(up))<.00001);
    assert.ok(Math.abs(right.dot(fwd))<.00001);
    assert.ok(Math.abs(fwd.dot(up))<.00001);
    assert.ok(root.position.distanceTo(p)<1.0);
    const segment=Math.floor(u*1040);
    const start=samples[segment].center, end=samples[segment+1].center;
    const line=start.clone().lerp(end,u*1040-segment);
    assert.ok(p.distanceTo(line)<1e-5,`road height matches mesh at ${u}`);
  }
});

test('UI settings stay closed until clicked and performance mode reduces shadow cost',()=>{
  const html=read('index.html'),main=read('web/main.js');
  const day=read('web/worlds/day-night-cycle.js');
  assert.match(html,/id="hud-settings" hidden/);
  assert.match(day,/settings\.hidden = true/);
  assert.match(main,/sun\.shadow\.mapSize\.set\(size,size\)/);
  assert.match(main,/renderer\.shadowMap\.enabled=mode !== 'performance' && featureOn\('shadows'\)/);
  assert.match(main,/preserveDrawingBuffer: false/);
});
