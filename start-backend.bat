@echo off
title UniResto - Backend Serveur
echo ==============================================================
echo   Lancement du Backend UniResto (Serveur Tomcat 10 Embarque)
echo ==============================================================
echo.
cd /d "%~dp0\backend"
"C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2025.2.6.3\plugins\maven\lib\maven3\bin\mvn.cmd" compile exec:java -Dexec.mainClass="tn.uniresto.AppServer"
pause
