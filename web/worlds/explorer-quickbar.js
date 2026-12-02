// Context-aware equipment strip. Keyboard shortcuts already exist; this adds
// touch/mouse access without duplicating the inventory or game mechanics.
const ACTIONS=[
  {icon:'🔎',name:'렌즈',key:'KeyY',show:s=>s.equippedTools?.includes('treasureLens')||s.equippedGear==='treasureLens'},
  {icon:'🐾',name:'펫 탐색',key:'KeyN'},
  {icon:'📷',name:'촬영',key:'KeyO'},
  {icon:'🦴',name:'간식',key:'Digit4',count:s=>s.supplies?.petTreat||0},
  {icon:'🎞️',name:'필름',key:'Digit5',count:s=>s.supplies?.luckyFilm||0},
];
function read(){try{return JSON.parse(globalThis.localStorage?.getItem('movie-worlds-progress-v1')||'{}');}catch{return {};}}
export function createExplorerQuickbar(){
  const bar=document.createElement('nav');bar.id='cine-explorer-quickbar';bar.setAttribute('aria-label','탐험 퀵슬롯');
  const css=document.createElement('style');css.textContent=`
    #cine-explorer-quickbar{position:fixed;z-index:37;bottom:max(13px,env(safe-area-inset-bottom));
      left:50%;transform:translateX(-50%);display:flex;gap:5px;padding:5px 7px;border-radius:15px;
      background:#142538de;border:1px solid #d9c5a175;backdrop-filter:blur(5px);
      box-shadow:0 7px 24px #09132388;max-width:calc(100vw - 22px)}
    #cine-explorer-quickbar[hidden]{display:none!important}
    #cine-explorer-quickbar button{min-width:51px;min-height:44px;border:1px solid #d5c4a655;
      border-radius:10px;background:#344555;color:#fff4dc;font:600 11px/1.25 system-ui;cursor:pointer;
      display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px}
    #cine-explorer-quickbar button:hover,#cine-explorer-quickbar button:focus-visible{outline:2px solid #f2cd89;background:#4e647a}
    #cine-explorer-quickbar button:disabled{opacity:.46;cursor:not-allowed}
    #cine-explorer-quickbar small{font:500 10px system-ui;opacity:.8}
    body.mw-menu-open #cine-explorer-quickbar,body.cine-activity-playing #cine-explorer-quickbar,
    body.movie-photo-active #cine-explorer-quickbar,
    body:has(#world-tools-overlay:not([hidden])) #cine-explorer-quickbar,
    body:has(#world-map-overlay:not([hidden])) #cine-explorer-quickbar,
    body:has(.world-dialogue:not([hidden])) #cine-explorer-quickbar,
    body:has(#hw-spellbook:not([hidden])) #cine-explorer-quickbar{display:none!important}
    @media(max-width:570px){#cine-explorer-quickbar{gap:3px;padding:4px;bottom:8px}
      #cine-explorer-quickbar button{min-width:43px;min-height:41px;font-size:10px}}
  `;document.head.append(css);
  const buttons=ACTIONS.map(action=>{
    const b=document.createElement('button');b.type='button';b.title=action.name;
    const symbol=document.createElement('span');symbol.textContent=action.icon;
    const caption=document.createElement('small');caption.textContent=action.name;
    b.append(symbol,caption);bar.append(b);
    b.addEventListener('click',()=>{
      const code=action.key;const key=code.startsWith('Digit')?code.slice(-1):code.slice(3).toLowerCase();
      globalThis.dispatchEvent?.(new KeyboardEvent('keydown',{code,key,bubbles:true}));
      globalThis.dispatchEvent?.(new KeyboardEvent('keyup',{code,key,bubbles:true}));
    });
    return {action,b,caption};
  });
  document.body.append(bar);
  let state=read(),dirty=true,refresh=0;
  globalThis.addEventListener?.('movie-worlds-progress-changed',()=>{state=read();dirty=true;});
  function update(dt,ctx){
    bar.hidden=!ctx||ctx.world==='lobby'||ctx.hidden;
    if(bar.hidden)return;
    refresh+=dt;
    if(!dirty&&refresh<.8)return;
    refresh=0;dirty=false;
    for(const {action,b,caption} of buttons){
      b.hidden=action.show&&!action.show(state);
      const n=action.count?.(state);
      b.disabled=action.count ? !n : false;
      caption.textContent=action.count?`${action.name} ${n}`:action.name;
    }
  }
  return {update,dispose(){bar.remove();css.remove();}};
}
