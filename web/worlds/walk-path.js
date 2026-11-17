import * as THREE from 'three';
import { pushOut } from '../physics.js';

function walkable(point,colliders,probe,radius){
  probe.copy(point);
  pushOut(probe,radius,colliders);
  return Math.hypot(point.x-probe.x,point.z-probe.z)<.012;
}

function clearSegment(from,to,colliders,probe,radius){
  const length=from.distanceTo(to);
  const steps=Math.max(1,Math.ceil(length/.22));
  const sample=new THREE.Vector3();
  for(let i=1;i<=steps;i++){
    sample.lerpVectors(from,to,i/steps);
    if(!walkable(sample,colliders,probe,radius))return false;
  }
  return true;
}

function routeAround(from,to,area,colliders,probe,radius){
  const cell=.46;
  const margin=radius+.05;
  const x0=-area.width*.5+margin,z0=-area.depth*.5+margin;
  const width=Math.floor((area.width-2*margin)/cell)+1;
  const height=Math.floor((area.depth-2*margin)/cell)+1;
  const count=width*height;
  const parent=new Int32Array(count).fill(-1);
  const blocked=new Uint8Array(count);
  const cursor=new THREE.Vector3();
  const neighborPoint=new THREE.Vector3();

  function point(index,output){
    return output.set(x0+(index%width)*cell,from.y,z0+Math.floor(index/width)*cell);
  }

  const queue=[];
  const ix=Math.round((from.x-x0)/cell),iz=Math.round((from.z-z0)/cell);
  for(let z=Math.max(0,iz-1);z<=Math.min(height-1,iz+1);z++){
    for(let x=Math.max(0,ix-1);x<=Math.min(width-1,ix+1);x++){
      const index=z*width+x;
      if(!clearSegment(from,point(index,cursor),colliders,probe,radius))continue;
      parent[index]=index;
      queue.push(index);
    }
  }

  for(let i=0;i<queue.length;i++){
    const id=queue[i],x=id%width,z=Math.floor(id/width);
    const here=point(id,cursor);
    if(here.distanceToSquared(to)<1.0&&clearSegment(here,to,colliders,probe,radius)){
      const path=[to];
      let node=id;
      while(parent[node]!==node){
        path.push(point(node,new THREE.Vector3()));
        node=parent[node];
      }
      path.push(point(node,new THREE.Vector3()));
      path.reverse();
      // Skip grid corners where a swept straight segment stays clear of colliders.
      const smooth=[];
      let origin=from;
      for(let j=0;j<path.length;){
        let k=path.length-1;
        while(k>j&&!clearSegment(origin,path[k],colliders,probe,radius))k--;
        origin=path[k];
        smooth.push(origin);
        j=k+1;
      }
      return smooth;
    }
    const neighbors=[x>0?id-1:-1,x<width-1?id+1:-1,z>0?id-width:-1,z<height-1?id+width:-1];
    for(const next of neighbors){
      if(next<0||parent[next]!==-1||blocked[next])continue;
      const toCell=point(next,neighborPoint);
      if(!walkable(toCell,colliders,probe,radius)){blocked[next]=1;continue;}
      if(!clearSegment(here,toCell,colliders,probe,radius))continue;
      parent[next]=id;
      queue.push(next);
    }
  }
  return null;
}

export function findWalkPath(from,to,area,colliders,radius){
  const probe=new THREE.Vector3();
  return clearSegment(from,to,colliders,probe,radius)
    ?[to]:routeAround(from,to,area,colliders,probe,radius);
}
