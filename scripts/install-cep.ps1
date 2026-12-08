param(
    [switch]$Uninstall
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$CepDir = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$TargetLink = Join-Path $CepDir "com.aljawhar.studio"

if ($Uninstall) {
    if (Test-Path $TargetLink) {
        Remove-Item -Path $TargetLink -Force -Recurse
        Write-Host "Removed CEP link at $TargetLink" -ForegroundColor Yellow
    } else {
        Write-Host "No existing CEP installation found at $TargetLink"
    }
    exit 0
}

# Ensure CSXS debug mode is enabled for CEP 11 and CEP 12
foreach ($ver in @("11", "12")) {
    $regPath = "HKCU:\Software\Adobe\CSXS.$ver"
    if (-not (Test-Path $regPath)) {
        New-Item -Path $regPath -Force | Out-Null
    }
    Set-ItemProperty -Path $regPath -Name "PlayerDebugMode" -Value "1" -Type String
    Set-ItemProperty -Path $regPath -Name "LogLevel" -Value "1" -Type String
}

if (-not (Test-Path $CepDir)) {
    New-Item -Path $CepDir -ItemType Directory -Force | Out-Null
}

if (Test-Path $TargetLink) {
    Remove-Item -Path $TargetLink -Force -Recurse
}

# Create directory junction (works without admin elevation on Windows)
cmd /c mklink /J "`"$TargetLink`"" "`"$ProjectRoot`"" | Out-Null
Write-Host "Linked AL-JAWHAR Studio -> $TargetLink" -ForegroundColor Green
Write-Host "Restart After Effects and open: Window > Extensions > AL-JAWHAR Studio"
