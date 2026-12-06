@echo off
title UniResto - Serveur Frontend
echo ==============================================================
echo   Lancement du Frontend UniResto (Serveur Web Local Port 5500)
echo ==============================================================
echo.
echo Application accessible sur : http://localhost:5500
echo.
cd /d "%~dp0\frontend"
python -m http.server 5500
pause
