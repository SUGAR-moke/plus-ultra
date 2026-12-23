@echo off
chcp 65001 >nul
title Plus Ultra - demo
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 goto nopython

start "Plus Ultra demo server" /min cmd /c "python -m http.server 8765 --bind 127.0.0.1"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/index.html"
exit /b

:nopython
echo Python не найден — открываю index.html напрямую.
echo Приложение будет работать, но без установки как PWA и без офлайн-кэша.
start "" "index.html"
exit /b
