@echo off
chcp 65001 >nul
title Sticker Pack Maker
cd /d "%~dp0"
where node >nul 2>nul || (echo. & echo  No encontre Node.js. Instalalo desde https://nodejs.org ^(version LTS^), reinicia la compu y volve a abrir este archivo. & echo. & pause & exit /b)
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
node src\server.js
pause
