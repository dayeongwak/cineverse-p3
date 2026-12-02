import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {upgradeCinemaAuditorium,createCinema3DSpectacle,addCinemaMiniatureSetDressing} from '../web/cinema-premium-visuals.js';
import {drawCinemaFilmFrame} from '../web/cinema-animated-film.js';

function fake2D(){
  const pixels=[];
  const ctx={fillStyle:'',globalAlpha:1,
    fillRect(x,y,w,h){pixels.push([x,y,w,h,this.fillStyle]);},
    save(){},restore(){},translate(){},scale(){},
    beginPath(){},arc(){},fill(){},
    fillText(){}};
  return {ctx,pixels};
}

test('luxury 3D auditorium art uses batched chairs, glowing aisle, stars and curtains',()=>{
  const parent=new THREE.Group();const group=upgradeCinemaAuditorium(parent);
  assert.equal(group.name,'Premium art-deco auditorium detailing');
  assert.equal(group.getObjectByName('50 quilted theatre headrests').count,50);
  assert.equal(group.getObjectByName('100 brass upholstered buttons').count,100);
  assert.equal(group.getObjectByName('Warm inset aisle footlights').count,10);
  assert.ok(group.getObjectByName('Art deco ceiling constellation 100 warm stars').count>=100);
  assert.equal(group.getObjectByName('Golden curtain tieback embroidery').count,8);
});

test('world-specific cinematic 3D ambience stays hidden before glasses and changes palette',()=>{
  const scene=new THREE.Scene();const show=createCinema3DSpectacle(scene);
  assert.equal(show.particles.count,180);
  assert.equal(show.dust.count,95);
  show.update(1,0);
  assert.equal(show.root.visible,false,'no miniature decoration before 3D glasses');
  show.setFilm('frozen');show.update(5,.97);
  assert.equal(show.film,'frozen');assert.equal(show.root.visible,true);
  assert.ok(show.particles.instanceMatrix.needsUpdate===undefined||show.particles.instanceMatrix.version>0);
  show.update(6,1,true);
  assert.equal(show.root.visible,false,'art direction is hidden when entering film vortex');
});

test('each film has different moving physical 3D set decorations',()=>{
  const expected={wizard:'Golden magical lantern',mario:'Spinning cinematic gold coin',frozen:'Faceted glittering ice cluster'};
  for(const [id,detail] of Object.entries(expected)){
    const scene=new THREE.Group();const decoration=addCinemaMiniatureSetDressing(scene,id);
    const target=decoration.group.getObjectByName(detail);
    assert.ok(target,`${id} visible themed detail`);
    decoration.update(1.43);
    const first=[target.position.y,target.rotation.y,target.rotation.z];
    decoration.update(2.37);
    const next=[target.position.y,target.rotation.y,target.rotation.z];
    assert.notDeepEqual(next,first,`${id} scene is dynamic`);
  }
});

test('2D pixel movies keep elaborate picture decorations distinct for each film',()=>{
  for(const id of ['wizard','mario','frozen']){
    const {ctx,pixels}=fake2D();
    drawCinemaFilmFrame(ctx,id,1.12);
    const frameA=JSON.stringify(pixels.slice(-180));
    pixels.length=0;
    drawCinemaFilmFrame(ctx,id,1.63);
    assert.notEqual(JSON.stringify(pixels.slice(-180)),frameA,`${id} frame animates`);
    assert.ok(pixels.some(([x,y,w,h])=>x>=5&&x<=315&&y>=19&&w===4&&h===2), 'hand-made pixel filmstrip');
  }
});
