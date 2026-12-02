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
    #cine-project-gallery .cpg-footer{margin-top:17px;padding-top:13px;
      border-top:1px solid #ffffff20;color:#bdb8b3;font-size:12px}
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
      <p class="cpg-intro">영화 속 공간을 직접 걸으며 탐험할 수 있다면? 로비에서 출발해 세 영화 세계를 3D로 재구성한 프로젝트야.</p>
      <h3 class="cpg-chapter">서론 · 배경과 디자인</h3>
      <div class="cpg-cards">
        <div class="cpg-card"><strong>배경 · 문제 정의</strong><p>영화 속 건물과 캐릭터를 화면으로만 보는 대신, 사용자가 직접 이동하고 상호작용할 수 있는 공간으로 만들고자 했어.</p></div>
        <div class="cpg-card"><strong>아이디어 · 디자인 과정</strong><p>영화관 로비를 허브로 설정하고 해리 포터·슈퍼 마리오·겨울왕국 중 선택해 입장하는 흐름을 설계했어. 각 영화의 대표 장면을 우선 구현했어.</p></div>
        <div class="cpg-card"><strong>선행 아이디어</strong><p>영화 속 공간 재현과 3D 탐험 게임의 구조를 참고했어. 시작점은 수업 Starter Pack의 카메라·충돌·미니맵 예제야.</p></div>
        <div class="cpg-card"><strong>사용자 · 목표</strong><p>PC 키보드·마우스를 사용하는 관람객이 설명 없이 3개 영화 중 하나를 고르고, 이동·대화·사진 촬영을 경험할 수 있도록 구성했어.</p></div>
      </div>
      <h3 class="cpg-chapter">본론 · 구현과 그래픽스 기법</h3>
      <div class="cpg-cards">
        <div class="cpg-card"><strong>모델링 · 공간 구성</strong><p>Three.js 메시와 좌표 변환으로 건축물·소품·NPC를 배치했어. 장소 간 문과 통로를 연결하고 충돌 영역을 적용했어.</p></div>
        <div class="cpg-card"><strong>변환 · 카메라 · 투영</strong><p>이동·회전·행렬 변환, 원근 투영, 상영관 2D→3D 전환, 카메라 시점 이동으로 공간감과 장면 연결을 표현했어.</p></div>
        <div class="cpg-card"><strong>빛 · 재질 · 색감</strong><p>물리 기반 재질(PBR), 환경광·직사광·그림자, 영화별 팔레트를 사용했어. 석재·금속·스웨이드·얼음의 표면 차이를 구현했어.</p></div>
        <div class="cpg-card"><strong>애니메이션 · 상호작용</strong><p>NPC 동작, 엘사의 얼음성 건설, 카트 레이스, 펫 동행, 셀카를 제작했어. 실시간 루프와 상태 전환으로 장면을 갱신해.</p></div>
        <div class="cpg-card"><strong>성능 개선</strong><p>화질 옵션, 그리기 영역 관리, 오프스크린 요소 제어, 충돌 공간 구조 등을 사용해 성능을 고려했어. 실제 FPS는 실행 환경에서 확인이 필요해.</p></div>
        <div class="cpg-card"><strong>반영 결과</strong><p>로비→상영관→영화 세계로 이어지는 탐험을 구현했어. 각 영화의 대표 장면을 걷고 NPC와 상호작용할 수 있어.</p></div>
      </div>
      <h3 class="cpg-chapter">결론 · 결과와 남은 과제</h3>
      <div class="cpg-cards">
        <div class="cpg-card"><strong>완성 결과 · 강점</strong><p>서로 다른 영화 3개를 하나의 인터랙티브 3D 작품으로 묶었고, 상영관의 3D 안경과 영화별 환경·카메라 연출로 연결했어.</p></div>
        <div class="cpg-card"><strong>아쉬운 점 · 향후 계획</strong><p>캐릭터 모델의 정교함, 일부 장면의 충돌·연출 품질, 기기별 성능을 더 개선할 필요가 있어. 사용자 플레이 테스트를 통해 다듬을 계획이야.</p></div>
      </div>
      <div class="cpg-footer">보고서에는 문제 한 문장, 페르소나·MoSCoW·성공 기준, Starter Pack 대비 수정 기록, CG 원리 그림, 에셋 출처·라이선스와 AI 사용 내역을 추가해. 이 내용은 게임 안의 요약본이야.</div>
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
