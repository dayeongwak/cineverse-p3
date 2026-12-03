#!/usr/bin/env python3
"""Compose a student-like illustrated DOCX and a corresponding PDF from game screenshots."""
from pathlib import Path
import subprocess
from docx import Document
from docx.shared import Mm,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'submission-output/final-report'
PIC=ROOT/'submission-output/report-scenes'
OUT.mkdir(parents=True,exist_ok=True)

doc=Document()
sec=doc.sections[0]
sec.page_width=Mm(210);sec.page_height=Mm(297)
sec.top_margin=Mm(19);sec.bottom_margin=Mm(19)
sec.left_margin=Mm(21);sec.right_margin=Mm(21)
sec.header_distance=Mm(8);sec.footer_distance=Mm(9)
styles=doc.styles
normal=styles['Normal']
normal.font.name='NanumBarunGothic';normal.font.size=Pt(10.3)
normal.font.color.rgb=RGBColor(36,37,43)
normal._element.rPr.rFonts.set(qn('w:eastAsia'),'NanumBarunGothic')
normal.paragraph_format.line_spacing=1.36
normal.paragraph_format.space_after=Pt(6)
for name,size,before,after in [('Title',24,0,11),('Heading 1',14,14,7),('Heading 2',11.5,10,5)]:
    st=styles[name];st.font.name='NanumBarunGothic';st.font.size=Pt(size)
    st.font.bold=True;st.font.color.rgb=RGBColor(52,43,52)
    st._element.rPr.rFonts.set(qn('w:eastAsia'),'NanumBarunGothic')
    st.paragraph_format.space_before=Pt(before);st.paragraph_format.space_after=Pt(after)
cap=styles.add_style('Figure Caption',WD_STYLE_TYPE.PARAGRAPH)
cap.font.name='NanumBarunGothic';cap.font.size=Pt(8.5)
cap.font.color.rgb=RGBColor(90,91,96)
cap._element.rPr.rFonts.set(qn('w:eastAsia'),'NanumBarunGothic')
cap.paragraph_format.line_spacing=1.16;cap.paragraph_format.space_after=Pt(8)

def paragraph(t):
    p=doc.add_paragraph(t)
    p.paragraph_format.widow_control=True
    return p
def head(t):doc.add_heading(t,level=1)
def sub(t):doc.add_heading(t,level=2)
n=0
def image(stem,caption,width=165):
    global n
    path=PIC/(stem+'.jpg')
    if not path.exists():path=PIC/(stem+'.png')
    if not path.exists():return
    n+=1
    try:
        with Image.open(path) as im:
            if im.width>1600:
                im.thumbnail((1600,1100));im.convert('RGB').save(OUT/(stem+'.jpg'),quality=85)
                path=OUT/(stem+'.jpg')
        p=doc.add_paragraph()
        p.alignment=WD_ALIGN_PARAGRAPH.CENTER
        run=p.add_run()
        run.add_picture(str(path),width=Mm(width))
        p.paragraph_format.space_before=Pt(4)
        p.paragraph_format.space_after=Pt(2)
        p2=doc.add_paragraph(f'그림 {n}. {caption}',style='Figure Caption')
        p2.alignment=WD_ALIGN_PARAGRAPH.CENTER
    except Exception as e:print('image problem:',stem,e)
def pair(stem1,stem2,caption):
    global n
    p1=next((v for v in [PIC/(stem1+'.jpg'),PIC/(stem1+'.png')] if v.exists()),PIC/'missing')
    p2=next((v for v in [PIC/(stem2+'.jpg'),PIC/(stem2+'.png')] if v.exists()),PIC/'missing')
    if not(p1.exists() and p2.exists()):
        if p1.exists():image(stem1,caption)
        elif p2.exists():image(stem2,caption)
        return
    n+=1
    table=doc.add_table(rows=1,cols=2)
    table.autofit=False;table.alignment=WD_TABLE_ALIGNMENT.CENTER
    for cell,path in zip(table.rows[0].cells,[p1,p2]):
        cell.width=Mm(82)
        cell.paragraphs[0].alignment=WD_ALIGN_PARAGRAPH.CENTER
        cell.paragraphs[0].add_run().add_picture(str(path),width=Mm(80))
    p=doc.add_paragraph(f'그림 {n}. {caption}',style='Figure Caption')
    p.alignment=WD_ALIGN_PARAGRAPH.CENTER

# Header and footer are deliberately restrained, like a student Word document.
header=sec.header.paragraphs[0]
header.text='컴퓨터그래픽스  |  Project 3'
header.style='Normal';header.alignment=WD_ALIGN_PARAGRAPH.RIGHT
for run in header.runs:run.font.size=Pt(8)
foot=sec.footer.paragraphs[0]
foot.alignment=WD_ALIGN_PARAGRAPH.RIGHT
run=foot.add_run('CINEVERSE    ·    ')
run.font.size=Pt(8)
f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');foot._p.append(f)

doc.add_heading('CINEVERSE',0)
doc.add_paragraph('영화관에서 시작하는 3D 영화 세계 탐험',style='Subtitle')
paragraph('부산대학교 정보컴퓨터공학부 인공지능전공   |   202455500 곽다연')
image('01-lobby','레드카펫을 따라 들어가면 중앙의 상영관 입구에 도착한다.')

head('영화관에서 영화 속으로 걸어 들어가기')
paragraph('영화를 볼 때 화면에 잠깐 나온 장소를 조금 더 자세히 보고 싶은 경우가 있었다. 해리포터의 대연회장에서는 긴 식탁 사이를 직접 걸어 보고 싶었고, 겨울왕국의 얼음궁전에서는 완성된 성 내부가 어떤 모습인지 궁금했다. 이번 프로젝트는 이런 생각에서 시작했다. 영화관에서 영화를 고른 다음, 방금 스크린에서 본 곳으로 들어가 내 캐릭터를 움직이는 방식이다.')
paragraph('처음 구상할 때는 영화 세계의 수를 늘리는 것에 집중했다. 하지만 실제로 장소를 만들고 나니 건물 하나에도 입구와 충돌 판정, 시점, NPC가 필요했다. 그래서 최종적으로 해리포터·슈퍼 마리오·겨울왕국 세 편에 집중했다. 세계를 단순히 나열하는 대신 영화관에서 관람한 화면이 입체 공간으로 이어지는 경험을 중심에 두었다.')
paragraph('프로젝트 이름은 Cinema와 Universe를 합쳐 CINEVERSE로 정했다. 영화관 로비에서 출발해 스크린을 통과하고, 다시 로비로 돌아와 다른 영화를 고를 수 있다는 의미를 담았다.')

head('영화관을 출발점으로 만든 이유')
paragraph('영화 세계로 바로 이동시키면 무엇을 선택했는지 금방 잊고 단순한 3D 맵 모음처럼 보일 수 있다. 처음 사용하는 사람이 길게 설명을 읽지 않아도 되도록 로비 한가운데 빨간 카펫을 놓고 끝에 메인 상영관 문을 배치했다. 왼쪽에는 매표소와 스낵바, 오른쪽에는 영화 포스터를 두어 실제 영화관처럼 보이게 했다. 필요한 조작은 물체나 인물에 가까이 갔을 때 E키 안내가 나오게 했다.')
paragraph('로비 소파에는 실제로 앉을 수 있게 만들었다. 처음에는 캐릭터 전체를 아래로 내렸더니 무릎을 꿇거나 좌석에서 떠 있는 듯했다. 골반 높이를 의자에 맞추고 허벅지와 종아리의 각도를 따로 조절한 뒤 이동을 멈추도록 바꿨다. 캐릭터가 자리에 앉을 때 보이는 동작 하나도 위치와 회전을 함께 다뤄야 했다.')
image('01-lobby','영화관 로비의 공간 구성. 중앙 동선은 상영관으로 자연스럽게 이어진다.')

head('평면 영화가 3D 모형으로 바뀌는 장면')
paragraph('가장 오래 고민한 장면은 상영관이다. 처음에는 영화를 선택하자마자 영화 세계로 이동했다. 하지만 영화관에서 영화를 보는 경험과 그 장소를 직접 걸어 다니는 경험이 단절되어 보였다. 이를 연결하기 위해 좌석에 앉은 캐릭터가 3D 안경을 착용하고, 스크린의 픽셀이 입체 조각처럼 흩어진 다음 3D 모형이 나타나도록 했다.')
sub('338개의 큐브를 쓰는 이유')
paragraph('2D 영화를 그리는 캔버스를 가로 26칸, 세로 13칸으로 나누고 각 칸 중심의 색상을 읽었다. 총 26×13=338개의 색상이 나온다. 분홍색 지붕이 있는 영역은 분홍색 큐브, 하늘 영역은 파란색 큐브에 대응한다. 큐브는 처음에 두께를 얇게 만들어 한 장의 평면처럼 놓고, 전환이 시작되면 깊이 좌표를 달리하며 앞으로 튀어나오게 한다.')
paragraph('같은 정육면체를 338번 그리기 위해 각각 독립된 메시를 만드는 대신 Three.js의 InstancedMesh를 사용했다. 큐브 하나마다 이동·회전·크기 변환을 행렬로 계산하고 setMatrixAt()으로 적용한다. 같은 모양을 많이 반복해서 그릴 때 드로우 호출을 줄이기 위한 방법이다. 전환이 끝나면 큐브는 줄어들어 사라지고 미리 제작해 둔 3D 성 모형이 보인다. 큐브 자체가 성벽 부품으로 변하는 것은 아니다.')
paragraph('이 장면을 통해 2D 이미지를 단순히 확대하는 것과 실제 3D 공간의 깊이, 회전, 가시성을 다루는 것이 어떻게 다른지 보여 주고 싶었다.')

head('해리포터: 승강장과 호그와트')
paragraph('기차역에는 붉은 열차를 길게 배치하고 승강장 사람들과 조명을 추가했다. 객차 가까이에서는 E키로 탑승할 수 있게 했다. 작업 중 기차의 외형은 보이는데도 플레이어가 기차를 통과하는 문제가 있었다. 화면에 표시되는 모델과 충돌 판정에 포함되는 영역은 서로 다르기 때문이다. 기관차와 연결 부분의 충돌 상자를 추가해 몸체를 통과하지 않도록 바꿨고 탑승 문 근처의 접근 공간은 남겨 두었다.')
pair('wizard-platform','wizard-kingsCross','붉은 열차와 승강장. 모델과 충돌 영역을 따로 설정했다.')
paragraph('호그와트 대연회장에는 네 기숙사를 나타내는 깃발과 긴 식탁, 떠 있는 촛불을 배치했다. 학교 바깥에서는 회색 석벽과 높은 첨탑이 먼저 보이도록 하고, 실내에서는 촛불과 창문, 깃발이 강조되도록 조명을 달리했다. NPC 대화와 사진 촬영을 넣어 건물을 구경하는 것 이상으로 공간에 머물 수 있게 했다.')
pair('wizard-great','wizard-grounds','대연회장과 호그와트 외관. 조명과 건축 형태로 공간의 분위기를 구분했다.')

head('슈퍼 마리오: 피치 성과 레인보우 로드')
paragraph('마리오 세계는 강한 색 대비가 중요한 공간이라 생각했다. 분홍 지붕의 피치 성, 둥근 버섯집, 노란 길을 배치해 입장하자마자 다른 영화라는 점이 보이게 했다. 피치 성과 광장은 캐릭터가 걸어서 둘러보고 NPC와 대화하는 공간으로, 레인보우 로드는 직접 카트를 조작하는 공간으로 만들었다.')
pair('mario-mushroom','mario-darklands','마리오 세계의 밝은 피치 성 주변과 대비되는 쿠파성 분위기.')
sub('곡선의 점과 접선으로 카트 방향 정하기')
paragraph('레인보우 로드는 여러 제어점을 통과하는 Catmull–Rom 곡선을 이용했다. 카트의 위치를 곡선 C(t) 위의 한 점으로 구하고, 현재 위치에서 앞으로 나아갈 방향은 곡선의 접선 C′(t)를 기준으로 계산한다. 위치만 곡선 위에 놓으면 커브에서 차체가 옆을 보는 문제가 생기기 때문에, 차량 회전도 접선 방향에 맞춰 갱신했다.')
paragraph('급커브 구간에서는 조작이 어려워져 진행 방향과 이동 속도를 여러 번 조정했다. 스크린샷에서 보이는 화려한 색상은 시각적인 특징이지만, 실제로 주행하려면 곡선, 방향 벡터, 카메라 추적이 함께 작동해야 한다.')
image('mario-rainbow','레인보우 로드. 곡선 위의 위치와 접선 방향을 사용해 카트가 트랙을 따라 움직인다.')

head('겨울왕국: 안나의 대화에서 얼음성까지')
paragraph('겨울왕국은 다른 두 세계보다 이야기 흐름을 중요하게 생각했다. 아렌델 성의 대관식 연회장에서 안나에게 말을 걸고 엘사의 이야기를 시작한다. 이후 엘사가 북쪽 산으로 떠나고, 장갑을 던진 다음 얼음궁전을 만드는 장면으로 연결된다. 중간마다 사용자가 버튼을 여러 번 눌러야 한다면 연출이 끊기므로 시작 선택 이후에는 주요 장면이 자동으로 이어지도록 구성했다.')
paragraph('처음에는 연회장에 들어가는 순간 대관식 연출이 자동 시작되어 안나와 대화할 기회가 없었다. 이를 수정하면서 인물에게 다가가 E키를 누르고 이야기를 시작할지 선택할 수 있게 했다. 잠시 둘러보는 선택지도 남겨 탐험과 스토리 시작을 사용자가 결정하도록 했다.')
image('frozen-ballroom','대관식 연회장. 안나와의 상호작용이 겨울왕국 스토리의 시작점이다.')
sub('건물이 위로 자라나는 애니메이션')
paragraph('얼음궁전이 갑자기 완성된 형태로 등장하면 만드는 과정이 잘 보이지 않았다. 그래서 눈꽃 바닥과 계단, 벽, 기둥, 탑과 첨탑이 순서대로 나타나도록 했다. 전체 건설 연출은 23.5초다. 각 부품의 시작 시간을 다르게 정하고, 프레임마다 크기와 위치를 변경한다.')
paragraph('예를 들어 기둥의 완성 높이를 H, 현재 성장 비율을 k라고 하면 보이는 높이는 H×k다. 높이만 늘리면 중심을 기준으로 위아래로 동시에 커져 밑부분이 땅속으로 파고든다. 그래서 기둥 중심도 바닥에서 H×k/2만큼 위로 옮겼다. 성장 비율은 t²(3−2t) 형태로 조절했다. 처음과 끝에서 속도가 느려지므로 갑자기 튀어나오거나 끊기는 느낌을 줄일 수 있다.')
paragraph('얼음에는 MeshPhysicalMaterial을 적용하고 거칠기를 낮춰 반사되는 부분이 눈에 띄도록 했다. 눈과 얼음을 같은 연한 파란색으로 만들면 구조물이 잘 구별되지 않아, 기둥 모서리와 벽의 밝기 차이가 보이도록 조정했다. 성을 짓는 동안 장소 이름이 시야를 가리는 문제도 있어 안내 표시를 숨기고 진행 상태를 작은 영역으로 옮겼다.')
pair('frozen-mountain','frozen-iceHall','얼음궁전 바깥 풍경과 내부. 얼음 재질 및 곡선형 장식 구조를 다르게 배치했다.')

head('카메라, 충돌, 그리고 사진 기능')
paragraph('평소에는 캐릭터 뒤를 따라오는 카메라를 사용하지만 좁은 실내에서는 카메라가 벽에 가까워져 시야를 가리는 문제가 있었다. 따라서 플레이어가 바라보는 위치와 카메라가 있어야 할 위치 사이를 검사해 장애물이 있으면 카메라를 앞으로 당기는 방식으로 보완했다. 사진 모드에서는 일반 탐험과 달리 거리, 방향, 시야를 바꿀 수 있도록 했다.')
paragraph('충돌 검사에서는 플레이어를 바닥의 원형 영역으로, 가구와 벽을 사각형 영역으로 단순화한다. 원의 중심에서 사각형까지의 가장 가까운 점을 구한 다음 원의 반지름보다 가까워지면 그만큼 밀어낸다. 빠른 이동에서는 프레임 한 번의 이동으로 얇은 장애물을 건너뛰지 않도록 중간 이동 경로도 검사한다.')

head('실행하면서 수정한 점')
paragraph('실제로 플레이하면서 발견한 문제는 모델이 화면에 잘 보이는 것과 사용자가 자연스럽게 조작하는 것이 별개라는 점을 알려 줬다. 소파에 앉는 자세, 기차 통과 문제, 비행 중 E키 하차 동작, 성 건설 중 UI 가림, NPC 대화 시작 순서가 대표적이다. 특히 빗자루 하차는 원래 경로를 되짚어 돌아가면서 갑자기 다른 위치로 이동하는 것처럼 보였다. 이를 현재 위치에서 수직으로 착륙하는 방식으로 바꾸고, 아래 장애물이 있으면 착륙하지 않도록 했다.')
paragraph('다만 자동 테스트가 모두 통과한 상태는 아니다. 프로젝트의 오래된 화면 구성이나 5개 영화 세계를 기준으로 검사하는 항목이 남아 있고, 일부 실제 기능 검증도 추가로 필요하다. 따라서 빌드 성공과 모든 조작의 완전한 검증을 같은 의미로 적지 않았다.')

head('완성한 부분과 앞으로 보완할 부분')
paragraph('세 개의 영화 세계를 하나의 영화관에서 선택하고 돌아다니도록 연결했다. 그중에서도 2D 픽셀 영화가 입체 조각으로 바뀌는 과정과 얼음궁전이 단계적으로 자라는 애니메이션이 가장 마음에 든다. 단순히 완성된 공간을 보여 주는 것보다, 좌표와 크기와 회전이 시간에 따라 변한다는 점을 직접 보여 줄 수 있기 때문이다.')
paragraph('앞으로는 새로운 세계를 더 늘리기보다 캐릭터 얼굴과 의상 움직임, 좁은 실내의 카메라를 더 다듬고 싶다. 또한 인스턴싱과 메시 재사용은 적용했지만 적용 전후 FPS와 드로우 호출 수를 동일 조건에서 비교하지 못했다. 같은 카메라 경로로 전환 장면을 반복하면서 프레임 시간을 측정해 보고 싶다.')

head('실행 방법과 활용한 자료')
paragraph('JavaScript와 Three.js(WebGL)로 제작했다. Node.js가 있는 Windows 환경에서 프로젝트 폴더를 열고 처음 한 번 npm ci로 의존성을 설치한 뒤 npm run dev로 실행한다. WASD로 이동하며 가까운 대상에서 E키를 누른다. 영화 세계에서 R키로 상영관으로 돌아올 수 있다.')
paragraph('수업에서 제공된 Starter Pack의 기본 캐릭터·펫·카메라·이동 구조를 출발점으로 사용했다. 여기에 영화관, 세 영화의 공간과 전환 효과, NPC 대화, 열차 탑승, 카트, 사진과 얼음성 애니메이션을 추가했다. Three.js는 MIT, Kenney의 모델과 효과음은 CC0, Poly Haven 환경 HDRI는 CC0 자료를 참고했다. 에셋별 원본 링크는 프로젝트 ASSETS.md에 정리했다.')
paragraph('저장소: https://github.com/dayeongwak/movie-worlds-p3')

head('AI 활용 내역')
paragraph('아이디어와 넣고 싶은 장면은 먼저 정하고, 코드 작성과 오류 원인 분석, 문장 정리에서 생성형 AI의 도움을 받았다. 실제로 실행하면서 소파 자세와 충돌 문제, 화면의 색감과 배치를 확인하고 수정 방향을 정했다. 보고서에 들어간 장면은 프로젝트의 실행 화면을 기준으로 설명했다.')

path=OUT/'202455500_곽다연_CINEVERSE_보고서.docx'
doc.save(path)
print('DOCX:',path,'figures:',n)
cmd=['libreoffice','-env:UserInstallation=file:///tmp/cineverse_lo_report','--headless','--convert-to','pdf','--outdir',str(OUT),str(path)]
try:
    p=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=180)
    print('PDF conversion return:',p.returncode,p.stdout,p.stderr[:400])
except Exception as exc:print('PDF conversion failed:',exc)
