import * as THREE from 'three';
import { SCREENING_FILMS, makeFilmMiniature } from './cinema-miniatures.js';
import { SCREENING_SHOTS, SCREENING_TOUR, shotPose, mixShotPoses } from './cinema-shot-director.js';
import { GLASSES_SEQUENCE, glassesBeat } from './cinema-glasses-flow.js';
import { createCinemaSeatedAvatar } from './cinema-seated-avatar.js';

/**
 * An actual real-time 3D screening auditorium, entered via the three doors
 * behind the cinema lobby. The film screen becomes a stage for original 3D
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
function buildPosterTexture(film,frame=0) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  const palettes={wizard:['#151a36','#655174','#f0bd78'],mario:['#408bbd','#9dcfea','#ffbd87'],frozen:['#1d547e','#83c9e0','#e3f6ff']};
  const [top,bottom,accent]=palettes[film.id];
  const background=c.createLinearGradient(0,0,0,512);background.addColorStop(0,top);background.addColorStop(1,bottom);
  c.fillStyle=background;c.fillRect(0,0,1024,512);
  c.globalAlpha=.14;c.fillStyle='#fff';
  for(let i=0;i<36;i++) {const x=(i*73+41+frame*22)%1024,y=(i*137+19+frame*13)%410;c.fillRect(x,y,3+(i%4)*2,3+(i%4)*2);}c.globalAlpha=1;
  c.save();c.translate(510,310);
  if(film.id==='wizard') {
    c.fillStyle='#151927';c.fillRect(-270,-12,540,200);
    for(const [x,y,h] of [[-210,-170,245],[-92,-240,315],[104,-220,290],[226,-148,222]]) {
      c.fillRect(x,y,55,h);c.beginPath();c.moveTo(x-20,y);c.lineTo(x+27,y-82);c.lineTo(x+76,y);c.fill();
    }
    c.fillStyle=accent;for(const x of [-180,-60,150,247])c.fillRect(x,0,14,31);
  } else if(film.id==='mario') {
    c.fillStyle='#f3c2d2';c.fillRect(-250,-70,500,245);
    for(const x of [-235,180]) {c.beginPath();c.arc(x,4,62,0,Math.PI*2);c.fill();c.fillStyle='#d94c6f';c.beginPath();c.moveTo(x-70,-15);c.lineTo(x,-135);c.lineTo(x+70,-15);c.fill();c.fillStyle='#f3c2d2';}
    c.fillStyle='#d65a79';c.beginPath();c.moveTo(-300,-70);c.lineTo(0,-210);c.lineTo(300,-70);c.fill();
    c.fillStyle='#49384b';c.fillRect(-33,60,66,114);
  } else {
    c.fillStyle='#8dd5ea';c.fillRect(-220,-60,440,240);c.fillStyle='#c3f0ff';
    for(const x of [-240,-115,110,240]) {c.beginPath();c.moveTo(x-45,-50);c.lineTo(x,-250);c.lineTo(x+45,-50);c.fill();}
    c.beginPath();c.moveTo(-290,-63);c.lineTo(0,-185);c.lineTo(290,-63);c.fill();
    c.fillStyle='#235c84';c.fillRect(-42,42,84,136);
  }
  c.restore();
  // A short self-authored 2D animated film loop, not a single frozen poster:
  // Harry Potter's broom glides, Mario jumps, and Frozen's snowflakes sweep
  // across the illustrated scene.  The 3D meshes are still hidden at this time.
  const phase=frame%4;
  c.save();
  if(film.id==='wizard'){
    const px=235+phase*110,py=234-Math.sin(phase*Math.PI/3)*40;
    c.strokeStyle='#edd6a4';c.lineWidth=6;
    c.beginPath();c.moveTo(px-48,py+21);c.lineTo(px+40,py-12);c.stroke();
    c.fillStyle='#131724';c.beginPath();c.ellipse(px,py-12,24,36,-.25,0,Math.PI*2);c.fill();
    c.fillStyle='#f6d88a';
    for(let i=0;i<5;i++)c.fillRect(px-58-i*18,py+3+i*3,5,5);
  }else if(film.id==='mario'){
    const px=254+phase*115,py=272-Math.sin(phase*Math.PI/3)*49;
    c.fillStyle='#3b4c91';c.fillRect(px-18,py+18,38,42);
    c.fillStyle='#e34d54';c.fillRect(px-22,py-19,44,35);
    c.beginPath();c.arc(px,py-24,28,Math.PI,2*Math.PI);c.fill();
    c.fillStyle='#f9d0a9';c.fillRect(px-13,py-10,26,26);
    c.fillStyle='#fbe8bf';c.fillRect(px+40,py-42,18,18);
  }else{
    c.strokeStyle='#d9f9ff';c.lineWidth=4;c.globalAlpha=.7;
    for(let i=0;i<8;i++){
      const x=135+(i*103+phase*37)%760;
      const y=90+(i*61+phase*13)%260;
      c.beginPath();c.moveTo(x-11,y);c.lineTo(x+11,y);
      c.moveTo(x,y-11);c.lineTo(x,y+11);c.stroke();
    }
    c.globalAlpha=1;
  }
  c.restore();
  const fade=c.createLinearGradient(0,280,0,512);fade.addColorStop(0,'#08090a00');fade.addColorStop(1,'#08070be8');
  c.fillStyle=fade;c.fillRect(0,270,1024,242);
  c.textAlign='center';c.fillStyle='#fff8e9';c.font='bold 68px Arial';c.fillText(film.english,512,444,920);
  c.font='24px Arial';c.fillStyle='#fff4e0';c.fillText('CINEVERSE  ·  LIVING FILM  ·  2D → 3D',512,482);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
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
      #cv-screening-ui .screening-brand{font-weight:900;letter-spacing:.15em;color:#f4daaa;font-size:12px;white-space:nowrap}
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
      #cv-screening-ui .screening-vision{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .22s ease;background:linear-gradient(90deg,rgba(222,40,72,.13),transparent 45%,rgba(50,202,233,.12));mix-blend-mode:screen}
      #cv-screening-ui .screening-vision[data-on="true"]{opacity:1}
      #cv-screening-ui .screening-panel h3{font-size:16px;letter-spacing:.03em;margin:0 0 6px;color:#ffe5b9}
      #cv-screening-ui .screening-note{font-size:11px;color:#c8bed3;margin:0 0 14px}
      #cv-screening-ui .screening-label{font-size:11px;color:#dfcfae;margin:14px 0 6px;font-weight:700}
      #cv-screening-ui .screening-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      #cv-screening-ui .screening-grid button{padding:8px 3px;font-size:11px}
      #cv-screening-ui .screening-toggle{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      #cv-screening-ui input[type="range"]{width:100%;accent-color:#f1bf79;cursor:pointer}
      #cv-screening-ui .screening-enter{background:linear-gradient(120deg,#b6665c,#9a6289)!important;color:white!important;font-weight:800;padding:12px 7px;width:100%;border-color:#ffe2aaad;margin-top:13px}
      #cv-screening-ui .screening-bottom{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);max-width:90vw;text-align:center;background:#11111bdc;border:1px solid #cdb89a44;border-radius:10px;padding:9px 14px;white-space:normal;font-size:12px;color:#f4e4cd;pointer-events:none}
      #cv-screening-ui .screening-state{font-size:11px;color:#bfc9cf;margin-top:9px}
      #cv-screening-ui .screening-close{color:#ffe8dd;background:#4b2d35}
      #cv-screening-ui .screening-compare-labels{position:absolute;left:6%;right:6%;bottom:70px;display:flex;justify-content:space-between;gap:10px;pointer-events:none}
      #cv-screening-ui .screening-compare-labels[hidden]{display:none!important}
      #cv-screening-ui .screening-compare-labels span{border:1px solid #f5dfad6a;border-radius:8px;padding:5px 9px;background:#100e17de;color:#ffe3b3;font-size:11px;font-weight:700}
      #cv-screening-ui button[data-action="compare"][data-active="true"]{background:#8a4e65;border-color:#ffe1a6}

      @media(max-width:800px){#cv-screening-ui .screening-top{top:6px;left:6px;right:6px;transform:none;width:auto;flex-wrap:wrap;justify-content:center;padding:7px;gap:5px}#cv-screening-ui .screening-brand{font-size:10px}#cv-screening-ui .screening-top button{padding:5px 8px;font-size:11px}#cv-screening-ui .screening-panel{top:104px;right:6px;width:min(236px,47vw);padding:10px;max-height:calc(100dvh - 160px)}#cv-screening-ui .screening-panel h3{font-size:13px}#cv-screening-ui .screening-bottom{bottom:6px;font-size:10px}}
    `;document.head.append(style);
  }
  const wrap=document.createElement('section');wrap.id='cv-screening-ui';wrap.hidden=true;
  wrap.innerHTML=`
  <header class="screening-top" aria-label="상영관 영화 선택">
    <span class="screening-brand">CINEVERSE · SCREENING ROOM</span>
    <nav class="screening-films">${SCREENING_FILMS.map((f,i)=>`<button data-film="${f.id}" title="${i+1} 키로 선택">${i+1}. ${f.title}</button>`).join('')}</nav>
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
    <div class="screening-state" data-state>화면 속 2D 필름이 실제 3D 지형으로 펼쳐져요.</div>
  </aside>
  <div class="screening-vision" data-vision data-on="false" aria-hidden="true"></div>
  <div class="screening-quick" data-quick-ui><span data-guide>좌석에 앉아 2D 영화를 관람해요.</span><button data-action="glasses">🥽 3D 안경 착용</button><button data-action="options">부가 기능</button><button data-action="enter">영화 속 입장</button></div>
  <div class="screening-compare-labels" data-compare-labels hidden><span>원본 · PBR</span><span data-compare-right>와이어프레임</span></div>
  <footer class="screening-bottom">착석 → 2D 영화 → 3D 안경 → 입체 팝업 → 영화 속 이동 · 안경 V · 옵션 O · Esc 로비</footer>`;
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
  const films={};
  for(const film of SCREENING_FILMS){
    const sceneModel=makeFilmMiniature(film.id);scene.add(sceneModel.group);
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
    films[film.id]={...sceneModel,frames:[0,1,2,3].map(frame=>buildPosterTexture(film,frame)),progress:progressMarkers};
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
  const glassButton=ui.querySelector('[data-action="glasses"]');
  const vision=ui.querySelector('[data-vision]');
  let active=false,current='wizard',lens='final',time=0,reveal=0,fade=0;
  let comparison=false,shot='wide',tour=null;
  let night=false,lighting=true,shadows=true,materials=true,weather=true,rotate=false;
  let distance=19,yaw=0,pitch=.08,drag=null,entry=false;
  let advancedOpen=false, autoEnterArmed=false;
  let appearanceReader=()=>({});
  let seatedAvatar=null, glassesAt=null, fastEntryRequested=false, userMovedCamera=false;
  let filmFrame=-1;
  let effectAge=Infinity;
  const pulseMaterial=new THREE.MeshBasicMaterial({color:'#fff4c2',transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false});
  const pulse=new THREE.Mesh(new THREE.TorusGeometry(.7,.035,8,42),pulseMaterial);
  pulse.name='Film-specific interactive 3D spell, impact or ice wave';
  pulse.rotation.x=-Math.PI/2;pulse.position.set(0,1.58,-13.8);pulse.visible=false;
  scene.add(pulse);
  const cameraTarget=new THREE.Vector3(0,3.5,-14.2);
  const introTime=1.15;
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
    if(!active||entry||glassesAt!==null)return false;
    glassesAt=time;
    status.textContent='캐릭터가 3D 안경을 들어 착용하는 중…';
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
    const faceView=new THREE.Vector3(-4.25,2.20,-1.9);
    const faceLook=new THREE.Vector3(-1.75,1.55,1.86);
    const popView=new THREE.Vector3(-4.0,3.15,6.45);
    const popLook=new THREE.Vector3(0,3.25,-15.35);
    const towardFace=glassesAt!==null
      ? THREE.MathUtils.smoothstep(beat.glasses,0,.62) : 0;
    const towardFilm=glassesAt!==null
      ? THREE.MathUtils.smoothstep(beat.reveal,0,.75) : 0;
    const pos=from.lerp(faceView,towardFace).lerp(popView,towardFilm);
    const target=fromLook.lerp(faceLook,towardFace).lerp(popLook,towardFilm);
    const k=1-Math.exp(-Math.min(Math.max(dt,0),.05)*5.2);
    camera.position.lerp(pos,k);
    camera.lookAt(target);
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
  function select(id){
    if(!films[id])return;
    current=id;time=0;reveal=0;fade=0;entry=false;requestedWorld=null;effectAge=Infinity;pulse.visible=false;
    glassesAt=null;fastEntryRequested=false;userMovedCamera=false;filmFrame=-1;
    vision.dataset.on='false';if(glassButton)glassButton.hidden=false;
    tour=null;
    for(const f of Object.values(films)) f.group.visible=false;
    art.material.map=films[id].frames[0];art.material.needsUpdate=true;art.visible=true;art.material.opacity=1;
    filmFill.color.set(filmById(id).accent);
    status.textContent='좌석에 앉아 먼저 평면 2D 영화를 관람합니다…';
    if(advancedOpen)wear3DGlasses();
    refreshProgress();applyLens();decorateButtons();
  }
  function applyVisualToggles(){
    projector.intensity=lighting?(night?8.5:19):0;
    filmFill.intensity=lighting?(night?2.3:4.1):0;
    ambient.intensity=lighting?(night?.15:.45):.12;
    hemisphere.intensity=lighting?(night?.22:.53):.14;
    projector.castShadow=lighting&&shadows;
    scene.background.set(night?'#060912':'#100e17');
    scene.fog.color.copy(scene.background);
    projectorBeam.visible=lighting&&lens==='final';
    films.frozen.group.getObjectByName('Floating snow crystals').visible=weather;
    const golden=films.wizard.group.getObjectByName('Golden magic particles');if(golden)golden.visible=weather;
    applyLens();decorateButtons();
  }
  function open(id='wizard') {
    if(!films[id])id='wizard';
    active=true;entry=false;comparison=false;compareLabels.hidden=true;tour=null;shot='wide';
    lens='final';night=false;lighting=true;shadows=true;materials=true;weather=true;rotate=false;
    autoEnterArmed=true;setAdvancedOpen(false);
    updateShotPose(shotPose('wide'));
    ui.hidden=false;document.body.dataset.screeningRoom='open';
    rebuildSeatedPlayer();
    select(id);applyVisualToggles();updateCamera();
    camera.position.set(-5.3,3.0,8.0);camera.lookAt(0,3.7,-15.8);
    status.textContent='캐릭터가 객석에 앉아 2D 영화를 관람합니다…';
  }
  function close(){
    if(!active)return;
    active=false;entry=false;requestedWorld=null;tour=null;comparison=false;compareLabels.hidden=true;
    autoEnterArmed=false;setAdvancedOpen(false);
    seatedAvatar?.dispose();seatedAvatar=null;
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
    if(!active||entry)return;
    // Even the skip button never bypasses the 3D-glasses reveal: it only
    // shortens the wait once the player has put them on.
    const beat=glassesBeat(time,glassesAt);
    if(!beat.glassesOn||beat.reveal<.96){
      fastEntryRequested=true;
      wear3DGlasses();
      status.textContent='3D 안경을 쓰고 입체 장면이 펼쳐지면 들어갑니다…';
      return;
    }
    autoEnterArmed=false;fastEntryRequested=false;
    entry=true;fade=0;tour=null;comparison=false;compareLabels.hidden=true;
    setAdvancedOpen(false);
    status.textContent='3D 필름 속으로 카메라가 빨려 들어갑니다…';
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
    if(button.dataset.film)select(button.dataset.film);
    else if(button.dataset.lens)setLens(button.dataset.lens);
    else if(button.dataset.toggle)toggle(button.dataset.toggle);
    else if(button.dataset.shot)setShot(button.dataset.shot);
    else if(button.dataset.action==='close')close();
    else if(button.dataset.action==='options')toggleOptions();
    else if(button.dataset.action==='glasses')wear3DGlasses();
    else if(button.dataset.action==='resume')resumeScreening();
    else if(button.dataset.action==='compare')toggleComparison();
    else if(button.dataset.action==='tour')startTour();
    else if(button.dataset.action==='reset'){rotate=false;setShot('wide');}
    else if(button.dataset.action==='replay')select(current);
    else if(button.dataset.action==='effect')triggerFilmEffect();
    else if(button.dataset.action==='enter')enter();
  });
  zoom.addEventListener('input',()=>{userMovedCamera=true;openOptions();tour=null;shot='custom';distance=Number(zoom.value);updateCamera();decorateButtons();});
  canvas.addEventListener('pointerdown',e=>{if(!active)return;userMovedCamera=true;autoEnterArmed=false;tour=null;shot='custom';drag={x:e.clientX,y:e.clientY};decorateButtons();});
  window.addEventListener('pointerup',()=>{drag=null;});
  canvas.addEventListener('pointermove',e=>{
    if(!active||!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};
    yaw=Math.max(-1.1,Math.min(1.1,yaw-dx*.005));
    pitch=Math.max(-.25,Math.min(.63,pitch+dy*.004));updateCamera();
  });
  canvas.addEventListener('wheel',e=>{
    if(!active)return;e.preventDefault();userMovedCamera=true;autoEnterArmed=false;
    distance=THREE.MathUtils.clamp(distance+Math.sign(e.deltaY)*1.1,9,29);
    zoom.value=String(distance);updateCamera();
  },{passive:false});
  function handleKey(event){
    if(!active)return false;
    if(event.code==='Escape'){close();return true;}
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
    // The cinema is FLAT until the character physically puts the 3D glasses
    // on. Starting a director experiment manually also plays that action.
    if(autoEnterArmed&&glassesAt===null&&time>=GLASSES_SEQUENCE.twoDSeconds)
      wear3DGlasses();
    const beat=glassesBeat(time,glassesAt);
    reveal=beat.reveal;
    seatedAvatar?.update(dt,time,beat.glasses);
    if(guide)guide.textContent=beat.phase==='seating'?'캐릭터가 좌석에 앉는 중…':
      beat.phase==='flat-film'?'스크린에서 평면 2D 영화가 재생 중이에요':
      beat.phase==='wearing-glasses'?'3D 안경을 쓰면 화면이 입체적으로 바뀌어요':
      beat.phase==='pop-out'?'2D 영화 속 건물들이 실제 3D 공간으로 튀어나와요!':
      '잠시 뒤 영화 세계로 들어갑니다';
    if(glassButton)glassButton.hidden=glassesAt!==null;
    vision.dataset.on=beat.glasses>.6&&beat.reveal<.8?'true':'false';
    const currentModel=films[current];
    const rise=THREE.MathUtils.smoothstep(reveal,0,1);
    currentModel.group.visible=reveal>.001;
    currentModel.group.scale.set(.35+.65*rise,Math.max(.025,rise),.35+.65*rise);
    currentModel.group.position.z=-18.2+3.1*rise;
    if(reveal>.001)currentModel.animate(time,rise);
    // Genuine 2D moving frames play on the flat screen before the glasses;
    // the existing miniatures are not rendered until after wearing them.
    if(glassesAt===null||!beat.glassesOn){
      const nextFrame=Math.floor(time*2.4)%currentModel.frames.length;
      if(nextFrame!==filmFrame){filmFrame=nextFrame;art.material.map=currentModel.frames[filmFrame];art.material.needsUpdate=true;}
    }
    art.material.opacity=glassesAt===null?1:1-THREE.MathUtils.smoothstep(reveal,.04,.82);
    art.visible=art.material.opacity>.003;
    if(beat.phase==='three-dimensional'&&!entry&&!tour)status.textContent=autoEnterArmed
      ? filmById(current).title+' 3D 필름 · 잠시 뒤 자동으로 영화 세계에 입장합니다'
      : filmById(current).title+' 3D 필름 · 디렉터 렌즈와 카메라를 관찰해보세요';
    setCinematicCamera(dt,beat);
    if(effectAge<1.15){
      effectAge+=dt;
      pulse.visible=effectAge<1.15;
      pulse.scale.setScalar(.30+effectAge*2.9);
      pulse.material.opacity=Math.max(0,.68*(1-effectAge/1.15));
      pulse.rotation.z+=dt*.85;
    }
    if(!entry&&((autoEnterArmed&&beat.ready)||(fastEntryRequested&&reveal>.96))) enter();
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
      camera.position.lerp(new THREE.Vector3(0,3.8,-10.7),.10+k*.11);
      camera.lookAt(0,3,-17);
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
    open,close,handleKey,update,render,select,enter,triggerFilmEffect,
    setProgressReader(reader){ if(typeof reader==='function') progressReader=reader; },
    setAppearanceReader(reader){ if(typeof reader==='function') appearanceReader=reader; },
    wear3DGlasses,
    get screeningPhase(){return glassesBeat(time,glassesAt).phase;},
    get seatedPlayer(){return seatedAvatar?.root??null;},
    setShot,startTour,toggleComparison,
    get openNow(){return active;},get selectedFilm(){return current;},
    get lens(){return lens;},get scene(){return scene;},
    get comparing(){return comparison;},get shot(){return shot;},get touring(){return !!tour;},
  };
}
