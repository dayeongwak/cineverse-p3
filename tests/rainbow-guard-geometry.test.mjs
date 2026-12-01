import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rainbowWidthAt } from '../web/worlds/rainbow-race-rules.js';
import { hasRainbowGuard } from '../web/worlds/rainbow-guard-rules.js';

// Test the actual road guard mesh generator without WebGL: deterministic
// straight mock curve exposes gaps and ensures surface vertices are finite.
class Vector3 {
  constructor(x=0,y=0,z=0) { this.set(x,y,z); }
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  copy(v){return this.set(v.x,v.y,v.z);}
  clone(){return new Vector3(this.x,this.y,this.z);}
  sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;}
  normalize(){const d=Math.hypot(this.x,this.y,this.z)||1;this.x/=d;this.y/=d;this.z/=d;return this;}
  crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
  addScaledVector(v,c){this.x+=v.x*c;this.y+=v.y*c;this.z+=v.z*c;return this;}
}
class BufferGeometry {
  setIndex(indices){this.indices=indices;}
  setAttribute(name,attribute){this[name]=attribute;}
  computeVertexNormals(){this.normalsComputed=true;}
}
class Float32BufferAttribute {
  constructor(values, itemSize){this.array=values;this.itemSize=itemSize;}
}
const THREE = {Vector3,BufferGeometry,Float32BufferAttribute};
const SEGMENTS = 1040;
const samples = Array.from({length:SEGMENTS+1}, (_,i)=>({
  u:i/SEGMENTS, center:new Vector3(0,0,i*.25), side:new Vector3(-1,0,0),
}));
const source = readFileSync(new URL('../web/worlds/mario-kart.js',import.meta.url), 'utf8');
const start = source.indexOf('function guardPanelGeometry(');
const stop = source.indexOf('\nfunction buildRainbowGuards(',start);
assert.ok(start>0 && stop>start);
const build = new Function('THREE','samples','SEGMENTS','rainbowWidthAt','hasRainbowGuard',
  source.slice(start,stop)+'\nreturn guardPanelGeometry;')(
    THREE,samples,SEGMENTS,rainbowWidthAt,hasRainbowGuard);

test('rail panels never cross gaps and share the exact visible road edge',()=>{
  for(const sign of [-1,1]) {
    const geometry=build(sign);
    const points=geometry.position.array;
    assert.equal(points.length,(SEGMENTS+1)*6);
    const expected=Array.from({length:SEGMENTS},(_,i)=>hasRainbowGuard((i+.5)/SEGMENTS)).filter(Boolean).length;
    assert.equal(geometry.indices.length,expected*6);
    assert.ok(geometry.normalsComputed);
    for(let i=0;i<=SEGMENTS;i+=37) {
      const pos=i*6;
      const actual=points[pos];
      const expectedX= -sign*(rainbowWidthAt(i/SEGMENTS)/2+.035);
      assert.ok(Math.abs(actual-expectedX)<1e-5,`lateral rail position at ${i}`);
      assert.ok(Math.abs(points[pos+1]-.07)<1e-5,'rail bottom follows banked up normal');
      assert.ok(Math.abs(points[pos+4]-.48)<1e-5,'rail top follows banked up normal');
    }
    assert.ok(points.every(Number.isFinite));
  }
});
