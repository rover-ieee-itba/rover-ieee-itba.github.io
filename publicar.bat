@echo off
rem ============================================================================
rem  Publica el sitio en https://rover-ieee-itba.github.io/
rem  Doble clic y listo: compila, sube los cambios a GitHub y espera la publicacion.
rem  "publicar.bat prueba" hace todo menos subir (sirve para chequear que compila).
rem ============================================================================
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set "SITIO=https://rover-ieee-itba.github.io/"
set "LOG=%TEMP%\publicar-sitio.log"

echo.
echo  === Publicar sitio Rover IEEE ITBA ===
echo.

rem --- 1. Hay algo para publicar? -----------------------------------------------
set "HAY="
for /f "delims=" %%i in ('git status --porcelain') do set "HAY=1"
set "SIN_SUBIR=0"
git fetch -q origin 2>nul
for /f %%n in ('git rev-list --count origin/main..HEAD 2^>nul') do set "SIN_SUBIR=%%n"
if not defined HAY if "%SIN_SUBIR%"=="0" (
  echo  No hay cambios para publicar. La pagina ya esta al dia.
  goto fin
)
if defined HAY (
  echo  Archivos cambiados:
  git status --short
  echo.
)

rem --- 2. Compilar: si falla aca, no se sube nada ---------------------------------
echo  Compilando el sitio...
call npm run build >"%LOG%" 2>&1
if errorlevel 1 (
  echo.
  echo  [ERROR] El sitio no compila. No se subio nada. Detalle:
  echo  ------------------------------------------------------------
  powershell -NoProfile -Command "Get-Content -Encoding UTF8 '%LOG%' -Tail 25"
  echo  ------------------------------------------------------------
  echo  Casi siempre es un dato mal cargado en un .yaml: sangria corrida,
  echo  un logo o foto cuyo archivo no existe, o un campo obligatorio vacio.
  goto fin
)
echo  Compila bien.
echo.

if /i "%~1"=="prueba" (
  echo  Modo prueba: no se sube nada.
  goto fin
)

rem --- 3. Guardar y subir ---------------------------------------------------------
if defined HAY (
  set "MSG="
  set /p "MSG=  Que cambiaste? (Enter = mensaje generico): "
  call :commit
  if errorlevel 1 goto fin
)
echo  Subiendo a GitHub...
git push -q origin main
if errorlevel 1 (
  echo  [ERROR] No se pudo subir. Revisa la conexion o el inicio de sesion en GitHub.
  goto fin
)
echo  Subido.
echo.

rem --- 4. Esperar la publicacion (solo si esta GitHub CLI) ------------------------
where gh >nul 2>&1
if errorlevel 1 (
  echo  Se publica sola en unos 2 minutos: %SITIO%
  goto abrir
)
echo  Esperando a que GitHub publique (unos 2 minutos)...
timeout /t 10 /nobreak >nul
set "RUN="
for /f %%r in ('gh run list --branch main --limit 1 --json databaseId --jq ".[0].databaseId"') do set "RUN=%%r"
if not defined RUN goto abrir
gh run watch %RUN% --exit-status >nul 2>&1
if errorlevel 1 (
  echo  [ERROR] La publicacion fallo en GitHub. Mira el detalle en:
  echo  https://github.com/rover-ieee-itba/rover-ieee-itba.github.io/actions
  goto fin
)
echo  Publicado. Si no ves el cambio, recarga con Ctrl+F5.

:abrir
start "" "%SITIO%"

:fin
echo.
pause
exit /b

:commit
if "%MSG%"=="" (
  for /f %%d in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH:mm"') do set "MSG=Actualizacion del sitio %%d"
)
git add -A
git commit -q -m "%MSG%"
if errorlevel 1 (
  echo  [ERROR] No se pudo guardar el cambio.
  exit /b 1
)
exit /b 0
