param(
    [switch]$Uninstall
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$CepDir = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$TargetLink = Join-Path $CepDir "com.aljawhar.studio"

function Get-ExistingProjectJunction {
    if (-not (Test-Path -LiteralPath $TargetLink)) {
        return $null
    }

    $item = Get-Item -LiteralPath $TargetLink -Force
    if ($item.LinkType -ne "Junction") {
        throw "Refusing to replace '$TargetLink' because it is not a junction."
    }

    $actualTarget = [System.IO.Path]::GetFullPath([string]$item.Target).TrimEnd('\')
    $expectedTarget = [System.IO.Path]::GetFullPath($ProjectRoot).TrimEnd('\')
    if (-not [string]::Equals($actualTarget, $expectedTarget, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to replace '$TargetLink' because it points to '$actualTarget'."
    }

    return $item
}

if ($Uninstall) {
    $existingLink = Get-ExistingProjectJunction
    if ($existingLink) {
        Remove-Item -LiteralPath $TargetLink -Force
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

if (Get-ExistingProjectJunction) {
    Write-Host "AL-JAWHAR Studio is already linked at $TargetLink" -ForegroundColor Green
    exit 0
}

# Create directory junction (works without admin elevation on Windows)
cmd /c mklink /J "`"$TargetLink`"" "`"$ProjectRoot`"" | Out-Null
Write-Host "Linked AL-JAWHAR Studio -> $TargetLink" -ForegroundColor Green
Write-Host "Restart After Effects and open: Window > Extensions > AL-JAWHAR Studio"
