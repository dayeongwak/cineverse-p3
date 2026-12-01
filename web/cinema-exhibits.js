import * as THREE from 'three';
import { createCinemaMemoryGallery } from './cinema-memory-gallery.js';
import { resolveCompanionChoice } from './worlds/npc-companion-activities.js';

// All poster artwork here is newly drawn on Canvas; no film poster scans or
// externally hosted copyrighted pictures are loaded by the project.
const ALL_CINEMA_FILMS = Object.freeze([
  {
    id: 'wizard', title: '해리 포터와 마법사의 돌', original: "Harry Potter and the Philosopher's Stone",
    year: 2001, director: '크리스 콜럼버스', production: '워너 브라더스 픽처스 · 헤이데이 필름스',
    rights: 'Harry Potter 및 Wizarding World 관련 영화·캐릭터·상표의 권리는 Warner Bros. 및 해당 권리자에게 있습니다.',
    synopsis: '마법 학교로 향하는 소년의 첫 여정. 9와 ¾번 승강장, 기숙사 배정, 퀴디치를 직접 체험해 봐.',
    official: 'https://www.harrypotter.com/discover/films/harry-potter-and-the-philosophers-stone',
    color: '#9274d9', accent: '#f1d799', symbol: 'wand', x: -23.37, z: -11.8, side: 'left',
  },
  {
    id: 'spirit', title: '센과 치히로의 행방불명', original: 'Spirited Away',
    year: 2001, director: '미야자키 하야오', production: '스튜디오 지브리',
    rights: '© 2001 Hayao Miyazaki/Studio Ghibli, NDDTM. 작품과 캐릭터에 대한 권리는 해당 권리자에게 있습니다.',
    synopsis: '낯선 목욕탕 세계에서 일하게 된 소녀의 여행. 치히로와 일하고 물 위의 열차에 탑승해 봐.',
    official: 'https://www.ghibli.jp/works/chihiro/',
    color: '#d97562', accent: '#f5d4a2', symbol: 'lantern', x: -23.37, z: -2.4, side: 'left',
  },
  {
    id: 'emotion', title: '인사이드 아웃', original: 'Inside Out',
    year: 2015, director: '피트 닥터', production: '디즈니 · 픽사 애니메이션 스튜디오',
    rights: 'Inside Out 관련 작품·캐릭터·상표의 권리는 Disney/Pixar 및 해당 권리자에게 있습니다.',
    synopsis: '기쁨·슬픔 등 다채로운 감정들이 기억을 지켜 주는 세계. 기억 구슬과 감정 통제실을 탐험해 봐.',
    official: 'https://movies.disney.com/inside-out',
    color: '#d4a2d4', accent: '#fae19d', symbol: 'orb', x: -23.37, z: 7.0, side: 'left',
  },
  {
    id: 'mario', title: '슈퍼 마리오 브라더스', original: 'The Super Mario Bros. Movie',
    year: 2023, director: '에런 호바스 · 마이클 젤레닉', production: '일루미네이션 · 닌텐도 (배급: 유니버설 픽처스)',
    rights: 'Super Mario 관련 게임·캐릭터·상표의 권리는 Nintendo에, 영화의 관련 권리는 Illumination, Universal 및 해당 권리자에게 있습니다.',
    synopsis: '버섯 왕국에서 모험을 시작한 마리오와 친구들. 동키콩과 결투해 동료가 된 뒤 레인보우 로드의 습격을 돌파해 봐.',
    official: 'https://www.illumination.com/movie/super-mario-movie/',
    color: '#e87053', accent: '#ffe28a', symbol: 'star', x: 23.37, z: -8.1, side: 'right',
  },
  {
    id: 'frozen', title: '겨울왕국', original: 'Frozen',
    year: 2013, director: '크리스 벅 · 제니퍼 리', production: '월트 디즈니 애니메이션 스튜디오',
    rights: 'Frozen 관련 작품·캐릭터·상표의 권리는 Disney 및 해당 권리자에게 있습니다.',
    synopsis: '겨울이 찾아온 아렌델에서 안나와 함께 엘사를 찾아 떠나는 모험. 얼음 궁전에서 눈꽃 마법을 완성해 봐.',
    official: 'https://movies.disney.com/frozen',
    color: '#81c9ef', accent: '#effcff', symbol: 'snow', x: 23.37, z: 3.3, side: 'right',
  },
]);

// Three active films, in the same order as the lobby portals. Archive data
// stays here for easy restoration without changing saved user progression.
export const CINEMA_FILMS = Object.freeze(ALL_CINEMA_FILMS.filter(
  film => ['wizard', 'mario', 'frozen'].includes(film.id)
));

const STAFF = [
  { id:'ticket', name:'지우', job:'매표소 직원', x:-17.3, z:10.4, greet:'어서 오세요! 원하시는 영화의 상영관을 안내해 드릴게요.' },
  { id:'guide', name:'하린', job:'영화관 안내 직원', x:-13.7, z:10.4, greet:'처음 오셨나요? 영화 속 이야기를 시작하는 방법을 알려 드릴게요.' },
  { id:'snack', name:'민서', job:'스낵바 직원', x:15.4, z:10.4, greet:'영화 보기 전에 간식은 어떠세요? 로비 소품과 펫 이야기도 들려드릴게요.' },
  { id:'usher-wizard', name:'서준', job:'1관 검표 직원', x:-7.10, z:-15.35, film:'wizard', greet:'1관은 해리 포터 상영관입니다. 좌석과 입체 필름을 보고 영화 세계로 이동해 보세요.' },
  { id:'usher-mario', name:'소연', job:'2관 검표 직원', x:-2.90, z:-15.35, film:'mario', greet:'2관은 슈퍼 마리오 상영관입니다. 들어가면 피치 성의 입체 장면이 펼쳐집니다.' },
  { id:'usher-frozen', name:'유나', job:'3관 검표 직원', x:12.90, z:-15.35, film:'frozen', greet:'3관은 겨울왕국 상영관입니다. 얼음궁전의 3D 장면을 먼저 감상해 보세요.' },
];


function drawPoster(ctx, film, w, h) {
  ctx.clearRect(0, 0, w, h);
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, '#0f1320');
  gradient.addColorStop(0.35, film.color);
  gradient.addColorStop(1, '#10131a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.42, 90, w * 0.5, h * 0.42, h * 0.58);
  vignette.addColorStop(0, '#ffffff08');
  vignette.addColorStop(1, '#00000090');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff0c';
  for (let i = 0; i < 36; i++) {
    const x = (i * 179 + 53) % w;
    const y = (i * 283 + 71) % h;
    ctx.beginPath();
    ctx.arc(x, y, 6 + (i % 5) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1113188c';
  ctx.fillRect(38, 38, w - 76, 59);
  ctx.strokeStyle = '#f3dec0';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  ctx.strokeStyle = '#00000040';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  ctx.fillStyle = '#f9e6b4';
  ctx.textAlign = 'center';
  ctx.font = '600 25px Arial';
  ctx.fillText('CINEVERSE · NOW SHOWING', w / 2, 78, w - 110);

  const skylineY = h * 0.72;
  ctx.save();
  ctx.translate(w / 2, h * 0.46);

  if (film.symbol === 'wand') {
    const star = ctx.createLinearGradient(0, -230, 0, -20);
    star.addColorStop(0, '#f5e4a4');
    star.addColorStop(1, '#ffffff00');
    ctx.fillStyle = star;
    ctx.beginPath();
    ctx.moveTo(-20, -210); ctx.lineTo(12, -210); ctx.lineTo(2, -40); ctx.lineTo(-10, -40); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#111622';
    ctx.beginPath();
    ctx.moveTo(-310, 210);
    ctx.lineTo(-220, 110);
    ctx.lineTo(-150, 115);
    ctx.lineTo(-70, 55);
    ctx.lineTo(15, 72);
    ctx.lineTo(90, 30);
    ctx.lineTo(145, 80);
    ctx.lineTo(210, 20);
    ctx.lineTo(295, 210);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f1220';
    const towers = [[-190, -50, 50], [-70, -100, 60], [40, -150, 65], [160, -65, 52]];
    for (const [x, top, width] of towers) {
      ctx.fillRect(x, top, width, 260 - Math.abs(top));
      ctx.beginPath();
      ctx.moveTo(x - 6, top);
      ctx.lineTo(x + width / 2, top - 46);
      ctx.lineTo(x + width + 6, top);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#f0d9a4';
    ctx.beginPath();
    ctx.arc(0, 18, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b2438';
    ctx.fillRect(-38, 40, 76, 125);
    ctx.fillStyle = '#ddbe7a';
    ctx.fillRect(22, -100, 10, 172);
    ctx.strokeStyle = '#fff4c7';
    ctx.lineWidth = 8;
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI / 3.5;
      ctx.beginPath();
      ctx.moveTo(28 + Math.cos(a) * 18, -102 + Math.sin(a) * 18);
      ctx.lineTo(28 + Math.cos(a) * 84, -102 + Math.sin(a) * 84);
      ctx.stroke();
    }
  } else if (film.symbol === 'star') {
    const horizon = ctx.createLinearGradient(0, -40, 0, 220);
    horizon.addColorStop(0, '#9ed7ff');
    horizon.addColorStop(0.45, '#d2efff');
    horizon.addColorStop(1, '#91cdfc');
    ctx.fillStyle = horizon;
    ctx.fillRect(-320, -220, 640, 440);

    ctx.fillStyle = '#f6dac0';
    ctx.beginPath();
    ctx.moveTo(-200, 115); ctx.lineTo(-110, 10); ctx.lineTo(-30, 10); ctx.lineTo(40, -40); ctx.lineTo(130, 30); ctx.lineTo(210, 5); ctx.lineTo(290, 115); ctx.lineTo(290, 220); ctx.lineTo(-200, 220); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d85a70';
    for (const [x, y, w2] of [[-150,-34,75], [10,-80,115], [165,-28,75]]) {
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + w2 / 2, y - 70); ctx.lineTo(x + w2, y); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#a23e52';
    ctx.fillRect(70, 60, 58, 128);
    ctx.fillStyle = '#694439';
    ctx.fillRect(48, 120, 103, 98);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(80, 95, 36, 55);

    const rainbow = ['#f95d5a','#f8993a','#fee064','#6ed281','#60b4ff','#8f77ff'];
    for (let i = 0; i < rainbow.length; i++) {
      ctx.strokeStyle = rainbow[i];
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(-165, 225, 210 + i * 15, -0.9, -0.16);
      ctx.stroke();
    }

    ctx.fillStyle = '#24415f';
    ctx.save();
    ctx.translate(-55, 115);
    ctx.rotate(-0.24);
    ctx.fillRect(-95, -18, 200, 36);
    ctx.restore();
    ctx.fillStyle = '#d93031';
    ctx.beginPath(); ctx.arc(-118, 112, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12356d';
    ctx.fillRect(-96, 124, 68, 78);
    ctx.fillStyle = '#ffe08e';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 === 0 ? 26 : 12; ctx.lineTo(198 + Math.cos(a) * r, -56 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  } else if (film.symbol === 'snow') {
    const sky = ctx.createLinearGradient(0, -240, 0, 220);
    sky.addColorStop(0, '#1a2b63');
    sky.addColorStop(0.42, '#5fb4ee');
    sky.addColorStop(1, '#dff7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(-320, -230, 640, 460);

    ctx.fillStyle = '#dff5ff';
    ctx.beginPath();
    ctx.moveTo(-290, 215); ctx.lineTo(-190, 75); ctx.lineTo(-130, 95); ctx.lineTo(-20, 10); ctx.lineTo(58, 38); ctx.lineTo(160, -45); ctx.lineTo(240, 82); ctx.lineTo(310, 215); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#bfe7ff';
    ctx.beginPath();
    ctx.moveTo(-130, 215); ctx.lineTo(-40, 62); ctx.lineTo(40, 62); ctx.lineTo(138, -72); ctx.lineTo(225, 215); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d7f5ff';
    ctx.beginPath();
    ctx.arc(0, 30, 55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fdcff';
    ctx.fillRect(-26, 66, 52, 140);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-22, 78); ctx.lineTo(0, -70); ctx.lineTo(24, 78); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = '#bff4ff';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(108 + Math.cos(a) * 12, -85 + Math.sin(a) * 12);
      ctx.lineTo(108 + Math.cos(a) * 82, -85 + Math.sin(a) * 82);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffffbb';
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.arc(-240 + (i * 57) % 500, -160 + (i * 91) % 290, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (film.symbol === 'lantern') {
    ctx.fillStyle = '#26324c';
    ctx.fillRect(-320, -220, 640, 440);
    ctx.fillStyle = '#1a1b20';
    ctx.fillRect(-170, -120, 340, 340);
    ctx.fillStyle = '#bf4d42';
    ctx.fillRect(-110, -80, 220, 200);
    ctx.fillStyle = '#ffd181';
    ctx.fillRect(-56, -38, 112, 125);
    ctx.fillStyle = '#f5dcb5';
    ctx.beginPath(); ctx.moveTo(-120, -80); ctx.lineTo(0, -180); ctx.lineTo(120, -80); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffca6e';
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(i * 43, 160, 14, 0, Math.PI * 2); ctx.fill(); }
  } else {
    const cols = [['#f8d772', -120, -40], ['#a2daf4', -20, -88], ['#f7aabb', 110, -38], ['#94daae', -110, 108], ['#b9a9f9', 95, 105]];
    for (const [c, x, y] of cols) {
      ctx.beginPath(); ctx.fillStyle = c; ctx.arc(x, y, 77, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff99'; ctx.lineWidth = 7; ctx.stroke();
    }
  }
  ctx.restore();

  ctx.fillStyle = '#0e1016d4';
  ctx.fillRect(52, skylineY - 18, w - 104, 164);
  ctx.fillStyle = '#fff7eb';
  ctx.font = 'bold 56px "Malgun Gothic",sans-serif';
  ctx.fillText(film.title, w / 2, skylineY + 34, w - 120);
  ctx.font = 'italic 27px Arial';
  ctx.fillStyle = '#fde7c3';
  ctx.fillText(film.original, w / 2, skylineY + 76, w - 130);
  ctx.font = '25px Arial';
  ctx.fillStyle = '#efe6d5';
  ctx.fillText(`${film.year} · ${film.director}`, w / 2, skylineY + 112, w - 140);
}


function elem(tag, parent, text, className) {
  const node=document.createElement(tag); if(className) node.className=className;
  if(text!==undefined)node.textContent=text;parent.append(node);return node;
}

export function createCinemaExhibits(lobby, { onGuide = () => {} } = {}) {
  const gallery=createCinemaMemoryGallery(lobby);
  const posters=[];
  const posterGroup=new THREE.Group(); posterGroup.name='CinemaExhibitionWall';lobby.add(posterGroup);
  for(const film of CINEMA_FILMS){
    const frame=new THREE.Group();frame.name=`Poster-${film.id}`;
    frame.position.set(film.x,4.15,film.z);
    frame.rotation.y=film.side==='left'?Math.PI/2:-Math.PI/2;

    // A single brushed-brass display frame: avoid layered curtains and neon.
    const backing=new THREE.Mesh(new THREE.BoxGeometry(3.74,5.16,.16),new THREE.MeshStandardMaterial({color:'#bfa17a',metalness:.54,roughness:.37}));
    frame.add(backing);
    const innerFrame=new THREE.Mesh(new THREE.BoxGeometry(3.50,4.92,.18),new THREE.MeshStandardMaterial({color:'#231f25',metalness:.12,roughness:.56}));
    innerFrame.position.z=.03; frame.add(innerFrame);
    const mat=new THREE.MeshBasicMaterial({color:'#fffefa',side:THREE.DoubleSide,toneMapped:false});
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024;
    drawPoster(canvas.getContext('2d'),film,768,1024);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    mat.map=tex;mat.needsUpdate=true;
    const surface=new THREE.Mesh(new THREE.PlaneGeometry(3.22,4.66),mat);
    surface.position.z=.142;surface.name=`ClickPoster-${film.id}`;surface.userData.filmId=film.id;
    frame.add(surface);

    // Gentle upper highlight without extra point lights per poster.
    const trim=new THREE.Mesh(
      new THREE.BoxGeometry(2.7,0.055,0.08),
      new THREE.MeshBasicMaterial({color:'#e0bb81',toneMapped:false})
    );
    trim.position.set(0,2.48,0.10);frame.add(trim);

    posterGroup.add(frame);
    posters.push({film,root:frame,surface,x:film.x,z:film.z});
  }

  const modal=elem('div',document.body,undefined,'cinema-info-overlay');
  modal.hidden=true;
  modal.style.cssText='position:fixed;inset:0;z-index:115;background:#07070cc2;display:none;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;color:#f8efe2;font:15px/1.6 system-ui,sans-serif';
  const card=elem('section',modal,undefined,'cinema-info-card');
  card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','영화관 안내');
  card.style.cssText='box-sizing:border-box;width:min(610px,95vw);max-height:88vh;overflow:auto;padding:24px;border-radius:18px;border:1px solid #d8bd87;background:linear-gradient(160deg,#312639,#141a27);box-shadow:0 18px 70px #000b';
  const title=elem('h2',card);title.style.cssText='margin:0 0 12px;font-size:23px';
  const content=elem('div',card);const buttons=elem('div',card);
  buttons.style.cssText='display:flex;flex-wrap:wrap;gap:9px;margin-top:20px';
  let previousFocus=null, wave=null, guide=null;
  const raycaster=new THREE.Raycaster();const ndc=new THREE.Vector2();
  function button(text,callback,quiet=false){const b=elem('button',buttons,text);b.type='button';b.style.cssText=`padding:10px 14px;border:1px solid #edcf9b;border-radius:10px;background:${quiet?'#35394a':'#f1d6ab'};color:${quiet?'#fff6e6':'#221c28'};cursor:pointer;font-weight:700`;b.addEventListener('click',callback);return b;}
  function clear(){content.replaceChildren();buttons.replaceChildren();}
  function textBlock(label,value){const p=elem('p',content);p.style.margin='9px 0';const b=document.createElement('strong');b.textContent=label+'  ';p.append(b,document.createTextNode(value));}
  function open(){if(!modal.hidden)return;previousFocus=document.activeElement;modal.hidden=false;modal.style.display='flex';}
  function close(){modal.hidden=true;modal.style.display='none';wave=null;previousFocus?.focus?.({preventScroll:true});previousFocus=null;}
  modal.addEventListener('pointerdown',e=>{if(e.target===modal)close();});
  function showFilm(id){const film=CINEMA_FILMS.find(f=>f.id===id);if(!film)return false;open();clear();title.textContent='🎞️ '+film.title;
    textBlock('원제',film.original);textBlock('개봉',String(film.year)+'년');textBlock('감독',film.director);textBlock('제작',film.production);
    textBlock('영화 세계 체험',film.synopsis);
    const details=elem('details',content);
    details.style.cssText='border-top:1px solid #ffffff22;margin-top:12px;padding-top:9px';
    const summary=elem('summary',details,'제작 정보와 권리 안내');
    summary.style.cssText='cursor:pointer;color:#edcf9b;font-size:13px';
    const info=elem('p',details);
    info.style.cssText='margin:10px 0 0;color:#d7d6d5;font-size:12px;line-height:1.55';
    info.textContent=`${film.rights} 포스터 이미지는 프로젝트에서 직접 그린 창작 그래픽입니다. 이 작품은 비공식 학습용 팬 프로젝트이며 권리자의 공식 허가나 제휴를 의미하지 않습니다.`;
    button('이 영화 세계로 가는 길 안내',()=>{guide={id:film.id,until:performance.now()+11000};onGuide(film);close();});
    button('공식 영화 정보',()=>window.open(film.official,'_blank','noopener,noreferrer'),true);
    button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});return true;
  }
  function showStaff(id){const staff=STAFF.find(s=>s.id===id);if(!staff)return false;open();clear();title.textContent=`🎟️ ${staff.name} · ${staff.job}`;textBlock('직원',staff.greet);
    wave={id:staff.id,until:performance.now()+1800};
    if(staff.film){
      button(`${staff.job} 영화 안내`,()=>showFilm(staff.film));
      button('관람 및 디렉터 렌즈 안내',()=>showGuide('이 상영관의 빨간 문 앞에서 E를 누르세요. 영화 속 입체 무대가 자동으로 펼쳐지고 잠시 후 영화 세계로 입장합니다. 3D 그래픽스 실험은 상영관 안의 옵션 또는 O키에서 선택할 수 있어요.'));
    }else if(id==='ticket'){
      button('상영 중인 영화 3편 보기',()=>showList());
      button('추천 영화 안내',()=>showFilm(CINEMA_FILMS[Math.floor(Date.now()/86400000)%CINEMA_FILMS.length].id));
    }else if(id==='guide'){
      button('영화 세계 이동 방법',()=>showGuide('로비 뒤쪽 SCREEN 1~3 상영관 문에서 E키를 눌러 입장해요. 상영관에서 입체 필름이 펼쳐지면 자동으로 영화 속에 입장합니다. 직접 관찰하려면 옵션 또는 O키를 눌러 자동 입장을 잠시 멈추고 3D 디렉터 렌즈를 사용할 수 있어요. 주요 NPC에게 E로 말을 걸 수 있습니다.'));
      button('펫과 카메라 사용법',()=>showGuide('P키로 펫을 선택하고, H키로 주변 NPC·장소·소품을 탐색해요. O키로 영화 장면 촬영, R키로 영화관 복귀가 가능합니다.'));
    }else{
      button('간식 위치 안내',()=>showGuide('팝콘과 음료는 스낵바 오른쪽 진열대에 있어요. 가까이 가면 E로 집고, F로 사용하며 I로 가방을 볼 수 있어요.'));
      button('영화 입장 전 안내',()=>showGuide('입장하기 전에 펫을 선택하고 매표소에서 영화를 추천받아 보세요. 포스터를 누르면 제작 정보와 공식 영화 링크가 열려요.'));
    }
    button('전체 영화 포스터 정보',showList,true);button('대화 마치기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});return true;
  }
  function showGuide(message){open();clear();title.textContent='영화관 직원 안내';textBlock('안내',message);button('다른 영화 보기',showList);button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});}
  function showList(){open();clear();title.textContent='상영 중인 영화';textBlock('안내','원하는 영화 포스터 정보를 선택해 보세요.');for(const film of CINEMA_FILMS)button(`${film.title} (${film.year})`,()=>showFilm(film.id));button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});}
  function showMemoryGallery(){
    open();clear();gallery.refresh(true);title.textContent='CINEVERSE · 나의 영화 추억';
    const summary=gallery.summary();
    const archive=gallery.data();
    textBlock('로비 추억 전시', '영화 세계에서 직접 만든 추억이 이 벽에 모여.');
    for(const item of summary){
      textBlock(item.label,`방문 ${item.visits}곳 · 공동 활동 ${item.moments}/4 · 사진 ${item.photos}장`);
      const memories=(archive?.activities??[]).filter(a=>a.world===item.world).slice(-4);
      if(memories.length){
        const line=elem('div',content);
        line.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:11px';
        for(const entry of memories){
          const chip=elem('span',line,resolveCompanionChoice(item.world,entry.id)?.memory??'함께한 추억');
          chip.style.cssText='font-size:12px;background:#f3cfac18;padding:5px 8px;border:1px solid #f3cfac55;border-radius:7px';
        }
      }
    }
    const photos=(archive?.photos??[]).filter(item=>item.image).slice(-3).reverse();
    if(photos.length){
      textBlock('내가 찍은 장면','최근 촬영한 영화 장면');
      const shots=elem('div',content);
      shots.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px';
      for(const photo of photos){
        const figure=elem('figure',shots);figure.style.cssText='margin:0;min-width:0';
        const image=elem('img',figure);image.src=photo.image;
        image.alt=photo.name;image.loading='lazy';
        image.style.cssText='display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:7px';
        const label=elem('figcaption',figure,photo.name);
        label.style.cssText='font-size:11px;color:#ded6cf;margin-top:5px';
      }
    }
    textBlock('둘러보기','주민과 공동 활동을 진행하면 벽의 숫자도 바뀌어. J키로 여행 앨범에서 세부 기록을 볼 수 있어.');
    button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});
    return true;
  }
  function nearest(pos){let result=null,best=4.6;
    const galleryDistance=gallery.nearest(pos);
    if(galleryDistance!==null && galleryDistance<best){
      best=galleryDistance;
      result={label:'E · 영화 추억 전시 보기',distance:best,run:showMemoryGallery};
    }
    for(const s of STAFF){const d=Math.hypot(pos.x-s.x,pos.z-s.z);if(d<best){best=d;result={label:`E · ${s.name} ${s.job}와 대화`,distance:d,run:()=>showStaff(s.id)}};}
    for(const p of posters){const d=Math.hypot(pos.x-p.x,pos.z-p.z);if(d<Math.min(best,3.35)){best=d;result={label:`E · ${p.film.title} 포스터 정보`,distance:d,run:()=>showFilm(p.film.id)}};}
    return result;
  }
  function handleClick(x,y,camera,element){if(!modal.hidden || !lobby.visible)return false;
    const rect=element.getBoundingClientRect();
    ndc.set(((x-rect.left)/rect.width)*2-1,-((y-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(ndc,camera);raycaster.far=65;
    const intersections=raycaster.intersectObjects(posters.map(p=>p.surface),false);
    return intersections.length?showFilm(intersections[0].object.userData.filmId):false;
  }
  function handleKey(e){
    if(modal.hidden)return false;
    if(e.code==='Escape'||e.code==='KeyE'){if(!e.repeat)close();return true;}
    if(e.code==='Enter'||e.code==='Space'){
      if(!e.repeat && document.activeElement?.tagName==='BUTTON') document.activeElement.click();
      return true;
    }
    if(e.code.startsWith('Key')||e.code.startsWith('Arrow'))return true;
    return false;
  }
  const staffActors=lobby.userData.cinemaStaff??[];
  let lastGalleryUpdate=-Infinity;
  function update(time){
    if(!lobby.visible)return;
    if(time-lastGalleryUpdate>1){gallery.refresh();lastGalleryUpdate=time;}
    const now=performance.now();
    for(const actor of staffActors){
      const active=wave?.id===actor.id&&wave.until>now;
      if(actor.arm)actor.arm.rotation.z=active ? -.9+.14*Math.sin(time*11):0;
      if(actor.group)actor.group.rotation.y=(actor.baseYaw??0)+(active ? Math.sin(time*3)*.11:0);
    }
    if(guide&&guide.until<now)guide=null;
    for(const poster of posters){const active=guide?.id===poster.film.id;poster.root.scale.setScalar(active?1+.02*Math.sin(time*9):1);}
  }
  return {nearest,showFilm,showStaff,showMemoryGallery,
    setMemoryGallerySource:fn=>gallery.setSource(fn),handleClick,handleKey,close,update,
    get openNow(){return !modal.hidden;},get posters(){return posters;}};
}
