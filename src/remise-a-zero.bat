@echo off
title Remise a zero
cd /d "%~dp0"
if not exist "moteur\originaux\memoire.txt" goto rate
tasklist /fi "imagename eq pi.exe" 2>nul | find /i "pi.exe" >nul
if not errorlevel 1 (
  echo Le robot est encore ouvert. Ferme sa fenetre, puis recommence.
  pause
  exit /b 1
)
echo Le robot va tout oublier, et les enigmes recommencent du debut.
echo Les jeux du dossier "jeux" sont gardes.
echo.
set "R="
set /p "R=Ecris OUI puis Entree pour continuer : "
if /i not "%R%"=="OUI" (
  echo Rien n'a change.
  pause
  exit /b 0
)
if exist "moteur\etat.json" del /q "moteur\etat.json"
if exist "memoire-dechiffree.txt" del /q "memoire-dechiffree.txt"
if exist "moteur\sessions" rmdir /s /q "moteur\sessions"
mkdir "moteur\sessions"
copy /y "moteur\originaux\*" . >nul
if errorlevel 1 goto rate
if exist "moteur\etat.json" goto rate
echo.
echo C'est fait. Double-clique sur REVEILLE-MOI pour recommencer.
pause
exit /b 0
:rate
echo Oups, la remise a zero n'a pas marche. Demande a Alex.
pause
exit /b 1
