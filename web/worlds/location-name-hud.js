/** Screen-space room title: unlike in-world sprites this cannot disappear when
 * the camera turns, clips a sign, or looks away. */
export function createLocationNameHud() {
  const style = document.createElement('style');
  style.textContent = `
  #cineverse-place-name {position:fixed;top:17px;left:50%;transform:translateX(-50%);
    z-index:34;max-width:min(42vw,390px);padding:7px 16px;pointer-events:none;
    border:1px solid #f7e3b47d;border-radius:100px;background:#101e32dc;
    box-shadow:0 7px 25px #070c2066;color:#fff0cb;text-shadow:0 1px 3px #0008;
    font:700 13px/1.35 system-ui,sans-serif;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis;text-align:center}
  #cineverse-place-name[hidden],body.mw-menu-open #cineverse-place-name,
  body.movie-photo-active #cineverse-place-name,
  body.frozen-story-open #cineverse-place-name,
  body.frozen-castle-building #cineverse-place-name,
  body[data-film-world=lobby] #cineverse-place-name {display:none!important}
  @media(max-width:850px){#cineverse-place-name{top:65px;font-size:11px;max-width:55vw}}
  @media(max-width:530px){#cineverse-place-name{max-width:58vw;padding:6px 9px}}
  `;
  document.head.append(style);
  const label = document.createElement('div');
  label.id = 'cineverse-place-name';
  label.setAttribute('role','status');
  label.setAttribute('aria-live','polite');
  label.hidden = true;
  document.body.append(label);
  window.addEventListener('movie-worlds-location', event => {
    const {area,world} = event.detail ?? {};
    label.textContent = String(area || '');
    label.hidden = !area || !['wizard','mario','frozen'].includes(world);
  });
  const bodyObserver = new MutationObserver(() => {
    if (document.body.dataset.filmWorld === 'lobby') label.hidden = true;
  });
  bodyObserver.observe(document.body,{attributes:true,attributeFilter:['data-film-world']});
  return label;
}
