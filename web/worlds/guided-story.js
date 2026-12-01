import * as THREE from 'three';
import { guidedCurrent, GUIDED_STORIES, frozenMilestoneDone } from './guided-story-data.js';
import { podiumQualified } from './rainbow-race-rules.js';
import { setDialoguePerformance, finishDialoguePerformance } from './dialogue-performance.js';

// The story is an opt-in progression triggered by an exclamation-mark NPC.
// Walking into a room never completes a chapter; existing side quests are free.
// The Frozen cinematic delegates to its existing Elsa/Anna/Hans scene engine.

const WORLD_LABEL = {wizard:'마법학교',spirit:'센과 치히로',emotion:'인사이드 아웃',mario:'슈퍼 마리오',frozen:'겨울왕국'};
function el(tag, className, parent, label) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label != null) node.textContent = label;
  if (parent) parent.append(node);
  return node;
}
const MARKER_THEMES = Object.freeze({
  wizard: { light: '#efdeff', mid: '#bfa4f2', edge: '#8a71bb', glow: 'rgba(196,159,255,.55)' },
  spirit: { light: '#fff0c9', mid: '#ffbc7f', edge: '#b66559', glow: 'rgba(255,176,109,.55)' },
  emotion: { light: '#fff0ff', mid: '#f8afe5', edge: '#ad82db', glow: 'rgba(241,158,255,.55)' },
  mario: { light: '#fff9d4', mid: '#ffe06e', edge: '#dfa35d', glow: 'rgba(255,213,101,.55)' },
  frozen: { light: '#f4ffff', mid: '#b5e7ff', edge: '#72b7e5', glow: 'rgba(156,228,255,.55)' },
});
const markerTextureCache = new Map();
function createMarkerTexture(world='mario') {
  if (markerTextureCache.has(world)) return markerTextureCache.get(world);
  const palette = MARKER_THEMES[world] ?? MARKER_THEMES.mario;
  // High-resolution, softly lit quest marker: still one sprite per active NPC.
  const canvas = document.createElement('canvas');
  canvas.width = 192; canvas.height = 224;
  const c = canvas.getContext('2d');
  const cx = 96, cy = 102;
  const halo = c.createRadialGradient(cx, cy, 5, cx, cy, 86);
  halo.addColorStop(0, palette.light + 'de');
  halo.addColorStop(.4, palette.glow);
  halo.addColorStop(1, palette.edge + '00');
  c.fillStyle = halo;
  c.fillRect(0,0,192,224);
  c.save();
  c.shadowColor = palette.glow;
  c.shadowBlur = 13;
  c.beginPath(); c.arc(cx,cy,51,0,Math.PI*2);
  const face = c.createLinearGradient(50,49,147,163);
  face.addColorStop(0,palette.light); face.addColorStop(.46,palette.mid); face.addColorStop(1,palette.edge);
  c.fillStyle = face; c.fill();
  c.shadowBlur = 0;
  c.lineWidth = 7; c.strokeStyle = '#fff9e8'; c.stroke();
  c.lineWidth = 3; c.strokeStyle = palette.edge; c.stroke();
  c.restore();
  c.fillStyle = '#49304a';
  c.textAlign='center'; c.textBaseline='middle';
  c.font='900 88px system-ui,sans-serif'; c.fillText('!', cx, cy - 1);
  for (const [x,y,r] of [[44,56,3],[150,58,4],[151,147,3],[46,159,2.5]]) {
    c.fillStyle=palette.light;
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  markerTextureCache.set(world, texture);
  return texture;
}

function installUI() {
  const css = el('style', '', document.head);
  css.id='guided-story-styles';
  css.textContent = `
  #guided-story-tracker{position:fixed;z-index:18;left:14px;bottom:86px;width:min(296px,calc(100vw - 28px));
    padding:11px 13px;border-radius:14px;background:#161e2fe8;color:#fdf4de;
    border:1px solid #ffe5b16b;box-shadow:0 9px 28px #0006;pointer-events:none;
    font:500 12px/1.5 system-ui,'Malgun Gothic',sans-serif;box-sizing:border-box}
  #guided-story-tracker[hidden]{display:none!important}
  .guided-story-kicker{font:800 10px/1.5 system-ui,sans-serif;letter-spacing:.12em;opacity:.8}
  .guided-story-tracker-title{font-weight:850;font-size:13px;margin:3px 0;color:#ffe0a4}
  .guided-story-next{font-size:11px;opacity:.9;margin-top:6px}
  #guided-story-overlay{position:fixed;inset:0;z-index:90;display:grid;place-items:center;
    padding:12px;background:#060b19b6;box-sizing:border-box;font-family:system-ui,'Malgun Gothic',sans-serif}
  #guided-story-overlay[hidden]{display:none!important}
  #guided-story-card{position:relative;overflow:hidden;width:min(590px,100%);
    border:1px solid #ecdcbb91;border-radius:22px;padding:clamp(16px,3vw,27px);
    box-sizing:border-box;background:linear-gradient(160deg,#303851f6,#141c2dfa 65%,#1b293e);
    color:#fff4e4;box-shadow:0 24px 75px #000b;max-height:calc(100dvh - 24px)}
  #guided-story-card:after{content:'';position:absolute;inset:0;pointer-events:none;
    border-radius:inherit;background:radial-gradient(circle at 90% 0%,color-mix(in srgb,var(--guided-accent,#ffe3a4) 17%,transparent),transparent 58%);
    opacity:.68}
  #guided-story-card:before{content:'';position:absolute;left:0;right:0;top:0;height:4px;
    background:linear-gradient(90deg,transparent,var(--guided-accent,#eec5a4),transparent)}
  .guided-story-eyebrow{font-size:11px;letter-spacing:.1em;font-weight:800;opacity:.84}
  .guided-story-title{font-size:clamp(19px,2.8vw,25px);line-height:1.3;margin:9px 0 14px;color:var(--guided-accent,#ffe2a5)}
  .guided-story-speaker{color:#ffd6a3;font-weight:800;font-size:12px;margin-bottom:6px}
  .guided-story-line{font-size:clamp(13px,1.5vw,16px);line-height:1.7;min-height:45px;margin:0 0 15px;white-space:pre-line}
  .guided-story-steps{font-size:11px;opacity:.65;margin:0 0 9px}
  .guided-story-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .guided-story-buttons button{cursor:pointer;min-width:0;padding:10px 12px;border-radius:11px;border:1px solid #e7d9bdad;
    color:#243145;background:#ffe0a2;font:750 13px/1.4 system-ui,'Malgun Gothic',sans-serif}
  .guided-story-buttons button:hover{filter:brightness(1.08);transform:translateY(-1px)}
  .guided-story-buttons button:active{transform:translateY(0)}
  .guided-story-buttons button{transition:transform .16s ease,filter .16s ease,background .16s ease}
  .guided-story-buttons button.guided-secondary{background:#394256;color:#fff2df;border-color:#ffffff42}
  .guided-story-buttons button:focus-visible{outline:3px solid white;outline-offset:2px}
  .guided-story-timing{height:17px;border-radius:20px;margin:18px 0 19px;
    background:linear-gradient(90deg,#a2abc1 0%,#91a9bd 30%,#c2f6d0 40%,#c2f6d0 66%,#91a9bd 74%,#a2abc1 100%);
    position:relative;border:1px solid #ffffff66;overflow:hidden}
  .guided-story-timing i{display:block;position:absolute;top:-2px;bottom:-2px;width:7px;
    left:0;background:#26334b;border:2px solid #ffffff;border-radius:8px;
    box-shadow:0 0 12px #fff}
  body.guided-story-active :is(.world-location-prompt,.world-map-compact,.mission-panel,
    .story-objective,#hud,#movie-clock,#movie-progress-hud,.movie-pet-hud,.cinema-wardrobe-button,
    #world-tools-dock,.world-places,.held-item-panel){visibility:hidden!important}
  @media(prefers-reduced-motion:reduce){.guided-story-buttons button{transition:none}}
  @media(max-height:410px){#guided-story-card{padding:9px 16px}.guided-story-title{font-size:17px;margin:3px 0 5px}
    .guided-story-line{min-height:0;margin-bottom:8px;line-height:1.5}.guided-story-buttons button{padding:6px 8px}
    .guided-story-timing{margin:8px 0}.guided-story-steps{margin-bottom:5px}}
  @media(max-width:420px) and (min-height:390px){.guided-story-buttons{grid-template-columns:1fr}
    .guided-story-buttons button{padding:8px 10px}.guided-story-line{min-height:0}}
  `;
  const tracker = el('aside','story-objective', document.body);
  tracker.id='guided-story-tracker'; tracker.hidden=true;
  tracker.setAttribute('aria-label','현재 영화 스토리 목표');
  const overlay = el('div','',document.body);
  overlay.id='guided-story-overlay'; overlay.hidden=true;
  overlay.setAttribute('role','dialog'); overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-labelledby','guided-story-title');
  const card=el('section','',overlay);card.id='guided-story-card';
  const eyebrow=el('div','guided-story-eyebrow',card);
  const title=el('h2','guided-story-title',card);title.id='guided-story-title';
  const speaker=el('div','guided-story-speaker',card);
  const text=el('p','guided-story-line',card);text.setAttribute('aria-live','polite');
  const timing=el('div','guided-story-timing',card);timing.hidden=true;
  timing.append(el('i','',null));
  const step=el('div','guided-story-steps',card);
  const buttons=el('div','guided-story-buttons',card);
  return {tracker,overlay,card,eyebrow,title,speaker,text,timing,step,buttons};
}

export function createGuidedStory({ progress, context, notify, getFrozenArc = () => null, startKart = () => false, startWand = () => false, startKongDuel = () => false, startQuidditch = () => false }) {
  const ui=installUI();
  const state=progress.state;
  state.guidedStory ??= {};
  const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:createMarkerTexture(),transparent:true,
    depthTest:false,depthWrite:false,toneMapped:false}));
  marker.name='스토리 NPC 느낌표';marker.renderOrder=1010;
  marker.scale.set(.76,1.02,1);
  let linkedActor=null;
  let linkedRoom=null;
  let currentKey='';
  let scene=null;
  let openedFrom=null;
  let clock=0;
  let phase=.5;
  let timingAttempts=0;
  let storySpeaker=null;

  function active() { const c=context();return {ctx:c,status:guidedCurrent(state,c?.world)}; }
  function actorFor(room, chapter) {
    if (!room || !chapter) return null;
    const residents=room.cast?.actors ?? [];
    const primary=residents.find(a=>a.id===chapter.actor && a.model?.visible!==false);
    const standin=residents.find(a=>a.id===`story-standin-${chapter.actor}`);
    if(standin)standin.model.visible=!primary;
    return primary ?? standin ?? null;
  }
  function nearActor(room,pos,floor=0,radius=3.0) {
    const {ctx,status}=active();
    if (!status?.chapter || !room || ctx?.area!==status.chapter.area) return null;
    const actor=actorFor(room,status.chapter);
    if (!actor || (actor.floor??0)!==floor) return null;
    return Math.hypot(pos.x-actor.model.position.x,pos.z-actor.model.position.z)<=radius ? actor : null;
  }
  function detachMarker() {
    if(linkedActor?.model?.userData)delete linkedActor.model.userData.storyTarget;
    if(marker.parent)marker.removeFromParent();linkedActor=null;linkedRoom=null;
  }
  function updateMarker(ctx,chapter,dt) {
    // Hide inactive backup residents so only the intended quest NPC appears.
    for(const npc of ctx.room?.cast?.actors??[])
      if(npc.id.startsWith('story-standin-')) npc.model.visible=false;
    const actor=chapter && ctx.area===chapter.area && actorFor(ctx.room,chapter);
    if (!actor) {if(linkedActor)detachMarker();return;}
    if(actor!==linkedActor||ctx.room!==linkedRoom){detachMarker();actor.model.add(marker);linkedActor=actor;linkedRoom=ctx.room;
      actor.model.userData.storyTarget=true;
      marker.position.set(0,(actor.height??1.8)+.56,0);}
    phase+=dt;
    marker.position.y=(actor.height??1.8)+.59 + Math.sin(phase*2.2)*.11;
    marker.material.opacity=.91 + .08 * (1 + Math.sin(phase*3.0)) * .5;
    const pulse=1 + Math.sin(phase*2.0)*.035;
    marker.scale.set(.76*pulse,1.02*pulse,1);
  }
  function addButton(label,callback,secondary=false) {
    const b=el('button',secondary?'guided-secondary':'',ui.buttons,label);
    b.type='button';b.addEventListener('click',callback);return b;
  }
  function releaseStorySpeaker() {
    if (storySpeaker) finishDialoguePerformance(storySpeaker);
    storySpeaker=null;
  }
  function paint(sceneTitle,who,content,progressLabel='',isTiming=false){
    if (scene?.kind === 'dialogue') {
      const cast=active().ctx?.room?.cast?.actors ?? [];
      const next=cast.find(a=>a.model?.visible!==false && (a.name===who || a.id===who));
      if(storySpeaker && storySpeaker!==next) releaseStorySpeaker();
      if(next) {
        storySpeaker=next;
        setDialoguePerformance(next,content,'reply');
      }
    }
    const {ctx,status}=active();
    ui.overlay.classList.toggle('cineverse-story-dialogue', scene?.kind === 'dialogue');
    ui.card.style.setProperty('--guided-accent',status?.story.hue??'#ffe4b3');
    ui.eyebrow.textContent=`🎬 ${WORLD_LABEL[ctx?.world]??'영화'} · NPC 스토리`;
    ui.title.textContent=sceneTitle;
    ui.speaker.textContent=who;
    ui.text.textContent=content;
    ui.step.textContent=progressLabel;
    ui.timing.hidden=!isTiming;
    ui.buttons.replaceChildren();
  }
  function openOverlay() {
    if(ui.overlay.hidden){openedFrom=document.activeElement;ui.overlay.hidden=false;document.body.classList.add('guided-story-active');}
  }
  function close() {
    releaseStorySpeaker();
    ui.overlay.hidden=true;
    ui.overlay.classList.remove('cineverse-story-dialogue');
    document.body.classList.remove('guided-story-active');
    scene=null;timingAttempts=0;
    openedFrom?.focus?.({preventScroll:true});openedFrom=null;
  }
  function finish() {
    if (!scene?.chapter || scene.kind==='journal') {close();return;}
    const {ctx,status}=active();
    // The actor must still belong to the same world and chapter.
    if(ctx?.world!==scene.world || status?.chapter?.id!==scene.chapter.id){close();return;}
    state.guidedStory[ctx.world]=status.index+1;
    progress.save();
    const next=guidedCurrent(state,ctx.world);
    const destination=next?.chapter?.area;
    notify?.(destination
      ? `❗ ${scene.chapter.title} 완료! 다음 목적지: ${ctx.layout?.byId?.[destination]?.name??destination} · Tab 지도`
      : `🎉 ${status.story.name} 완료! 자유 탐험이 열려 있어.`);
    close();currentKey='';
  }
  function renderDialogue() {
    if (!scene) return;
    const {chapter,world}=scene;
    const lines=chapter.lines??[];
    if(scene.line<lines.length){
      const [who,speech]=lines[scene.line];
      paint(chapter.title,who,speech,`${scene.line+1} / ${lines.length} · Enter 다음`);
      addButton(scene.line===lines.length-1 ? (chapter.game?'미니게임 시작':'이야기 이어가기'):'다음 대사',()=>{
        scene.line++;
        if(scene.line===lines.length && chapter.choice && !scene.choice) renderChoice();
        else if(scene.line===lines.length && chapter.game) {scene.kind='game';scene.round=0;scene.hits=0;renderGame();}
        else if(scene.line===lines.length)renderFinish();
        else renderDialogue();
      });
      addButton('잠시 둘러보기',close,true);
      return;
    }
    renderFinish();
  }
  function renderChoice() {
    if(!scene)return;
    releaseStorySpeaker();
    const chapter=scene.chapter;
    paint(chapter.title,'나의 선택','이 장면에서 어떤 행동을 할까? 선택은 이야기 기록에 남아.','스토리에 참여하는 선택');
    for(const [label,id,reply] of chapter.choice){
      addButton(label,()=>{
        scene.choice=id;
        state.storyChoices[scene.world]=id;
        progress.save();
        paint(chapter.title,'나의 선택',reply,chapter.game?'다음 · 미니게임':'다음 · 새로운 장소');
        addButton('이야기 계속',()=>{
          if(chapter.game){scene.kind='game';scene.round=0;scene.hits=0;renderGame();}
          else renderFinish();
        });
      });
    }
    addButton('나중에 결정하기',close,true);
  }

  function renderFinish() {
    if(!scene)return;
    releaseStorySpeaker();
    paint(scene.chapter.title,'이야기 기록',
      '다음 장소로 길을 따라 이동해 봐. 필요한 경우 Tab 지도로 목적지를 확인할 수 있어.',
      `다음 · ${scene.chapter.next??'자유 탐험'}`);
    addButton('다음 스토리로 진행',finish);
    addButton('잠시 멈추기',close,true);
  }
  // 3D wand lesson: the guide remains responsible for story progression, but
  // the real classroom spell effect renders with the full game world visible.
  function playWand(caster, spell, onDone) {
    if (!scene || scene.world !== 'wizard' || scene.chapter.id !== 'wand' ||
        active().ctx?.area !== 'charms') return false;
    const suspendedScene = scene;
    const success = startWand({ caster, spell, onComplete: () => {
      if (scene !== suspendedScene || active().ctx?.area !== 'charms') return;
      scene.kind = 'game';
      onDone();
      openOverlay();
      renderGame();
    } });
    if (!success) {
      ui.speaker.textContent = '지금은 지팡이 시연을 시작할 수 없어. 잠시 후 다시 시도해 줘.';
      return false;
    }
    suspendedScene.kind = 'wand-casting';
    ui.overlay.hidden = true;
    document.body.classList.remove('guided-story-active');
    return true;
  }

  function renderGame() {
    releaseStorySpeaker();
    if(!scene?.chapter?.game)return;
    const game=scene.chapter.game;
    if(game.type==='choice') {
      const item=game.questions[scene.round];
      if(!item){renderFinish();return;}
      paint(game.title,'🎮 작은 미니게임',item[0],`문제 ${scene.round+1} / ${game.questions.length} · 정답을 선택해 봐`);
      for(let i=0;i<item[1].length;i++) addButton(item[1][i],()=>{
        if(i!==item[2]){ui.speaker.textContent='다시 생각해 봐!';return;}
        scene.round++;renderGame();
      },i>0);
      addButton('나중에 다시 도전',close,true);
    } else if (game.type === 'wand') {
      if (!scene.demoSeen) {
        paint(game.title, '🪄 플리트윅 교수',
          '먼저 교수의 지팡이에서 마법이 뻗어 나와 깃털이 떠오르는 모습을 보자. 장면을 볼 때는 대화창이 닫히고 3D 교실이 화면에 나타나.',
          '1단계 · 교수 시연 → 해리 시연(선택) → 내 주문 3개');
        addButton('🪄 교수의 지팡이 시연 보기', () => playWand('teacher', 'leviosa', () => { scene.demoSeen = true; }));
        addButton('나중에 마법 배우기', close, true);
      } else if (!scene.harrySeen && !scene.skipHarry) {
        paint(game.title, '해리 포터',
          '교수 시연이 끝났어! 해리도 지팡이를 휘둘러 빛을 만들어 볼까? 해리 시연은 선택이고, 바로 내 차례로 넘어가도 돼.',
          '2단계 · 해리 시연은 선택');
        addButton('✨ 해리가 지팡이로 마법 쓰는 장면 보기', () => playWand('harry', 'lumos', () => { scene.harrySeen = true; }));
        addButton('내가 먼저 주문 연습하기', () => { scene.skipHarry = true; renderGame(); }, true);
      } else {
        const question = game.questions[scene.round];
        if (!question) { renderFinish(); return; }
        paint(game.title, '내 지팡이 · 주문 선택', question[0],
          `3단계 · ${scene.round + 1} / ${game.questions.length} · 맞는 주문을 고르면 직접 마법을 시전해`);
        question[1].forEach((label, index) => addButton(label, () => {
          if (index !== question[2]) {
            ui.speaker.textContent = '이 주문은 아니야. 대상에 맞는 주문을 다시 골라 봐!';
            return;
          }
          playWand('player', question[3], () => { scene.round++; });
        }, index > 0));
        addButton('나중에 마법 연습하기', close, true);
      }
    } else if(game.type==='quidditch') {
      paint(game.title, '🧹 해리와 퀴디치 경기',
        '빗자루를 타고 3D 경기장 골대 근처까지 날아간 다음 F로 퀘이플을 던져 3골을 넣어 봐. 단순 타이밍 바가 아닌 실제 비행 경기야.',
        'WASD 비행 · Space 상승 · Q 하강 · F 슛 · Esc 포기');
      addButton('🧹 실제 3D 퀴디치 시작', () => {
        if (!startQuidditch()) {
          ui.speaker.textContent = '다른 활동을 종료하고 다시 시작해 줘.';
          return;
        }
        scene.kind='quidditch';
        ui.overlay.hidden=true;
        document.body.classList.remove('guided-story-active');
      });
      addButton('나중에 퀴디치 도전', close, true);
    } else if(game.type==='kongDuel') {
      if (state.marioKongAlly === true) {renderFinish();return;}
      paint(game.title,'🦍 동키콩 · 라이벌 전투',
        '크랭키콩이 인정하려면 동키콩에게 직접 승리해야 해! 동키콩의 큰 주먹, 바닥 충격파, 나무통을 피하고 빈틈을 공격해. ?블록을 열면 슈퍼 버섯, 파이어 플라워, 슈퍼 벨이 나오고, 아이템을 먹어 변신하거나 체력을 회복할 수 있어.',
        'WASD 이동 · Shift 달리기 · Space 회피 · F 공격 · E ?블록 열기 · Q 아이템 사용');
      addButton('🥊 동키콩과 실제 3D 보스전 시작',()=>{
        if (!startKongDuel()) {
          ui.speaker.textContent='지금은 결투를 시작할 수 없어. 진행 중인 활동을 종료하고 다시 시도해 줘.';
          return;
        }
        scene.kind='kong-duel';
        ui.overlay.hidden=true;
        document.body.classList.remove('guided-story-active');
      });
      addButton('조금 더 준비하기',close,true);
    } else if(game.type==='race') {
      paint(game.title,'🏎 카트 정비 키노피오',
        '마리오·피치·키노피오·동키콩과 함께 달리자! 쿠파 장군의 추격도 조심해. W 가속, A/D 조향, Space 브레이크. 도로 밖 추락은 실패, 끝까지 완주하면 다음 이야기가 열려.',
        '1바퀴 레이스 · 나 포함 6명 참가 · 추락 시 처음부터 재도전');
      addButton('🏁 레이스 시작',()=>{
        if(!startKart()) {ui.speaker.textContent='지금은 카트를 탈 수 없어. 다른 활동을 종료하고 다시 시도해 봐.';return;}
        scene.kind='race';
        ui.overlay.hidden=true;
        document.body.classList.remove('guided-story-active');
      });
      addButton('잠시 둘러보기',close,true);
    } else if(game.type==='timing') {
      if(scene.hits>=game.rounds){renderFinish();return;}
      paint(game.title,'🎮 타이밍 미니게임',
        '움직이는 표식이 초록 구간에 들어왔을 때 눌러 줘!',
        `성공 ${scene.hits} / ${game.rounds} · Space 또는 버튼`,true);
      const low=Math.max(0,(game.target-game.tolerance)*100);
      const high=Math.min(100,(game.target+game.tolerance)*100);
      ui.timing.style.background=`linear-gradient(90deg,#92a3b6 0%,#92a3b6 ${low}%,#bff5d2 ${low}%,#bff5d2 ${high}%,#92a3b6 ${high}%,#92a3b6 100%)`;
      addButton('✨ 지금!',()=>tryTiming());
      addButton('나중에 다시 도전',close,true);
    }
  }
  function onKongResult(result) {
    if(scene?.kind!=='kong-duel' || scene.world!=='mario' ||
        scene.chapter?.game?.type!=='kongDuel') return false;
    if(active().ctx?.area!=='jungle'){close();return false;}
    if(result?.type==='cancel'){close();return true;}
    scene.kind='kong-result';
    openOverlay();
    if(result?.type==='win') {
      // The ally flag is committed only on a real combat victory, never on
      // dialogue clicks, item collection, or incomplete attempts.
      state.marioKongAlly=true;
      progress.save();
      paint(scene.chapter.title,'🏆 동키콩과 화해했어!',
        `네가 직접 동키콩을 이겼어! 경기 기록 ${result.elapsed.toFixed(1)}초. 이제 라이벌이 아니라 동료야. 동키콩과 정글 왕국이 쿠파에 맞서 함께 싸우기로 했어!`,
        '정글 왕국 동맹 체결 · 레인보우 로드 스토리 해금');
      addButton('🤝 동키콩과 손잡고 다음 이야기로',finish);
    } else {
      paint(scene.chapter.title,'🔁 다시 승부하자!',
        '이번 경기는 끝났지만 동키콩은 아직 동료가 아니야. ?블록에서 슈퍼 벨을 얻어 Q로 변신해 보자. Space로 피한 직후 F로 반격하면 유리해.',
        '승리 전에는 동맹 해금 불가');
      addButton('동키콩과 다시 싸우기',()=>{scene.kind='game';renderGame();});
      addButton('나중에 다시 도전하기',close,true);
    }
    ui.buttons.firstElementChild?.focus({preventScroll:true});
    return true;
  }
  function onQuidditchResult(result) {
    if (scene?.kind !== 'quidditch' || scene.world !== 'wizard' ||
        scene.chapter?.game?.type !== 'quidditch') return false;
    if (active().ctx?.area !== 'pitch') { close(); return false; }
    if (result?.type === 'cancel') { close(); return true; }
    scene.kind='quidditch-result';
    openOverlay();
    if (result?.type === 'finish') {
      paint(scene.chapter.title, '🧹 퀴디치 경기 완료!',
        '직접 빗자루를 타고 세 개의 골대에 득점했어. 이제 지팡이 주문 수업으로 이동하자.',
        '3D 퀴디치 · 실제 비행 성공');
      addButton('다음 영화 장면으로', finish);
    } else {
      paint(scene.chapter.title, '퀴디치 재도전',
        '다음에는 해리와 함께 골대까지 날아가서 F로 퀘이플을 던져 보자.',
        '퀴디치 경기 · 아직 미완료');
      addButton('다시 경기하기', () => { scene.kind='game'; renderGame(); });
      addButton('나중에 도전하기', close, true);
    }
    ui.buttons.firstElementChild?.focus({preventScroll:true});
    return true;
  }
  function onKartResult(result) {
    if(scene?.kind !== 'race' || scene.world !== 'mario' || scene.chapter?.game?.type !== 'race') return false;
    scene.kind='race-result';
    openOverlay();
    if(podiumQualified(result, scene.chapter.game.podium??6)){
      paint(scene.chapter.title,'🏆 완주 성공!',
        `${result.rank}위로 결승선을 통과했어! 기록 ${result.time.toFixed(1)}초. 쿠파의 위협을 막으러 다음 장소로 가 보자.`,
        '레이스 완료 · 다음 스토리 해제');
      addButton('다음 이야기로',finish);
      addButton('레이스 다시 보기',()=>{scene.kind='game';renderGame();},true);
    } else {
      const reason=result?.type==='ambush' ? '쿠파 군단 공격에 카트가 파손됐어. A/D로 공격 차선을 피하고 Shift로 순간 회피해!' :
        result?.type==='fall' ? '도로 밖으로 추락했어!' :
        result?.type==='finish' ? `${result.rank}위로 완주했어. 끝까지 완주해야 통과해.` :
          '레이스를 중단했어.';
      paint(scene.chapter.title,'🔁 다시 도전',
        `${reason} 스토리 진행은 그대로 유지돼. 다시 출발해서 안전하게 완주해 봐.`,
        '쿠파 군단의 습격을 피하는 레인보우 로드 · 재도전 가능');
      addButton('다시 출발하기',()=>{scene.kind='game';renderGame();});
      addButton('나중에 도전하기',close,true);
    }
    ui.buttons.firstElementChild?.focus({preventScroll:true});
    return true;
  }

  function tryTiming() {
    if(scene?.kind!=='game'||scene.chapter.game?.type!=='timing')return;
    const game=scene.chapter.game;
    if(clock-(scene.lastHit??-5)<.55)return;
    if(Math.abs(phaseValue()-game.target)<=game.tolerance){
      scene.lastHit=clock;
      scene.hits++;timingAttempts=0;
      if(scene.hits>=game.rounds){renderFinish();return;}
      renderGame();
    }else{
      timingAttempts++;
      ui.speaker.textContent=`조금만 더! (${timingAttempts}번째 연습)`;
      // Wide forgiveness after repeated misses, no unwinnable reflex gate.
      if(timingAttempts>=5){scene.hits++;timingAttempts=0;renderGame();}
    }
  }
  function phaseValue(){return (Math.sin(clock*2.35)+1)/2;}
  function beginChapter(chapter,world) {
    scene={world,chapter,line:0,round:0,hits:0,kind:'dialogue'};
    openOverlay();renderDialogue();
    ui.buttons.firstElementChild?.focus({preventScroll:true});
  }
  function beginFrozen(chapter,actor) {
    const arc=getFrozenArc();
    if(!arc)return;
    const options=arc.options(actor.id.startsWith('story-standin-')
      ? {...actor,id:chapter.actor} : actor);
    const preferred=options.find(([name])=>chapter.frozen==='ballroom' ? name.includes('대관식') :
      chapter.frozen==='mountain'?name.includes('마음'):
        chapter.frozen==='glove'?name.includes('장갑'):name.includes('궁전'));
    const action=preferred??options[0];
    if(action)action[1]();
    else notify?.('엘사의 장면을 준비하고 있어. 이야기 단계가 바뀌면 다시 대화해 봐.');
  }
  function dialogueOptions(actor) {
    const {ctx,status}=active();
    const chapter=status?.chapter;
    if(!chapter||ctx?.area!==chapter.area||
      ![chapter.actor,`story-standin-${chapter.actor}`].includes(actor?.id))return [];
    return [[`❗ 스토리 진행 · ${chapter.title}`,()=>{
      if(chapter.frozen)beginFrozen(chapter,actor);
      else beginChapter(chapter,ctx.world);
    }]];
  }
  function showJournalCancel() {
    close();showJournal();
  }

  function showJournal() {
    const {ctx,status}=active();
    if(!status||scene)return false;
    const history=status.story.chapters.slice(Math.max(0,status.index-3),status.index)
      .map(c=>`✓ ${c.title}`).join('\n');
    scene={kind:'journal',world:ctx.world};
    openOverlay();
    const chapter=status.chapter;
    paint(`${status.story.name} · 스토리 일지`,'현재 진행',
      `${history ? history+'\n\n':''}${status.complete ? '모든 핵심 장면을 완주했어!' :
        `❗ ${chapter.title}\n${chapter.hint}\n장소 · ${ctx.layout?.byId?.[chapter.area]?.name??chapter.area}`}`,
      `${status.index} / ${status.story.chapters.length}장 완료 · 다음 NPC와 대화하면 진행`);
    addButton('계속 탐험하기',close);
    if(ctx.world==='frozen' && status.index>0) addButton('겨울왕국 이야기 처음부터 다시 보기',()=>{
      paint('겨울왕국 이야기를 처음부터?', '진행 확인',
        '안나·한스·엘사의 연회장 갈등부터 다시 시작해. 다른 세계의 미션과 아이템은 유지돼.');
      addButton('대관식부터 다시 시작',()=>{
        state.guidedStory.frozen=0;
        progress.save();close();currentKey='';
        getFrozenArc()?.restart();
      });
      addButton('취소',showJournalCancel,true);
    },true);
    if(ctx.world!=='frozen' && status.index>0) addButton('이 세계 이야기 다시 시작',()=>{
      paint('스토리를 처음부터?', '기록 확인',
        '이 세계의 메인 스토리 진행만 0장으로 되돌려. 기존 NPC 친밀도, 미션, 아이템과 다른 영화의 기록은 유지돼.');
      addButton('처음부터 다시 진행',()=>{
        state.guidedStory[ctx.world]=0;
        if(ctx.world==='mario')state.marioKongAlly=false;
        progress.save();close();currentKey='';
      });
      addButton('취소',showJournalCancel,true);
    },true);
    ui.buttons.firstElementChild?.focus({preventScroll:true});
    return true;
  }
  function update(dt=0) {
    const {ctx,status}=active();
    if (scene?.kind === 'wand-casting' &&
        (ctx?.world !== scene.world || ctx?.area !== scene.chapter.area)) close();
    if (ctx?.world && marker.material.map !== createMarkerTexture(ctx.world)) {
      marker.material.map = createMarkerTexture(ctx.world);
      marker.material.needsUpdate = true;
    }
    if(!ctx?.room||!status){ui.tracker.hidden=true;detachMarker();delete document.body.dataset.storyTargetArea;return;}
    if(ctx.world==='frozen') {
      // Complete Elsa's actual 3D cinematic stages, never a simulated shortcut.
      let changed=false;
      while(true){
        const current=guidedCurrent(state,'frozen')?.chapter;
        const step=getFrozenArc()?.step;
        if(!current?.frozen||!frozenMilestoneDone(current.frozen,step))break;
        state.guidedStory.frozen=guidedCurrent(state,'frozen').index+1;
        changed=true;
      }
      if(changed){progress.save();currentKey='';}
    }
    const stateNow=guidedCurrent(state,ctx.world);
    const chapter=stateNow.chapter;
    document.body.dataset.storyTargetArea=chapter?.area??'';
    const key=ctx.world+'|'+stateNow.index+'|'+ctx.area;
    if(currentKey!==key){
      currentKey=key;
      const at=chapter && ctx.area===chapter.area;
      ui.tracker.innerHTML=`<div class="guided-story-kicker">❗ ${WORLD_LABEL[ctx.world]} · ${stateNow.index}/${stateNow.story.chapters.length}</div>
        <div class="guided-story-tracker-title"></div><div class="guided-story-next"></div>`;
      ui.tracker.querySelector('.guided-story-tracker-title').textContent=chapter?.title??'스토리 완료!';
      ui.tracker.querySelector('.guided-story-next').textContent=chapter
        ? (at ? `NPC에게 E로 대화 · ${chapter.hint}` :
          `다음 장소 · ${ctx.layout?.byId?.[chapter.area]?.name??chapter.area}\nTab 지도에서 경로 확인`)
        : '모든 핵심 장면 완료 · 자유 탐험 가능';
    }
    ui.tracker.hidden=scene?.kind==='race' || scene?.kind==='kong-duel';
    updateMarker(ctx,chapter,dt);
    if(scene?.kind==='game'&&scene.chapter?.game?.type==='timing') {
      ui.timing.firstElementChild.style.left=`${phaseValue()*100}%`;
    }
    clock+=Math.min(dt,.05);
  }
  function key(event) {
    if (scene?.kind === 'wand-casting') return true; // Avoid walking through a demonstration.
    if(!ui.overlay.hidden){
      if(event.code==='Escape'){close();return true;}
      const number = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
      if(number && !event.repeat){ui.buttons.children[Number(number[1])-1]?.click();return true;}
      if(event.code==='Space'&&scene?.kind==='game'&&scene.chapter.game?.type==='timing'){
        if(!event.repeat)tryTiming();return true;
      }
      if((event.code==='Enter'||event.code==='Space')&&!event.repeat){
        const focused=document.activeElement;
        const target=ui.buttons.contains(focused)?focused:ui.buttons.firstElementChild;
        target?.click();return true;
      }
      if(event.code==='Tab'||event.code==='ArrowDown'||event.code==='ArrowUp'){
        const controls=Array.from(ui.buttons.children);
        if(controls.length){
          const index=controls.indexOf(document.activeElement);
          const direction=event.shiftKey||event.code==='ArrowUp'?-1:1;
          controls[(index+direction+controls.length)%controls.length].focus({preventScroll:true});
        }
        return true;
      }
      // All gameplay keys are blocked while a modal is visible.
      return true;
    }
    if(event.code==='KeyL'&&context()?.world){if(!event.repeat)showJournal();return true;}
    return false;
  }
  function leave() {close();detachMarker();ui.tracker.hidden=true;delete document.body.dataset.storyTargetArea;currentKey='';}
  return {update,key,leave,onKartResult,onQuidditchResult,onKongResult,dialogueOptions,showJournal,nearbyNpc:nearActor,
    stageActors(){},poseCamera(){return false;},
    get focusActor(){return !ui.overlay.hidden && scene?.kind==='dialogue' ? storySpeaker : null;},
    get busy(){return !ui.overlay.hidden || scene?.kind === 'wand-casting';},
  };
}
