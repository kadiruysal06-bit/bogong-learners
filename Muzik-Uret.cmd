@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "tools\muzik-uret.mjs" goto zip
set "PATH=%PATH%;%ProgramFiles%\nodejs;%LOCALAPPDATA%\Microsoft\WinGet\Links"
where node >nul 2>nul
if errorlevel 1 winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
where node >nul 2>nul
if errorlevel 1 goto tekrar
node "tools\muzik-uret.mjs"
pause
exit /b
:tekrar
echo.
echo Kurulum yapildi ama henuz gorunmuyor. Bilgisayari yeniden baslat, sonra bu dosyayi yeniden ac.
pause
exit /b
:zip
echo Once zip dosyasina sag tikla, "Extract All" de. Sonra cikan klasorden bu dosyayi ac.
pause
