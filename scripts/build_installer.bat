@echo off
rem Builds MVKSaveEditor-Setup.exe (Inno Setup 6.7+) and copies it to the Desktop. Use --skip-build to reuse build_out\dist.
setlocal
cd /d "%~dp0.."
set ROOT=%CD%
if /i not "%~1"=="--skip-build" ( call scripts\build_windows.bat || exit /b 1 )
cd /d "%ROOT%"
if not exist build_out\dist\MVKSaveEditor\MVKSaveEditor.exe ( echo Missing build_out\dist\MVKSaveEditor & exit /b 1 )

rem installer art and the WebView2 bootstrapper (only run by the installer when the runtime is missing)
.venv\Scripts\python -m pip install -q pillow || exit /b 1
.venv\Scripts\python scripts\make_installer_art.py || exit /b 1
if not exist installer\MicrosoftEdgeWebview2Setup.exe powershell -NoProfile -Command "Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile 'installer\MicrosoftEdgeWebview2Setup.exe' -UseBasicParsing" || exit /b 1

rem source code of this version (GPL) and the third-party licenses
if exist build_out\source rmdir /s /q build_out\source
if exist build_out\licenses rmdir /s /q build_out\licenses
mkdir build_out\source build_out\licenses
git archive --format=zip -o build_out\source\MVKSaveEditor-source.zip HEAD || exit /b 1
set SP=.venv\Lib\site-packages
copy /y %SP%\pywebview-*.dist-info\licenses\LICENSE build_out\licenses\pywebview-LICENSE.txt >nul
copy /y %SP%\pythonnet-*.dist-info\licenses\LICENSE build_out\licenses\pythonnet-LICENSE.txt >nul
copy /y %SP%\clr_loader-*.dist-info\licenses\LICENSE build_out\licenses\clr_loader-LICENSE.txt >nul
copy /y %SP%\bottle-*.dist-info\licenses\LICENSE build_out\licenses\bottle-LICENSE.txt >nul
copy /y %SP%\cffi-*.dist-info\licenses\LICENSE build_out\licenses\cffi-LICENSE.txt >nul
copy /y %SP%\pycparser-*.dist-info\licenses\LICENSE build_out\licenses\pycparser-LICENSE.txt >nul
copy /y %SP%\typing_extensions-*.dist-info\licenses\LICENSE build_out\licenses\typing_extensions-LICENSE.txt >nul
copy /y %SP%\cryptography-*.dist-info\licenses\LICENSE build_out\licenses\cryptography-LICENSE.txt >nul
copy /y %SP%\cryptography-*.dist-info\licenses\LICENSE.APACHE build_out\licenses\cryptography-LICENSE.APACHE.txt >nul
copy /y %SP%\cryptography-*.dist-info\licenses\LICENSE.BSD build_out\licenses\cryptography-LICENSE.BSD.txt >nul
copy /y %SP%\psutil-*.dist-info\LICENSE build_out\licenses\psutil-LICENSE.txt >nul
copy /y ui\vendor\three\LICENSE build_out\licenses\three.js-LICENSE.txt >nul
copy /y ui\vendor\meshoptimizer\LICENSE.md build_out\licenses\meshoptimizer-LICENSE.md >nul
copy /y installer\THIRD-PARTY.txt build_out\licenses\THIRD-PARTY.txt >nul

rem compile
set ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe
if not exist "%ISCC%" set ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe
for /f "tokens=2 delims='" %%v in ('findstr /b /c:"VERSION = " engine\app.py') do set APPVER=%%v
"%ISCC%" /Q /DAppVersion=%APPVER% installer\MVKSaveEditor.iss || exit /b 1

for /f "usebackq delims=" %%d in (`powershell -NoProfile -Command "[Environment]::GetFolderPath('Desktop')"`) do set DESK=%%d
copy /y build_out\installer\MVKSaveEditor-Setup.exe "%DESK%\MVKSaveEditor-Setup.exe" >nul || exit /b 1
echo Installer: %DESK%\MVKSaveEditor-Setup.exe
