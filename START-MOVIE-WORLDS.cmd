@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js is required. Install it from https://nodejs.org/ and reopen this file.
    pause
    popd
    exit /b 1
)
if not exist "node_modules\vite\bin\vite.js" (
    echo [Movie Worlds] First launch: installing project dependencies...
    where npm.cmd >nul 2>nul
    if errorlevel 1 (
        echo npm.cmd is not available. Install Node.js LTS and try again.
        pause
        popd
        exit /b 1
    )
    call npm.cmd ci
    if errorlevel 1 (
        echo Dependency installation failed. Check your connection and run npm.cmd ci.
        pause
        popd
        exit /b 1
    )
)
node "%~dp0start-game.mjs" --open
set "MOVIE_WORLDS_EXIT=%ERRORLEVEL%"
if not "%MOVIE_WORLDS_EXIT%"=="0" pause
popd
exit /b %MOVIE_WORLDS_EXIT%
