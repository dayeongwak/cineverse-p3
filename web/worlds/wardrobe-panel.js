import * as THREE from 'three';
import { defaultLook, MOODS, randomLook, STYLES } from './avatar-style.js';
import { disposeAvatar } from './player-avatar.js';

export const WARDROBE_SPOTS={
  lobby:{area:'cinema',x:-8.24,z:4.7},
  wizard:{area:'entry',x:7.4,z:5.7},
  spirit:{area:'quarters',x:3.62,z:3.78},
  emotion:{area:'headquarters',x:8.42,z:7.62},
  mario:{area:'mushroom',x:-8.68,z:8.95},
  frozen:{area:'foyer',x:-6.36,z:3.02},
};

export function placeWardrobe(s,scope){
  const {x,z}=WARDROBE_SPOTS[scope];
  const title=STYLES[scope].name;
  const color={lobby:'#bd8160',wizard:'#7b557b',spirit:'#ab6546',emotion:'#a36fcc',mario:'#d86357',frozen:'#61a3c0'}[scope];
  const root=new THREE.Group();
  root.name='Wardrobe '+scope;
  root.position.set(x,0,z);
  s.group.add(root);
  const backing=s.box(color,0,1.2,0,1.51,2.39,.22,root);
  backing.rotation.y=.12;
  const mirror=new THREE.Mesh(new THREE.PlaneGeometry(1.18,1.67),
    new THREE.MeshPhysicalMaterial({color:'#b6def0',metalness:.61,roughness:.29,clearcoat:.83,emissive:'#648598',emissiveIntensity:.4}));
  mirror.position.set(0,1.40,.142);
  mirror.rotation.y=.12;
  root.add(mirror);
  for(const side of [-1,1]){
    s.box('#e4c597',side*.715,1.2,.14,.043,2.22,.041,root);
    s.glow('#ffdda0',side*.549,2.23,.184,.065,root);
  }
  s.label(title,0,2.67,.18,1.97,'#fff3d9',root);
  return title;
}

function element(tag,className,text){
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text)node.textContent=text;
  return node;
}
function button(text,onClick){
  const node=element('button','',text);
  node.type='button';
  node.addEventListener('click',onClick);
  return node;
}
const controls={
  face:['얼굴 형태',{soft:'부드러운 얼굴',round:'둥근 얼굴',slim:'갸름한 얼굴'}],
  eyes:['눈 모양',{soft:'기본 눈',wide:'큰 눈',almond:'가느다란 눈'}],
  eyebrows:['눈썹',{soft:'부드러운 눈썹',straight:'일자 눈썹',defined:'선명한 눈썹'}],
  hair:['헤어스타일',{short:'짧은 머리',bob:'단발',braid:'땋은 머리',bun:'올림머리',twin:'양쪽 번 헤어'}],
  accessory:['액세서리',{none:'없음',glasses:'안경',scarf:'스카프',badge:'배지'}],
  skin:['피부·털 색'],hairColor:['머리·털 포인트 색'],eyeColor:['눈 색'],outfitColor:['의상 색'],shoeColor:['신발 색'],
};

export function createWardrobePanel(avatar,progress,onApply){
  const overlay=element('div','wardrobe-backdrop');
  overlay.hidden=true;
  const panel=element('section','wardrobe-panel');
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  const header=element('header');
  const title=element('h2');
  title.id='wardrobe-title';
  panel.setAttribute('aria-labelledby',title.id);
  const closeControl=button('×',close);
  closeControl.setAttribute('aria-label','꾸미기 닫기');
  header.append(title,closeControl);

  const body=element('div','wardrobe-content');
  const display=element('div','wardrobe-preview');
  const frame=element('canvas','avatar-preview');
  frame.setAttribute('aria-label','현재 선택한 캐릭터의 3D 모습');
  const turn=element('label','wardrobe-turn','보기 방향');
  const orbit=element('input');
  orbit.type='range';orbit.min='0';orbit.max='360';orbit.value='0';
  turn.append(orbit);
  display.append(frame,turn);
  const fields=element('div','wardrobe-fields');
  body.append(display,fields);

  const footer=element('footer','wardrobe-actions');
  const presets=element('select');
  presets.setAttribute('aria-label','외형 프리셋 슬롯');
  for(let i=0;i<3;i++){
    const option=element('option','',String(i+1));
    option.value=String(i);
    presets.append(option);
  }
  const saveSlot=button('프리셋 저장',()=>{
    const list=progress.state.presets[key]??=[null,null,null];
    list[Number(presets.value)]={...defaultLook(scope),...draft};
    progress.save();
    syncSlots();
    feedback.textContent='프리셋 '+(+presets.value+1)+' 저장';
  });
  const loadSlot=button('불러오기',()=>{
    const look=progress.state.presets[key]?.[Number(presets.value)];
    if(look){draft={...look};buildFields();updatePreview();}
    feedback.textContent=look?'저장한 외형을 불러왔어.':'이 슬롯은 비어 있어.';
  });
  const reset=button('기본 외형',()=>{draft=null;buildFields();updatePreview();feedback.textContent='기본 외형으로 선택했어.';});
  const random=button('랜덤 외형',()=>{
    draft=randomLook(scope,draft);
    buildFields();
    updatePreview();
    feedback.textContent='마음에 들면 적용을 눌러 줘.';
  });
  random.className='wardrobe-random';
  const apply=button('적용',()=>{
    onApply({scope,key,look:draft,mood,appearance:!onlyMood});
    close();
  });
  apply.className='wardrobe-apply';
  footer.append(presets,saveSlot,loadSlot,reset,random,apply);
  const feedback=element('p','wardrobe-feedback');
  feedback.setAttribute('role','status');
  panel.append(header,body,footer,feedback);
  overlay.append(panel);
  overlay.addEventListener('click',event=>{if(event.target===overlay)close();});
  document.body.append(overlay);

  let scope,key,draft,mood,onlyMood,visual,renderer,scene,camera,focused;

  function addInput(key,label,options,value,change){
    const group=element('label','wardrobe-field',label);
    const input=element(options?'select':'input');
    input.name=key;
    if(options){
      for(const [id,text] of Object.entries(options)){
        const option=element('option','',text);
        option.value=id;
        input.append(option);
      }
    }else input.type='color';
    input.value=value;
    input.addEventListener('change',()=>change(input.value));
    group.append(input);
    fields.append(group);
  }

  function buildFields(){
    fields.replaceChildren();
    if(!onlyMood){
      const current={...defaultLook(scope),...draft};
      const clothes=STYLES[scope].clothes;
      for(const [property,[label,options]] of Object.entries({...controls,outfit:['의상',{classic:clothes[0],casual:clothes[1]}]})){
        addInput(property,label,options,current[property],value=>{
          draft={...draft,[property]:value};
          updatePreview();
        });
      }
    }
    addInput('mood','현재 기분',MOODS,mood,value=>{mood=value;updatePreview();});
  }

  function syncSlots(){
    const slots=progress.state.presets[key];
    [...presets.children].forEach((node,i)=>{
      node.textContent='프리셋 '+(i+1)+(slots?.[i]?' · 저장됨':' · 비어 있음');
    });
  }

  function updatePreview(){
    if(!renderer){
      try{
        renderer=new THREE.WebGLRenderer({canvas:frame,alpha:true,antialias:true});
        renderer.setSize(300,342,false);
        renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio??1,1.5));
        renderer.setClearColor(0,0);
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        scene=new THREE.Scene();
        scene.add(new THREE.HemisphereLight('#fff1df','#7f6fa1',2.4));
        const light=new THREE.DirectionalLight('#fff6e2',2.7);
        light.position.set(4,6,4);
        const rim=new THREE.DirectionalLight('#a6ddf9',1.75);
        rim.position.set(-3,4,-5);
        scene.add(light,rim);
        camera=new THREE.PerspectiveCamera(40,300/342,.1,16);
      }catch{
        display.hidden=true;
        return;
      }
    }
    disposeAvatar(visual);
    visual=avatar.preview(scope,draft);
    scene.add(visual.root);
    const center=visual.focus*.74;
    camera.position.set(.08,center+.21,visual.focus*2.65);
    camera.lookAt(0,center,0);
    render(0);
  }

  function open(world,moodOnly=false){
    if(!avatar)return;
    scope=world;
    key=scope;
    draft=progress.state.looks[key]??null;
    mood=progress.state.mood;
    onlyMood=moodOnly;
    focused=document.activeElement;
    title.textContent=onlyMood?'현재 기분':STYLES[scope].name;
    footer.classList.toggle('mood-only',onlyMood);
    feedback.textContent='';
    orbit.value='0';
    syncSlots();
    buildFields();
    overlay.hidden=false;
    updatePreview();
    closeControl.focus();
  }

  function render(time){
    if(overlay.hidden||!renderer||!visual)return;
    visual.root.rotation.y=+orbit.value*Math.PI/180;
    visual.pose(1/60,'idle',time,0,false,mood);
    renderer.render(scene,camera);
  }

  function close(){
    if(overlay.hidden)return;
    overlay.hidden=true;
    disposeAvatar(visual);
    visual=null;
    focused?.focus?.();
  }
  return {open,close,render,get openNow(){return !overlay.hidden;}};
}
