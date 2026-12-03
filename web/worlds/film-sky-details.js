import * as THREE from 'three';

/** Lightweight environment details, visible only for outdoor movie locations.
 *   Decorative only: no collision meshes, mission triggers or gameplay state.
 */
const sphere = new THREE.SphereGeometry(1, 12, 8);
const cloudMat = new THREE.MeshLambertMaterial({color:'#f8fdff', transparent:true,opacity:.90, depthWrite:false});
const coldCloudMat = new THREE.MeshLambertMaterial({color:'#e6f4ff',transparent:true,opacity:.88,depthWrite:false});
const moonMat = new THREE.MeshBasicMaterial({color:'#f4f6ff'});
const sunMat = new THREE.MeshBasicMaterial({color:'#fff8e5'});
const snowMat = new THREE.MeshStandardMaterial({color:'#f4faff',roughness:.97,metalness:0});
const starMat = new THREE.MeshBasicMaterial({color:'#e6edff',transparent:true,opacity:.92});

function object(group,geo,mat,x,y,z,scale,name) {
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name=name;
  mesh.position.set(x,y,z);
  mesh.scale.set(...scale);
  mesh.castShadow=false;
  mesh.receiveShadow=false;
  group.add(mesh);
  return mesh;
}

export function addFilmSkyDetails(ctx, world) {
  if (!['wizard','mario','frozen'].includes(world) || (ctx.area.indoor && !ctx.area.openRoof)) return;
  const {area,s}=ctx;
  const root=new THREE.Group();
  root.name=`Film sky · ${world}`;
  root.userData.decorativeOnly=true;
  s.group.add(root);
  const dark=world==='wizard' && ['lake','forest','mirror'].includes(area.id) ||
    world==='mario' && ['rainbow','darklands','bowserKeep'].includes(area.id) ||
    world==='frozen' && ['mountain','balcony','iceHall','ravine'].includes(area.id);
  const width=area.width,depth=area.depth;
  const height=Math.max(16,Number(area.ceiling||7)+10);

  if (dark) {
    object(root,sphere,moonMat,-width*.31,height+1,-depth*.39,[.86,.86,.18],'Distant moon');
    for(let i=0;i<26;i++){
      const q=Math.sin(i*13.17+area.id.length*3.7);
      const r=Math.cos(i*17.21+area.id.length*2.1);
      object(root,sphere,starMat,q*width*.49,height+2+(i%7)*.80,r*depth*.48,
        [.035+(i%3)*.015,.035+(i%3)*.015,.035+(i%3)*.015],'Distant star');
    }
  } else {
    object(root,sphere,sunMat,-width*.32,height+1,-depth*.34,[.87,.87,.21],'Soft distant sun');
  }

  // Rainbow Road is already among stars.  Other films get soft cloud shapes.
  if (!(world==='mario' && area.id==='rainbow')) {
    const cool=world==='frozen'||world==='wizard';
    const material=cool?coldCloudMat:cloudMat;
    const count=world==='mario'?7:5;
    for(let i=0;i<count;i++){
      const angle=i*2.399+area.id.length*.36;
      const x=Math.cos(angle)*width*.42;
      const z=Math.sin(angle)*depth*.43;
      const y=height-2+(i%3)*.46;
      const size=world==='mario'?1.35:1.10;
      for(const [ox,oy,oz,sx,sy,sz] of [[0,0,0,1.25,.47,.66],[-.87,-.13,.10,.84,.39,.59],[.93,-.10,-.08,.95,.41,.55],[.15,.24,-.13,.78,.43,.52]]) {
        object(root,sphere,material,x+ox*size,y+oy*size,z+oz*size,
          [sx*size,sy*size,sz*size],'Soft movie-cloud');
      }
    }
  }

  // A soft seven-colour rainbow hangs above the sunny Mushroom Kingdom.
  // Curved 3D tube meshes read clearly as a distant rainbow from the plaza,
  // without a flat screen overlay or obstacles in the player's path.
  if (world === 'mario' && ['mushroom','peachTraining','jungle'].includes(area.id)) {
    const colours = ['#f65165','#ff9952','#ffe071','#88d98b','#75cde8','#7399ed','#b78fda'];
    const radius = Math.min(width * .36, 16.8);
    for (let band = 0; band < colours.length; band++) {
      const r = radius - band * .25;
      const points = Array.from({length: 49}, (_,i) => {
        const angle = Math.PI - Math.PI * i / 48;
        return new THREE.Vector3(
          Math.cos(angle) * r,
          height - 2.4 + Math.sin(angle) * r * .72,
          -depth * .35 - .15 * band
        );
      });
      const stripe = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 64, .125, 5, false),
        new THREE.MeshBasicMaterial({color:colours[band],transparent:true,opacity:.78,depthWrite:false,toneMapped:false})
      );
      stripe.name = `Mushroom Kingdom sky rainbow band ${band + 1}`;
      stripe.castShadow = false;
      stripe.renderOrder = 1;
      root.add(stripe);
    }
  }

  // Accumulation is a real surface mesh on the ground rather than a screen filter.
  // Leave the central paths and entrances clear.  No collisions are added.
  if (world==='frozen' && ['snow','ice'].includes(area.theme) && !area.indoor) {
    for(let i=0;i<12;i++){
      const t=(i/12)*Math.PI*2;
      const x=Math.cos(t)*width*.42;
      const z=Math.sin(t)*depth*.41;
      object(root,sphere,snowMat,x,-.015,z,[.78+(i%3)*.18,.12+(i%2)*.055,.65+(i%4)*.11],'Snow accumulated at ground edges');
    }
    // Roof accumulation is placed on authored rooftop geometry in layout-frozen.js.

  }
  s.group.userData.filmSkyDetails=root;
}
