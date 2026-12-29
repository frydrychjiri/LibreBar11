@echo off
chcp 65001 >nul
echo ====================================================
echo   LibreBar11 - Kompilace samostatneho .EXE souboru
echo ====================================================
where dotnet >nul 2>nul
if %errorlevel% neq 0 (
    echo [CHYBA] Nenalezen .NET 10 SDK.
    echo Nainstalujte jej v Terminalu Windows prikazem:
    echo   winget install Microsoft.DotNet.SDK.10
    echo nebo stahnete z https://dotnet.microsoft.com/download/dotnet/10.0
    pause
    exit /b 1
)

echo Kompiluji samostatny win-x64 EXE soubor...
dotnet publish LibreBar11.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o .\dist-exe

if %errorlevel% neq 0 (
    echo [CHYBA] Kompilace selhala.
    pause
    exit /b 1
)

echo.
echo [HOTOVO] Soubor byl uspesne vytvoren zde:
echo   %cd%\dist-exe\LibreBar11.exe
echo.
pause
