@echo off
chcp 65001 >nul
rem Nhap dup de choi Dai chien Robot tren Windows. Giu cua so nay mo trong luc choi.
cd /d "%~dp0demo"
where py >nul 2>nul
if %errorlevel%==0 (
  py server.py --open
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py --open
  goto :eof
)
echo Can cai Python 3: https://www.python.org/downloads/
pause
