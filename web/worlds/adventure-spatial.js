// Pure XZ placement/navigation helpers. Shared by the 3D pet and activities.
// The same geometry checks are tested without requiring WebGL or Three.js.
export const safeClamp = (n, a, b) => Math.min(Math.max(n, a), b);
export function clearPoint(x, z, colliders = [], padding = 0.45) {
  for (const c of colliders) {
    if (c.type === 'box' && x >= c.lo[0]-padding && x <= c.hi[0]+padding &&
        z >= c.lo[1]-padding && z <= c.hi[1]+padding) return false;
    if (c.type === 'circle' && Math.hypot(x-c.c[0],z-c.c[1]) < (c.r+padding)) return false;
  }
  return true;
}
export function clearSegment(a, b, colliders=[], padding=0.45) {
  const distance=Math.hypot(a.x-b.x,a.z-b.z);
  const segments=Math.max(1,Math.ceil(distance/0.36));
  for(let i=1;i<=segments;i++) {
    const t=i/segments;
    if(!clearPoint(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,colliders,padding)) return false;
  }
  return true;
}
export function detourWaypoint(from,to,colliders=[],bounds=null,radius=0.36) {
  if(clearSegment(from,to,colliders,radius)) return null;
  const extent = bounds ? {x:bounds[0]/2-.6,z:bounds[1]/2-.6}:null;
  const lengthSq=(to.x-from.x)**2+(to.z-from.z)**2||1;
  const minX=Math.min(from.x,to.x)-3,maxX=Math.max(from.x,to.x)+3;
  const minZ=Math.min(from.z,to.z)-3,maxZ=Math.max(from.z,to.z)+3;
  const nearby=colliders.map(c=>{
    const x=c.type==='box'?(c.lo[0]+c.hi[0])/2:c.c[0];
    const z=c.type==='box'?(c.lo[1]+c.hi[1])/2:c.c[1];
    if(x<minX||x>maxX||z<minZ||z>maxZ)return null;
    const t=Math.max(0,Math.min(1,((x-from.x)*(to.x-from.x)+(z-from.z)*(to.z-from.z))/lengthSq));
    const distance=Math.hypot(x-(from.x+(to.x-from.x)*t),z-(from.z+(to.z-from.z)*t));
    const envelope=c.type==='box'?Math.hypot(c.hi[0]-c.lo[0],c.hi[1]-c.lo[1])*.5:c.r;
    return distance<envelope+2.3?{c,distance}:null;
  }).filter(Boolean).sort((a,b)=>a.distance-b.distance).slice(0,10).map(x=>x.c);
  const candidates=[];
  for(const c of nearby) {
    if(c.type==='box')for(const x of [c.lo[0]-radius-.65,c.hi[0]+radius+.65])
      for(const z of [c.lo[1]-radius-.65,c.hi[1]+radius+.65])candidates.push({x,z});
    if(c.type==='circle')for(let k=0;k<8;k++){
      const a=k*Math.PI/4, rr=c.r+radius+.75;
      candidates.push({x:c.c[0]+Math.cos(a)*rr,z:c.c[1]+Math.sin(a)*rr});
    }
  }
  const nodes=[from,...candidates.filter(point =>
    (!extent||(Math.abs(point.x)<extent.x&&Math.abs(point.z)<extent.z)) &&
    clearPoint(point.x,point.z,nearby,radius)),to];
  const visited=new Set(),dist=Array(nodes.length).fill(Infinity),parent=Array(nodes.length).fill(-1);
  dist[0]=0;
  for(let k=0;k<nodes.length;k++){
    let u=-1;
    for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(u===-1||dist[i]<dist[u]))u=i;
    if(u<0||!Number.isFinite(dist[u])||u===nodes.length-1)break;
    visited.add(u);
    for(let v=1;v<nodes.length;v++){
      if(u===v||visited.has(v)||!clearSegment(nodes[u],nodes[v],nearby,radius))continue;
      const next=dist[u]+Math.hypot(nodes[u].x-nodes[v].x,nodes[u].z-nodes[v].z);
      if(next<dist[v]){dist[v]=next;parent[v]=u;}
    }
  }
  if(!Number.isFinite(dist.at(-1)))return null;
  let step=nodes.length-1;
  while(parent[step]>0)step=parent[step];
  const proposed=nodes[step];
  return clearSegment(from,proposed,colliders,radius)?proposed:null;
}
export function placeNearby(origin,forward,bounds,colliders=[],distance=4.7){
  const length=Math.hypot(forward.x,forward.z)||1;
  const fx=forward.x/length,fz=forward.z/length;
  const bx=Math.max(3,(bounds?.[0]||40)/2-.85),bz=Math.max(3,(bounds?.[1]||40)/2-.85);
  for(const r of [distance,distance*.7,2.3,1.4])for(const angle of [0,.55,-.55,1.2,-1.2,Math.PI]){
    const x=safeClamp(origin.x+(fx*Math.cos(angle)-fz*Math.sin(angle))*r,-bx,bx);
    const z=safeClamp(origin.z+(fx*Math.sin(angle)+fz*Math.cos(angle))*r,-bz,bz);
    if(clearPoint(x,z,colliders,1.15) && clearSegment(origin,{x,z},colliders,.35))return {x,z};
  }
  return {x:safeClamp(origin.x,-bx,bx),z:safeClamp(origin.z,-bz,bz)};
}
