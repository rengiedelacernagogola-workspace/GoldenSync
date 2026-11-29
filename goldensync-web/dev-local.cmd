@echo off
REM Local-only: ALWAYS use clean deps at C:\tmp\gs-deps (project node_modules is incomplete/locked).
cd /d "%~dp0"
set "NODE_PATH=C:\tmp\gs-deps\node_modules"
set "PATH=C:\tmp\gs-deps\node_modules\.bin;%PATH%"
node "C:\tmp\gs-deps\node_modules\next\dist\bin\next" dev --webpack %*
