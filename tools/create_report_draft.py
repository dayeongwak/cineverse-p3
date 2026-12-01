"""Generate an editable-in-source Korean P3 REPORT DRAFT, never a fake final report."""
from pathlib import Path
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, KeepTogether
from reportlab.pdfgen.canvas import Canvas
from xml.sax.saxutils import escape

R=Path(__file__).resolve().parent.parent
OUT=R/'submission-support/report-draft.pdf'
regular='/usr/share/fonts/truetype/nanum/NanumBarunGothic.ttf'
bold='/usr/share/fonts/truetype/nanum/NanumBarunGothicBold.ttf'
pdfmetrics.registerFont(TTFont('NanumBarun',regular))
pdfmetrics.registerFont(TTFont('NanumBarunBold',bold))
pdfmetrics.registerFontFamily('NanumBarun',normal='NanumBarun',bold='NanumBarunBold')
navy=colors.HexColor('#20354c');steel=colors.HexColor('#47627b');teal=colors.HexColor('#4d93a7')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='KTitle',fontName='NanumBarunBold',fontSize=26,leading=35,textColor=navy,spaceAfter=15))
styles.add(ParagraphStyle(name='KSub',fontName='NanumBarun',fontSize=14,leading=24,textColor=steel))
styles.add(ParagraphStyle(name='KHead',fontName='NanumBarunBold',fontSize=16,leading=24,textColor=navy,spaceBefore=14,spaceAfter=9))
styles.add(ParagraphStyle(name='KSmallHead',fontName='NanumBarunBold',fontSize=11.3,leading=18,spaceBefore=12,spaceAfter=4,textColor=navy))
styles.add(ParagraphStyle(name='KBody',fontName='NanumBarun',fontSize=9.5,leading=16,spaceAfter=7))
styles.add(ParagraphStyle(name='KSmall',fontName='NanumBarun',fontSize=8.2,leading=13,spaceAfter=5,textColor=colors.HexColor('#4e5861')))
styles.add(ParagraphStyle(name='KCell',fontName='NanumBarun',fontSize=8,leading=13))
styles.add(ParagraphStyle(name='KCellHead',fontName='NanumBarunBold',fontSize=8,leading=12,textColor=colors.white))
styles.add(ParagraphStyle(name='KCaption',fontName='NanumBarun',fontSize=8,leading=13,textColor=steel,alignment=TA_CENTER))

s=[]
def p(text,style='KBody'):s.append(Paragraph(text,styles[style]))
def h(text):p(text,'KHead')
def sub(text):p(text,'KSmallHead')
def gap(h=6):s.append(Spacer(1,h))
def page():s.append(PageBreak())
def tab(headers, rows, widths):
    arr=[[Paragraph(escape(q),styles['KCellHead']) for q in headers]]
    arr.extend([[Paragraph(escape(str(q)),styles['KCell']) for q in row] for row in rows])
    t=Table(arr,colWidths=widths,repeatRows=1,hAlign='LEFT')
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),navy),('VALIGN',(0,0),(-1,-1),'TOP'),
        ('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),
        ('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f2f6fa')]),
        ('LINEBELOW',(0,-1),(-1,-1),.6,colors.HexColor('#d2dce3'))]))
    s.append(t);gap(9)

p('스크린 너머의 세계들','KTitle')
p('영화 속 세 공간을 자유롭게 탐험하는 3D 인터랙티브 웹게임','KSub')
gap(45)
p('<b>컴퓨터그래픽스 Project 3 / three.js (WebGL)</b>')
p('학번: [작성 필요]    이름: [작성 필요]    제출일: [작성 필요]')
p('보고서 초안 — 최종 제출 전 본인 실행 캡처, 성공 기준 측정, 본인 의견, Git 이력 확인 필요','KSmall')
gap(30)
h('1. 서론: 문제 정의와 목표')
p('영화를 보면서 상상했던 공간을 2D 화면으로만 감상하는 대신, 관객이 직접 움직이며 탐험하고 등장인물과 상호작용할 수 있는 3D 세계로 구성해 보고 싶었다. 영화관 로비의 거울 포털을 시작점으로 해리 포터, 슈퍼 마리오 브라더스, 겨울왕국의 대표 장소를 연결했다. 영화 원본 모델과 텍스처를 임의로 가져오기보다, 수업에서 배운 장면 구성과 가시성·변환 기술을 바탕으로 직접 제작한 3D 콘텐츠를 사용했다.')
sub('문제 한 문장')
p('영화 속 장소를 화면으로만 감상하는 사용자가 스스로 탐험하고 등장인물과 반응을 주고받을 수 있는 짧고 명확한 3D 체험 공간이 필요하다.')
sub('대표 사용자 (PACT)')
p('People: 영화 콘텐츠와 3D 게임에 관심 있는 대학생. Activities: 거울 포털로 장소 이동, 주인공과 대화, 대표 활동 체험. Contexts: 노트북이나 데스크톱에서 5~10분 자유 탐험. Technologies: 브라우저, 키보드(WASD/E), 마우스, Three.js WebGL.')
page()
h('2. 범위와 성공 기준')
tab(['구분','정의한 범위'],[
 ('Must','3개 영화 세계의 3D 공간, 거울 포털, NPC 대화, 자유 이동, 대표 상호작용, 수업 기법 직접 적용'),
 ('Should','영화별 색감·조명, 8명 주요 NPC의 차별화된 3D 외형, 저장 기능, HUD 간소화'),
 ('Could','추가 캐릭터 고급 애니메이션, 더 많은 실내 공간, 새로운 미니게임'),
 ('Won’t','멀티플레이, 모든 영화 장면의 1:1 복제, 허가 없는 스튜디오 원본 메시 사용')
],[34*mm,144*mm])
sub('측정 가능한 성공 기준 (시연 후 확정)')
tab(['검사 항목','성공 기준','현재 검증 방식'],[
 ('세계 이동','3개 포털에서 입장/복귀 정상 동작','자동 테스트 및 직접 게임 실행'),
 ('핵심 상호작용','NPC 대화와 마법 또는 레이스 1회 이상 정상 작동','키 입력 후 동작 확인'),
 ('캐릭터 교체','8개 GLB 로딩, 표정·관절 애니메이션 보존','GLB 구조 검사와 실제 렌더링'),
 ('화면 완성도','대표 장소 3곳에서 심각한 겹침·시야 가림 없음','동일 카메라 구도 캡처 비교'),
 ('성능','핵심 장면에서 화면 끊김이 플레이를 방해하지 않음','F8 FPS 실측, 실행 PC 사양 병기')
],[32*mm,69*mm,77*mm])
p('※ 위 기준은 개발 목표이며 전부 실제 사용자 실험으로 검증했다고 주장하지 않는다. 특히 프레임 수치는 최종 Windows 실행 환경에서 측정해야 한다.','KSmall')
h('3. 디자인 과정')
p('처음에는 영화 세계를 많이 만드는 데 집중했지만 장소와 기능이 늘어날수록 화면의 품질과 조작 편의성이 떨어졌다. 이를 개선하기 위해 활동 세계를 세 개로 줄였고, 게임 화면에 계속 나타나는 보조 메뉴를 통합했다. 그다음 캐릭터가 도형처럼 보이는 문제를 해결하기 위해 얼굴 위의 장식만 추가하는 대신, 관절은 유지하고 외형만 교체하는 모델 구조를 선택했다. 영화별 대표 장소의 조명과 건축 형태는 공간의 실루엣이 분명하게 드러나도록 조정했다.')
p('비교 대안은 ① 기존 절차적 캐릭터에 장식을 추가, ② 사용 권한을 알 수 없는 영화 원본 모델 사용, ③ 직접 제작한 분할 GLB를 기존 관절에 결합하는 방법이었다. 저작권과 애니메이션 호환성, 완성도 측면에서 ③을 선택했다.')
page()
h('4. 수업에서 배운 컴퓨터그래픽스 기법')
sub('4-1. 계층적 3D 변환과 캐릭터 애니메이션')
p('캐릭터 전체를 하나의 정적 메시로 바꾸면 기존 걷기·대화·마법 동작과 연결하기 어렵다. 따라서 Head / Torso / Figure / ArmL / ArmR / LegL / LegR의 7개 그룹으로 나누어 GLB로 저장했다. 게임의 기존 회전 관절에 대응 그룹을 부착한다. 머리를 움직여도 헤어가 함께 돌아가며, 팔을 올릴 때 옷 소매가 팔과 함께 움직인다.')
p('<b>월드 변환 예:</b> 머리카락의 위치 = NPC Root 변환 × Figure 변환 × Torso 변환 × Head 변환 × 헤어 정점. 실제 구현 파일: web/worlds/original-cast-models.js, people.js, mario-people.js.')
sub('4-2. AABB와 BVH의 두 단계 충돌 검사')
p('수업 W10L1의 BVH 아이디어를 이용하여 장애물 전체를 일일이 검사하기 전에 공간적으로 가까운 후보만 찾는다. 박스/원 충돌체를 xz 평면의 AABB로 둘러싸고, 가장 긴 축의 중심을 기준으로 재귀적으로 분할한다. 플레이어 등장 위치 후보를 검사할 때는 BVH와 겹치는 장애물만 좁은 단계(narrow phase)의 기존 충돌 계산에 전달한다.')
p('<b>겹침 조건:</b> A.minX ≤ B.maxX 및 B.minX ≤ A.maxX, 그리고 A.minZ ≤ B.maxZ 및 B.minZ ≤ A.maxZ. 이 방식은 3D 삼각형 BVH가 아니라 2D 평면 충돌체의 후보 검색이다. 구현: collider-bvh.js, navigation-safety.js.')
sub('4-3. 가시성과 시야 절두체 컬링')
p('장면의 입체감을 위해 불투명 객체에는 WebGL 깊이 테스트를 사용해 앞쪽 메시가 뒤쪽 메시를 가리도록 한다. 또 카메라 바깥 파티클은 움직임 범위를 포함하는 경계 구를 지정하여 불필요한 드로우를 줄인다. 투명한 얼음 마법 효과는 깊이 쓰기와 혼합 옵션을 구분한다. 구현: stage.js, graphics-director.js, elsa-ice-palace.js.')
p('기법은 게임 속 설명창에 직접 표시하지 않고 자연스러운 공간, 충돌 방지, 광원과 재질로 드러내도록 구성했다.')
page()
h('5. 모델링 결과와 영화별 장면')
preview=R/'submission-support/cast-mesh-previews.png'
if preview.exists():
    img=Image(str(preview),width=176*mm,height=99*mm)
    s.append(img)
    p('그림 1. 본 프로젝트에서 만든 8종 GLB 구성 메시의 검사용 투영 이미지. 실제 WebGL 게임 캡처가 아니며 표정 얼굴 메시가 간략화되어 있다.','KCaption')
    gap(12)
tab(['세계','직접 만든 모델과 대표 장면'],[
 ('해리 포터','해리·헤르미온느·론: 검은 로브와 교복, 헤어, 안경. 호그와트 고딕 외관 및 대연회장 천장과 공중 촛불.'),
 ('슈퍼 마리오','마리오·루이지: 모자, 작업복, 장갑과 신발. 피치: 왕관, 금발, 드레스. 피치 성 정문과 전후좌우 건축.'),
 ('겨울왕국','엘사·안나: 땋은 머리와 드레스 메시. 얼음궁전 결정 기둥, 엘사의 손을 따라 움직이는 마법 이펙트.')
],[32*mm,146*mm])
sub('3D 자산 생성과 저작권')
p('헤어카프·곡선 가닥·의상 표면을 NumPy와 Trimesh로 구성해 프로젝트용 GLB 8개를 직접 생성했다. 생성 코드를 tools/generate_original_cast.py에 포함했다. 기존 스타터 팩의 Kenney 캐릭터·펫과 Poly Haven HDRI 등은 ASSETS.md에 출처와 CC0 조건을 명시했다. 영화 제작사의 실제 모델이나 영화 프레임을 복사한 이미지는 배포하지 않는다.')
p('※ 이 GLB는 절차적으로 직접 제작한 개선 모델로, 영화의 고품질 원본 캐릭터를 1:1로 복제한 결과는 아니다.','KSmall')
page()
h('6. 검증 및 결과')
p('기존 게임의 세 세계에 대해 이동, NPC 스토리, 레이스 기능을 검사하는 선별 Node 테스트 35개가 통과했다. 추가로 새 GLB의 파일 헤더, 7개 파트 그룹, 메시 수, 외부 이미지 미포함, 코드 연결 및 폴백을 확인하는 테스트를 작성했다. 외형 적용에서 가장 중요한 부분인 브라우저 WebGL 화면과 GPU FPS는 최종 PC에서 다시 확인해야 한다.')
sub('최종 제출 전 직접 채울 내용')
p('① 게임 실행 스크린샷: 호그와트 NPC / 피치 성 / 엘사의 마법 장면 각 1장. ② 기능 확인 결과: 포털 이동, NPC 대화, 마법 주문, 레이스. ③ F8 프레임 수와 실행 PC 사양. ④ 본인이 직접 실행하면서 발견한 오류와 수정 내용. ⑤ 기존 모델과 새 모델의 동일 시점 비교.')
sub('한계와 앞으로의 개선')
p('현재 모델의 얼굴 표정은 기존 Three.js 연속 얼굴 메시와 Canvas 텍스처 시스템을 활용한다. 새 GLB는 외형 파트를 교체하지만, 영화 원작의 스튜디오 메시·고품질 머리카락 시뮬레이션·전체 페이셜 리깅을 제공하지는 않는다. 실제 화면을 보면서 얼굴 메시, 의상과 어깨의 접합, 손 위치, 카메라 구도를 계속 조정할 필요가 있다.')
h('7. 내 기여와 AI 사용 내역')
p('Starter Pack에서 제공한 기본 마을, 캐릭터, 강아지, 충돌, 미니맵, 효과음과 구분되는 작업은 영화관 포털, 3개 영화 세계의 새 레이아웃, NPC 대화와 활동, 모델 제작, BVH 충돌 후보 검색, 캐릭터 파트 교체, UI 통합 등이다. Git 저장소에서는 Starter Pack 원본을 첫 커밋으로 유지하고 이후 변경 커밋을 확인해야 한다.')
p('AI 도구는 아이디어 구조화, JavaScript/Trimesh 코드 작성·검토, 테스트와 보고서 초안 정리에 사용했다. 제출 전 학생이 직접 실행·평가하고 부정확한 항목을 수정해야 한다. AI가 만든 영화 원본 모델을 포함한 것은 아니며, 라이선스 미확인 자산의 사용을 피했다.')
h('8. 출처')
p('W11L1 Project3 강의자료(과제 요구사항), W10L1 가시성과 공간자료구조 강의자료, Kenney Mini Characters (CC0), Kenney Cube Pets (CC0), Poly Haven HDRI (CC0), Trimesh (MIT), NumPy (BSD). 자세한 링크는 프로젝트 ASSETS.md 참조.')
gap(8)
p('<b>제출 안내:</b> 보고서는 최종 PDF로 저장, 실제 게임 영상은 화면/소리 포함 1~2분 MP4로 직접 녹화, 코드 Git 이력 포함 zip 작성. W11L1 원문 마감은 2026-12-04 23:59.','KSmall')

def on_page(canvas:Canvas,doc):
    canvas.saveState()
    w,h=A4
    canvas.setStrokeColor(colors.HexColor('#dbe3e9'));canvas.line(18*mm,h-17*mm,w-18*mm,h-17*mm)
    canvas.setFont('NanumBarun',8);canvas.setFillColor(steel)
    canvas.drawString(18*mm,h-13*mm,'MOVIE WORLDS | Project3 · 보고서 초안')
    canvas.drawRightString(w-18*mm,14*mm,f'{doc.page}')
    canvas.restoreState()

SimpleDocTemplate(str(OUT),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,
                  topMargin=22*mm,bottomMargin=22*mm,title='Movie Worlds Project3 Report Draft',author='Project3').build(s,onFirstPage=on_page,onLaterPages=on_page)
print(OUT)
