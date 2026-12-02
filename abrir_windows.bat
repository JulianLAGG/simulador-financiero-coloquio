@echo off
setlocal
title Simulador Financiero - Coloquio Matematica Financiera
cd /d "%~dp0"

rem Verifica si hay un Python 3 real instalado (evita el falso acceso directo de Microsoft Store)
py -3 -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 7) else 1)" >nul 2>nul
if %errorlevel%==0 (
    py -3 app.py
    goto :done
)

python -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 7) else 1)" >nul 2>nul
if %errorlevel%==0 (
    python app.py
    goto :done
)

rem Sin Python instalado: abre directamente en el navegador predeterminado (100% offline)
if exist "%~dp0Simulador_Financiero_Portable.html" (
    echo [Info] Abriendo el simulador directamente en tu navegador...
    start "" "%~dp0Simulador_Financiero_Portable.html"
    goto :eof
)

if exist "%~dp0web\index.html" (
    echo [Info] Abriendo el simulador directamente en tu navegador...
    start "" "%~dp0web\index.html"
    goto :eof
)

echo [Error] No se encontro el simulador. Asegurate de descomprimir toda la carpeta del ZIP primero.
pause
exit /b 1

:done
echo.
pause
