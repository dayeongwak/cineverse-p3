import * as THREE from 'three';
import { featureOn } from './developer-features.js';
import { SCREENING_FILMS, makeFilmMiniature } from './cinema-miniatures.js';
import { SCREENING_SHOTS, SCREENING_TOUR, shotPose, mixShotPoses } from './cinema-shot-director.js';
import { GLASSES_SEQUENCE, glassesBeat } from './cinema-glasses-flow.js';
import { createCinemaSeatedAvatar } from './cinema-seated-avatar.js';
import { createAnimatedCinemaFilm } from './cinema-animated-film.js';
import { createCinemaFilmVortex } from './cinema-film-vortex.js';
import { createCinemaPixelMorph } from './cinema-pixel-morph.js';
import { CINEMA_FILM_IDS, pickRandomCinemaFilm, reelFrame } from './cinema-film-picker.js';
import { upgradeCinemaAuditorium, createCinema3DSpectacle, addCinemaMiniatureSetDressing } from './cinema-premium-visuals.js';

/**
 * An actual real-time 3D screening auditorium, entered via the single
 * central cinema door in the lobby. The film screen becomes a stage for original 3D
 * pop-up models. The director lens inspects those same scene meshes, never a
 * prerendered video. The real game world is entered only from this theatre.
 */
const COLORS={ dark:'#171318', red:'#6c2136', brass:'#b99869', ivory:'#f1e2ca' };
const filmById=id=>SCREENING_FILMS.find(f=>f.id===id)??SCREENING_FILMS[0];

function seatInstances(parent, geometry, material, placements, name) {
  const inst=new THREE.InstancedMesh(geometry,material,placements.length);
  inst.name=name;
  const obj=new THREE.Object3D();
  placements.forEach(([x,y,z,sx,sy,sz],i)=>{
    obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.rotation.set(0,0,0);
    obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);
  });
  inst.instanceMatrix.needsUpdate=true;
  inst.computeBoundingSphere(); inst.castShadow=true; inst.receiveShadow=true;
  parent.add(inst);return inst;
}
/** Programme is painted onto the *real cinema screen* as a CanvasTexture.\n * UI mirrors it so mouse, touch and keyboard users can actually choose. */
function createCinemaProgramme() {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  const themes=[
    {id:'wizard',title:'해리 포터',sub:'HOGWARTS',accent:'#b7a3eb',sky:['#141326','#45335b']},
    {id:'mario',title:'슈퍼 마리오',sub:'MUSHROOM KINGDOM',accent:'#f9ab83',sky:['#16446e','#5d99cf']},
    {id:'frozen',title:'겨울왕국',sub:'ARENDELLE',accent:'#9cdaef',sky:['#164268','#5c9bc5']},
  ];
  const draw=(highlight=-1,spinning=false)=>{
    const bg=c.createLinearGradient(0,0,1024,512);bg.addColorStop(0,'#151320');bg.addColorStop(1,'#30202f');
    c.fillStyle=bg;c.fillRect(0,0,1024,512);
    // Refined illustrated programme: quiet art-deco grid, stars and ticket
    // perforations. These are on the *actual cinema screen* CanvasTexture.
    const glow=c.createRadialGradient(512,40,50,512,230,560);
    glow.addColorStop(0,'#9c6e876b');glow.addColorStop(1,'#23182700');
    c.fillStyle=glow;c.fillRect(0,0,1024,512);
    c.strokeStyle='#b69368a0';c.lineWidth=2;
    c.strokeRect(22,18,980,478);
    c.strokeStyle='#d9b78443';c.lineWidth=1;
    c.strokeRect(29,25,966,463);
    for(let i=0;i<26;i++){
      const xx=35+i*38; c.fillStyle=i%2?'#ddc9a059':'#b48fa874';
      c.fillRect(xx,21,7,3);c.fillRect(xx,487,7,3);
    }
    for(const xx of [42,980])for(const yy of [37,471]){
      c.fillStyle='#edce9e'; c.beginPath();
      c.moveTo(xx,yy-5);c.lineTo(xx+5,yy);c.lineTo(xx,yy+5);c.lineTo(xx-5,yy);c.fill();
    }
    c.textAlign='center';c.fillStyle='#edcf9c';c.font='bold 29px Arial';
    c.fillText('C I N E V E R S E    /    NOW SHOWING',512,40);
    c.font='18px Arial';c.fillStyle='#e7d5c8';c.fillText('CHOOSE A FILM · 또는 랜덤 상영',512,69);
    themes.forEach((film,i)=>{
      const x=74+i*304, y=87, w=266, h=331;
      c.shadowColor=highlight===i?film.accent:'#000000';c.shadowBlur=highlight===i?29:14;
      c.fillStyle='#090c14';c.fillRect(x-7,y-7,w+14,h+14);c.shadowBlur=0;

      const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,film.sky[0]);g.addColorStop(1,film.sky[1]);
      c.fillStyle=g;c.fillRect(x,y,w,h);
      c.save();c.translate(x+w/2,y+175);
      if(i===0){
        // Hogwarts: castle silhouette, glowing windows and a crescent moon.
        c.fillStyle='#f5ddaa';c.beginPath();c.arc(73,-83,18,0,Math.PI*2);c.fill();
        c.fillStyle='#171627';c.fillRect(-115,-40,232,120);
        for(const [xx,hh] of [[-95,95],[-43,146],[29,128],[85,85]]){
          c.fillRect(xx,-hh,29,hh+86);c.beginPath();c.moveTo(xx-9,-hh);c.lineTo(xx+14,-hh-47);c.lineTo(xx+38,-hh);c.fill();
        }
        c.fillStyle='#f6d69a';for(const xx of [-86,-33,38,94])c.fillRect(xx,-8,9,15);
      }else if(i===1){
        // Mushroom Kingdom: a cheerful palace and bright question blocks.
        c.fillStyle='#a8e0ff';c.fillRect(-124,18,248,80);
        c.fillStyle='#f5bcd0';c.fillRect(-86,-47,173,112);
        for(const xx of [-89,62]){c.fillRect(xx,-62,30,131);c.fillStyle='#d95976';c.beginPath();c.moveTo(xx-16,-60);c.lineTo(xx+15,-91);c.lineTo(xx+48,-60);c.fill();c.fillStyle='#f5bcd0';}
        c.fillStyle='#d95976';c.beginPath();c.moveTo(-108,-48);c.lineTo(0,-135);c.lineTo(108,-48);c.fill();
        c.fillStyle='#644257';c.fillRect(-23,17,46,65);
        c.fillStyle='#f2b94d';c.fillRect(76,-118,46,42);c.fillStyle='#724529';c.font='bold 35px Arial';c.fillText('?',100,-84);
      }else{
        // Frozen: bright ice crystals in front of snowy mountains.
        c.fillStyle='#e9f9ff';c.beginPath();c.moveTo(-125,61);c.lineTo(-45,-71);c.lineTo(8,61);c.lineTo(90,-101);c.lineTo(135,61);c.fill();
        c.fillStyle='#8ad9ee';c.fillRect(-72,-35,144,116);
        c.fillStyle='#d8f8ff';for(const xx of [-85,-32,33,87]){
          c.beginPath();c.moveTo(xx-23,-32);c.lineTo(xx,-139);c.lineTo(xx+23,-32);c.fill();
        }
        c.beginPath();c.moveTo(-96,-35);c.lineTo(0,-118);c.lineTo(96,-35);c.fill();
      }
      c.restore();
      const fade=c.createLinearGradient(0,y+230,0,y+h);fade.addColorStop(0,'#11121b00');fade.addColorStop(1,'#090812ec');
      c.fillStyle=fade;c.fillRect(x,y+222,w,110);
      c.textAlign='center';c.fillStyle='#fff9ed';c.font='bold 29px "Malgun Gothic", Arial';
      c.fillText(film.title,x+w/2,y+282,w-20);
      // Movie titles only: no numbered region subtitles on physical posters.
      c.lineWidth=highlight===i?8:3;c.strokeStyle=highlight===i?'#ffe7a2':film.accent;c.strokeRect(x,y,w,h);
    });
    const ticket=c.createLinearGradient(278,440,748,492);
    ticket.addColorStop(0,spinning?'#b96b8b':'#67455d');
    ticket.addColorStop(.52,spinning?'#714e8d':'#413c62');
    ticket.addColorStop(1,'#374a62');
    c.fillStyle=ticket;c.fillRect(278,440,470,52);
    for(const xx of [291,737])for(let y=446;y<486;y+=8){c.fillStyle='#fee4c6';c.fillRect(xx,y,2,3);}

    c.strokeStyle='#e1bd83';c.lineWidth=2;c.strokeRect(278,440,470,52);
    c.fillStyle='#fff4df';c.font='bold 22px "Malgun Gothic", Arial';
    c.fillText(spinning?'🎲  어떤 영화가 나올까요?':'✦  SURPRISE ME · 랜덤 상영',512,474,445);
    texture.needsUpdate=true;
  };
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  draw();return {texture,draw};
}

const STYLE_ID='cineverse-screening-room-css';
function installUI() {
  if(!document.getElementById(STYLE_ID)){
    const style=document.createElement('style');style.id=STYLE_ID;
    style.textContent=`
      body[data-screening-room="open"] :is(#hud,#movie-clock,#movie-progress-hud,#world-tools-dock,#mw-menu-trigger,.world-location-prompt,.world-map-compact,.cinema-wardrobe-button,.movie-pet-hud,.world-places){display:none!important}
      #cv-screening-ui[hidden]{display:none!important}
      #cv-screening-ui{position:fixed;inset:0;z-index:85;pointer-events:none;color:#faf3e9;font:13px/1.45 system-ui,-apple-system,"Malgun Gothic",sans-serif}
      #cv-screening-ui *{box-sizing:border-box}
      #cv-screening-ui .screening-top{position:absolute;top:16px;left:50%;transform:translateX(-50%);width:min(92vw,970px);display:flex;gap:9px;align-items:center;justify-content:space-between;padding:11px 14px;border:1px solid #d4ae7850;background:#12101bdf;border-radius:14px;backdrop-filter:blur(10px);pointer-events:auto;box-shadow:0 8px 38px #0007}
      #cv-screening-ui .screening-brand{font-weight:900;letter-spacing:.12em;color:#f4daaa;font-size:12px;white-space:nowrap}
      #cv-screening-ui .cinema-pixel-label{display:inline-block;margin-left:9px;padding:4px 8px;border:1px solid #ffca856c;border-radius:4px;background:#412b55;color:#ffe39b;letter-spacing:.06em;font:700 10px monospace}
      #cv-screening-ui[data-cinematic-phase="cinema"] .cinema-pixel-label{border-color:#9bd7fd76;color:#bcf0ff;background:#233e62}
      #cv-screening-ui[data-cinematic-phase="voxel"] .cinema-pixel-label{border-color:#e7aaffad;color:#fde0ff;background:#58395c}
      #cv-screening-ui .screening-films{display:none;gap:5px;flex-wrap:wrap;justify-content:center}
      #cv-screening-ui[data-mode="advanced"] .screening-films{display:flex}
      #cv-screening-ui button{font:inherit;cursor:pointer;border:1px solid #cdb89a55;border-radius:9px;background:#312937ed;color:#f8efe4;padding:8px 11px;transition:background .18s,border-color .18s}
      #cv-screening-ui button:hover,#cv-screening-ui button:focus-visible{border-color:#fae1b6;background:#624359;outline:none}
      #cv-screening-ui button[data-active="true"]{border-color:#ffe1a6;background:#775060;color:white}
      #cv-screening-ui .screening-panel{position:absolute;top:90px;right:18px;width:min(278px,calc(100vw - 36px));max-height:calc(100dvh - 190px);overflow:auto;background:#161420e8;border:1px solid #ccaf855a;border-radius:16px;padding:15px;pointer-events:auto;box-shadow:0 14px 50px #0009;backdrop-filter:blur(12px)}
      #cv-screening-ui .screening-panel[hidden]{display:none!important}
      #cv-screening-ui .screening-quick[hidden]{display:none!important}
      #cv-screening-ui .screening-quick{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);display:flex;gap:9px;align-items:center;justify-content:center;pointer-events:auto;background:#130f18cc;border:1px solid #cba77052;border-radius:999px;padding:10px 14px;box-shadow:0 12px 30px #0007;backdrop-filter:blur(10px)}
      #cv-screening-ui .screening-quick button{border-radius:999px;padding:8px 12px}
      #cv-screening-ui .screening-quick span{font-size:12px;color:#f6e7cc}
      #cv-screening-ui .screening-quick button[data-action="glasses"]{background:linear-gradient(110deg,#852c48,#287ba1);font-weight:800;border-color:#efcccf}
      #cv-screening-ui .screening-quick button[data-action="glasses"][hidden]{display:none!important}
      #cv-screening-ui .screening-chooser[hidden]{display:none!important}
      #cv-screening-ui .screening-chooser{position:absolute;left:50%;bottom:9.5%;transform:translateX(-50%);width:min(94vw,870px);padding:15px 19px 13px;border:1px solid #bfa17e9c;border-radius:18px;box-shadow:0 18px 55px #000b;background:linear-gradient(145deg,#16121ddc,#261b29ed);backdrop-filter:blur(14px);pointer-events:auto;text-align:center}
      #cv-screening-ui .screening-chooser h2{margin:0;color:#ffe2ad;font-size:19px;font-weight:800}
      #cv-screening-ui .screening-chooser p{margin:4px 0 11px;color:#e5d8cd;font-size:12px}
      #cv-screening-ui .screening-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
      #cv-screening-ui .screening-choices button{min-width:0;font-size:13px;display:flex;flex-direction:column;gap:3px;align-items:center;padding:11px 5px 10px;background:linear-gradient(145deg,#4a3248,#242130);border:1px solid #bda88073}
      #cv-screening-ui .screening-choices button[data-pick="wizard"]{border-top:3px solid #b7a3eb}
      #cv-screening-ui .screening-choices button[data-pick="mario"]{border-top:3px solid #f9ab83}
      #cv-screening-ui .screening-choices button[data-pick="frozen"]{border-top:3px solid #9cdaef}
      #cv-screening-ui .screening-choices button[data-reel-active="true"]{background:#8b5c76;border-color:#ffe4b1;box-shadow:0 0 18px #ffe4b155}
      #cv-screening-ui .screening-choices small{font-size:10px;color:#ddd0c3;font-weight:400}
      #cv-screening-ui .screening-choices button[data-action="random"]{grid-column:1/-1;background:linear-gradient(115deg,#80506a,#435a7f);font-weight:800;padding:10px}
      #cv-screening-ui .screening-chooser[data-spinning="true"] .screening-choices button{pointer-events:none}
      #cv-screening-ui .screening-chooser button:focus-visible{outline:2px solid #ffe4b1;outline-offset:2px}
      @media(max-width:650px){#cv-screening-ui .screening-chooser{bottom:8%;padding:10px}#cv-screening-ui .screening-choices{gap:5px}#cv-screening-ui .screening-choices button{font-size:11px;padding:7px 3px}#cv-screening-ui .screening-chooser h2{font-size:14px}#cv-screening-ui .screening-bottom{display:none}}
      #cv-screening-ui .screening-vision{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .22s ease;background:linear-gradient(90deg,rgba(222,40,72,.13),transparent 45%,rgba(50,202,233,.12));mix-blend-mode:screen}
      #cv-screening-ui .screening-vision[data-on="true"]{opacity:1}
      #cv-screening-ui .glasses-cue[hidden]{display:none!important}
      #cv-screening-ui .glasses-cue{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);z-index:2;white-space:nowrap;max-width:90vw;pointer-events:none;text-align:center;padding:9px 17px;border-radius:999px;border:1px solid #ffe2ac9b;background:#181723db;color:#fff2dc;font-weight:750;box-shadow:0 8px 32px #0009;text-shadow:0 1px 3px #0009}
      @media(max-width:650px){#cv-screening-ui .glasses-cue{font-size:11px;bottom:24%;white-space:normal}}
      #cv-screening-ui .screening-panel h3{font-size:16px;letter-spacing:.03em;margin:0 0 6px;color:#ffe5b9}
      #cv-screening-ui .screening-note{font-size:11px;color:#c8bed3;margin:0 0 14px}
      #cv-screening-ui .screening-label{font-size:11px;color:#dfcfae;margin:14px 0 6px;font-weight:700}
      #cv-screening-ui .screening-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      #cv-screening-ui .screening-grid button{padding:8px 3px;font-size:11px}
      #cv-screening-ui .screening-toggle{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      #cv-screening-ui input[type="range"]{width:100%;accent-color:#f1bf79;cursor:pointer}
      #cv-screening-ui .screening-enter{background:linear-gradient(120deg,#b6665c,#9a6289)!important;color:white!important;font-weight:800;padding:12px 7px;width:100%;border-color:#ffe2aaad;margin-top:13px}
      #cv-screening-ui .screening-bottom{display:none!important}
      #cv-screening-ui .screening-chooser p,#cv-screening-ui .screening-quick span{display:none!important}
      #cv-screening-ui .screening-state{font-size:11px;color:#bfc9cf;margin-top:9px}
      #cv-screening-ui .screening-close{color:#ffe8dd;background:#4b2d35}
      #cv-screening-ui .screening-compare-labels{position:absolute;left:6%;right:6%;bottom:70px;display:flex;justify-content:space-between;gap:10px;pointer-events:none}
      #cv-screening-ui .screening-compare-labels[hidden]{display:none!important}
      #cv-screening-ui .screening-compare-labels span{border:1px solid #f5dfad6a;border-radius:8px;padding:5px 9px;background:#100e17de;color:#ffe3b3;font-size:11px;font-weight:700}
      #cv-screening-ui button[data-action="compare"][data-active="true"]{background:#8a4e65;border-color:#ffe1a6}

      /* Film-lounge visual system: soft storybook pixels become polished cinema. */
      @media(max-width:1050px){#cv-screening-ui .screening-top{left:12px;right:12px;transform:none;width:auto;flex-wrap:wrap}}
      #cv-screening-ui .screening-top{background:linear-gradient(115deg,#151321f2 0%,#302334ed 55%,#1a2738f0 100%);border:1px solid #ead4a379;box-shadow:0 3px 0 #e0b67924 inset,0 16px 45px #08070ec5}
      #cv-screening-ui .screening-top::after{content:"";position:absolute;inset:5px;border:1px solid #ffffff0c;border-radius:10px;pointer-events:none}
      #cv-screening-ui .screening-brand{font-weight:850;letter-spacing:.15em;text-shadow:0 1px 9px #c6959955}
      #cv-screening-ui .cinema-pixel-label{border-radius:3px;box-shadow:0 2px 0 #fddbaa55;image-rendering:pixelated}
      #cv-screening-ui[data-cinematic-phase="cinema"] .screening-top{background:linear-gradient(105deg,#0c1424ed,#1b2942f0,#211a2ded);border-color:#9fc9ef9a}
      #cv-screening-ui .screening-chooser{background:radial-gradient(ellipse at 48% 0%,#6b425055,#131322ed 78%),linear-gradient(135deg,#1c1727ef,#161528f7);border:1px solid #edc88e99;box-shadow:0 1px 0 #f5daa338 inset,0 18px 62px #000c}
      #cv-screening-ui .screening-chooser h2{font-weight:850;letter-spacing:.025em;text-shadow:0 2px 18px #ffc98c45}
      #cv-screening-ui .screening-choices button{border-radius:13px;box-shadow:0 2px 0 #ffffff0a inset,0 8px 20px #0003;transition:transform .2s,border-color .2s,box-shadow .2s}
      #cv-screening-ui .screening-choices button[data-pick="wizard"]{background:linear-gradient(160deg,#4d3659,#282139 80%)}
      #cv-screening-ui .screening-choices button[data-pick="mario"]{background:linear-gradient(160deg,#664354,#28364d 85%)}
      #cv-screening-ui .screening-choices button[data-pick="frozen"]{background:linear-gradient(160deg,#35566e,#252d4d 85%)}
      #cv-screening-ui .screening-choices button[data-pick]:hover,#cv-screening-ui .screening-choices button[data-pick]:focus-visible{transform:translateY(-3px);border-color:#ffefd8;box-shadow:0 12px 28px #0008,0 0 16px #f0d6a936}
      #cv-screening-ui .screening-choices button[data-action="random"]{background:linear-gradient(105deg,#a65379 0%,#755081 48%,#477d91 100%);border-color:#eac7acbd;box-shadow:0 0 19px #c58eac28;font-weight:850;letter-spacing:.045em}
      #cv-screening-ui .screening-quick{border:1px solid #f4d7ab9c;background:linear-gradient(105deg,#241929eb,#192336ea);box-shadow:0 2px 0 #ffffff10 inset,0 14px 35px #000b}
      #cv-screening-ui .screening-quick button[data-action="glasses"]{background:linear-gradient(115deg,#c25c83,#407ca0 95%);border-color:#f8d6e8;box-shadow:0 0 18px #df8bc542}
      #cv-screening-ui .screening-bottom{display:none!important;color:#e9dccc;border:1px solid #f3d49b50;background:linear-gradient(110deg,#14101de8,#252033de)}
      #cv-screening-ui[data-cinematic-phase="cinema"] .screening-bottom{background:linear-gradient(110deg,#121c2de8,#1c2a3de8);border-color:#abdffc5c}
      @media(max-height:700px){#cv-screening-ui .screening-chooser{bottom:8px;max-height:calc(100dvh - 94px);overflow-y:auto}}
      @media(max-width:650px){#cv-screening-ui .screening-choices button[data-pick]:hover{transform:none}}
      @media(prefers-reduced-motion:reduce){#cv-screening-ui .screening-choices button{transition:none}}
      @media(max-width:800px){#cv-screening-ui .screening-top{top:6px;left:6px;right:6px;transform:none;width:auto;flex-wrap:wrap;justify-content:center;padding:7px;gap:5px}#cv-screening-ui .screening-brand{font-size:10px}#cv-screening-ui .screening-top button{padding:5px 8px;font-size:11px}#cv-screening-ui .screening-panel{top:104px;right:6px;width:min(236px,47vw);padding:10px;max-height:calc(100dvh - 160px)}#cv-screening-ui .screening-panel h3{font-size:13px}#cv-screening-ui .screening-bottom{bottom:6px;font-size:10px}}
    `;document.head.append(style);
  }
  const wrap=document.createElement('section');wrap.id='cv-screening-ui';wrap.hidden=true;
  wrap.innerHTML=`
  <header class="screening-top" aria-label="상영관 영화 선택">
    <span class="screening-brand">CINEVERSE · SCREENING ROOM <span class="cinema-pixel-label" data-pixel-label>✦ 2D PIXEL MOVIE</span></span>
    <nav class="screening-films">${SCREENING_FILMS.map((f,i)=>`<button data-film="${f.id}" title="${i+1} 키로 선택">${f.title}</button>`).join('')}</nav>
    
    <button data-action="options" title="O">3D 옵션 · O</button>
    <button class="screening-close" data-action="close" title="Esc">상영관 나가기</button>
  </header>
  <aside class="screening-panel" aria-label="3D 디렉터 렌즈" hidden>
    <h3>◈ 3D 디렉터 렌즈</h3>
    <p class="screening-note" data-note></p>
    <div class="screening-state" data-mesh-stats></div>
    <div class="screening-label">렌더링 모드 · 실제 3D 메시 비교</div>
    <div class="screening-grid">
      <button data-lens="final">최종 렌더링</button>
      <button data-lens="wire">와이어프레임</button>
      <button data-lens="normal">표면 법선</button>
      <button data-lens="depth">카메라 깊이</button>
    </div>
    <div class="screening-label">감독의 카메라 샷 · 원근/시점 변환</div>
    <div class="screening-grid">
      <button data-shot="wide">와이드 샷</button>
      <button data-shot="hero">중간 샷</button>
      <button data-shot="detail">디테일 샷</button>
      <button data-action="tour">▶ 시네마틱 투어</button>
    </div>
    <div class="screening-label">A/B 비교 · 같은 3D 장면을 두 번 렌더링</div>
    <button data-action="compare" style="width:100%">좌우 실시간 비교 켜기</button>
    <p class="screening-note" style="margin:6px 0 0">왼쪽: 최종 PBR 장면 · 오른쪽: 선택한 렌즈 모드</p>
    <div class="screening-label">실시간 장면 실험</div>
    <div class="screening-toggle">
      <button data-toggle="lighting">광원 켜기</button>
      <button data-toggle="shadows">그림자 켜기</button>
      <button data-toggle="materials">PBR 재질</button>
      <button data-toggle="weather">파티클 켜기</button>
      <button data-toggle="night">밤 조명</button>
      <button data-toggle="rotate">자동 회전</button>
    </div>
    <div class="screening-label">카메라 줌 · 거리와 투영 비교</div>
    <input data-zoom type="range" min="9" max="29" step=".5" value="19" aria-label="카메라 줌 거리"/>
    <div class="screening-grid"><button data-action="reset">시점 초기화</button><button data-action="replay">필름 다시 펼치기</button></div>
    <button data-action="effect" style="width:100%;margin-top:8px">✨ 영화별 3D 특수효과 시연</button>
    <button data-action="resume" style="width:100%;margin-top:8px">▶ 필름 관람 후 자동 입장</button>
    <button class="screening-enter" data-action="enter">지금 영화 세계로 입장  ↗</button>
    <div class="screening-state" data-state>영화 장면을 준비 중입니다.</div>
  </aside>
  <section class="screening-chooser" data-film-choice hidden aria-label="영화 고르기">
    <h2>🎟️ 오늘 어떤 세계로 떠나볼까요?</h2>
    
    <div class="screening-choices" role="group" aria-label="영화 선택">
      <button data-pick="wizard">🏰 해리 포터</button>
      <button data-pick="mario">🍄 슈퍼 마리오</button>
      <button data-pick="frozen">❄️ 겨울왕국</button>
      <button data-action="random">✦ 랜덤 상영 · SURPRISE ME</button>
    </div>
  </section>
  <div class="screening-vision" data-vision data-on="false" aria-hidden="true"></div>
  
  <div class="screening-quick" data-quick-ui><button data-action="glasses">🥽 3D 안경</button><button data-action="options">옵션</button><button data-action="enter">영화 속 입장</button></div>
  <div class="screening-compare-labels" data-compare-labels hidden><span>원본 · PBR</span><span data-compare-right>와이어프레임</span></div>
  <footer class="screening-bottom"></footer>`;
  document.body.append(wrap);return wrap;
}

export function createCinemaScreeningRoom({canvas}) {
  const scene=new THREE.Scene();scene.name='CINEVERSE Real 3D Screening Room';
  scene.background=new THREE.Color('#100e17');scene.fog=new THREE.FogExp2('#100e17',.012);
  const camera=new THREE.PerspectiveCamera(46,window.innerWidth/window.innerHeight,.12,110);
  const root=new THREE.Group();scene.add(root);
  const velvet=new THREE.MeshStandardMaterial({color:COLORS.red,roughness:.97});
  const dark=new THREE.MeshStandardMaterial({color:COLORS.dark,roughness:.82,metalness:.13});
  const gold=new THREE.MeshStandardMaterial({color:COLORS.brass,roughness:.29,metalness:.72});
  const panel=new THREE.MeshStandardMaterial({color:'#382737',roughness:.89});
  const carpet=new THREE.MeshStandardMaterial({color:'#401b2b',roughness:1});
  const trim=new THREE.MeshStandardMaterial({color:'#a27c68',roughness:.43,metalness:.30});
  function box(name,x,y,z,w,h,d,m,shadow=false){
    const obj=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);obj.name=name;
    obj.position.set(x,y,z);obj.castShadow=shadow;obj.receiveShadow=true;root.add(obj);return obj;
  }
  box('Auditorium sloped carpet',0,-.24,-2.8,24,.42,35,carpet);
  box('Ceiling with acoustic panels',0,9.2,-2.8,24,.5,35,dark);
  box('Rear wall',0,4.5,14.3,24,9,.28,panel);
  for(const s of [-1,1]) {
    box('Acoustic side wall',s*11.7,4.45,-2.8,.45,8.9,35,panel);
    for(let i=0;i<7;i++) {
      const z=-14+i*4.45;
      box('Cinema velvet acoustic absorber',s*11.42,4.45,z,.12,5.8,2.55,velvet);
      box('Cinema bronze panel trim',s*11.33,4.45,z-1.3,.1,6.0,.055,gold);
      // One affordable fill light per three decorative sconces; their bulbs
      // themselves glow with an unlit material, avoiding 14 dynamic lights.
      if(i%3===1){
        const lamp=new THREE.PointLight('#ffcda3',.72,9,2);
        lamp.position.set(s*10.6,5.6,z);scene.add(lamp);
      }
      const globe=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),new THREE.MeshBasicMaterial({color:'#ffe4af'}));
      globe.position.set(s*10.6,5.6,z);root.add(globe);
    }
  }
  // Staggered seating with a clear centre aisle; 5 rows, 50 seats.
  const seatParts={sitting:[],back:[],arms:[],base:[]};
  for(let r=0;r<5;r++) for(const side of [-1,1]) for(let i=0;i<5;i++) {
    const x=side*(1.75+i*1.86),z=-4.5+r*3.18,y=.25+r*.075;
    seatParts.sitting.push([x,y+.24,z,1.39,.39,1.12]);
    seatParts.back.push([x,y+.95,z+.54,1.46,1.34,.34]);
    seatParts.base.push([x,y-.03,z,1.09,.18,.98]);
    seatParts.arms.push([x-.72,y+.52,z,.16,.62,1.17],[x+.72,y+.52,z,.16,.62,1.17]);
  }
  const geo=new THREE.BoxGeometry(1,1,1);
  seatInstances(root,geo,velvet,seatParts.sitting,'50 cinema seat cushions');
  seatInstances(root,geo,velvet,seatParts.back,'50 cinema seat backs');
  seatInstances(root,geo,dark,seatParts.arms,'100 cinema armrests');
  seatInstances(root,geo,trim,seatParts.base,'50 seat stands');
  box('Central aisle carpet',0,.01,0,2.25,.075,27,carpet);
  for(const x of [-1.18,1.18])box('Aisle brass edge',x,.065,0,.055,.03,27,gold);
  for(let r=0;r<5;r++){
    const z=-4.5+r*3.18+.78;
    box('Aisle step light',0,.071,z,2.0,.018,.04,new THREE.MeshBasicMaterial({color:'#9e6570'}));
  }
  // Large physical projection screen + balcony proscenium.
  box('Screen border',0,5,-18.64,17.5,9.2,.24,gold);
  box('Black matte screen surround',0,5,-18.47,17.1,8.8,.13,dark);
  const artMaterial=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide, toneMapped:false, transparent:true,opacity:1,depthWrite:false});
  const art=new THREE.Mesh(new THREE.PlaneGeometry(16.4,8.1),artMaterial);
  art.name='2D film image on real cinema screen';art.position.set(0,5,-18.37);root.add(art);
  box('Screen floor apron',0,.14,-16.55,18.1,.32,4.2,dark);
  for(const s of [-1,1]){
    box('Theatre proscenium red curtain',s*9.33,4.6,-18.23,1.3,8.55,.45,velvet);
    for(let i=0;i<4;i++)box('Curtain velvet folds',s*(8.95+i*.22),4.6,-17.87,.13,8.6,.21,trim);
  }
  const ambient=new THREE.AmbientLight('#a6bbd8',.45);scene.add(ambient);
  const hemisphere=new THREE.HemisphereLight('#e7d5c6','#3b2949',.53);scene.add(hemisphere);
  const projector=new THREE.SpotLight('#fff1df',19,35,Math.PI/5,.5,2);
  projector.position.set(0,8,-7);projector.target.position.set(0,2.8,-15.0);
  projector.castShadow=true;projector.shadow.mapSize.set(512,512);
  projector.shadow.bias=-.00015;scene.add(projector,projector.target);
  const filmFill=new THREE.PointLight('#e5c2fc',4.1,18,2);filmFill.position.set(-4,5,-11.2);scene.add(filmFill);
  const projectorBeam=new THREE.Mesh(new THREE.ConeGeometry(1.45,15,28,1,true),new THREE.MeshBasicMaterial({color:'#d7c7ee',transparent:true,opacity:.026,depthWrite:false,side:THREE.DoubleSide}));
  projectorBeam.name='Projector light cone';projectorBeam.rotation.x=Math.PI/2;projectorBeam.position.set(0,7,-10);root.add(projectorBeam);
  const cinemaDecor=upgradeCinemaAuditorium(root);
  const cinemaSpectacle=createCinema3DSpectacle(scene);
  const films={};
  const filmVortex=createCinemaFilmVortex(scene);
  const pixelMorph=createCinemaPixelMorph(scene);
  // Two moving, shadow-forming theatrical key lights make the *real* PBR
  // stage visibly more dramatic than the playful unlit pixel projection.
  const stageKey=new THREE.SpotLight('#ffd8ad',0,28,Math.PI/5,.58,1.3);
  stageKey.name='Cinema PBR warm cinematic key spotlight';
  stageKey.position.set(-6.3,8.5,-9.4);
  stageKey.target.position.set(0,2.3,-15.3);
  stageKey.castShadow=true;stageKey.shadow.mapSize.set(512,512);
  const stageRim=new THREE.SpotLight('#9cbeff',0,24,Math.PI/4,.56,1.6);
  stageRim.name='Cinema PBR cool rim spotlight';
  stageRim.position.set(5.8,7.2,-16.3);
  stageRim.target.position.set(0,2.3,-14.2);
  scene.add(stageKey,stageKey.target,stageRim,stageRim.target);
  for(const film of SCREENING_FILMS){
    const sceneModel=makeFilmMiniature(film.id);scene.add(sceneModel.group);
    const artDirection=addCinemaMiniatureSetDressing(sceneModel.group,film.id);
    sceneModel.group.visible=false;sceneModel.group.traverse(obj=>{if(obj.isMesh)obj.userData.filmBaseMaterial=obj.material;});
    const progressMarkers=[];
    const metal=new THREE.MeshStandardMaterial({color:film.accent,metalness:.58,roughness:.26});
    for(let i=0;i<3;i++) {
      const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.18),metal);
      marker.name='3D cinematic memory unlocked by movie story progress';
      marker.userData.filmBaseMaterial=metal;
      marker.position.set(-.55+i*.55,.63,2.65);marker.visible=false;
      sceneModel.group.add(marker);progressMarkers.push(marker);
    }
    films[film.id]={...sceneModel,artDirection,short:createAnimatedCinemaFilm(film),progress:progressMarkers};
  }
  const wireMaterial=new THREE.MeshBasicMaterial({color:'#a1efd6',wireframe:true,side:THREE.DoubleSide});
  const normalMaterial=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});
  const depthMaterial=new THREE.ShaderMaterial({
    vertexShader:'varying float depthValue; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); depthValue = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader:'varying float depthValue; void main(){ float d = 1.0-smoothstep(6.0,33.0,depthValue); gl_FragColor = vec4(vec3(d),1.0); }',
    side:THREE.DoubleSide,
  });
  const matteMaterial=new THREE.MeshStandardMaterial({color:'#d4d4d7',metalness:0,roughness:1});
  const ui=installUI();
  const label=ui.querySelector('[data-note]');
  const status=ui.querySelector('[data-state]');
  const meshStatsLabel=ui.querySelector('[data-mesh-stats]');
  const zoom=ui.querySelector('[data-zoom]');
  const compareLabels=ui.querySelector('[data-compare-labels]');
  const compareRight=ui.querySelector('[data-compare-right]');
  const panelUi=ui.querySelector('.screening-panel');
  const quickUi=ui.querySelector('[data-quick-ui]');
  const guide=ui.querySelector('[data-guide]');
  const pixelLabel=ui.querySelector('[data-pixel-label]');
  const glassButton=ui.querySelector('[data-action="glasses"]');
  const enterButtons=[...ui.querySelectorAll('[data-action="enter"]')];
  const vision=ui.querySelector('[data-vision]');
  const glassesCue=ui.querySelector('[data-glasses-cue]');
  const chooserUi=ui.querySelector('[data-film-choice]');
  const choiceGuide=ui.querySelector('[data-choice-guide]');
  const programme=createCinemaProgramme();
  let choosingFilm=false,randomReel=null,choiceCursor=0;
  let returnedFromWorld=false;
  let active=false,current='wizard',lens='final',time=0,reveal=0,fade=0;
  let comparison=false,shot='wide',tour=null;
  let night=false,lighting=true,shadows=true,materials=true,weather=true,rotate=false;
  let distance=19,yaw=0,pitch=.08,drag=null,entry=false;
  let advancedOpen=false, autoEnterArmed=false;
  let appearanceReader=()=>({});
  let projectGalleryOpen = null;
  let seatedAvatar=null, glassesAt=null, fastEntryRequested=false, userMovedCamera=false;
  const entryCameraFrom=new THREE.Vector3(), entryAvatarFrom=new THREE.Vector3();
  let effectAge=Infinity;
  const pulseMaterial=new THREE.MeshBasicMaterial({color:'#fff4c2',transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false});
  const pulse=new THREE.Mesh(new THREE.TorusGeometry(.7,.035,8,42),pulseMaterial);
  pulse.name='Film-specific interactive 3D spell, impact or ice wave';
  pulse.rotation.x=-Math.PI/2;pulse.position.set(0,1.58,-13.8);pulse.visible=false;
  scene.add(pulse);
  const cameraTarget=new THREE.Vector3(0,3.5,-14.2);
  const introTime=2.6;
  const tourSegmentDuration=2.6;
  function updateShotPose(pose){
    distance=pose.distance;yaw=pose.yaw;pitch=pose.pitch;
    cameraTarget.set(...pose.target);zoom.value=String(distance);updateCamera();
  }
  function setShot(id){
    if(!SCREENING_SHOTS[id])return;
    tour=null;shot=id;updateShotPose(shotPose(id));decorateButtons();
    status.textContent=`감독 카메라: ${SCREENING_SHOTS[id].title} · 실제 PerspectiveCamera 변환`;
  }
  function startTour(){
    // A programmed camera move can be cancelled immediately by user input.
    openOptions();
    rotate=false;tour={elapsed:0};shot='wide';updateShotPose(shotPose('wide'));
    decorateButtons();status.textContent='와이드 → 중간 → 디테일 → 와이드 · 실시간 3D 카메라 투어';
  }
  function setAdvancedOpen(open){
    advancedOpen=!!open;
    panelUi.hidden=!advancedOpen;
    ui.dataset.mode=advancedOpen?'advanced':'viewing';
    if(advancedOpen) autoEnterArmed=false;
    if(quickUi) quickUi.hidden=advancedOpen;
  }
  function openOptions(){
    if(choosingFilm)return;
    setAdvancedOpen(true);
    wear3DGlasses();
    status.textContent='부가 기능 모드 · 3D 디렉터 렌즈와 비교 렌더링을 직접 조작할 수 있어요';
  }
  function resumeScreening(){
    if(!active||entry)return;
    userMovedCamera=false;
    comparison=false;compareLabels.hidden=true;lens='final';
    tour=null;rotate=false;
    autoEnterArmed=true;
    setAdvancedOpen(false);
    applyVisualToggles();
    status.textContent='영화 속으로 들어갈 준비 중…';
  }
  function toggleOptions(){
    if(advancedOpen) resumeScreening();else openOptions();
  }
  function toggleComparison(){
    openOptions();
    comparison=!comparison;
    compareLabels.hidden=!comparison;
    decorateButtons();
    status.textContent=comparison
      ?'A/B 비교: 동일한 카메라에서 재질과 메시 구조를 두 번 렌더링합니다'
      :'일반 3D 렌더링으로 돌아왔습니다';
  }
  let requestedWorld=null;
  let progressReader=()=>({});
  function refreshProgress() {
    const save=progressReader()??{};
    const chapters=save.guidedStory?.[current]??0;
    const progressInfo=films[current].progress;
    const count=Number.isFinite(chapters) ? Math.max(0, Math.min(3, Math.floor(chapters))) : 0;
    progressInfo.forEach((marker,i)=>{ marker.visible = i<count ||
      (current==='mario'&&i===2&&save.marioKongAlly===true) ||
      (current==='wizard'&&i===1&&!!save.hogwartsHouse) ||
      (current==='frozen'&&i===2&&!!save.frozenTogether); });
    return count;
  }
  function countMeshStats(group) {
    let meshes=0,triangles=0,vertices=0;
    group.traverse(m=>{
      if(!m.isMesh)return;
      meshes++;
      const g=m.geometry;
      vertices+=g.getAttribute('position')?.count??0;
      triangles+=g.index?g.index.count/3:(g.getAttribute('position')?.count??0)/3;
    });
    return `3D 메시 ${meshes}개 · 정점 ${vertices.toLocaleString()}개 · 삼각형 약 ${Math.round(triangles).toLocaleString()}개`;
  }
  function updateCamera(){
    const p=Math.max(-.25,Math.min(.63,pitch));
    camera.position.set(Math.sin(yaw)*Math.cos(p)*distance,
      cameraTarget.y+Math.sin(p)*distance,
      cameraTarget.z+Math.cos(yaw)*Math.cos(p)*distance);
    camera.lookAt(cameraTarget);
  }
  function wear3DGlasses(){
    if(!active||choosingFilm||entry||glassesAt!==null)return false;
    glassesAt=time;
    // Lock the actual current animation frame into the voxel colours, not an
    // unrelated precomputed image or the movie's very first frame.
    pixelMorph.setFilm(current,films[current].short.canvas,films[current].short.texture);
    cinemaSpectacle.setFilm(current);
    status.textContent='캐릭터가 3D 안경을 손으로 집어 얼굴에 직접 쓰는 중…';
    return true;
  }
  function rebuildSeatedPlayer(){
    seatedAvatar?.dispose();
    seatedAvatar=createCinemaSeatedAvatar(scene,appearanceReader()??{});
  }
  function setCinematicCamera(dt,beat){
    if(advancedOpen||userMovedCamera||tour||rotate||entry)return;
    // The first over-shoulder shot shows the flat film on a real screen.
    // During the glasses action we cut towards the player's face, then orbit
    // back to show the real miniatures emerging from the projection surface.
    const from=new THREE.Vector3(-5.3,3.0,8.0);
    const fromLook=new THREE.Vector3(0,3.7,-15.8);
    const faceView=new THREE.Vector3(-3.90,2.70,-1.60);
    const faceLook=new THREE.Vector3(-1.71,1.57,1.92);
    const popView=new THREE.Vector3(-4.0,3.15,6.45);
    const popLook=new THREE.Vector3(0,3.25,-15.35);
    // After the 3D pop-up, stay inside the cinema for a real moving 3D
    // movie shot. The sideways dolly clearly demonstrates parallax and depth.
    const viewing=THREE.MathUtils.clamp(beat.immersiveSeconds/GLASSES_SEQUENCE.admireSeconds,0,1);
    const orbit=THREE.MathUtils.smoothstep(viewing,0,1);
    popView.lerp(new THREE.Vector3(3.8,3.4,3.65),orbit);
    popLook.lerp(new THREE.Vector3(.15,3.15,-15.55),orbit);
    const closeUp=THREE.MathUtils.smoothstep(viewing,.55,1);
    popView.lerp(new THREE.Vector3(1.5,4.45,-.6),closeUp*.74);
    popLook.lerp(new THREE.Vector3(-.55,3.0,-15.65),closeUp*.55);
    const towardFace=glassesAt!==null
      ? THREE.MathUtils.smoothstep(beat.glasses,0,.62) : 0;
    const towardFilm=glassesAt!==null
      ? THREE.MathUtils.smoothstep(beat.reveal,.12,.82) : 0;
    const pos=from.lerp(faceView,towardFace).lerp(popView,towardFilm);
    const target=fromLook.lerp(faceLook,towardFace).lerp(popLook,towardFilm);
    const k=1-Math.exp(-Math.min(Math.max(dt,0),.05)*5.2);
    camera.position.lerp(pos,k);
    camera.lookAt(target);
    const desiredFov=beat.phase==='wearing-glasses' ? 49 : 46-4.5*THREE.MathUtils.smoothstep(beat.reveal,.25,1);
    camera.fov=THREE.MathUtils.lerp(camera.fov,desiredFov,k*.7);
    camera.updateProjectionMatrix();
  }
  function decorateButtons(){
    ui.querySelectorAll('[data-film]').forEach(button=>{button.dataset.active=String(button.dataset.film===current);});
    ui.querySelectorAll('[data-lens]').forEach(button=>{button.dataset.active=String(button.dataset.lens===lens);});
    ui.querySelectorAll('[data-shot]').forEach(button=>{button.dataset.active=String(button.dataset.shot===shot && !tour);});
    const compareButton=ui.querySelector('[data-action="compare"]');
    if(compareButton){compareButton.dataset.active=String(comparison);compareButton.textContent=comparison?'좌우 실시간 비교 끄기':'좌우 실시간 비교 켜기';}
    compareRight.textContent=({final:'PBR 렌더링',wire:'와이어프레임',normal:'표면 법선',depth:'카메라 깊이'})[lens];
    const settings={lighting,shadows,materials,weather,night,rotate};
    ui.querySelectorAll('[data-toggle]').forEach(button=>{
      const k=button.dataset.toggle,yes=settings[k];button.dataset.active=String(yes);
      button.textContent=({lighting:'광원',shadows:'그림자',materials:'PBR 재질',weather:'파티클',night:'밤 조명',rotate:'자동 회전'})[k]+(yes?' ON':' OFF');
    });
    label.textContent=filmById(current).note;
    meshStatsLabel.textContent=countMeshStats(films[current].group);
  }
  function applyRenderMode(mode){
    const activeModel=films[current].group;
    activeModel.traverse(obj=>{
      if(!obj.isMesh)return;
      const original=obj.userData.filmBaseMaterial;
      obj.material = mode==='wire'?wireMaterial:mode==='normal'?normalMaterial:mode==='depth'?depthMaterial:materials?original:matteMaterial;
    });
  }
  function applyLens(){applyRenderMode(lens);}
  function beginFilmSelection(){
    choiceCursor=0;choosingFilm=true;randomReel=null;time=0;fade=0;reveal=0;glassesAt=null;
    if(glassesCue)glassesCue.hidden=true;
    entry=false;requestedWorld=null;fastEntryRequested=false;userMovedCamera=false;
    autoEnterArmed=false;comparison=false;compareLabels.hidden=true;
    filmVortex.reset();pixelMorph.reset();vision.dataset.on='false';
    for(const f of Object.values(films))f.group.visible=false;
    art.material.map=programme.texture;art.material.needsUpdate=true;
    art.material.opacity=1;art.visible=true;
    programme.draw();
    chooserUi.hidden=true;chooserUi.dataset.spinning='false';
    if(choiceGuide)choiceGuide.textContent='스크린에서 영화를 고르거나 랜덤 상영을 선택해 주세요.';
    quickUi.hidden=true;setAdvancedOpen(false);quickUi.hidden=true;
    ui.dataset.mode='choosing';
    camera.position.set(-2.4,3.45,8.0);camera.lookAt(0,4.4,-18);
    status.textContent='먼저 좌석에 앉아 영화를 선택합니다 · 1~3 직접 선택 / R 랜덤';
  }
  function moveChoiceCursor(direction){
    choiceCursor=(choiceCursor+direction+CINEMA_FILM_IDS.length)%CINEMA_FILM_IDS.length;
    programme.draw(choiceCursor);
    ui.querySelectorAll('[data-pick]').forEach(button=>{
      button.dataset.reelActive=String(button.dataset.pick===CINEMA_FILM_IDS[choiceCursor]);
    });
    if(choiceGuide)choiceGuide.textContent=`${filmById(CINEMA_FILM_IDS[choiceCursor]).title} 선택됨 · Enter로 관람 시작`; 
  }
  function randomFilm(){
    if(!active||!choosingFilm||randomReel||time<GLASSES_SEQUENCE.seatingSeconds)return false;
    randomReel={elapsed:0,winner:pickRandomCinemaFilm()};
    chooserUi.dataset.spinning='true';
    if(choiceGuide)choiceGuide.textContent='영화가 빠르게 지나가는 중… 오늘의 랜덤 상영작은?';
    return true;
  }
  function select(id){
    if(!films[id])return false;
    choosingFilm=false;randomReel=null;chooserUi.hidden=true;chooserUi.dataset.spinning='false';
    if(active){autoEnterArmed=featureOn('cinemaAutoEnter');setAdvancedOpen(false);quickUi.hidden=false;enterButtons.forEach(button=>button.hidden=featureOn('cinemaAutoEnter'));}
    current=id;time=0;reveal=0;fade=0;entry=false;requestedWorld=null;effectAge=Infinity;pulse.visible=false;
    glassesAt=null;fastEntryRequested=false;userMovedCamera=false;filmVortex.reset();pixelMorph.reset();
    if(glassesCue)glassesCue.hidden=true;
    vision.dataset.on='false';if(glassButton)glassButton.hidden=false; enterButtons.forEach(button => button.hidden = featureOn('cinemaAutoEnter'));
    tour=null;
    for(const f of Object.values(films)) f.group.visible=false;
    films[id].short.update(0,true);
    pixelMorph.setFilm(id,films[id].short.canvas,films[id].short.texture);
    cinemaSpectacle.setFilm(id);
    art.material.map=films[id].short.texture;art.material.needsUpdate=true;art.visible=true;art.material.opacity=1;
    filmFill.color.set(filmById(id).accent);
    stageKey.color.set(id==='frozen'?'#e9fbff':id==='mario'?'#ffe0bb':'#f3c9ac');
    stageRim.color.set(id==='frozen'?'#6adfff':id==='mario'?'#ea8895':'#b7a0ff');
    status.textContent='귀엽고 장난스러운 2D 픽셀 영화 상영 중 · 곧 캐릭터가 3D 안경을 직접 쓰고 영화가 입체로 펼쳐져요';
    if(advancedOpen)wear3DGlasses();
    refreshProgress();applyLens();decorateButtons();
  }
  function applyVisualToggles(){
    projector.intensity=lighting?(night?6.5:11):0;
    filmFill.intensity=lighting?(night?2.3:2.7):0;
    ambient.intensity=lighting?(night?.15:.45):.12;
    hemisphere.intensity=lighting?(night?.22:.53):.14;
    projector.castShadow=lighting&&shadows;
    stageKey.castShadow=lighting&&shadows;stageRim.castShadow=lighting&&shadows;
    scene.background.set(night?'#060912':'#100e17');
    scene.fog.color.copy(scene.background);
    projectorBeam.visible=lighting&&lens==='final';
    films.frozen.group.getObjectByName('Floating snow crystals').visible=weather;
    const golden=films.wizard.group.getObjectByName('Golden magic particles');if(golden)golden.visible=weather;
    applyLens();decorateButtons();
  }
  function open(id=null, fromWorld=false) {
    returnedFromWorld=fromWorld;
    active=true;entry=false;comparison=false;compareLabels.hidden=true;tour=null;shot='wide';
    lens='final';night=false;lighting=true;shadows=true;materials=true;weather=true;rotate=false;
    autoEnterArmed=false;setAdvancedOpen(false);
    updateShotPose(shotPose('wide'));
    camera.fov=46;camera.updateProjectionMatrix();
    ui.hidden=false;document.body.dataset.screeningRoom='open';
    rebuildSeatedPlayer();
    if(id&&films[id]){
      // Optional explicit film ID remains for test fixtures / replay.
      select(id);
      camera.position.set(-5.3,3.0,8.0);camera.lookAt(0,3.7,-15.8);
    } else {
      beginFilmSelection();
      if (fromWorld && choiceGuide) choiceGuide.textContent = 'R 또는 Esc: 로비로 나가기 · 원하는 영화를 다시 선택할 수 있어요.';
    }
    applyVisualToggles();
  }
  function close(){
    if(!active)return;
    active=false;entry=false;requestedWorld=null;tour=null;comparison=false;compareLabels.hidden=true;
    autoEnterArmed=false;choosingFilm=false;randomReel=null;chooserUi.hidden=true;setAdvancedOpen(false);
    seatedAvatar?.dispose();seatedAvatar=null;
    filmVortex.reset();pixelMorph.reset();stageKey.intensity=0;stageRim.intensity=0;camera.fov=46;camera.updateProjectionMatrix();
    vision.dataset.on='false';
    ui.hidden=true;delete document.body.dataset.screeningRoom;drag=null;
  }
  function triggerFilmEffect(){
    if(!active)return;
    openOptions();
    effectAge=0;pulse.visible=true;
    pulse.material.color.set(filmById(current).accent);
    if(current==='frozen')reveal=.22; // crystal structure grows again
    status.textContent=({
      wizard:'마법 광원과 회전 계단의 변환을 관찰하세요',
      mario:'물음표 블록의 충격파와 튀어 오르는 아이템을 관찰하세요',
      frozen:'얼음 메시가 바닥에서 자라며 빛을 반사합니다',
    })[current];
  }
  function enter(){
    if(!active||choosingFilm||entry)return;
    // Even the skip button never bypasses the 3D-glasses reveal: it only
    // shortens the wait once the player has put them on.
    const beat=glassesBeat(time,glassesAt);
    // Even an early Enter must still show some animated 3D cinema footage:
    // wearing glasses alone never sends the player straight into a world.
    if(!beat.glassesOn||beat.reveal<1||beat.immersiveSeconds<GLASSES_SEQUENCE.minimum3DSeconds){
      fastEntryRequested=true;
      wear3DGlasses();
      status.textContent='먼저 캐릭터가 3D 안경을 직접 쓰는 모습을 본 뒤 입체 영화를 잠깐 관람해요…';
      return;
    }
    autoEnterArmed=false;fastEntryRequested=false;
    entry=true;fade=0;tour=null;comparison=false;compareLabels.hidden=true;
    entryCameraFrom.copy(camera.position);
    if(seatedAvatar)entryAvatarFrom.copy(seatedAvatar.root.position);
    filmVortex.start(filmById(current).accent);
    setAdvancedOpen(false);
    status.textContent='영화 스크린 안에서 3D 소용돌이가 열려요! 빨려 들어갑니다…';
  }
  function toggle(key){
    openOptions();
    if(key==='lighting')lighting=!lighting;
    if(key==='shadows')shadows=!shadows;
    if(key==='materials')materials=!materials;
    if(key==='weather')weather=!weather;
    if(key==='night')night=!night;
    if(key==='rotate'){rotate=!rotate;if(rotate)tour=null;}
    applyVisualToggles();
  }
  function setLens(mode){if(!['final','wire','normal','depth'].includes(mode))return;
    openOptions();
    lens=mode;applyVisualToggles();decorateButtons();
    status.textContent=({final:'PBR 재질과 광원이 적용된 최종 렌더링',wire:'실제 삼각형 메시의 와이어프레임',normal:'실제 표면 법선 방향의 RGB 시각화',depth:'카메라 공간 거리의 깊이 시각화'})[mode];
  }
  ui.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.dataset.pick){if(choosingFilm&&!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds)select(button.dataset.pick);}
    else if(button.dataset.film)select(button.dataset.film);
    else if(button.dataset.lens)setLens(button.dataset.lens);
    else if(button.dataset.toggle)toggle(button.dataset.toggle);
    else if(button.dataset.shot)setShot(button.dataset.shot);
    else if(button.dataset.action==='close')close();
    else if(button.dataset.action==='options')toggleOptions();
    else if(button.dataset.action==='glasses')wear3DGlasses();
    else if(button.dataset.action==='random')randomFilm();
    else if(button.dataset.action==='resume')resumeScreening();
    else if(button.dataset.action==='compare')toggleComparison();
    else if(button.dataset.action==='tour')startTour();
    else if(button.dataset.action==='reset'){rotate=false;setShot('wide');}
    else if(button.dataset.action==='replay')select(current);
    else if(button.dataset.action==='effect')triggerFilmEffect();
    else if(button.dataset.action==='enter')enter();
  });
  zoom.addEventListener('input',()=>{userMovedCamera=true;openOptions();tour=null;shot='custom';distance=Number(zoom.value);updateCamera();decorateButtons();});
  canvas.addEventListener('pointerdown',e=>{if(!active||choosingFilm)return;userMovedCamera=true;tour=null;shot='custom';drag={x:e.clientX,y:e.clientY};decorateButtons();});
  window.addEventListener('pointerup',()=>{drag=null;});
  canvas.addEventListener('pointermove',e=>{
    if(!active||!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};
    yaw=Math.max(-1.1,Math.min(1.1,yaw-dx*.005));
    pitch=Math.max(-.25,Math.min(.63,pitch+dy*.004));updateCamera();
  });
  canvas.addEventListener('wheel',e=>{
    if(!active)return;if(choosingFilm)return;e.preventDefault();userMovedCamera=true;
    distance=THREE.MathUtils.clamp(distance+Math.sign(e.deltaY)*1.1,9,29);
    zoom.value=String(distance);updateCamera();
  },{passive:false});
  // The menu is a REAL projection on the auditorium screen. Clicking the
  // displayed card works as well as the accessible HTML buttons / 1-3 keys.
  const screenRay=new THREE.Raycaster(),screenPointer=new THREE.Vector2();
  canvas.addEventListener('click',e=>{
    if(!active||!choosingFilm||randomReel||time<GLASSES_SEQUENCE.seatingSeconds)return;
    const rect=canvas.getBoundingClientRect?.();if(!rect?.width||!rect?.height)return;
    screenPointer.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
    camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();
    camera.updateMatrixWorld();art.updateWorldMatrix(true,false);
    screenRay.setFromCamera(screenPointer,camera);
    const hit=screenRay.intersectObject(art,false)[0];if(!hit?.uv)return;
    const x=hit.uv.x,y=hit.uv.y;
    if(y<.16&&x>.27&&x<.73){randomFilm();return;}
    if(y>.18&&y<.84){
      const chosen=x<.36?'wizard':x<.65?'mario':'frozen';
      select(chosen);
    }
  });
  function handleKey(event){
    if(!active)return false;
    if(event.code==='Escape'){close();return true;}
    // From a film, R goes to the screening room; the next R leaves for the lobby.
    if(event.code==='KeyR' && returnedFromWorld){close();return true;}
    if(choosingFilm){
      if(event.code==='Digit1'&&!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds)select('wizard');
      else if(event.code==='Digit2'&&!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds)select('mario');
      else if(event.code==='Digit3'&&!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds)select('frozen');
      else if(event.code==='KeyR')randomFilm();
      else if(!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds&&
        (event.code==='ArrowLeft'||event.code==='ArrowUp'))moveChoiceCursor(-1);
      else if(!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds&&
        (event.code==='ArrowRight'||event.code==='ArrowDown'))moveChoiceCursor(1);
      else if(!randomReel&&time>=GLASSES_SEQUENCE.seatingSeconds&&
        (event.code==='Enter'||event.code==='Space')){
        const chosen=document.activeElement?.dataset;
        if(chosen?.action==='random')randomFilm();
        else select(chosen?.pick&&films[chosen.pick]?chosen.pick:CINEMA_FILM_IDS[choiceCursor]);
      }
      return true; // disable film/glasses/world controls before selection
    }
    if(event.code==='Digit1'){select('wizard');return true;}
    if(event.code==='Digit2'){select('mario');return true;}
    if(event.code==='Digit3'){select('frozen');return true;}
    if(event.code==='KeyO'){toggleOptions();return true;}
    if(event.code==='KeyV'){wear3DGlasses();return true;}
    if(event.code==='Tab'){event.preventDefault();const modes=['final','wire','normal','depth'];setLens(modes[(modes.indexOf(lens)+1)%4]);return true;}
    if(event.code==='KeyB'){toggleComparison();return true;}
    if(event.code==='KeyG'){startTour();return true;}
    if(event.code==='Enter'||event.code==='KeyE'){enter();return true;}
    if(event.code==='KeyL'){toggle('lighting');return true;}
    if(event.code==='KeyH'){toggle('shadows');return true;}
    if(event.code==='KeyT'){toggle('materials');return true;}
    if(event.code==='KeyW'){toggle('weather');return true;}
    if(event.code==='KeyN'){toggle('night');return true;}
    if(event.code==='KeyF'){triggerFilmEffect();return true;}
    if(event.code==='KeyC'){rotate=false;setShot('wide');return true;}
    return true; // prevent gameplay keys from leaking to the lobby
  }
  function update(dt){
    if(!active)return null;
    time+=dt;
    if (!choosingFilm && !entry) {
      if (featureOn('cinemaAutoEnter') && !autoEnterArmed && !advancedOpen && !userMovedCamera) autoEnterArmed = true;
      enterButtons.forEach(button => button.hidden = featureOn('cinemaAutoEnter'));
    }
    if(choosingFilm){
      seatedAvatar?.update(dt,Math.min(time,GLASSES_SEQUENCE.seatingSeconds+1),0);
      if(time>=GLASSES_SEQUENCE.seatingSeconds)chooserUi.hidden=false;
      if(randomReel){
        randomReel.elapsed+=dt;
        const i=randomReel.elapsed<1.45 ? reelFrame(randomReel.elapsed)
          : CINEMA_FILM_IDS.indexOf(randomReel.winner);
        programme.draw(i,true);
        ui.querySelectorAll('[data-pick]').forEach((b,j)=>{b.dataset.reelActive=String(i===j);});
        if(randomReel.elapsed>=1.90){
          const winner=randomReel.winner;
          select(winner);
          status.textContent=`랜덤 상영 결정! ${filmById(winner).title} · 2D 영화가 시작됩니다`;
        }
      }
      // Do not play the 2D/3D sequence before the viewer picks a film.
      return null;
    }
    // The cinema is FLAT until the character physically puts the 3D glasses
    // on. Starting a director experiment manually also plays that action.
    if(featureOn('cinemaAutoEnter')&&autoEnterArmed&&glassesAt===null&&time>=GLASSES_SEQUENCE.twoDSeconds)
      wear3DGlasses();
    const beat=glassesBeat(time,glassesAt);
    reveal=beat.reveal;
    seatedAvatar?.update(dt,time,beat.glasses);
    // The animation tells the story without an explanatory caption.
    if(guide)guide.textContent=beat.phase==='seating'?'캐릭터가 좌석에 앉는 중…':
      beat.phase==='flat-film'?'귀여운 2D 픽셀 영화 재생 중 · 진짜 픽셀 스프라이트가 움직여요':
      beat.phase==='wearing-glasses'?'캐릭터가 손으로 3D 안경을 쓰는 전체 동작을 볼 수 있어요':
      beat.phase==='pop-out'?'픽셀이 산산이 분리되어 진짜 입체 큐브와 3D 영화로 변하고 있어요!':
      beat.phase==='three-dimensional'?'시네마틱 3D 영화 관람 중 · 조명·그림자·입체 카메라가 살아나요':
      '곧 영화 세계로 이동합니다';
    if(glassButton)glassButton.hidden=glassesAt!==null;
    const cinematicPhase=beat.reveal>.94?'cinema':beat.reveal>.005?'voxel':'pixel';
    ui.dataset.cinematicPhase=cinematicPhase;
    if(pixelLabel)pixelLabel.textContent=cinematicPhase==='cinema'?'◆ CINEMATIC 3D':
      cinematicPhase==='voxel'?'▣ PIXELS → VOXELS':'✦ 2D PIXEL MOVIE';
    vision.dataset.on=beat.glasses>.6&&beat.reveal<.8?'true':'false';
    const currentModel=films[current];
    const rise=THREE.MathUtils.smoothstep(reveal,0,1);
    currentModel.group.visible=reveal>.001;
    currentModel.group.scale.set(.35+.65*rise,Math.max(.025,rise),.35+.65*rise);
    currentModel.group.position.z=-18.2+3.1*rise;
    if(reveal>.001)currentModel.animate(time,rise);
    pixelMorph.update(time,reveal);
    cinemaSpectacle.update(time,reveal,entry);
    if(reveal>.001)currentModel.artDirection.update(time);
    // 2D is deliberately bright and flat, 3D has a dramatic warm key,
    // cold rim, real shadows and moving specular highlights on physical meshes.
    const drama=THREE.MathUtils.smoothstep(reveal,.06,.94);
    const shimmer=.85+.15*Math.sin(time*1.9);
    stageKey.intensity=lighting?(night?6.5:15.5)*drama*shimmer:0;
    stageRim.intensity=lighting?(night?4.8:11.7)*drama*(1.05-.09*Math.sin(time*1.6)):0;
    projector.intensity=lighting?(night?6.5:11)+drama*(night?4:8):0;
    filmFill.intensity=lighting?(night?2.3:2.7)+drama*(night?1.9:4.9):0;
    ambient.intensity=lighting?(night?.16:.39)-drama*(night?.045:.13):.10;
    hemisphere.intensity=lighting?(night?.24:.48)-drama*(night?.05:.12):.10;
    projectorBeam.material.opacity=.024+drama*.021;
    // Smooth, self-authored 24 FPS 2D animation on ONE CanvasTexture.
    // Real 3D meshes remain invisible until the glasses have been worn.
    if(beat.reveal<.90)currentModel.short.update(time);
    art.material.opacity=glassesAt===null?1:1-THREE.MathUtils.smoothstep(reveal,.08,.72);
    art.visible=art.material.opacity>.003;
    if(beat.phase==='three-dimensional'&&!entry&&!tour)status.textContent=autoEnterArmed
      ? filmById(current).title+' · 3D 영화가 실제로 움직이는 중 · 곧 영화 속으로 이동합니다'
      : filmById(current).title+' · 움직이는 3D 영화 · 디렉터 렌즈에서 관찰할 수 있어요';
    setCinematicCamera(dt,beat);
    if(effectAge<1.15){
      effectAge+=dt;
      pulse.visible=effectAge<1.15;
      pulse.scale.setScalar(.30+effectAge*2.9);
      pulse.material.opacity=Math.max(0,.68*(1-effectAge/1.15));
      pulse.rotation.z+=dt*.85;
    }
    if(!entry&&((featureOn('cinemaAutoEnter')&&autoEnterArmed&&beat.immersiveSeconds>=GLASSES_SEQUENCE.minimum3DSeconds)||
      (fastEntryRequested&&beat.immersiveSeconds>=GLASSES_SEQUENCE.minimum3DSeconds))) enter();
    if(tour&&!entry){
      tour.elapsed+=dt;
      const part=Math.min(SCREENING_TOUR.length-2,Math.floor(tour.elapsed/tourSegmentDuration));
      const t=(tour.elapsed-part*tourSegmentDuration)/tourSegmentDuration;
      updateShotPose(mixShotPoses(shotPose(SCREENING_TOUR[part]),shotPose(SCREENING_TOUR[part+1]),t));
      if(tour.elapsed>=tourSegmentDuration*(SCREENING_TOUR.length-1)){
        tour=null;shot='wide';updateShotPose(shotPose('wide'));decorateButtons();
      }
    } else if(rotate&&!entry){yaw=Math.sin(time*.25)*.48;updateCamera();}
    if(entry){
      fade+=dt;
      const k=THREE.MathUtils.clamp(fade/introTime,0,1);
      const pulled=THREE.MathUtils.smoothstep(k,0,1);
      // Travel through the actual 3D auditorium, rather than stopping in
      // front of the film. The seated player is pulled into the same portal.
      filmVortex.update(time,k);
      camera.position.copy(entryCameraFrom).lerp(new THREE.Vector3(0,3.18,-19.8),pulled);
      camera.lookAt(0,3.12,-20.8);
      camera.rotateZ(.065*Math.sin(k*Math.PI*5)*Math.sin(Math.PI*k));
      camera.fov=THREE.MathUtils.lerp(46,61,pulled);camera.updateProjectionMatrix();
      if(seatedAvatar){
        seatedAvatar.root.position.copy(entryAvatarFrom).lerp(new THREE.Vector3(0,3.18,-17.6),pulled);
        seatedAvatar.root.rotation.x=-.5*pulled;
        seatedAvatar.root.rotation.z=.34*Math.sin(k*Math.PI*3)*pulled;
        seatedAvatar.root.scale.setScalar(1-.35*pulled);
      }
      if(fade>=introTime){requestedWorld=current;const result=requestedWorld;close();return result;}
    }
    return null;
  }
  function render(renderer){
    if(!active)return false;
    const w=renderer.domElement.clientWidth||window.innerWidth;
    const h=renderer.domElement.clientHeight||window.innerHeight;
    renderer.setRenderTarget(null);
    if(!comparison||entry){
      camera.aspect=w/h;camera.updateProjectionMatrix();
      renderer.render(scene,camera);return true;
    }
    // True same-frame A/B inspection: render the real 3D scene twice with a
    // shared camera pose. No screenshots, cloned world or prerendered images.
    // The left half always uses the ordinary material, the right the selected
    // inspection shader. The original viewport/scissor and materials must be
    // restored even if a device/context error occurs during a render pass.
    const viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
    renderer.getViewport(viewport);renderer.getScissor(scissor);
    const scissorEnabled=renderer.getScissorTest();
    const originalAspect=camera.aspect;
    const left=Math.floor(w/2),right=w-left;
    try{
      renderer.setScissorTest(true);
      camera.aspect=left/h;camera.updateProjectionMatrix();
      renderer.setViewport(0,0,left,h);renderer.setScissor(0,0,left,h);
      applyRenderMode('final');renderer.render(scene,camera);
      camera.aspect=right/h;camera.updateProjectionMatrix();
      renderer.setViewport(left,0,right,h);renderer.setScissor(left,0,right,h);
      applyRenderMode(lens);renderer.render(scene,camera);
    }finally{
      camera.aspect=originalAspect;camera.updateProjectionMatrix();
      applyLens();
      renderer.setViewport(viewport.x,viewport.y,viewport.z,viewport.w);
      renderer.setScissor(scissor.x,scissor.y,scissor.z,scissor.w);
      renderer.setScissorTest(scissorEnabled);
    }
    return true;
  }
  select('wizard');applyVisualToggles();updateCamera();
  return {
    open,close,handleKey,update,render,select,randomFilm,enter,triggerFilmEffect,
    setProgressReader(reader){ if(typeof reader==='function') progressReader=reader; },
    setAppearanceReader(reader){ if(typeof reader==='function') appearanceReader=reader; },
    setProjectGalleryOpener(opener){projectGalleryOpen=typeof opener==='function'?opener:null;},
    wear3DGlasses,
    get screeningPhase(){return choosingFilm?'choosing-film':glassesBeat(time,glassesAt).phase;},
    get seatedPlayer(){return seatedAvatar?.root??null;},
    setShot,startTour,toggleComparison,
    get openNow(){return active;},get selectedFilm(){return choosingFilm?null:current;},
    get lens(){return lens;},get scene(){return scene;},
    get pixelMorph(){return pixelMorph.root;},
    get cinemaDecor(){return cinemaDecor;},
    get cinemaSpectacle(){return cinemaSpectacle.root;},
    get comparing(){return comparison;},get shot(){return shot;},get touring(){return !!tour;},
    get choosingFilm(){return choosingFilm;},get randomReelActive(){return !!randomReel;},
  };
}
