@echo off
chcp 65001 >nul
echo Dang quet folder Music...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0data\update.ps1"
if not "%1"=="auto" pause