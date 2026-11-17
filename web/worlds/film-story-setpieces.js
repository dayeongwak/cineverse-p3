import * as THREE from 'three';

// Five lightweight, non-colliding cinematic accents at pivotal story locations.
// They remain part of their room and only animate when that room is updated.
export function installFilmStorySetpieces(room, world) {
  const key = world + '/' + room.area.id;
  const s = room.s;
  const root = new THREE.Group();
  root.name = 'Film story visual scene ' + key;
  const items = [];
  let speed = .6;

  if (key === 'wizard/platform') {
    root.position.set(0, 6.4, -8.5);
    s.mesh(new THREE.TorusGeometry(.87,.11,8,32),s.paint('#d8b46e',true),0,0,0,1,1,1,root);
    s.ball('#423449',0,0,0,.68,.68,.10,root);
    s.box('#f0d7a1',0,.18,.15,.07,.44,.06,root);
    s.box('#f0d7a1',.21,-.08,.15,.42,.065,.06,root);
    for (let i=0;i<8;i++){
      const a=i*Math.PI/4;
      s.glow('#e8d4a6',Math.cos(a)*.58,Math.sin(a)*.58,.14,.047,root);
    }
    speed=.2;
  } else if (key === 'spirit/station') {
    root.position.set(0,3.5,-7);
    const glow=s.glow('#eebc8b',0,0,0,.33,root);
    const lamps=[-3.0,0,3.0].map((x)=>{
      const lantern=s.box('#aa544b',x,-.1,0,.63,.80,.44,root);
      s.box('#ffc889',x,-.1,.24,.47,.61,.025,root);
      s.column('#66524f',x,.85,0,.034,1.1,root);
      return lantern;
    });
    items.push({type:'lanterns',glow,lamps});
  } else if (key === 'emotion/headquarters') {
    root.position.set(0,5.6,-7.7);
    const ring=s.mesh(new THREE.TorusGeometry(1.1,.085,12,48),s.paint('#ecabd9',true),0,0,0,1,1,1,root);
    const orbColors=['#f8dc7e','#a4d8f7','#f8a1ad','#bbcc88','#c9a6ec'];
    const orbs=orbColors.map(color=>s.glow(color,0,0,0,.13,root));
    items.push({type:'orbit',ring,orbs});
  } else if (key === 'mario/peachCastle') {
    root.position.set(0,5.8,-9.0);
    const star=new THREE.Shape();
    for(let i=0;i<10;i++){
      const a=(i*Math.PI/5)-Math.PI/2;
      const r=i%2===0?.90:.44;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(i===0)star.moveTo(x,y); else star.lineTo(x,y);
    }
    star.closePath();
    const face=s.mesh(new THREE.ExtrudeGeometry(star,{depth:.13,bevelEnabled:true,bevelSize:.055,bevelThickness:.05,bevelSegments:1}),
      new THREE.MeshStandardMaterial({color:'#f9d264',metalness:.53,roughness:.27,emissive:'#d89c3d',emissiveIntensity:.36}),0,0,0,1,1,1,root);
    s.glow('#fdefb8',0,1.12,0,.10,root);
    items.push({type:'star',face});
  } else if (key === 'frozen/iceHall') {
    root.position.set(0,6.7,-7.8);
    const group=new THREE.Group();
    root.add(group);
    const cyan=new THREE.MeshPhysicalMaterial({color:'#c6efff',metalness:.13,roughness:.16,transparent:true,opacity:.84,emissive:'#7ac3ed',emissiveIntensity:.28});
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const shard=s.mesh(new THREE.OctahedronGeometry(.54,0),cyan,
        Math.cos(a)*1.10,Math.sin(a)*1.10,0, .24,1.9,.24,group);
      shard.rotation.z=a-Math.PI/2;
    }
    s.glow('#e4fbff',0,0,.22,.20,group);
    items.push({type:'snow',group});
  } else return;

  room.group.add(root);
  s.effects.push(time=>{
    if (key === 'wizard/platform') {
      root.rotation.z=Math.sin(time*.3)*.035;
    }
    for (const item of items) {
      if(item.type==='lanterns') {
        item.lamps.forEach((lantern,i)=>{ lantern.rotation.z=Math.sin(time*.8+i)*.025; });
        item.glow.scale.setScalar(.32+Math.sin(time*2)*.035);
      } else if(item.type==='orbit') {
        item.ring.rotation.y=time*.29;
        item.orbs.forEach((orb,i)=>{
          const a=time*.5+i*Math.PI*2/5;
          orb.position.set(Math.cos(a)*.8,Math.sin(a)*.8,Math.sin(a*1.3)*.23);
        });
      } else if(item.type==='star') {
        item.face.rotation.y=time*.24;
        item.face.position.y=Math.sin(time*1.3)*.10;
      } else if(item.type==='snow') {
        item.group.rotation.z=time*.12;
        item.group.rotation.y=Math.sin(time*.5)*.18;
      }
    }
  });
}
