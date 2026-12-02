import * as THREE from 'three';

/**
 * Distinctive, low-overdraw accents on actual landmark sets. Every placement is
 * near a side wall / above eye level; nothing adds a collision box or occupies
 * a door threshold. Shared geometries and materials avoid per-room GPU churn.
 */
const shared = {
  orb: new THREE.SphereGeometry(1, 14, 10),
  ring: new THREE.TorusGeometry(1, .085, 7, 28),
  leaf: new THREE.ConeGeometry(1, 1, 9),
  glass: new THREE.MeshPhysicalMaterial({color:'#80c5ef',roughness:.20,metalness:0,clearcoat:.62,transmission:.12,transparent:true,opacity:.84,depthWrite:false}),
  candle: new THREE.MeshStandardMaterial({color:'#efe0b7',roughness:.85}),
  flame: new THREE.MeshBasicMaterial({color:'#ffd57e',toneMapped:false}),
  gold: new THREE.MeshStandardMaterial({color:'#dbb76e',metalness:.56,roughness:.29}),
};

function add(parent, geometry, material, x,y,z, sx=1,sy=1,sz=1, name='') {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz);
  mesh.castShadow=false;mesh.receiveShadow=false;mesh.name=name;
  parent.add(mesh);
  return mesh;
}

export function addFilmSignatureDetails(ctx, world) {
  const {area,s}=ctx;
  const root=new THREE.Group();
  root.name=`CINEVERSE signature scene dressing: ${world}/${area.id}`;
  s.group.add(root);
  const wallX=Math.max(2,area.width*.405);
  const wallZ=Math.max(2,area.depth*.29);
  if(world==='wizard' && area.id==='great') {
    // Smaller clusters of floating candles accent the already-authored Great
    // Hall tables instead of placing more furniture over the walking lanes.
    for(const side of [-1,1]) for(let i=0;i<4;i++) {
      const x=side*(wallX*.61+(i%2)*.32), z=(i-1.5)*2.55;
      const y=4.8+(i%3)*.42;
      add(root,new THREE.CylinderGeometry(.055,.06,.46,9),shared.candle,x,y,z,1,1,1,'Great Hall suspended candle');
      add(root,shared.orb,shared.flame,x,y+.29,z,.067,.12,.067,'Floating candle flame');
    }
  }
  if(world==='wizard' && area.id==='platform') {
    // Brass platform clocks, placed high at the edges of the train scene.
    for(const side of [-1,1]) {
      const x=side*(area.width/2-.44),z=0;
      add(root,new THREE.CylinderGeometry(.032,.045,4.44,9),shared.gold,
        x,2.22,z,1,1,1,'Platform clock support');
      const ring=add(root,shared.ring,shared.gold,x,4.45,z,.53,.53,.53,'Nine and three quarters platform clock');
      ring.rotation.y=Math.PI/2;
      const hub=add(root,shared.orb,shared.gold,x,4.45,z,.055,.055,.055,'Clock hub');
      hub.rotation.y=side*Math.PI/2;
    }
  }
  if(world==='mario' && area.id==='mushroom') {
    // Rounded foliage + brightly painted mushroom caps: no anonymous crates.
    const leafColors=['#238e4d','#35a95c','#58b83c'];
    const caps=['#e8443d','#f59d28','#f7cf31'];
    for(const side of [-1,1]) for(let i=0;i<3;i++) {
      const x=side*(wallX-.65),z=(i-1)*wallZ*.85;
      add(root,shared.orb,s.paint(leafColors[i],false,'foliage'),x,.42,z,.69,.50,.65,'Mushroom Kingdom sculpted hedge');
      add(root,new THREE.CylinderGeometry(.19,.25,.66,12),s.paint('#f8e3bd'),x,1.12,z,1,1,1,'Mushroom column');
      const cap=add(root,new THREE.SphereGeometry(.70,18,11,0,Math.PI*2,0,Math.PI/2),s.paint(caps[i],false,'paint'),x,1.47,z,1,.73,1,'Bright Mushroom Kingdom cap');
      cap.rotation.y=i*.34;
      for(let k=0;k<3;k++) {
        const angle=2*Math.PI*k/3+.3;
        add(root,shared.orb,s.paint('#fff6d7'),x+Math.cos(angle)*.34,1.94,z+Math.sin(angle)*.34,.12,.06,.12,'Mushroom cap spots');
      }
    }
  }
  if(world==='mario' && area.id==='peachCastle') {
    // Painted velvet royal banners on side walls, not floating white panels.
    const banner=new THREE.MeshStandardMaterial({color:'#d24b79',roughness:.94,side:THREE.DoubleSide});
    for(const side of [-1,1]) for(const z of [-wallZ*.54,wallZ*.54]) {
      const wallFace=side*(area.width/2-.46);
      const panel=add(root,new THREE.PlaneGeometry(.90,2.5),banner,wallFace,3.36,z,1,1,1,'Peach throne room fabric banner');
      panel.rotation.y=side*Math.PI/2;
      const medallion=add(root,shared.ring,shared.gold,wallFace-side*.02,3.55,z,.25,.25,.25,'Royal crown medallion');
      medallion.rotation.y=side*Math.PI/2;
    }
  }
  if(world==='frozen' && area.id==='market') {
    // Subtle cloth pennants hung high along the market sides.
    const fabrics=['#bb4d61','#317b9c','#e3ae69','#6b9c8d'];
    for(const side of [-1,1]){
      const line=add(root,new THREE.CylinderGeometry(.012,.012,wallZ*2.02,8),shared.gold,
        side*wallX,5.38,0,1,1,1,'Market overhead pennant string');
      line.rotation.x=Math.PI/2;
    }
    for(const side of [-1,1]) for(let i=0;i<8;i++) {
      const z=-wallZ+(2*i/7)*wallZ;
      const pennant=add(root,shared.leaf,s.paint(fabrics[i%4],false,'fabric'),side*wallX,5.04,z,.24,.55,.04,'Arendelle market festive pennant');
      pennant.rotation.z=Math.PI;
    }
  }
  if(world==='frozen' && area.id==='iceHall') {
    // A six-point snowflake relief above the back wall, not a doorway blocker.
    const crystal=new THREE.Group(); crystal.name='Elsa ice palace crystal snowflake';
    crystal.position.set(0,6.9,-area.depth/2+.55);root.add(crystal);
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const beam=add(crystal,new THREE.OctahedronGeometry(.17,0),shared.glass,
        Math.cos(a)*.77,Math.sin(a)*.77,0,1.05,3.8,.75,'Snowflake crystal ray');
      beam.rotation.z=a-Math.PI/2;
      add(crystal,shared.orb,shared.glass,Math.cos(a)*1.21,Math.sin(a)*1.21,0,.11,.11,.11,'Snowflake tip');
    }
    add(crystal,new THREE.IcosahedronGeometry(.33,1),shared.glass,0,0,0,1,1,.46,'Snowflake crystal center');
  }
  if(!root.children.length)root.removeFromParent();
}
