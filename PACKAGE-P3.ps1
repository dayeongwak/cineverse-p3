
# 프로젝트 원본을 손대지 않고 제출용 ZIP만 생성한다.
# movie-worlds 프로젝트 최상위 폴더에서 실행.
param(
    [string]$OutputPath = ""
)

$ErrorActionPreference = 'Stop'

$source = (Resolve-Path $PSScriptRoot).Path
$projectName = Split-Path $source -Leaf

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path (Split-Path $source -Parent) "${projectName}-submission.zip"
}

$OutputPath = [System.IO.Path]::GetFullPath($OutputPath)

if (-not (Test-Path (Join-Path $source 'package.json'))) {
    throw 'package.json을 찾지 못했어. movie-worlds 프로젝트 최상위 폴더에서 실행해 줘.'
}

$excludeDirs = @(
    'node_modules', 'dist', '.vite', '.cache',
    'coverage', '__pycache__', '.venv', 'venv'
)

$excludeNames = @(
    '.DS_Store', 'Thumbs.db', 'desktop.ini'
)

$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N'))
$stage = Join-Path $tempRoot 'movie-worlds'

try {
    New-Item -ItemType Directory -Path $stage -Force | Out-Null

    $files = Get-ChildItem -LiteralPath $source -Recurse -File -Force
    $copied = 0

    foreach ($file in $files) {
        $relative = $file.FullName.Substring($source.Length).TrimStart([char[]]@('\', '/'))
        $parts = $relative -split '[\\/]'

        if (@($parts | Where-Object { $_ -in $excludeDirs }).Count -gt 0) {
            continue
        }

        if ($file.Name -in $excludeNames) {
            continue
        }

        if (
            $file.Extension -in @('.zip', '.log', '.tmp', '.bak') -or
            $file.Name -match '^test-(?:output|results)' -or
            $file.Name -match '^_.*scan.*\.mjs$'
        ) {
            continue
        }

        $destination = Join-Path $stage $relative
        $folder = Split-Path $destination -Parent
        New-Item -ItemType Directory -Path $folder -Force | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $destination -Force
        $copied++
    }

    if (Test-Path -LiteralPath $OutputPath) {
        Remove-Item -LiteralPath $OutputPath -Force
    }

    # Compress-Archive silently skips hidden .git files on some PowerShell
    # versions. ZipFile includes hidden files and preserves the real Git history.
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $stage,
        $OutputPath,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $true
    )

    $size = (Get-Item -LiteralPath $OutputPath).Length / 1MB
    Write-Host "제출용 ZIP 생성 완료: $OutputPath"
    Write-Host ("파일 {0}개 · 용량 {1:N1} MB" -f $copied, $size)
    Write-Host '.git Git 이력 포함 / node_modules, dist 제외. 원본은 그대로 유지됨.'
}
finally {
    if (Test-Path -LiteralPath $tempRoot) {
        Remove-Item -LiteralPath $tempRoot -Force -Recurse
    }
}
