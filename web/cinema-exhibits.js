import * as THREE from 'three';

// All poster artwork here is newly drawn on Canvas; no film poster scans or
// externally hosted copyrighted pictures are loaded by the project.
export const CINEMA_FILMS = Object.freeze([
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
    synopsis: '버섯 왕국에서 모험을 시작한 마리오와 친구들. 점프 코스를 돌파하고 레인보우 로드 카트에 도전해 봐.',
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

const STAFF = [
  { id:'ticket', name:'지우', job:'매표소 직원', x:-17.3, z:10.4, greet:'어서 오세요! 원하시는 영화의 상영관을 안내해 드릴게요.' },
  { id:'guide', name:'하린', job:'영화관 안내 직원', x:-13.7, z:10.4, greet:'처음 오셨나요? 영화 속 이야기를 시작하는 방법을 알려 드릴게요.' },
  { id:'snack', name:'민서', job:'스낵바 직원', x:15.4, z:10.4, greet:'영화 보기 전에 간식은 어떠세요? 로비 소품과 펫 이야기도 들려드릴게요.' },
];

function drawPoster(ctx, film, w, h) {
  const grad = ctx.createLinearGradient(30, 0, w - 30, h);
  grad.addColorStop(0, '#111423'); grad.addColorStop(.56, film.color); grad.addColorStop(1, '#14121f');
  ctx.fillStyle = grad; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#ffffff0c';
  for(let i=0;i<27;i++){const x=(i*137+29)%w,y=(i*211+17)%h;ctx.beginPath();ctx.arc(x,y,7+i%6*3,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle = '#f6e7c9';ctx.lineWidth=7;ctx.strokeRect(27,27,w-54,h-54);
  ctx.fillStyle = '#f3e6d1';ctx.textAlign='center';ctx.font='bold 30px Arial';
  ctx.fillText('MOVIE WORLDS · SCREEN COLLECTION',w/2,94,w-85);
  ctx.save();ctx.translate(w/2,h*.44);ctx.strokeStyle=film.accent;ctx.fillStyle=film.accent;ctx.lineWidth=12;ctx.lineCap='round';
  if(film.symbol==='wand') {
    ctx.rotate(-.5);ctx.fillRect(-13,-170,26,300);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*110,Math.sin(a)*110);ctx.lineTo(Math.cos(a)*155,Math.sin(a)*155);ctx.stroke();}
  } else if(film.symbol==='lantern') {
    ctx.fillRect(-95,-100,190,170);ctx.strokeRect(-110,-120,220,215);
    ctx.beginPath();ctx.moveTo(-95,-120);ctx.lineTo(0,-210);ctx.lineTo(95,-120);ctx.stroke();
    ctx.fillStyle='#ffbd77';ctx.fillRect(-50,-70,100,115);
    for(let i=-3;i<=3;i++){ctx.beginPath();ctx.arc(i*47,180,14,0,Math.PI*2);ctx.fill();}
  } else if(film.symbol==='orb') {
    for(const [x,y,c] of [[0,0,'#f8d772'],[-125,-90,'#a2daf4'],[140,-100,'#f7aabb'],[-110,135,'#94daae'],[120,125,'#b9a9f9']]) {
      ctx.beginPath();ctx.fillStyle=c;ctx.arc(x,y,77,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffffff99';ctx.stroke();
    }
  } else if(film.symbol==='star') {
    ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2===0?205:95;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();
    ctx.strokeStyle='#fff5bf';ctx.lineWidth=15;ctx.stroke();
  } else {
    for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.save();ctx.rotate(a);ctx.fillRect(-9,-210,18,420);for(const k of [-1,1]){ctx.save();ctx.translate(0,k*128);ctx.rotate(k*.55);ctx.fillRect(-7,-55,14,110);ctx.restore();}ctx.restore();}
    ctx.beginPath();ctx.arc(0,0,33,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle='#fff7eb';ctx.font='bold 54px "Malgun Gothic",sans-serif';ctx.fillText(film.title,w/2,h-210,w-85);
  ctx.font='32px Arial';ctx.fillStyle='#ffe9c3';ctx.fillText(`${film.original}  ·  ${film.year}`,w/2,h-146,w-85);
  ctx.font='26px Arial';ctx.fillStyle='#fdf6ea';ctx.fillText('가까이에서 E  ·  포스터 클릭',w/2,h-76,w-70);
}

function elem(tag, parent, text, className) {
  const node=document.createElement(tag); if(className) node.className=className;
  if(text!==undefined)node.textContent=text;parent.append(node);return node;
}

export function createCinemaExhibits(lobby, { onGuide = () => {} } = {}) {
  const posters=[];
  const posterGroup=new THREE.Group(); posterGroup.name='CinemaExhibitionWall';lobby.add(posterGroup);
  for(const film of CINEMA_FILMS){
    const frame=new THREE.Group();frame.name=`Poster-${film.id}`;
    frame.position.set(film.x,4.2,film.z);
    frame.rotation.y=film.side==='left'?Math.PI/2:-Math.PI/2;
    const backing=new THREE.Mesh(new THREE.BoxGeometry(3.63,5.02,.18),new THREE.MeshStandardMaterial({color:'#c4ac86',metalness:.72,roughness:.28}));
    frame.add(backing);
    const mat=new THREE.MeshBasicMaterial({color:'#fffefa',side:THREE.DoubleSide,toneMapped:false});
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024;
    drawPoster(canvas.getContext('2d'),film,768,1024);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    mat.map=tex;mat.needsUpdate=true;
    const surface=new THREE.Mesh(new THREE.PlaneGeometry(3.26,4.68),mat);
    surface.position.z=.102;surface.name=`ClickPoster-${film.id}`;surface.userData.filmId=film.id;
    frame.add(surface);posterGroup.add(frame);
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
    textBlock('줄거리·게임 체험',film.synopsis);textBlock('권리 안내',film.rights);
    textBlock('프로젝트 안내','이 포스터는 직접 제작한 창작 그래픽입니다. MOVIE WORLDS는 비공식 학습용 팬 프로젝트이며 권리자와 제휴하거나 공식 허가를 받은 작품이 아닙니다. 영화 정보와 저작권 표시는 이용 허락을 대신하지 않습니다.');
    button('공식 영화 정보',()=>window.open(film.official,'_blank','noopener,noreferrer'));
    button('상영관 위치 안내',()=>{guide={id:film.id,until:performance.now()+11000};onGuide(film);close();});
    button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});return true;
  }
  function showStaff(id){const staff=STAFF.find(s=>s.id===id);if(!staff)return false;open();clear();title.textContent=`🎟️ ${staff.name} · ${staff.job}`;textBlock('직원',staff.greet);
    wave={id:staff.id,until:performance.now()+1800};
    if(id==='ticket'){
      button('상영 중인 영화 5편 보기',()=>showList());
      button('추천 영화 안내',()=>showFilm(CINEMA_FILMS[Math.floor(Date.now()/86400000)%5].id));
    }else if(id==='guide'){
      button('영화 세계 이동 방법',()=>showGuide('포털 가까이에서 E키를 눌러 입장해요. 세계에 들어가면 Tab 지도로 이동하고, L로 스토리를 확인할 수 있어요. 주요 NPC에게 E로 말을 걸면 함께 활동하거나 길 안내를 받을 수 있어요.'));
      button('펫과 카메라 사용법',()=>showGuide('P키로 펫을 선택하고, H키로 주변 NPC·장소·소품을 탐색해요. O키로 영화 장면 촬영, R키로 영화관 복귀가 가능합니다.'));
    }else{
      button('간식 위치 안내',()=>showGuide('팝콘과 음료는 스낵바 오른쪽 진열대에 있어요. 가까이 가면 E로 집고, F로 사용하며 I로 가방을 볼 수 있어요.'));
      button('영화 입장 전 안내',()=>showGuide('입장하기 전에 펫을 선택하고 매표소에서 영화를 추천받아 보세요. 포스터를 누르면 제작 정보와 공식 영화 링크가 열려요.'));
    }
    button('전체 영화 포스터 정보',showList,true);button('대화 마치기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});return true;
  }
  function showGuide(message){open();clear();title.textContent='영화관 직원 안내';textBlock('안내',message);button('다른 영화 보기',showList);button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});}
  function showList(){open();clear();title.textContent='상영 중인 영화';textBlock('안내','원하는 영화 포스터 정보를 선택해 보세요.');for(const film of CINEMA_FILMS)button(`${film.title} (${film.year})`,()=>showFilm(film.id));button('닫기',close,true);buttons.querySelector('button')?.focus({preventScroll:true});}
  function nearest(pos){let result=null,best=4.6;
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
  function update(time){
    if(!lobby.visible)return;
    const now=performance.now();
    for(const actor of staffActors){
      const active=wave?.id===actor.id&&wave.until>now;
      if(actor.arm)actor.arm.rotation.z=active ? -.9+.14*Math.sin(time*11):0;
      if(actor.group)actor.group.rotation.y=active ? Math.sin(time*3)*.11:0;
    }
    if(guide&&guide.until<now)guide=null;
    for(const poster of posters){const active=guide?.id===poster.film.id;poster.root.scale.setScalar(active?1+.02*Math.sin(time*9):1);}
  }
  return {nearest,showFilm,showStaff,handleClick,handleKey,close,update,
    get openNow(){return !modal.hidden;},get posters(){return posters;}};
}
