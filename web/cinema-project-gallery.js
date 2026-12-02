/**
 * A compact making-of exhibit that is accessible from the physical lobby wall.
 * It is intentionally not part of the F2 menu or the general gameplay HUD.
 */
export function createCinemaProjectGallery() {
  const style = document.createElement('style');
  style.textContent = `
    #cine-project-gallery[hidden]{display:none!important}
    #cine-project-gallery{position:fixed;inset:0;z-index:155;box-sizing:border-box;
      display:grid;place-items:center;padding:16px;background:#05070cce;backdrop-filter:blur(10px)}
    #cine-project-gallery .cpg-sheet{width:min(760px,100%);max-height:88dvh;
      overflow-y:auto;box-sizing:border-box;padding:clamp(20px,4vw,30px);
      border-radius:21px;border:1px solid #c8ab795a;
      background:linear-gradient(160deg,#242b36,#171a23 70%);color:#f9f2e8;
      font:13px/1.66 system-ui,'Malgun Gothic',sans-serif;
      box-shadow:0 25px 65px #05060bc2}
    #cine-project-gallery .cpg-head{display:flex;align-items:flex-start;
      justify-content:space-between;gap:15px}
    #cine-project-gallery .cpg-eyebrow{margin:0;color:#ead09f;font-size:10px;
      font-weight:800;letter-spacing:.18em}
    #cine-project-gallery h2{font-size:clamp(20px,4vw,27px);margin:5px 0 7px}
    #cine-project-gallery .cpg-intro{margin:0 0 20px;color:#d7d3d0}
    #cine-project-gallery .cpg-close{min-height:40px;padding:7px 13px;
      border-radius:10px;border:1px solid #d6bf927d;background:#333a46;
      color:#fff7e8;cursor:pointer;font-weight:750}
    #cine-project-gallery .cpg-cards{display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
    #cine-project-gallery .cpg-card{padding:15px;border:1px solid #ffffff18;
      border-radius:14px;background:#ffffff09}
    #cine-project-gallery .cpg-card strong{display:block;color:#f3d597;
      font-size:14px;margin:0 0 5px}
    #cine-project-gallery .cpg-card p{margin:0;color:#ede7de}
    #cine-project-gallery .cpg-chapter{margin:17px 0 8px;color:#f2d397;font-size:13px;font-weight:800;letter-spacing:.02em}
    #cine-project-gallery button:focus-visible{outline:2px solid #ffe1a4;outline-offset:2px}
    @media(max-width:540px){#cine-project-gallery .cpg-cards{grid-template-columns:1fr}}
  `;
  document.head.append(style);
  const overlay=document.createElement('div');
  overlay.id='cine-project-gallery';
  overlay.hidden=true;
  overlay.innerHTML=`
    <section class="cpg-sheet" role="dialog" aria-modal="true" aria-labelledby="cpg-title" tabindex="-1">
      <div class="cpg-head"><div>
        <p class="cpg-eyebrow">CINEVERSE / MAKING OF</p>
        <h2 id="cpg-title">영화 세계를 만드는 그래픽스</h2>
      </div><button type="button" class="cpg-close" aria-label="제작 갤러리 닫기">닫기 ×</button></div>
      <p class="cpg-intro">영화관에서 세 영화의 대표 장소로 이동하며 탐험하는 3D 프로그램이다.</p>
      <h3 class="cpg-chapter">서론 · 배경과 디자인</h3>
      <div class="cpg-cards">
        <div class="cpg-card"><strong>배경 · 문제 정의</strong><p>영화에 나오는 장소를 직접 걸어 다니고 주변 인물과 대화할 수 있도록 구성했다.</p></div>
        <div class="cpg-card"><strong>아이디어 · 디자인 과정</strong><p>영화관에서 영화를 선택한 뒤 상영관을 거쳐 해당 영화 세계로 들어간다.</p></div>
        <div class="cpg-card"><strong>선행 아이디어</strong><p>영화 속 공간을 재현한 게임과 테마파크를 참고했다. 이동과 충돌, 지도는 수업 Starter Pack에서 출발했다.</p></div>
        <div class="cpg-card"><strong>사용자와 구현 범위</strong><p>키보드와 마우스로 이동하고 영화를 선택할 수 있다. 기본 탐험을 먼저 만들고 펫과 사진 기능을 추가했다.</p></div>
      </div>
      <h3 class="cpg-chapter">본론 · 구현과 그래픽스 기법</h3>
      <div class="cpg-cards">
        <div class="cpg-card"><strong>모델링 · 공간 구성</strong><p>Three.js의 도형과 GLB 모델로 건물과 소품을 만들고, 좌표 변환으로 위치와 방향을 조정했다.</p></div>
        <div class="cpg-card"><strong>변환 · 카메라 · 투영</strong><p>이동·회전·크기 변환과 원근 카메라를 사용했다. 상영관에서는 2D 픽셀을 입체 큐브로 바꾸었다.</p></div>
        <div class="cpg-card"><strong>빛 · 재질 · 색감</strong><p>PBR 재질의 거칠기와 금속성, 광원과 그림자를 조절해 돌·금속·소파·얼음이 다르게 보이도록 했다.</p></div>
        <div class="cpg-card"><strong>애니메이션 · 상호작용</strong><p>NPC 동작, 자동문, 카트 주행과 엘사의 얼음궁전 생성 장면에 시간에 따른 변화를 적용했다.</p></div>
        <div class="cpg-card"><strong>성능 개선</strong><p>같은 큐브를 많이 그리는 장면에는 인스턴싱을 사용하고, 보이지 않는 장면과 그래픽스 품질도 조절했다.</p></div>
        <div class="cpg-card"><strong>반영 결과</strong><p>세 영화의 대표 장소를 이동하고, NPC와 대화하거나 사진을 찍을 수 있다.</p></div>
      </div>
      <h3 class="cpg-chapter">결론 · 결과와 남은 과제</h3>
      <div class="cpg-cards">
        <div class="cpg-card"><strong>완성 결과 · 강점</strong><p>서로 다른 영화 세 편을 하나의 영화관으로 연결했다. 2D 화면이 3D로 바뀌는 장면이 가장 마음에 든다.</p></div>
        <div class="cpg-card"><strong>아쉬운 점 · 향후 계획</strong><p>캐릭터의 얼굴과 동작, 일부 충돌 판정은 더 다듬고 싶다. 영화별 실내 공간도 자세하게 만들고 싶다.</p></div>
      </div>
    </section>`;
  document.body.append(overlay);
  const sheet=overlay.querySelector('.cpg-sheet');
  const closeButton=overlay.querySelector('.cpg-close');
  const close=()=>{overlay.hidden=true;};
  const open=()=>{window.dispatchEvent(new Event('blur'));overlay.hidden=false;closeButton.focus({preventScroll:true});};
  closeButton.addEventListener('click',close);
  overlay.addEventListener('pointerdown', e=>{if(e.target===overlay)close();});
  window.addEventListener('keydown',e=>{
    if(overlay.hidden)return;
    if(e.key==='Escape'||e.code==='KeyE'){
      e.preventDefault();e.stopImmediatePropagation();close();return;
    }
    if(e.key!=='Tab' && !['Shift','Control','Alt','Meta'].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  return {open,close,get openNow(){return !overlay.hidden},overlay,sheet};
}
