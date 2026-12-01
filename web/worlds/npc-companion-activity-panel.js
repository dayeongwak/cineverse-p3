import { companionChoices } from './npc-companion-activities.js';

/** One small, keyboard-accessible film activity panel for the ENTIRE app.
 * Open is explicitly acknowledged by the event listener so Node simulations
 * (without DOM/UI) keep the original automatic sightseeing animation.
 */
export function createCompanionActivityPanel() {
  const style = document.createElement('style');
  style.textContent = `
    #cv-companion-activity[hidden]{display:none!important}
    #cv-companion-activity{position:fixed;inset:0;z-index:125;display:flex;
      align-items:flex-end;justify-content:center;padding:16px 14px clamp(18px,4vh,52px);
      pointer-events:auto;font-family:system-ui,'Malgun Gothic',sans-serif}
    #cv-companion-activity .cv-activity-card{pointer-events:auto;box-sizing:border-box;
      width:min(600px,100%);max-height:min(75vh,630px);overflow:auto;
      color:#fff2e4;background:linear-gradient(160deg,#262738f7,#151d2df7);
      border:1px solid #e2c5a066;border-radius:19px;padding:clamp(16px,3vw,24px);
      box-shadow:0 20px 70px #050719d9,0 0 0 9999px #06091455}
    .cv-activity-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
    .cv-activity-kicker{font:700 10px/1.5 system-ui;color:#e5bb94;letter-spacing:.16em;margin:0}
    #cv-activity-title{font-size:clamp(20px,4vw,26px);letter-spacing:-.025em;margin:4px 0 8px}
    #cv-activity-lead{color:#d8d9e5;font-size:13px;line-height:1.7;margin:5px 0 14px}
    #cv-activity-choices{display:grid;gap:8px}
    #cv-activity-choices button{width:100%;border:1px solid #89879a77;border-radius:11px;
      text-align:left;display:flex;align-items:center;gap:10px;cursor:pointer;
      padding:11px 12px;background:#ffffff0a;color:#fff0dc;font:600 14px system-ui}
    #cv-activity-choices button:hover,#cv-activity-choices button:focus-visible{background:#ffffff1e;border-color:#e9c294}
    #cv-activity-choices kbd{display:grid;place-items:center;width:25px;height:25px;
      flex:0 0 25px;border-radius:7px;color:#f7d5ac;background:#bd976333;font:700 12px system-ui}
    #cv-companion-activity button:focus-visible{outline:2px solid #ffdaa7;outline-offset:2px}
    .cv-activity-x{border:0;background:transparent;color:#d5d0db;cursor:pointer;
      font:600 13px system-ui;padding:7px}
    #cv-activity-footer{font-size:11px;color:#aeb4c8;margin:13px 0 0}
    #cv-activity-result{border-left:3px solid #eac499;padding:12px 14px;
      border-radius:7px;background:#ffffff10;color:#f4e1d2;font-size:14px;line-height:1.7}
    @media(max-width:480px){#cv-companion-activity{padding:10px 8px 14px}}
  `;
  document.head.append(style);
  const root = document.createElement('section');
  root.id = 'cv-companion-activity';
  root.setAttribute('role','dialog');
  root.setAttribute('aria-modal','true');
  root.setAttribute('aria-labelledby','cv-activity-title');
  root.hidden = true;
  const card = document.createElement('div');card.className='cv-activity-card';
  const top = document.createElement('div');top.className='cv-activity-top';
  const intro = document.createElement('div');
  const kicker = document.createElement('p');kicker.className='cv-activity-kicker';
  kicker.textContent='A LITTLE MOMENT TOGETHER';
  const title = document.createElement('h2');title.id='cv-activity-title';
  intro.append(kicker,title);
  const close = document.createElement('button');close.type='button';
  close.className='cv-activity-x';close.textContent='나중에 · Esc';
  close.setAttribute('aria-label','공동 활동 취소');
  top.append(intro,close);
  const lead = document.createElement('p');lead.id='cv-activity-lead';
  const result = document.createElement('p');result.id='cv-activity-result';result.hidden=true;
  result.setAttribute('aria-live','polite');
  const buttons = document.createElement('div');buttons.id='cv-activity-choices';
  const footer = document.createElement('p');footer.id='cv-activity-footer';
  card.append(top,lead,result,buttons,footer);root.append(card);document.body.append(root);
  let current = null;
  let previousFocus = null;
  let completed = false;

  function dismiss() {
    if(!current)return;
    current=null;root.hidden=true;
    document.body.classList.remove('cineverse-companion-activity-open');
    previousFocus?.focus?.({preventScroll:true});previousFocus=null;
  }
  function cancel() {
    if(!current)return;
    const item=current;
    if(!completed)item.skip?.();
    dismiss();
  }
  function pick(id) {
    if(!current || completed)return false;
    const choice=companionChoices(current.world,current.bondLevel??0).find(item=>item.id===id);
    if(!choice)return false;
    if(current.choose?.(choice.id)===false)return false;
    completed=true;
    result.textContent=choice.description+'  ·  여행 앨범에 '+choice.memory+' 추억이 남았어.';
    result.hidden=false;
    lead.textContent=`${current.actor.name}와 함께한 작은 순간`;
    buttons.replaceChildren();
    const done=document.createElement('button');done.type='button';
    done.textContent='계속 탐험하기 · Enter';
    done.addEventListener('click',dismiss);
    buttons.append(done);
    footer.textContent='Enter / Space: 계속 · Esc: 닫기';
    done.focus({preventScroll:true});
    return true;
  }
  function open(detail) {
    if(current || !detail?.actor || !companionChoices(detail.world,detail.bondLevel??0).length ||
       typeof detail.choose!=='function')return false;
    previousFocus=document.activeElement;
    current=detail;completed=false;
    title.textContent=`${detail.actor.name}와 무엇을 해볼까?`;
    lead.textContent=`${detail.label || '산책길'}에 도착했어. 함께할 활동을 골라 봐.`;
    result.hidden=true;result.textContent='';
    close.textContent='나중에 · Esc';
    buttons.replaceChildren(...companionChoices(detail.world,detail.bondLevel??0).map((choice,index)=>{
      const button=document.createElement('button');button.type='button';
      const key=document.createElement('kbd');key.textContent=String(index+1);
      const label=document.createElement('span');label.textContent=choice.name;
      button.append(key,label);button.addEventListener('click',()=>pick(choice.id));
      return button;
    }));
    footer.textContent=detail.bondLevel>=2?'1–4: 활동 선택 · 네 번째는 친구 특별 활동 · Esc 취소':'1–3: 활동 선택 · 친해지면 특별 활동 해금 · Esc 취소';
    root.hidden=false;
    document.body.classList.add('cineverse-companion-activity-open');
    buttons.firstElementChild?.focus({preventScroll:true});
    return true;
  }
  close.addEventListener('click',cancel);

  function handleKey(event) {
    if(!current)return false;
    const {code}=event;
    if(code==='Escape'){if(!event.repeat){if(completed)dismiss();else cancel();}return true;}
    if(!completed){
      const num=/^(?:Digit|Numpad)([1-4])$/.exec(code);
      if(num){if(!event.repeat)pick(companionChoices(current.world,current.bondLevel??0)[Number(num[1])-1]?.id);return true;}
    }
    if(code==='Enter'||code==='Space'){
      if(!event.repeat){
        const focus=document.activeElement;
        const button=(focus?.tagName==='BUTTON' && root.contains(focus)) ? focus : buttons.firstElementChild;
        button?.click();
      }
      return true;
    }
    if(code==='Tab'||code==='ArrowDown'||code==='ArrowUp'){
      const focusable=[...buttons.children,close];
      const currentIndex=focusable.indexOf(document.activeElement);
      const step=event.shiftKey||code==='ArrowUp'?-1:1;
      focusable[(currentIndex+step+focusable.length)%focusable.length]?.focus({preventScroll:true});
      return true;
    }
    return true;
  }
  return {open,dismiss,handleKey,get openNow(){return !!current;},get actor(){return current?.actor??null;}};
}
