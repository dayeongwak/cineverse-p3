import * as THREE from 'three';

const textures=new Map();
const FINISH={
  brick:[3.4,2.65,.90,.075],stone:[4.0,3.45,.88,.096],
  flagstone:[3.5,3.0,.78,.060],cobble:[2.70,2.70,.83,.060],
  wood:[3.7,2.9,.71,.046],lacquer:[3.2,2.45,.38,.021],
  wallpaper:[2.8,2.8,.87,.016],fabric:[2.9,2.6,.9,.011],shingle:[2.1,2.1,.59,.056],
  tatami:[1.86,1.53,.91,.028],ceramic:[3.04,3.04,.29,.044],
  terrazzo:[2.8,2.8,.44,.021],memory:[3.63,3.63,.32,.013],
  snow:[6.4,6.4,.94,.041],ice:[4.7,4.7,.16,.025],
  grass:[4.6,4.6,.95,.029],soil:[4.9,4.9,.94,.026],
  water:[12,8,.28,.034],
};

const FLOORS={
  london:'flagstone',alley:'cobble',train:'flagstone',school:'flagstone',
  library:'wood',dungeon:'stone',forest:'snow',lake:'flagstone',
  spiritRoad:'cobble',spiritNight:'wood',spiritInside:'wood',spiritBoiler:'brick',spiritMarsh:'wood',
  inside:'memory',mind:'memory',darkMind:'terrazzo',
  marioMeadow:'grass',marioJungle:'soil',marioCastle:'terrazzo',
  arendelle:'cobble',royals:'wood',snow:'snow',ice:'ice',oaken:'wood',
};

const WALLS={spiritInside:'lacquer',inside:'memory',ice:'ice'};

export function floorFinish(theme){
  return FLOORS[theme]??'flagstone';
}

export function wallFinish(theme,fallback){
  return WALLS[theme]??fallback;
}

function generator(seed){
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/0x100000000;
  };
}

function rounded(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.lineTo(x+w-r,y);
  ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r);
  ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r);
  ctx.quadraticCurveTo(x,y,x+r,y);
  ctx.closePath();
}

function masonry(ctx,size,rand,kind){
  const rows=kind==='brick'?10:kind==='cobble'?7:kind==='flagstone'?5:4;
  const cols=kind==='brick'?5:kind==='cobble'?8:kind==='flagstone'?4:3;
  const h=size/rows,w=size/cols;
  ctx.fillStyle=kind==='cobble'?'#9c9892':'#a9a39a';
  ctx.fillRect(0,0,size,size);
  for(let row=0;row<rows;row++)for(let col=-1;col<cols;col++){
    const v=205+Math.floor(rand()*40);
    const x=(col+(row%2)*.5)*w,y=row*h;
    const g=ctx.createLinearGradient(x,y,x+w*.62,y+h);
    g.addColorStop(0,'rgb('+(v+9)+','+(v+7)+','+(v+3)+')');
    g.addColorStop(.55,'rgb('+v+','+(v-1)+','+(v-5)+')');
    g.addColorStop(1,'rgb('+(v-14)+','+(v-17)+','+(v-20)+')');
    rounded(ctx,x+2,y+2,w-4,h-4,kind==='cobble'?7:2.4);
    ctx.fillStyle=g;
    ctx.fill();
    if(rand()<.44){
      ctx.beginPath();
      ctx.moveTo(x+w*.22,y+2);
      ctx.lineTo(x+w*.34,y+h*.26);
      ctx.lineTo(x+w*.31,y+h*.43);
      ctx.strokeStyle='#817c7438';
      ctx.lineWidth=1.15;
      ctx.stroke();
    }
  }
}

function grain(ctx,size,rand,lacquer){
  const n=lacquer?4:6;
  const w=size/n;
  for(let i=0;i<n;i++){
    const x=i*w;
    const gray=215+Math.floor(rand()*31);
    ctx.fillStyle='rgb('+(gray+7)+','+gray+','+(gray-8)+')';
    ctx.fillRect(x,0,w,size);
    ctx.fillStyle='#88796d8c';
    ctx.fillRect(x,0,1.7,size);
    ctx.fillStyle='#fff8e88c';
    ctx.fillRect(x+2,0,1,size);
    ctx.fillStyle='#85756555';
    ctx.fillRect(x,((i*97)%size),w,1.25);
    for(let j=0;j<34;j++){
      const startX=x+rand()*w,startY=rand()*size,len=14+rand()*98;
      ctx.beginPath();
      ctx.moveTo(startX,startY);
      ctx.bezierCurveTo(startX-1.8,startY+len*.33,startX+2.1,startY+len*.68,startX,startY+len);
      ctx.strokeStyle=j%3===0?'#8d79664a':'#fffaf142';
      ctx.lineWidth=.45+rand()*1.10;
      ctx.stroke();
    }
  }
  for(let i=0;i<14;i++){
    const x=rand()*size,y=rand()*size;
    ctx.strokeStyle='#98836d4c';
    ctx.lineWidth=1;
    for(const r of [2.2,4.2,7.5]){
      ctx.beginPath();
      ctx.ellipse(x,y,r*.48,r*1.4,.03,0,Math.PI*2);
      ctx.stroke();
    }
  }
}

function tiles(ctx,size,rand,memory){
  const count=memory?4:6;
  const unit=size/count;
  ctx.fillStyle=memory?'#c6bac9':'#a9a597';
  ctx.fillRect(0,0,size,size);
  for(let x=0;x<count;x++)for(let y=0;y<count;y++){
    const atX=x*unit,atY=y*unit;
    const shade=memory?227+Math.floor(rand()*19):214+Math.floor(rand()*29);
    rounded(ctx,atX+1.5,atY+1.5,unit-3,unit-3,memory?6:2);
    ctx.fillStyle='rgb('+(shade+5)+','+shade+','+(shade-3)+')';
    ctx.fill();
    ctx.fillStyle='#ffffff93';
    ctx.fillRect(atX+4,atY+3,unit-8,1.5);
    ctx.fillStyle='#9b8e9633';
    ctx.fillRect(atX+3,atY+unit-3.2,unit-6,1.5);
    if(!memory&&x%2===y%2){
      ctx.beginPath();
      ctx.arc(atX+unit*.5,atY+unit*.5,unit*.18,0,Math.PI*2);
      ctx.strokeStyle='#b28f6d42';
      ctx.stroke();
    }
  }
}

function ornament(ctx,x,y,r){
  ctx.save();
  ctx.translate(x,y);
  ctx.strokeStyle='#f6ede2ba';
  ctx.fillStyle='#e9dacf';
  ctx.lineWidth=1.4;
  for(let arm=0;arm<6;arm++){
    ctx.rotate(Math.PI/3);
    ctx.beginPath();
    ctx.moveTo(0,2);
    ctx.bezierCurveTo(r*.23,-r*.18,-r*.49,-r*.58,0,-r*.86);
    ctx.bezierCurveTo(r*.35,-r*.68,r*.39,-r*.29,0,2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0,-r*.88,r*.073,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}

function weave(ctx,size,fabric){
  const steps=fabric?3:4;
  ctx.fillStyle=fabric?'#dad1c4':'#e6decb';
  ctx.fillRect(0,0,size,size);
  for(let x=0;x<size;x+=steps){
    ctx.fillStyle=x%(steps*2)?'#fdf9ed80':'#9b8c7538';
    ctx.fillRect(x,0,1.1,size);
  }
  for(let y=0;y<size;y+=steps){
    ctx.fillStyle=y%(steps*3)?'#fff7e651':'#a2947762';
    ctx.fillRect(0,y,size,1);
  }
  if(!fabric)for(const y of [0,size*.5]){
    ctx.fillStyle='#918c81b5';
    ctx.fillRect(0,y,size,4.5);
  }
}

function minerals(ctx,size,rand,kind){
  const base=kind==='ice'?'#d6edf8':kind==='snow'?'#f8f9f5':'#e5e2dc';
  ctx.fillStyle=base;
  ctx.fillRect(0,0,size,size);
  if(kind==='ice'){
    for(let i=0;i<27;i++){
      const x=rand()*size,y=rand()*size;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+22+rand()*90,y-26+rand()*56);
      ctx.lineTo(x+27+rand()*139,y+18+rand()*98);
      ctx.closePath();
      ctx.fillStyle=i%3===0?'#879eda34':'#e2faff65';
      ctx.fill();
      ctx.strokeStyle=i%3===0?'#739dd24a':'#ffffffa6';
      ctx.lineWidth=i%4===0?2:.9;
      ctx.stroke();
    }
  }
  const count=kind==='terrazzo'?900:380;
  for(let i=0;i<count;i++){
    const x=rand()*size,y=rand()*size,r=.45+rand()*3.2;
    ctx.fillStyle=i%4===0?'#aaa4a945':i%4===1?'#fffdf3b0':i%4===2?'#ccd2da64':'#c8b29f45';
    ctx.beginPath();
    ctx.ellipse(x,y,r,r*.62,i,0,Math.PI*2);
    ctx.fill();
  }
}

function ripple(ctx,size,rand){
  ctx.fillStyle='#dce8ee';
  ctx.fillRect(0,0,size,size);
  for(let i=0;i<120;i++){
    const x=rand()*size,y=rand()*size,w=11+rand()*48;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+w*.23,y-2.6,x+w*.74,y+1.8,x+w,y);
    ctx.strokeStyle=i%4===0?'#829cac56':'#fcfcf9b1';
    ctx.lineWidth=.43+rand()*1.4;
    ctx.stroke();
  }
}

function meadow(ctx,size,rand,soil){
  ctx.fillStyle='#e9e4d6';
  ctx.fillRect(0,0,size,size);
  for(let i=0;i<675;i++){
    const x=rand()*size,y=rand()*size,width=.35+rand()*2.8,height=width*(soil?1.18:2.6+rand()*1.4);
    ctx.fillStyle=i%3?'#9f99704d':'#fff7da90';
    ctx.beginPath();
    ctx.ellipse(x,y,width,height,i*.382,0,Math.PI*2);
    ctx.fill();
  }
}

function shingles(ctx,size,rand){
  const w=size/7,h=size/10;
  ctx.fillStyle='#9e9690';
  ctx.fillRect(0,0,size,size);
  for(let row=-1;row<10;row++)for(let col=-1;col<7;col++){
    const x=(col+(row%2)*.5)*w,y=row*h,shade=204+Math.floor(rand()*42);
    ctx.beginPath();
    ctx.moveTo(x+1.8,y-1.6);
    ctx.lineTo(x+w-1.8,y-1.6);
    ctx.lineTo(x+w-1.8,y+h*.64);
    ctx.quadraticCurveTo(x+w*.72,y+h*.97,x+w*.50,y+h);
    ctx.quadraticCurveTo(x+w*.20,y+h*.96,x+1.8,y+h*.64);
    ctx.closePath();
    ctx.fillStyle='rgb('+shade+','+(shade-4)+','+(shade-5)+')';
    ctx.fill();
  }
}

function grainTexture(kind){
  if(textures.has(kind))return textures.get(kind);
  const c=document.createElement('canvas');
  const size=384;
  c.width=c.height=size;
  const ctx=c.getContext('2d');
  const rand=generator(1130+kind.length*57);
  if(['brick','stone','flagstone','cobble'].includes(kind))masonry(ctx,size,rand,kind);
  else if(kind==='wood'||kind==='lacquer')grain(ctx,size,rand,kind==='lacquer');
  else if(kind==='ceramic'||kind==='memory')tiles(ctx,size,rand,kind==='memory');
  else if(kind==='tatami'||kind==='fabric')weave(ctx,size,kind==='fabric');
  else if(kind==='water')ripple(ctx,size,rand);
  else if(kind==='grass'||kind==='soil')meadow(ctx,size,rand,kind==='soil');
  else if(kind==='shingle')shingles(ctx,size,rand);
  else if(kind==='wallpaper'){
    ctx.fillStyle='#beb0aa';
    ctx.fillRect(0,0,size,size);
    for(const y of [96,288])for(const x of [96,288])ornament(ctx,x,y,72);
  }else minerals(ctx,size,rand,kind);
  for(let i=0;i<2250;i++){
    const x=rand()*size,y=rand()*size;
    ctx.fillStyle=i%3===0?'#746b6621':'#ffffff27';
    ctx.fillRect(x,y,.66+rand()*2.0,.82+rand()*1.31);
  }
  const texture=new THREE.CanvasTexture(c);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  textures.set(kind,texture);
  return texture;
}

// Add physically meaningful fine relief to the hand-drawn building finishes.
// Existing colour artwork is retained; the extra maps are derived once per
// surface family, so every wall does not allocate a new pixel buffer.
const finishDetails = new Map();
function detailTexture(bytes, size) {
  const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
export function finishDetailMaps(kind) {
  if (finishDetails.has(kind)) return finishDetails.get(kind);
  const canvas = grainTexture(kind).image;
  const size = canvas.width;
  const pixel = canvas.getContext('2d').getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  const normals = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const heights = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    height[i] = (pixel[p] * .299 + pixel[p + 1] * .587 + pixel[p + 2] * .114) / 255;
  }
  function at(x, y) {
    return height[((y + size) % size) * size + ((x + size) % size)];
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = (y * size + x) * 4;
    const h = height[y * size + x];
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.0;
    const dy = (at(x, y + 1) - at(x, y - 1)) * 2.0;
    const inv = 1 / Math.hypot(dx, dy, 1);
    normals[p] = Math.round(((-dx * inv) * .5 + .5) * 255);
    normals[p + 1] = Math.round(((-dy * inv) * .5 + .5) * 255);
    normals[p + 2] = Math.round(((inv) * .5 + .5) * 255);
    normals[p + 3] = 255;
    const optical = ['ice', 'water', 'memory', 'lacquer', 'ceramic'].includes(kind)
      ? .73 + h * .25 : .87 + (1 - h) * .13;
    const val = Math.round(Math.min(1, optical) * 255);
    rough[p] = rough[p + 1] = rough[p + 2] = val;
    rough[p + 3] = 255;
    heights[p] = heights[p + 1] = heights[p + 2] = Math.round(h * 255);
    heights[p + 3] = 255;
  }
  const maps = {
    normalMap: detailTexture(normals, size),
    roughnessMap: detailTexture(rough, size),
    heightMap: detailTexture(heights, size),
  };
  finishDetails.set(kind, maps);
  return maps;
}

export function finishMaterial(color, size, kind) {
  const [repeatX, repeatY, roughness, relief] = FINISH[kind] ?? FINISH.stone;
  const repeatU = Math.max(1, size[0] / repeatX);
  const repeatV = Math.max(1, size[1] / repeatY);
  const map = grainTexture(kind).clone();
  map.repeat.set(repeatU, repeatV);
  map.needsUpdate = true;
  const details = finishDetailMaps(kind);
  const normalMap = details.normalMap.clone();
  const roughnessMap = details.roughnessMap.clone();
  normalMap.repeat.set(repeatU, repeatV);
  roughnessMap.repeat.set(repeatU, repeatV);
  normalMap.needsUpdate = roughnessMap.needsUpdate = true;
  const options = {
    color, map, normalMap, roughnessMap,
    normalScale: new THREE.Vector2(Math.max(.22, relief * 8), Math.max(.22, relief * 8)),
    roughness,
  };
  if (['water', 'ice', 'lacquer', 'memory', 'ceramic'].includes(kind)) {
    return new THREE.MeshPhysicalMaterial({
      ...options,
      metalness: kind === 'ice' ? .10 : kind === 'water' ? .06 : .02,
      clearcoat: kind === 'lacquer' ? .65 : kind === 'ice' ? .91 : .50,
      clearcoatRoughness: kind === 'ice' ? .095 : .24,
    });
  }
  return new THREE.MeshStandardMaterial(options);
}
