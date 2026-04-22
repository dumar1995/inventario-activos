@echo off
echo =========================================
echo Iniciando Inventario de Activos IT...
echo =========================================

IF EXIST venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
) ELSE (
    echo Creando entorno virtual...
    python -m venv venv
    call venv\Scripts\activate.bat
)

echo Instalando dependencias si es necesario...
pip install -r requirements.txt
echo.
echo Iniciando servidor web...
echo Una vez iniciado, abre http://127.0.0.1:5000 en tu navegador.
echo.
python app.py
pause
