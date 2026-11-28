<#
.SYNOPSIS
    Compila el APK release de LanApp Distribuidora apuntando a la URL HTTPS de AWS.
.EXAMPLE
    .\scripts\build_lanapp_apk.ps1 -ApiUrl "https://app.tu-dominio-prueba.com"
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$ApiUrl
)

$ErrorActionPreference = 'Stop'

if (-not $ApiUrl.StartsWith('https://')) {
    Write-Error "Por seguridad TLS (CWE-319), la URL de AWS para builds release debe iniciar con https://"
    exit 1
}

$env:PATH = "C:\DevTools\flutter\bin;$env:PATH"
$appDir = Join-Path $PSScriptRoot "..\apps\lanapp_distribuidora"

Push-Location $appDir
try {
    Write-Host "[1/3] Descargando dependencias Flutter..." -ForegroundColor Cyan
    flutter pub get

    Write-Host "[2/3] Ejecutando pruebas unitarias..." -ForegroundColor Cyan
    flutter test

    Write-Host "[3/3] Compilando APK Release apuntando a $ApiUrl ..." -ForegroundColor Cyan
    flutter build apk --release --dart-define="SYSTEMCORE_API_URL=$ApiUrl"

    $apk = Join-Path $appDir "build\app\outputs\flutter-apk\app-release.apk"
    if (Test-Path $apk) {
        $sizeMB = [Math]::Round((Get-Item $apk).Length / 1MB, 2)
        Write-Host ""
        Write-Host "OK: APK Release listo ($sizeMB MB): $apk" -ForegroundColor Green
    }
} finally {
    Pop-Location
}
