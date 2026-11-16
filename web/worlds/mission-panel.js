import { missionStatus } from './film-missions.js';

export function createMissionPanel() {
  const panel=document.createElement('details');
  panel.className='mission-panel';
  panel.hidden=true;
  const summary=document.createElement('summary');
  const hint=document.createElement('p');
  const tasks=document.createElement('ul');
  panel.append(summary,hint,tasks);
  const notice=document.createElement('div');
  notice.className='mission-notice';
  notice.setAttribute('role','status');
  notice.hidden=true;
  document.body.append(panel,notice);

  let world=null, elapsed=0, suppressed=false;

  function show(id,state) {
    if(id!==world)panel.open=false;
    world=id;
    const mission=missionStatus(id,state);
    panel.hidden=!mission||suppressed;
    if(!mission)return;
    const complete=mission.rows.filter(row=>row.done).length;
    summary.textContent=mission.name+' '+complete+'/'+mission.rows.length;
    hint.textContent=mission.note;
    tasks.replaceChildren(...mission.rows.map(row=>{
      const item=document.createElement('li');
      item.className=row.done?'mission-done':'';
      item.textContent=(row.done?'✓ ':'○ ')+row.name;
      return item;
    }));
  }

  function message(text) {
    notice.textContent=text;
    notice.hidden=false;
    elapsed=3.2;
  }

  function update(dt) {
    if(notice.hidden)return;
    elapsed-=dt;
    if(elapsed<=0)notice.hidden=true;
  }

  function toggle(state) {
    suppressed=!suppressed;
    show(world,state);
  }

  function hide(){
    world=null;
    panel.hidden=true;
    panel.open=false;
    notice.hidden=true;
  }

  return {show,message,update,toggle,hide};
}
