import * as THREE from 'three';
import {createLocation} from './web/worlds/architecture.js';
import {hogwartsLayout} from './web/worlds/layout-hogwarts.js';
import {spiritedLayout} from './web/worlds/layout-spirited.js';
import {emotionLayout} from './web/worlds/layout-emotion.js';
import {marioLayout} from './web/worlds/layout-mario.js';
import {frozenLayout} from './web/worlds/layout-frozen.js';
const ctx=new Proxy({}, { get(t,p){if(p==='createLinearGradient'||p==='createRadialGradient')return ()=>({addColorStop(){}});return t[p]??(()=>{});},set(t,p,v){t[p]=v;return true;} });
globalThis.document={createElement(){return {width:0,height:0,getContext(){return ctx;}}}};
for(const [world,layout] of Object.entries({wizard:hogwartsLayout,spirit:spiritedLayout,emotion:emotionLayout,mario:marioLayout,frozen:frozenLayout})) {
  for(const area of layout.areas){const started=performance.now();try{const g=new THREE.Group();const r=createLocation(g,area,world);console.log(world,area.id,Math.round(performance.now()-started),g.children.length,r.colliders.length);}catch(e){console.error('FAILED',world,area.id,e.stack);process.exitCode=1;}}}
