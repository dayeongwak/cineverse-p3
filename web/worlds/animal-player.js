import * as THREE from 'three';
import { Player } from '../actors.js';
import { pushOut } from '../physics.js';
import { makeModel } from './people.js';
import { createStage } from './stage.js';

export const ANIMAL_FORMS = [
  { id:'fox', name:'여우', height:1.9, focus:1.42, radius:.35, colors:['#90aa81','#bc754c','#ecd7b9'] },
  { id:'rabbit', name:'토끼', height:1.41, focus:1.08, radius:.26, colors:['#577b9f','#a19aa9','#e2cfda'] },
  { id:'bear', name:'곰', height:2.35, focus:1.76, radius:.43, colors:['#a47757','#8d6954','#c2a07f'] },
];

export function mountPlayerModel(model) {
  const anchor = new THREE.Group();
  anchor.name = 'Player';
  anchor.position.copy(model.position);
  anchor.rotation.copy(model.rotation);
  model.position.set(0,0,0);
  model.rotation.set(0,0,0);
  model.parent.add(anchor);
  anchor.add(model);
  return anchor;
}

export function createAnimalPlayer(player, original) {
  const originalAnimation = player.anim;
  const models = new Map();
  const stage = createStage(player.obj, []);
  let current = null;
  let parcel = null;

  function visual(form) {
    if (models.has(form.id)) return models.get(form.id);
    const model = makeModel(stage,'player-'+form.id,form.id,form.colors,form.height);
    model.root.name = 'Player avatar '+form.id;
    player.obj.add(model.root);
    const cargo = stage.box('#b48964',0,.07,.06,.23,.22,.26,model.handSocket);
    stage.box('#ead4a9',0,.181,.06,.046,.011,.257,cargo.parent);
    let action = 'idle', time = 0, stride = 0;
    const animation = {
      play(clip) { action=clip; },
      has() { return false; },
      update(dt) {
        time+=dt;
        const walking=action==='walk'||action==='sprint';
        stride+=walking?dt*(action==='sprint'?2.65:1.25):0;
        model.pose(dt,walking?'walk':'idle',time,stride,Boolean(parcel));
      },
    };
    const result = {model,animation,cargo: model.handSocket};
    models.set(form.id,result);
    return result;
  }

  function carry(id) {
    parcel=id;
    if(!current)return;
    visual(current).cargo.visible=Boolean(parcel);
  }

  function show(id) {
    const form=ANIMAL_FORMS.find(entry=>entry.id===id)??ANIMAL_FORMS[0];
    if(current)visual(current).model.root.visible=false;
    current=form;
    const {model,animation}=visual(form);
    original.visible=false;
    model.root.visible=true;
    player.anim=animation;
    player.anim.play('idle');
    player.emote=0;
    player.cameraHeight=form.focus;
    player.radius=form.radius;
    pushOut(player.pos,player.radius,player.colliders);
    carry(parcel);
    return form;
  }

  function cycle() {
    const index=ANIMAL_FORMS.indexOf(current);
    return show(ANIMAL_FORMS[(index+1)%ANIMAL_FORMS.length].id);
  }

  function restore() {
    if(current)visual(current).model.root.visible=false;
    current=null;
    original.visible=true;
    player.anim=originalAnimation;
    player.anim.play('idle');
    player.cameraHeight=Player.CAMERA_HEIGHT;
    player.radius=Player.RADIUS;
  }
  return { show, cycle, restore, carry };
}
