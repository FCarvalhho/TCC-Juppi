param([string]$JavaHome = $env:JAVA_HOME)
$ErrorActionPreference = 'Stop'
if (-not $JavaHome) {
    $jdk = Get-ChildItem -LiteralPath (Join-Path $env:USERPROFILE '.jdks') -Directory -ErrorAction SilentlyContinue |
        Where-Object { Test-Path (Join-Path $_.FullName 'bin\javac.exe') } |
        Where-Object { (Get-Content (Join-Path $_.FullName 'release') -Raw) -match 'JAVA_VERSION="21\.' } |
        Sort-Object Name -Descending | Select-Object -First 1
    if ($jdk) { $JavaHome = $jdk.FullName }
}
if (-not $JavaHome) { throw 'Informe -JavaHome com o caminho do JDK 21.' }
& (Join-Path $PSScriptRoot 'iniciar-banco.ps1')
$oldJava = $env:JAVA_HOME
Push-Location $PSScriptRoot
try {
    $env:JAVA_HOME = $JavaHome
    & .\gradlew.bat --no-daemon bootRun
    if ($LASTEXITCODE -ne 0) { throw 'Falha na execução do backend.' }
} finally { $env:JAVA_HOME = $oldJava; Pop-Location }
