@echo off
title Facebook Account Recovery Helper
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js paoya jay ni. Age https://nodejs.org theke LTS version install koro.
  pause
  exit /b 1
)
node src\recover.ts
pause
