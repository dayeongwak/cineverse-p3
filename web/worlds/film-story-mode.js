import * as THREE from 'three';
import { FILM_STORIES, nextStoryChapter, storyStatus } from './film-story-data.js';
import { createStoryCinematicDirector } from './story-cinematic-director.js';

// film stories run alongside (never instead of) free exploration.
// All captions are original dialogue. The controller never teleports the player
// or interrupts an active kart, broom, dialogue or map interaction.
const HOUSE_NAME = {
  gryffindor: '그리핀도르', ravenclaw: '래번클로',
  hufflepuff: '후플푸프', slytherin: '슬리데린',
};
const CHOICE_ECHO = {
  wizard: { brave: '먼저 모험을 시작했던 용기', friend: '주변 친구들과 함께하려 했던 마음' },
  spirit: { help: '작은 일에도 손을 내밀었던 선택', observe: '낯선 세계를 세심히 살폈던 선택' },
  emotion: { joy: '밝은 기억을 먼저 품었던 너', sadness: '슬픈 기억의 가치도 인정했던 너' },
  mario: { jump: '어려운 발판 앞에서도 도전했던 마음', explore: '흩어진 별빛을 꼼꼼히 찾아 나섰던 마음' },
  frozen: { sisters: '두 자매가 다시 만날 수 있다고 믿었던 선택', people: '마을 사람들을 먼저 생각했던 선택' },
};
const STORY_ACTORS = {
  wizard: new Set(['harry','hermione','ron','hagrid','mcgonagall']),
  spirit: new Set(['chihiro','haku','kamaji','zeniba','lin']),
  emotion: new Set(['joy','sadness','anger','fear','disgust']),
  mario: new Set(['mario','luigi','peach','toad','pitToad']),
  frozen: new Set(['anna','elsa','kristoff','olaf']),
};

function element(tag, className = '', parent = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (parent) parent.append(node);
  return node;
}

function createUI() {
  const mask = element('div', 'story-cinema-mask', document.body);
  mask.hidden = true;
  mask.style.cssText = 'position:fixed;inset:0;z-index:80;background:#04071178;display:none;place-items:end center;padding:20px 20px max(55px,7vh);box-sizing:border-box;color:#fff3e3;font:15px/1.65 system-ui,sans-serif';
  mask.setAttribute('role','dialog');
  mask.setAttribute('aria-modal','true');
  const top = element('div','story-letterbox-top',mask);
  top.style.cssText='position:absolute;top:0;left:0;right:0;height:7%;background:#000e;pointer-events:none';
  const card = element('section','story-cinema-card',mask);
  card.style.cssText='width:min(720px,94vw);padding:clamp(16px,3vw,24px);border:1px solid #e8cfa787;border-radius:20px;background:linear-gradient(150deg,#292338f2,#111c2cf2);box-shadow:0 20px 72px #000b;box-sizing:border-box;position:relative';
  const kicker = element('div','story-world',card);
  kicker.style.cssText='font-size:12px;letter-spacing:.16em;opacity:.85;font-weight:700';
  const heading = element('h2','story-title',card);
  heading.style.cssText='margin:9px 0 18px;font-size:clamp(21px,3.5vw,28px);line-height:1.3';
  const speaker = element('p','story-speaker',card);
  speaker.style.cssText='margin:0 0 6px;font-size:13px;font-weight:800;color:#f0ce91';
  const text = element('p','story-content',card);
  text.style.cssText='min-height:55px;margin:0 0 14px;font-size:16px;white-space:pre-line';
  text.setAttribute('aria-live','polite');
  const count = element('div','story-count',card);
  count.style.cssText='font-size:12px;opacity:.8;margin-bottom:13px';
  const actions = element('div','story-actions',card);
  actions.style.cssText='display:flex;flex-wrap:wrap;gap:10px';
  const bottom = element('div','story-letterbox-bottom',mask);
  bottom.style.cssText='position:absolute;bottom:0;left:0;right:0;height:7%;background:#000e;pointer-events:none';
  const diary = element('section','story-objective',document.body);
  diary.hidden = true;
  diary.style.cssText='position:fixed;left:15px;bottom:74px;z-index:16;max-width:min(350px,calc(100vw - 30px));padding:12px 15px;border:1px solid #c9a87e7d;border-radius:13px;color:#fff7e8;background:#111726d9;box-shadow:0 6px 20px #0005;font:13px/1.5 system-ui;pointer-events:none;white-space:pre-line';
  return {mask,card,kicker,heading,speaker,text,count,actions,diary};
}

export function createFilmStoryMode({ progress, context, notify }) {
  const ui = createUI();
  const director = createStoryCinematicDirector();
  const state = progress.state;
  state.storyChapters ??= {};
  state.storyChoices ??= {};
  let scene = null;
  let page = 0;
  let cameraSeconds = 0;
  let oldFocus = null;
  let currentWorld = null;
  let lastHud = null;
  let cooldown = 0;

  function fill(template, world) {
    return String(template)
      .replaceAll('{house}',HOUSE_NAME[state.hogwartsHouse] ?? '마법학교')
      .replaceAll('{choiceEcho}', CHOICE_ECHO[world]?.[state.storyChoices?.[world]] ?? '네가 만들어 온 선택');
  }

  function button(title, onClick, secondary = false) {
    const control = element('button','story-choice',ui.actions);
    control.type = 'button';
    control.textContent = title;
    control.style.cssText = 'border:1px solid #dec68f;border-radius:11px;cursor:pointer;font:650 14px system-ui;padding:11px 14px;flex:1 1 180px;background:' + (secondary ? '#31384a' : '#ebd9b8') + ';color:' + (secondary ? '#fff2dc' : '#21243a');
    control.addEventListener('click',onClick);
    return control;
  }

  function close() {
    director.end();
    scene = null;
    page = 0;
    cameraSeconds = 0;
    ui.mask.hidden = true;
    ui.mask.style.display = 'none';
    if (oldFocus?.focus) oldFocus.focus({preventScroll:true});
    oldFocus = null;
  }

  function renderPage() {
    if (!scene) return;
    const {story,chapter,world} = scene;
    ui.kicker.textContent = story.title + ' · 영화 속 모험';
    ui.heading.textContent = chapter.title;
    ui.heading.style.color = story.color;
    const lines = chapter.lines ?? [];
    ui.actions.replaceChildren();
    if (page < lines.length) {
      const [who,line] = lines[page];
      director.cue(page,who);
      ui.speaker.textContent = who;
      ui.text.textContent = fill(line,world);
      ui.count.textContent = `${page + 1} / ${lines.length} · Enter 다음 · Esc 닫기`;
      button(page === lines.length-1 ? '장면 마무리' : '계속 보기', () => {page++;renderPage();});
      button('지금 탐험하기',close,true);
      return;
    }
    if (chapter.journal) {
      ui.speaker.textContent='이야기 일지';
      const status=storyStatus(world,state);
      ui.text.textContent=status?.complete ? '이야기를 모두 마쳤어. 원하는 세계를 자유롭게 돌아다녀 봐.' :
        '다음 목표 · ' + (status?.last?.goal ?? status?.current?.goal ?? '새로운 장면을 찾아보자.');
      ui.count.textContent='마지막으로 본 장면은 언제든 다시 볼 수 있어.';
      if (status?.step > 0) button('최근 장면 다시 보기', () => {
        close();
        openScene(story,story.chapters[status.step - 1],world);
      });
      button('탐험 계속하기', close, true);
      return;
    }
    if (chapter.choice && !scene.selected) {
      ui.speaker.textContent='나의 선택';
      ui.text.textContent='이 장면에서 너라면 어떻게 행동할까? 선택은 이야기 일지에 저장돼.';
      ui.count.textContent='다음 장면의 분위기에 반영되는 선택';
      for (const option of chapter.choice.options) {
        button(option.label, () => {
          state.storyChoices[world] = option.id;
          progress.save();
          scene.selected = option.reply;
          renderPage();
        });
      }
      button('나중에 결정할래', close, true);
      return;
    }
    ui.speaker.textContent = scene.selected ? '네가 만든 선택' : '다음 장면';
    const status = storyStatus(world,state);
    ui.text.textContent = (scene.selected ? scene.selected + '\n\n' : '') +
      (status?.complete ? '이야기 완주! 계속 자유롭게 세계를 탐험할 수 있어.' : `다음 목표 · ${chapter.goal}`);
    ui.count.textContent = 'L키 · 이야기 일지 열기  |  Tab · 지도 보기';
    button('자유 탐험으로 돌아가기',close);
  }

  function openScene(story, chapter, world) {
    if (scene) return false;
    oldFocus = document.activeElement;
    scene = {story,chapter,world,selected:null};
    director.begin(context(),world);
    page = 0;
    cameraSeconds = 0;
    ui.mask.hidden = false;
    ui.mask.style.display = 'grid';
    renderPage();
    ui.actions.firstElementChild?.focus({preventScroll:true});
    return true;
  }

  function showJournal() {
    const ctx = context();
    const world = ctx?.world;
    const status = storyStatus(world,state);
    if (!status || scene) return false;
    const history = FILM_STORIES[world].chapters
      .slice(0,status.step).map((chapter,i)=>`${i+1}. ${chapter.title} ✓`).join('\n');
    const next = status.current;
    const chapter = {
      journal: true,
      title: '📖 ' + status.title + ' · 이야기 일지',
      goal: status.complete ? '다섯 영화 세계에서 자유 탐험을 계속해 봐.' : (status.last?.goal ?? next.goal),
      lines: [[ '나의 모험', `진행도 ${status.step}/${status.total}장\n${history || '이제 첫 장면이 시작될 거야.'}\n\n${status.complete ? '이야기 완료!' : '다음 장면 · ' + next.title}\n목표 · ${status.complete ? '새로운 활동도 찾아봐.' : (status.last?.goal ?? next.goal)}` ]],
    };
    return openScene(FILM_STORIES[world],chapter,world);
  }

  function dialogueOptions(actor) {
    const world = context()?.world;
    if (!actor?.id || !STORY_ACTORS[world]?.has(actor.id)) return [];
    return [['📖 함께 영화 이야기 살펴보기', showJournal]];
  }

  function update(dt) {
    cooldown = Math.max(0,cooldown-dt);
    const ctx = context();
    const world = ctx?.world;
    if (world !== currentWorld) {
      currentWorld = world;
      lastHud = null;
    }
    const status = storyStatus(world,state);
    if (!status || !ctx?.area) {
      ui.diary.hidden = true;
      if (scene) close();
      return;
    }
    const objective = status.complete ? '모든 장면 완료 · L 이야기 보기' :
      `${status.current.title}\n${status.last?.goal ?? status.current.goal}\nL 이야기 일지 · Tab 지도`;
    const hud = `${status.title} ${status.step}/${status.total}\n${objective}`;
    if (hud !== lastHud) {
      ui.diary.textContent = hud;
      ui.diary.style.borderColor = status.color + '99';
      lastHud = hud;
    }
    ui.diary.hidden = false;
    if (scene) { cameraSeconds += dt; director.update(dt,ctx); return; }
    if (!ctx.ready || cooldown > 0) return;
    const next = nextStoryChapter(world,ctx.area,state);
    if (!next) return;
    // The save point advances atomically before showing a non-blocking scene.
    // Even if the user skips it, a reload never loops on the same cutscene.
    state.storyChapters[world] = next.index + 1;
    progress.save();
    lastHud = null;
    cooldown = .5;
    openScene(next.story,next.chapter,world);
    if (next.index === next.story.chapters.length - 1) notify('🎬 ' + next.story.title + ' · 스토리 완료!');
  }

  function key(event) {
    if (scene) {
      if (event.code === 'Escape' || event.code === 'KeyL') {
        if (!event.repeat) close();
        return true;
      }
      if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) {
        ui.actions.firstElementChild?.click();
        return true;
      }
      return true;
    }
    if (event.code === 'KeyL' && context()?.ready) {
      if (!event.repeat) showJournal();
      return true;
    }
    return false;
  }

  function poseCamera(camera,clip) {
    if (!scene) return false;
    const ctx = context();
    if (director.poseCamera(camera,clip,ctx,cameraSeconds)) return true;
    const player = ctx?.player;
    if (!ctx?.room || !player) return false;
    const target = player.pos.clone().add(new THREE.Vector3(0,1.55,0));
    const actors = ctx.room.cast?.actors ?? [];
    const nearby = actors.find(actor => actor.model?.visible !== false &&
      actor.model?.position.distanceToSquared(player.pos) < 30);
    if (nearby) target.lerp(nearby.model.position.clone().add(new THREE.Vector3(0,1.2,0)),.35);
    const angle = .5 + Math.sin(cameraSeconds*.27)*.48;
    const shot = target.clone().add(new THREE.Vector3(Math.sin(angle)*5.2,2.25,Math.cos(angle)*5.2));
    clip(shot,target);
    if (shot.distanceToSquared(target) < 2.5) return false;
    camera.position.lerp(shot,.08);
    camera.lookAt(target);
    return true;
  }

  function stageActors(dt,time) {
    if (scene) director.stageActors(dt,time,context());
  }

  function leave() {
    close();
    ui.diary.hidden = true;
    currentWorld = null;
    lastHud = null;
    cooldown = 0;
  }

  return { update,key,leave,poseCamera,stageActors,dialogueOptions,showJournal,
    get busy() { return scene !== null; },
  };
}
