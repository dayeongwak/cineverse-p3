# Apply the current MOVIE WORLDS sources to an existing Git checkout.
# Usage:
#   .\SYNC-TO-GITHUB.ps1 -RepoPath 'C:\path\to\movie-worlds' -Push
# Keeps .git and unrelated user files; does not rewrite commit history.
param(
  [Parameter(Mandatory = $true)]
  [string]$RepoPath,
  [switch]$Push
)
$ErrorActionPreference = 'Stop'
$source = Split-Path -Parent $MyInvocation.MyCommand.Path
$staleDocs = @(Get-ChildItem -LiteralPath $source -File | Where-Object {
  $_.Name -match '^STAGE\d+-(?:REVIEW|APPLY)\.md$'
})
if ($staleDocs.Count -gt 0) {
  throw '원본 폴더에 옛 개발 문서가 남아 있습니다. 새 빈 폴더에 최신 ZIP을 압축 해제해 실행하세요.'
}
$repo = (Resolve-Path -LiteralPath $RepoPath).Path
$gitRoot = (& git -C $repo rev-parse --show-toplevel 2>$null)
if ($LASTEXITCODE -ne 0 -or -not $gitRoot) {
  throw "Git 저장소가 아닙니다: $repo"
}
$branch = (& git -C $repo branch --show-current).Trim()
if ($branch -ne 'main') {
  throw "현재 브랜치가 main이 아닙니다: $branch"
}
$dirty = & git -C $repo status --porcelain
if ($LASTEXITCODE -ne 0) { throw 'Git 상태 조회 실패' }
if ($dirty) {
  throw '현재 저장소에 미저장 변경 사항이 있습니다. 먼저 커밋하거나 백업한 뒤 다시 실행하세요.'
}
if (([IO.Path]::GetFullPath($source).TrimEnd('\')) -eq ([IO.Path]::GetFullPath($repo).TrimEnd('\'))) {
  throw '원본 폴더와 Git 저장소 폴더는 달라야 합니다.'
}

Write-Host '최신 프로젝트 소스를 복사합니다...'
& robocopy.exe $source $repo /E /XD .git node_modules dist /XF SYNC-TO-GITHUB.ps1 /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "파일 복사 실패: robocopy code $LASTEXITCODE" }

# Remove obsolete release-numbered documents and test files from the current tree.
Get-ChildItem -LiteralPath $repo -File | Where-Object {
  $_.Name -match '^STAGE\d+-(?:REVIEW|APPLY)\.md$' -or
  $_.Name -in @('MAP-FIX-REVIEW.md', 'STARTUP-FIX-REVIEW.md')
} | Remove-Item -Force
$testDir = Join-Path $repo 'tests'
if (Test-Path -LiteralPath $testDir) {
  Get-ChildItem -LiteralPath $testDir -File | Where-Object {
    $_.Name -match '^stage\d+-.+\.test\.mjs$'
  } | Remove-Item -Force
}

& git -C $repo add -A
if ($LASTEXITCODE -ne 0) { throw 'Git 파일 추가 실패' }
& git -C $repo diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Git 공백 검사 실패' }
& git -C $repo diff --cached --stat
& git -C $repo diff --cached --quiet
$hasChanges = $LASTEXITCODE -eq 1
if (-not $hasChanges) {
  Write-Host '변경 사항이 없습니다. 현재 저장소가 이미 최신입니다.'
  exit 0
}
& git -C $repo commit -m 'Improve hero activities and gameplay'
if ($LASTEXITCODE -ne 0) { throw 'Git 커밋 실패' }
if ($Push) {
  & git -C $repo push origin main
  if ($LASTEXITCODE -ne 0) { throw 'GitHub 업로드 실패' }
  Write-Host 'GitHub main에 현재 프로젝트 파일을 반영했습니다.'
} else {
  Write-Host '로컬 Git 커밋 완료. 업로드하려면 git push origin main을 실행하세요.'
}
