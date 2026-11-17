import * as THREE from 'three';
import { poseCastActor } from './people.js';

// 3D-directed shots during story scenes. The existing actors and
// environments remain the live world; there are no prerecorded film frames.
const PALETTES = {
  wizard: '#ceacff', spirit: '#f6bd78', emotion: '#f4d2ff',
  mario: '#ffce71', frozen: '#abecff',
};

function nearestSpeaker(ctx, name, allowFallback=true) {
  const actors = ctx?.room?.cast?.actors || [];
  const speaker = String(name ?? '').trim().toLowerCase();
  const playerPos = ctx?.player?.pos;
  if (!playerPos) return null;
  const named = speaker && speaker !== '내레이션' &&
    actors.find(a => String(a.name || '').toLowerCase().includes(speaker) && a.model?.visible !== false);
  if (named) return named;
  if(!allowFallback)return null;
  return actors.filter(a => a.model?.visible !== false)
    .sort((a,b) => a.model.position.distanceToSquared(playerPos) - b.model.position.distanceToSquared(playerPos))
    .find(a => a.model.position.distanceToSquared(playerPos) < 100) ?? null;
}

export function createStoryCinematicDirector() {
  let fx = null, room = null, world = null, beat = 0, speaker = '',
      elapsed = 0, objects = [];
  const aim = new THREE.Vector3(), look = new THREE.Vector3(), shot = new THREE.Vector3();
  const last = new THREE.Vector3();

  function end() {
    if(fx){fx.traverse(obj=>{
      if(obj.geometry) obj.geometry.dispose();
      if(obj.material) obj.material.dispose();
    });fx.removeFromParent();}
    fx=null;room=null;world=null;objects=[];
  }

  function begin(ctx, filmId) {
    end();
    room=ctx?.room??null;world=filmId;beat=0;speaker='';elapsed=0;
    if(!room?.group)return;
    fx=new THREE.Group();fx.name='StorySceneLive3DCue';fx.renderOrder=2;
    room.group.add(fx);
    const tint=PALETTES[filmId]??'#e6d2af';
    const glowMat=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.32,depthWrite:false});
    const core=new THREE.Mesh(new THREE.TorusGeometry(.42,.012,5,40),glowMat);
    core.rotation.x=Math.PI/2;fx.add(core);objects.push(core);
    const sparkleMat=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.68,depthWrite:false});
    for(let i=0;i<9;i++){
      const r=.018+i%3*.01;
      const item=new THREE.Mesh(new THREE.OctahedronGeometry(r,0),sparkleMat.clone());
      item.userData.index=i;fx.add(item);objects.push(item);
    }
    sparkleMat.dispose();
  }

  function cue(index, name='') {beat=index;speaker=name;elapsed=0;}

  function update(dt, ctx) {
    if(!fx || !ctx?.player || ctx.room!==room)return;
    elapsed+=Math.min(.05,Math.max(0,dt));
    const actor=nearestSpeaker(ctx,speaker);
    const p=actor?.model?.position??ctx.player.pos;
    fx.position.set(p.x, (actor?.height??1.85)*.99+ .15, p.z);
    fx.rotation.y=elapsed*.37;
    const wave=(Math.sin(elapsed*1.7)+1)*.5;
    objects[0].scale.setScalar(.8+.2*wave);
    objects[0].material.opacity=.11+.1*wave;
    for(let i=1;i<objects.length;i++){
      const o=objects[i],index=i-1,angle=index*Math.PI*.75+elapsed*(.35+(index%3)*.1);
      o.position.set(Math.sin(angle)*(.32+index%3*.11),Math.cos(angle*.7)*.17,Math.cos(angle)*(.25+index%3*.1));
      o.rotation.y=elapsed*1.2+index;
      o.material.opacity=.16+.26*(.5+.5*Math.sin(elapsed*2+index));
    }
  }

  function stageActors(dt, time, ctx) {
    if (!fx || !ctx?.player || ctx.room !== room) return;
    const actor = nearestSpeaker(ctx, speaker, false);
    if (!actor || !speaker || speaker === '내레이션') return;
    // The real, already-rigged NPC is turned towards the player and gestures
    // only while its original story line is on screen. Normal routines regain
    // full control on the next frame after closing the dialogue.
    const dx = ctx.player.pos.x - actor.model.position.x;
    const dz = ctx.player.pos.z - actor.model.position.z;
    const yaw = Math.atan2(dx, dz);
    poseCastActor(actor, dt, time, beat % 3 === 2 ? 'greet' : 'talk', yaw);
  }

  function poseCamera(camera, clip, ctx, seconds=0) {
    if(!ctx?.room || !ctx?.player || ctx.room!==room)return false;
    const player=ctx.player.pos;
    const actor=nearestSpeaker(ctx,speaker);
    const person=actor?.model?.position??player;
    const speakerHasRole=Boolean(actor && speaker && speaker!=='내레이션');
    const kind=beat%3;
    const angle=(ctx.player.obj?.rotation.y??0)+ (kind===0?.78:kind===1?-1.04:1.50) + Math.sin(seconds*.22)*.11;
    const range=kind===0 ? 6.8 : kind===1 ? 4.35 : 3.15;
    look.set(player.x,1.55,player.z);
    if(speakerHasRole) {
      aim.set(person.x, (actor.height??1.9)*.76, person.z);
      look.lerp(aim,kind===0?.44:.78);
    }
    shot.set(look.x+Math.sin(angle)*range,look.y+(kind===0?2.45:kind===1?1.25:.6),look.z+Math.cos(angle)*range);
    clip(shot,look);
    if(shot.distanceToSquared(look)<1.55)return false;
    // Real dolly motion is applied to the live Three.js camera. Input is
    // locked by story.busy, and the normal camera takes back control on close.
    const blend=1-Math.exp(-4.3*Math.min(.06,Math.max(.005,elapsed/20)));
    camera.position.lerp(shot,Math.max(.07,blend));
    last.copy(look);
    camera.lookAt(last);
    return true;
  }
  return { begin, cue, update, poseCamera, stageActors, end,
    get active(){return fx!==null;},get beat(){return beat;}
  };
}
