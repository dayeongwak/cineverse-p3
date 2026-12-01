import * as THREE from 'three';
import { dialogueCue } from './dialogue-performance.js';
import { FROZEN_SCRIPT, FROZEN_CASTLE_PAUSES,
  readFrozenStep, saveFrozenStep } from './frozen-sisters-story-data.js';

const after = (x, min, max) => Math.max(min, Math.min(max, x));
const easing = t => { const x = after(t, 0, 1); return x*x*(3-2*x); };
const actorNamed = (room, id) => room?.cast?.actors?.find(a => a.id === id);

function createStoryCard() {
  if (!document.getElementById('frozen-arc-style')) {
    const style = document.createElement('style');
    style.id = 'frozen-arc-style';
    style.textContent = `
      .frozen-story-shade{position:fixed;inset:0;z-index:84;display:grid;align-items:end;
        justify-items:center;pointer-events:none;padding:14px 12px max(22px,4vh);
        box-sizing:border-box;background:linear-gradient(transparent 35%,#080d1a73 88%);}
      .frozen-story-shade[hidden]{display:none!important}
      .frozen-story-dialog{width:min(690px,calc(100vw - 24px));max-height:calc(100dvh - 26px);
        padding:clamp(12px,2.3vw,22px);border-radius:19px;box-sizing:border-box;
        border:1px solid #b7ddf4b5;background:linear-gradient(120deg,#14243bef,#243856ee);
        color:#f4faff;box-shadow:0 16px 44px #06132991;pointer-events:auto;
        font:500 clamp(13px,1.5vw,16px)/1.5 system-ui,'Malgun Gothic',sans-serif;
        backdrop-filter:blur(12px)}
      .frozen-story-heading{font-size:11px;letter-spacing:.1em;color:#add9ff;font-weight:800}
      .frozen-story-speaker{font-size:clamp(17px,2vw,21px);font-weight:800;color:#fff2d6;margin:5px 0}
      .frozen-story-text{margin:3px 0 13px;min-height:27px;white-space:pre-line}
      .frozen-story-actions{display:flex;flex-wrap:wrap;gap:7px}
      .frozen-story-actions button{flex:1 1 180px;cursor:pointer;border-radius:10px;
        border:1px solid #c4e6f3;color:#18354d;background:#d8f1ff;
        font:700 13px/1.4 system-ui,'Malgun Gothic',sans-serif;padding:9px 11px}
      .frozen-story-actions button:last-child:not(:first-child){background:#293e59;color:#e5f2ff}
      .frozen-story-actions button:focus-visible{outline:3px solid #fff3b6;outline-offset:2px}
      .frozen-story-actions button:disabled{opacity:.55;cursor:wait}
      .frozen-story-hint{font-size:11px;color:#c1dce9;margin-top:7px}
      body.frozen-story-open :is(#movie-clock,#world-tools-dock,#movie-progress-hud,
        .movie-pet-hud,.world-location-prompt,.world-map-compact,#hud,.mission-panel,
        .mission-notice,.story-objective,.cinema-wardrobe-button,#elsa-palace-status){visibility:hidden!important}
      @media(max-height:440px){.frozen-story-dialog{padding:10px 13px}.frozen-story-text{min-height:0;
        margin:2px 0 7px}.frozen-story-actions button{padding:6px}.frozen-story-heading{font-size:10px}}
    `;
    document.head.append(style);
  }
  const layer = document.createElement('div');
  layer.className = 'frozen-story-shade';
  layer.hidden = true;
  layer.setAttribute('role','dialog');
  layer.setAttribute('aria-modal','true');
  layer.setAttribute('aria-label','겨울왕국 인터랙티브 스토리');
  const card = document.createElement('section');
  card.className = 'frozen-story-dialog';
  const heading = document.createElement('div');
  heading.className = 'frozen-story-heading';
  heading.textContent = '❄ 겨울왕국 · 눈의 여왕이 되는 길';
  const who = document.createElement('div');
  who.className = 'frozen-story-speaker';
  const line = document.createElement('p');
  line.className = 'frozen-story-text';
  line.setAttribute('aria-live', 'polite');
  const actions = document.createElement('div');
  actions.className = 'frozen-story-actions';
  const hint = document.createElement('div');
  hint.className = 'frozen-story-hint';
  hint.textContent = '대사와 선택지는 원작의 문장을 그대로 옮기지 않고 새로 작성했어.';
  card.append(heading, who, line, actions, hint);
  layer.append(card);
  document.body.append(layer);
  return { layer, who, line, actions };
}

function gloveProp(room) {
  const root = new THREE.Group();
  root.name = '엘사가 던진 장갑';
  const fabric = new THREE.MeshStandardMaterial({color:'#263b6e',roughness:.58,metalness:.12,
    transparent:true,opacity:1,depthWrite:false});
  // Single softly beveled silhouette, not five disconnected block fingers.
  const outline = new THREE.Shape();
  outline.moveTo(-.125,-.28);
  outline.lineTo(-.13,-.08);
  outline.quadraticCurveTo(-.23,-.02,-.28,.09); // thumb
  outline.quadraticCurveTo(-.30,.18,-.24,.19);
  outline.quadraticCurveTo(-.19,.20,-.155,.13);
  outline.lineTo(-.155,.315);
  outline.quadraticCurveTo(-.147,.405,-.10,.405);
  outline.quadraticCurveTo(-.055,.405,-.049,.335);
  outline.lineTo(-.045,.43);
  outline.quadraticCurveTo(-.039,.49,.01,.49);
  outline.quadraticCurveTo(.053,.49,.057,.43);
  outline.lineTo(.062,.38);
  outline.quadraticCurveTo(.069,.444,.112,.44);
  outline.quadraticCurveTo(.156,.44,.155,.37);
  outline.lineTo(.157,.30);
  outline.quadraticCurveTo(.168,.347,.207,.34);
  outline.quadraticCurveTo(.258,.33,.235,.255);
  outline.lineTo(.173,-.08);
  outline.lineTo(.135,-.28);
  outline.closePath();
  const fabricMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, {
    depth:.058, steps:1, curveSegments:6,
    bevelEnabled:true, bevelSegments:2, bevelSize:.014, bevelThickness:.015,
  }),fabric);
  fabricMesh.castShadow=false;
  root.add(fabricMesh);
  root.scale.setScalar(1.65);
  root.visible = false;
  room.group.add(root);
  return {root,fabric};
}

function frostPulse(room) {
  const group = new THREE.Group();
  group.name = '대관식 날 얼음 마법 파동';
  for(let i=0;i<14;i++) {
    const angle = (i/14)*Math.PI*2;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(.07,.35,5),
      new THREE.MeshStandardMaterial({color:i%2?'#bfedff':'#e7faff',emissive:'#76b6db',emissiveIntensity:.27,
        transparent:true,opacity:.77,depthWrite:false}));
    shard.position.set(-2.5+Math.cos(angle)*1.8,.22,-2+Math.sin(angle)*1.8);
    shard.rotation.z=(i%2?-.25:.23);
    shard.castShadow=false;
    group.add(shard);
  }
  group.visible = false;
  room.group.add(group);
  return group;
}

/** Interactive playable-story controller. No eager loading of distant rooms. */
export function createFrozenSistersArc({ context, travel, notify }) {
  let step = readFrozenStep();
  let scene = '';
  let index = 0;
  let slideSeconds = 0;
  let sceneTime = 0;
  let gloveTime = 0;
  let promptForPause = -1;
  let ballFrost = null;
  let glove = null;
  let choice = 'comfort';
  let dramaticLine = null;
  let gloveThrown = false;
  let firstGuideShown = false;
  const ui = createStoryCard();
  const stagedFocus = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();

  const save = value => { step = saveFrozenStep(value); return step; };
  const current = () => context();
  const isFrozen = () => current().world === 'frozen';
  const isUiOpen = () => !ui.layer.hidden;
  const stage = () => current().area;
  const castle = () => current().room?.elsaCastle;
  function close() {
    dramaticLine = null;
    ui.layer.hidden = true;
    document.body.classList.remove('frozen-story-open');
    scene = '';
    current().player && (current().player.lookAt = null);
  }
  function show(who, text, options = []) {
    const id = ({ '엘사':'elsa', '안나':'anna', '한스':'hans' })[who] ?? null;
    dramaticLine = id ? { id, cue: dialogueCue(id, text, 'reply') } : null;
    ui.who.textContent = who;
    ui.line.textContent = text;
    ui.actions.replaceChildren();
    for (const [label, callback] of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', callback);
      ui.actions.append(button);
    }
    ui.layer.hidden = false;
    document.body.classList.add('frozen-story-open');
    ui.actions.querySelector('button')?.focus?.({preventScroll:true});
  }
  function prepareRoomProps(room) {
    if (!room || room.emergency) return;
    if (room.area.id === 'ballroom' && ballFrost?.parent !== room.group)
      ballFrost = frostPulse(room);
    if (room.area.id === 'mountain' && glove?.root?.parent !== room.group)
      glove = gloveProp(room);
  }
  function message(text) { notify?.(text); }
  function onEnter(area) {
    if (!isFrozen()) return;
    prepareRoomProps(current().room);
    syncActorVisibility();
    if (area === 'market' && step === 'ballroom' && !firstGuideShown) {
      firstGuideShown = true;
      message('대관식 이야기가 아렌델 성에서 시작돼! Tab 지도로 「대관식 연회장」에 가서 안나·엘사·한스와 대화해 봐.');
    }
    if (area === 'iceHall' && step !== 'complete') {
      message('얼음 궁전의 본격적인 건설 장면은 대관식 이야기 후 북쪽 산에서 시작할 수 있어. Tab 지도로 연회장을 방문해 봐.');
    }
    if (area === 'mountain') {
      if (step === 'ballroom') message('엘사는 아직 아렌델 성에 있어. 먼저 Tab 지도로 대관식 연회장에 가서 이야기를 시작해 줘.');
      // The old one-click show is replaced by this story, including for old saves.
      if (step === 'ballroom' || step === 'mountain' || step === 'glove') castle()?.reset();
      if (step === 'mountain') mountainIntro();
      if (step === 'glove') gloveIntro();
      if (step === 'magic') {
        const ice = castle();
        if (ice?.running) {
          scene = 'castle';
          if (ice.paused) { promptForPause = ice.seconds; pauseDialogue(ice.seconds); }
          else message('엘사의 얼음 궁전이 계속 만들어지고 있어. 자유롭게 걸으며 관찰해 봐.');
        } else if (!ice?.completed) {
          show('엘사', '조금 전에 멈춘 마법을 다시 이어 갈까? 계단부터 차근차근 만들어 보자.', [
            ['얼음 궁전 마법 이어가기', beginCastle], ['잠깐 둘러볼게', close],
          ]);
        } else { finished(); }
      }
    }
  }
  function syncActorVisibility() {
    if (!isFrozen()) return;
    const room = current().room;
    const area = room?.area?.id;
    if (!area) return;
    for(const actor of room?.cast?.actors ?? []) {
      if (actor.id === 'elsa' && area === 'ballroom') actor.model.visible = step === 'ballroom';
      if (actor.id === 'elsa' && area === 'mountain') actor.model.visible = step !== 'ballroom';
      if (actor.id === 'elsa-icehall' && area === 'iceHall') actor.model.visible = step === 'complete';
    }
  }

  function startBallroom() {
    if (!isFrozen() || stage() !== 'ballroom') return;
    if (step === 'complete') save('ballroom');
    scene='ballroom'; index=0; slideSeconds=0; sceneTime=0;
    prepareRoomProps(current().room);
    showBallroom();
  }
  function showBallroom() {
    const beat = FROZEN_SCRIPT[index];
    if (!beat) return;
    slideSeconds = 0;
    const next = () => {index++; if(index < FROZEN_SCRIPT.length)showBallroom(); else leavePalace();};
    const back = () => {close();message('대관식 장면은 연회장에서 엘사나 안나에게 다시 말을 걸면 볼 수 있어.');};
    if (beat.action === 'choose') {
      show('플레이어',beat.line, [
        ['안나의 마음을 들어 주기',()=>{choice='anna';next();}],
        ['엘사에게 차분히 말 걸기',()=>{choice='elsa';next();}],
      ]);
    } else {
      show(beat.who,beat.line, [
        [beat.action === 'leave' ? '엘사를 따라 북쪽 산으로' : '이야기 계속',next],
        ['잠시 장면 닫기',back],
      ]);
      if (beat.action === 'leave') ui.actions.querySelector('button').disabled = true;
    }
  }
  function leavePalace() {
    scene='';
    close();
    save('mountain');
    message('엘사가 성을 떠났어. 눈보라가 향하는 북쪽 산으로 따라가자.');
    if (!travel('mountain')) {
      message('자동 이동을 완료하지 못했어. Tab 지도에서 「북쪽 산과 얼음궁전」을 선택해 줘.');
    }
  }
  function mountainIntro() {
    if (!isFrozen() || stage() !== 'mountain') return;
    scene='mountain';
    show('엘사',choice === 'anna'
      ? '안나의 마음을 듣고 싶었는데… 내 힘이 또 누군가를 놀라게 했어. 이곳에서는 나 자신을 숨기지 않아도 될까?'
      : '네가 차분히 말해 줘서 고마워. 그래도 무서웠어. 여기서 내 힘을 다시 마주해 보고 싶어.', [
        ['엘사에게 괜찮다고 말하기', () => {save('glove');gloveIntro();}],
        ['잠깐 주변의 눈을 살펴보기', close],
      ]);
  }
  function gloveIntro() {
    if (!isFrozen() || stage() !== 'mountain') return;
    scene='mountain';
    show('엘사','오랫동안 장갑 안에 마음을 가둬 두었어. 이번에는 두려움 대신 마법을 선택해 볼게.', [
      ['장갑을 하늘로 던지는 장면 보기', throwGlove],
      ['엘사와 조금 더 이야기하기', ()=>show('플레이어','괜찮아. 서두르지 않아도 돼. 우리가 여기서 함께 지켜볼게.', [
        ['장갑을 벗어 보자',throwGlove], ['다음에 계속하기',close],
      ])],
    ]);
  }
  function throwGlove() {
    close();
    scene='glove-flight';
    save('glove');
    gloveTime=0;
    sceneTime=0;
    gloveThrown=true;
    prepareRoomProps(current().room);
    if (glove) { glove.root.visible=true;glove.fabric.opacity=1; }
    message('엘사가 장갑을 벗어 하늘로 날려 보내고 있어!');
  }
  function afterThrow() {
    scene='mountain';
    show('엘사','찬 바람이 얼굴을 스쳐 가네. 이제 이 산에 얼음 계단을 만들어 볼까?', [
      ['함께 얼음 계단 만들기',beginCastle],
      ['눈꽃 마법을 한 번 더 구경하기',throwGlove],
    ]);
  }
  function beginCastle() {
    const ice = castle();
    if (!ice) { message('이 장소에서 궁전 모델을 찾지 못했어. Tab 지도로 북쪽 산에 다시 들어가 줘.');return; }
    close();
    scene='castle';
    save('magic');
    promptForPause=-1;
    if (ice.running) {if(ice.paused)ice.resume();}
    else {ice.start({pauseAt:[...FROZEN_CASTLE_PAUSES]});}
    ice.setVisible(true);
    message('엘사의 손에서 얼음 마법이 뻗어 나와 계단, 성벽, 첨탑이 차례로 만들어져. 처음 몇 초는 엘사와 성이 함께 잘 보이도록 연출돼.');
  }
  function pauseDialogue(seconds) {
    if (Math.abs(seconds - 7.7) < .08) {
      show('엘사','눈꽃 무늬가 산 아래로 퍼지고 얼음 계단이 솟아났어. 이제 더 넓은 벽을 세워 볼래?', [
        ['계단을 따라 성벽까지 확장해 줘',()=>continueMagic('blue')],
        ['보랏빛 얼음으로 반짝이게 해 줘',()=>continueMagic('violet')],
      ]);
    } else if (Math.abs(seconds - 13.4) < .08) {
      show('엘사','거대한 얼음벽과 기둥이 올라왔어. 다음은 하늘을 향한 탑이야.', [
        ['높은 첨탑을 만들어 줘',()=>continueMagic()],
        ['조금 더 섬세한 눈꽃을 부탁해',()=>continueMagic('violet')],
      ]);
    } else {
      show('엘사','얼음 탑이 거의 완성됐어. 마지막 눈꽃을 하늘로 흩날리게 하자.', [
        ['마지막 마법을 함께 완성하기',()=>continueMagic()],
      ]);
    }
  }
  function continueMagic(color) {
    if (color) castle()?.setAccent(color);
    close();
    scene='castle';
    sceneTime=0;
    castle()?.resume();
  }
  function finished() {
    scene='finished';
    save('complete');
    show('엘사','내가 상상했던 얼음 궁전이 눈앞에 있어! 여기까지 함께해 줘서 고마워. 안나에게도 언젠가 내 진심을 전하고 싶어.', [
      ['엘사와 궁전 내부로 들어가기',()=>{close();if(!travel('iceHall'))message('Tab 지도에서 「얼음궁전 눈꽃 홀」로 이동해 줘.');}],
      ['아렌델의 안나에게 소식 전하기',()=>{close();if(!travel('ballroom'))message('Tab 지도에서 대관식 연회장으로 가 줘.');}],
      ['완성된 성을 조금 더 감상하기',close],
    ]);
  }
  function restart() {
    close();
    save('ballroom');
    gloveThrown=false;
    const c = current().worlds?.find(w => w.id === 'frozen')?.rooms?.get('mountain')?.elsaCastle;
    c?.reset();
    if (stage() !== 'ballroom') {
      if (!travel('ballroom'))message('Tab 지도에서 「대관식 연회장」으로 이동해 줘.');
    }
    if (stage() === 'ballroom') startBallroom();
    else message('대관식 연회장에서 안나 또는 엘사에게 말을 걸어 첫 장면을 시작해 줘.');
  }

  function options(actor) {
    if (!isFrozen() || !actor) return [];
    const id = actor.id;
    if (stage() === 'ballroom') {
      if ((id === 'anna' || id === 'elsa' || id === 'hans') && step === 'ballroom')
        return [['🎬 안나·한스·엘사의 대관식 갈등 장면 시작',startBallroom]];
      if (id === 'anna' && step !== 'ballroom') return [
        ['엘사가 어떻게 지내는지 이야기하기',()=>show('안나',step === 'complete'
          ? '정말 얼음 궁전을 만들었구나! 언니와 다시 이야기를 나눌 수 있으면 좋겠어.'
          : '언니를 찾아 주고 있어? 나도 걱정이 돼. 북쪽 산으로 갔다고 들었어.',
          [['대화 마치기',close]])],
        ...(step==='complete'?[['🎞️ 대관식부터 다시 보기',restart]]:[]),
      ];
    }
    if (stage() === 'mountain' && id === 'elsa') {
      if (step === 'mountain') return [['❄ 엘사의 마음을 듣고 장갑 던지기',mountainIntro]];
      if (step === 'glove') return [['🧤 장갑을 하늘로 던져 마법 시작',gloveIntro]];
      if (step === 'magic') return [[castle()?.paused ? '✨ 멈춘 얼음 궁전 마법 이어가기' : '✨ 얼음 궁전 장면 다시 보기', beginCastle]];
      if (step === 'complete') return [['✨ 완성된 궁전 이야기',finished], ['🎞️ 처음부터 다시 보기',restart]];
    }
    if (stage() === 'iceHall' && id === 'elsa-icehall' && step === 'complete')
      return [['❄ 얼음 궁전이 완성된 소감 듣기',()=>show('엘사','이제 내 모습 그대로 살아갈 용기가 생겼어. 안나와도 다시 이야기할게.',[['정말 멋진 궁전이야',close]])], ['🎞️ 대관식 장면 다시 보기',restart]];
    return [];
  }

  function update(dt, time) {
    if (!isFrozen()) return;
    syncActorVisibility();
    if (scene === 'castle' || scene === 'glove-flight') sceneTime += Math.max(0, dt);
    else sceneTime = 0;
    const room = current().room;
    if (stage() === 'ballroom' && scene === 'ballroom') {
      const frame = FROZEN_SCRIPT[index];
      slideSeconds += dt;
      if (index === FROZEN_SCRIPT.length - 1 && slideSeconds > 1.8) {
        const follow = ui.actions.querySelector('button');
        if (follow) follow.disabled = false;
      }
      const positions = {
        elsa:[-2.6, index>=6 ? Math.min(4.6, -1.9 + slideSeconds*2.4) : -1.9],
        anna:[1.45,-1.75], hans:[3.6,-2.1],
      };
      for (const id of ['elsa','anna','hans']) {
        const actor=actorNamed(room,id);
        if (!actor) continue;
        const [x,z]=positions[id];
        actor.model.position.set(x,.025,z);
        actor.model.rotation.y=id==='elsa'?.35:-.33;
        const scriptedAction = id==='elsa' && index>=5?'ice': id==='anna'&&index>=3?'argue':
          id==='hans'&&index>=2?'look':'talk';
        const scriptedMood = id==='elsa'&&index>=5?'nervous':
          id==='anna'&&index>=3?'angry':'calm';
        const speakingCue = isUiOpen() && dramaticLine?.id === id ? dramaticLine.cue : null;
        const casting = scriptedAction === 'ice';
        actor.pose(dt, casting ? scriptedAction : speakingCue?.gesture ?? scriptedAction,
          time+actor.phase, 0, false, casting ? scriptedMood : speakingCue?.mood ?? scriptedMood,
          speakingCue?.intensity ?? 1);
      }
      if(index>=5) {
        prepareRoomProps(room);
        if(ballFrost){ballFrost.visible=true;ballFrost.scale.setScalar(.8+.18*Math.sin(time*3));}
      } else if(ballFrost)ballFrost.visible=false;
    } else if (ballFrost) ballFrost.visible=false;
    if (stage() === 'mountain' && step !== 'ballroom') {
      const elsa=actorNamed(room,'elsa');
      if (elsa){
        if (elsa.gloves?.[1]) elsa.gloves[1].visible = !(gloveThrown || step === 'magic' || step === 'complete');
        elsa.model.position.set(-1.8,.025,4.9);
        elsa.model.rotation.y=Math.PI;
        const casting=scene==='glove-flight'||(castle()?.running&&!castle()?.paused);
        const speakingCue = isUiOpen() && dramaticLine?.id === 'elsa' ? dramaticLine.cue : null;
        elsa.pose(dt,casting?'ice':speakingCue?.gesture ?? (scene==='mountain'?'talk':'look'),
          time+elsa.phase,0,false,casting?'excited':speakingCue?.mood ?? 'sad',
          speakingCue?.intensity ?? 1);
        // The emitting light and ribbons follow Elsa's actual animated hands.
        castle()?.setCasterHands?.(elsa.handSockets);
      }
      if (scene==='glove-flight') {
        gloveTime += Math.min(dt,.085);
        if(glove){
          const t=after(gloveTime/3.3,0,1);
          const p=glove.root;
          p.visible=t<.99;
          p.position.set(-1.9+1.65*t,1.6+7.7*(4*t*(1-t))+1.5*t,4.9-2.8*t);
          p.rotation.set(t*4,t*7,t*3);
          glove.fabric.opacity = after((1-t)*2,0,1);
        }
        if(gloveTime>=3.35){scene='';if(glove)glove.root.visible=false;afterThrow();}
      } else if(glove)glove.root.visible=false;
      const ice=castle();
      if(scene==='castle' && ice) {
        if(ice.paused && promptForPause!==ice.seconds){
          promptForPause=ice.seconds;
          pauseDialogue(ice.seconds);
        } else if(ice.completed && step!=='complete')finished();
      }
    }
  }
  function poseCamera(camera, adjustCamera) {
    // Give the player a short establishing shot so Elsa and the growing palace
    // are readable together, then quickly return full control.
    const castleIntro = scene === 'castle' && sceneTime < 2.8;
    if(!isUiOpen() && scene!=='glove-flight' && !castleIntro)return false;
    const inBallroom=stage()==='ballroom';
    const focus=inBallroom ? stagedFocus.set(0,1.65,-1.4):
      castleIntro ? stagedFocus.set(-.25,2.8,-4.8) :
      stagedFocus.set(0,scene==='castle'?3.3:scene==='glove-flight' ? 2.4 + 4.2*Math.sin(Math.PI*after(gloveTime/3.3,0,1)) : 1.7,
        scene==='castle'?-11:2.0);
    const target=inBallroom?cameraPosition.set(1.3,3.6,8.5):
      castleIntro ? cameraPosition.set(7.7,4.9,8.4) :
      cameraPosition.set(scene==='castle'?9.8:4.9,scene==='castle'?7.2:3.5,scene==='castle'?11:11.0);
    camera.position.lerp(target, castleIntro ? .10 : .12);
    camera.lookAt(focus);
    return true;
  }
  function handleKey(event) {
    if (!isUiOpen()) return false;
    if(event.code==='Escape'){close();return true;}
    if((event.code==='Enter'||event.code==='Space')&&!event.repeat){
      ui.actions.querySelector('button')?.click();return true;
    }
    // A cinematic dialogue is modal: do not let L, Tab, inventory or E trigger
    // unrelated game panels while the story choice is visible.
    return true;
  }
  function leaveWorld() { close(); scene=''; if(glove)glove.root.visible=false; }
  return {options,onEnter,update,poseCamera,handleKey,leaveWorld,restart,
    get step(){return step;},get busy(){return isUiOpen()||scene==='glove-flight';},
  };
}
