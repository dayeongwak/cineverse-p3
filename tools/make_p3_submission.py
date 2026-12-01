#!/usr/bin/env python3
"""Package a REAL P3 submission only when git, video and report all exist.

Usage (run from movie-worlds project):
  python tools/make_p3_submission.py \
    --video path/to/video.mp4 --report path/to/report.pdf \
    --output ../202455500_곽다연_P3.zip
"""
import argparse, subprocess, os, zipfile, json
from pathlib import Path

SKIP_DIRS={'node_modules','dist','.cache','.vite','.venv','venv','__pycache__','.pytest_cache'}

def run(*args, cwd):
    r=subprocess.run(args,cwd=cwd,capture_output=True,text=True)
    if r.returncode: raise RuntimeError(r.stderr.strip() or f'{args} failed')
    return r.stdout.strip()

def check(project:Path, video:Path, report:Path):
    problems=[];warnings=[]
    if not (project/'.git').is_dir(): problems.append('실제 .git 이력 폴더 누락. 파일 ZIP만으로는 제출 불가.')
    else:
        try:
            firsts=run('git','rev-list','--max-parents=0','HEAD',cwd=project).splitlines()
            if len(firsts)!=1:warnings.append('Git 최초 커밋이 여러 개이므로 직접 확인 필요')
            if firsts:
                first_tree=run('git','ls-tree','-r','--name-only',firsts[-1],cwd=project).splitlines()
                # The original starter pack has a scene.json, original web and python tracks.
                starter_keys=('scene.json','web/main.js','python/main.py')
                if not all(key in first_tree for key in starter_keys):
                    problems.append('첫 커밋이 Starter Pack 구조(scene.json, web/main.js, python/main.py)와 일치하지 않음. 실제 첫 커밋 검증 필요.')
        except Exception as e: problems.append(f'Git 기록 읽기 실패: {e}')
    if not video.is_file() or video.stat().st_size < 100_000: problems.append('실제 녹화한 video.mp4 없음/파일이 너무 작음')
    elif video.suffix.lower()!='.mp4': problems.append('시연 동영상은 MP4여야 함')
    else:
        try:
            dur=float(run('ffprobe','-v','error','-show_entries','format=duration',
                          '-of','default=noprint_wrappers=1:nokey=1',str(video),cwd=project))
            if not (60<=dur<=120): problems.append(f'영상 길이 {dur:.1f}초: 과제 조건 60~120초 불만족')
        except Exception: warnings.append('ffprobe가 없어 영상 길이 1~2분 확인 필요')
    if not report.is_file() or report.suffix.lower()!='.pdf': problems.append('실제 보고서 PDF 없음')
    elif report.read_bytes()[:5]!=b'%PDF-': problems.append('report.pdf가 유효한 PDF 아님')
    if not (project/'README.md').is_file(): problems.append('README.md 없음')
    if not (project/'ASSETS.md').is_file(): problems.append('ASSETS.md 없음')
    return problems,warnings

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--video',required=True,type=Path)
    ap.add_argument('--report',required=True,type=Path)
    ap.add_argument('--output',required=True,type=Path)
    ap.add_argument('--project',type=Path,default=Path(__file__).resolve().parent.parent)
    args=ap.parse_args()
    project=args.project.resolve();video=args.video.resolve();report=args.report.resolve()
    problems,warnings=check(project,video,report)
    for m in warnings:print('검토:',m)
    if problems:
        for p in problems:print('미충족:',p)
        raise SystemExit('제출 조건을 충족하지 않아 ZIP 생성을 중단함. 파일과 실제 Git 이력부터 확인해 주세요.')
    out=args.output.resolve();out.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for file in project.rglob('*'):
            if not file.is_file():continue
            rel=file.relative_to(project)
            if any(part in SKIP_DIRS for part in rel.parts): continue
            if file.resolve()==out:continue
            z.write(file,Path('code')/rel)
        z.write(video,'video.mp4');z.write(report,'report.pdf')
    with zipfile.ZipFile(out) as z:
        err=z.testzip();assert err is None,err
        names=z.namelist()
        assert any(n.startswith('code/.git/') for n in names)
        assert 'video.mp4' in names and 'report.pdf' in names
    print(f'제출 검사용 ZIP 생성 완료: {out} ({out.stat().st_size:,} bytes)')
    print('마지막으로 PLATO 제출 전 첫 Git 커밋 원본·실행 화면·영상 소리 확인 필수')

if __name__=='__main__':main()
