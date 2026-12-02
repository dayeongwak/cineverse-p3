/** Single dedicated pre-race and countdown overlay. Never create duplicate HUD stacks. */
export function createKartRaceUi() {
  const css = document.createElement('style');
  css.id = 'cineverse-kart-race-layout';
  css.textContent = `
    body.cv-kart-riding :is(.mission-notice,.story-objective,#guided-story-tracker,
      #movie-progress-hud,.world-places,.world-location-prompt,.journey-hud,
      .cinema-wardrobe-button,.movie-pet-hud,.world-map-compact,#world-map-small,
      #movie-clock,.held-item-panel,#hud,.mission-panel,.cinema-npc-guide-hint,
      #cineverse-discovery-reward,#cineverse-friendship-unlock,
      #world-tools-dock,.cineverse-npc-guide-hint,.cineverse-hero-adventure-hud){display:none!important}
    body.cv-kart-riding .kart-hud {
      display:flex; position:fixed!important; left:14px!important; right:auto!important;
      top:14px!important; bottom:auto!important; transform:none!important;
      box-sizing:border-box; width:min(388px,calc(100vw - 28px))!important;
      max-width:min(388px,calc(100vw - 28px))!important;
      max-height:min(43vh,360px);overflow-y:auto; z-index:59!important;
      padding:10px 13px!important;gap:6px!important;
    }
    body.cv-kart-riding .kart-hud[hidden]{display:none!important}
    body.cv-kart-riding .kart-hud strong {font-size:14px;line-height:1.5;white-space:normal}
    body.cv-kart-riding .kart-hud .rainbow-controls {line-height:1.5;white-space:normal}
    #cv-kart-race-ui[hidden] {display:none!important}
    #cv-kart-race-ui {position:fixed;z-index:120;top:55%;left:50%;
      transform:translate(-50%,-50%);box-sizing:border-box;
      width:min(420px,calc(100vw - 30px));min-height:130px;
      border:1px solid #edd49c;border-radius:24px;
      padding:24px 18px;text-align:center;background:#171827ed;color:#fff4df;
      box-shadow:0 18px 64px #000a;font:700 15px/1.5 system-ui,sans-serif;
      pointer-events:auto}
    #cv-kart-race-ui .cv-race-title {margin:0 0 8px;font-size:19px;color:#ffe4aa}
    #cv-kart-race-ui .cv-race-desc {margin:0 0 16px;font-size:13px;color:#e9e3e7;font-weight:500}
    #cv-kart-race-ui .cv-race-start {width:100%;border:1px solid #ffd5a1;
      border-radius:14px;background:#a62946;color:white;cursor:pointer;
      padding:13px 16px;font:800 18px system-ui,sans-serif}
    #cv-kart-race-ui .cv-race-start:focus-visible {outline:3px solid white;outline-offset:3px}
    #cv-kart-race-ui .cv-race-count {font:850 clamp(48px,9vw,76px)/1 system-ui,sans-serif;
      color:#ffeeb6;text-shadow:0 0 16px #ffc07188}
    #cv-kart-race-ui.cv-race-counting {width:min(165px,35vw);min-height:0;
      padding:12px 14px;border-radius:18px;pointer-events:none;top:35%;
      background:#171827a8;box-shadow:0 8px 24px #0005}
    #cv-kart-race-ui.cv-race-go {width:auto;min-width:0;min-height:0;
      padding:5px 13px;border:0;border-radius:12px;pointer-events:none;top:33%;
      background:#17182777;box-shadow:none}
    #cv-kart-race-ui.cv-race-go .cv-race-count {
      font:850 clamp(27px,5vw,42px)/1 system-ui,sans-serif;
      color:#fff0b1;text-shadow:0 0 11px #ffc07166}
    @media(max-width:560px){body.cv-kart-riding .kart-hud{font-size:11px!important;top:8px!important;left:8px!important}}
  `;
  document.head.append(css);
  const root=document.createElement('section');
  root.id='cv-kart-race-ui'; root.hidden=true;
  root.setAttribute('aria-label','레인보우 로드 출발 준비');
  const title=document.createElement('h2');title.className='cv-race-title';
  const desc=document.createElement('p');desc.className='cv-race-desc';
  const count=document.createElement('div');count.className='cv-race-count';
  count.setAttribute('aria-live','assertive');
  const start=document.createElement('button');start.type='button';start.className='cv-race-start';
  start.textContent='🏁 경기 시작 · 3, 2, 1!';
  root.append(title,desc,count,start);document.body.append(root);
  let onStart=()=>{};
  start.addEventListener('click',()=>onStart());
  return {
    setStartAction(action) {onStart=action;},
    show(kart) {
      if (!kart?.driving) {root.hidden=true;return;}
      const status=kart.status;
      root.classList.toggle('cv-race-counting', status==='countdown');
      root.classList.toggle('cv-race-go', status==='racing' && kart.goSeconds>0);
      if (status==='staged') {
        root.hidden=false; title.hidden=false;desc.hidden=false;start.hidden=false;count.hidden=true;
        title.textContent='🏎️ 레인보우 로드 · 출발 준비';
        desc.textContent='운전석 착석 완료 · 펫은 옆자리 · 피치 공주와 함께 출발해요. Enter 또는 버튼으로 시작';
        return;
      }
      if (status==='countdown' || (status==='racing' && kart.goSeconds>0)) {
        root.hidden=false;title.hidden=true;desc.hidden=true;start.hidden=true;count.hidden=false;
        const n=kart.countdownSeconds;
        count.textContent=status==='racing'?'GO!':n>2.10?'3':n>1.10?'2':n>0.10?'1':'GO!';
        return;
      }
      root.hidden=true;
    },
    hide() {root.hidden=true;root.classList.remove('cv-race-counting','cv-race-go');},
  };
}
