@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
set "GYMTUTOR_LAUNCHER=%~f0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "$content = [IO.File]::ReadAllText($env:GYMTUTOR_LAUNCHER); & ([scriptblock]::Create(($content -split '(?m)^# POWERSHELL\r?$', 2)[1]))"
set "GYMTUTOR_EXIT=%errorlevel%"
if not "%GYMTUTOR_EXIT%"=="0" pause
exit /b %GYMTUTOR_EXIT%

# POWERSHELL
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$minimumVersion = [version]'22.13.0'
$appRoot = Split-Path -Parent $env:GYMTUTOR_LAUNCHER
$runtimeRoot = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'GymTutor\runtime'

function Test-NodeRuntime([string]$Executable) {
    if (-not (Test-Path -LiteralPath $Executable -PathType Leaf)) { return $false }
    try {
        # Tester SQLite en memoire ne touche pas aux progres de l'application.
        $null = & $Executable --no-warnings -e "const [major, minor] = process.versions.node.split('.').map(Number); if (major < 22 || (major === 22 && minor < 13) || typeof fetch !== 'function') process.exit(1); const db = new (require('node:sqlite').DatabaseSync)(':memory:'); db.close();" 2>$null
        return $LASTEXITCODE -eq 0
    } catch { return $false }
}

function Install-NodeRuntime {
    $machineArchitecture = $env:PROCESSOR_ARCHITEW6432
    if (-not $machineArchitecture) { $machineArchitecture = $env:PROCESSOR_ARCHITECTURE }
    $architecture = switch ($machineArchitecture) {
        'AMD64' { 'x64' }
        'ARM64' { 'arm64' }
        'x86'   { 'x86' }
        default { throw "Architecture Windows non prise en charge : $machineArchitecture" }
    }

    Write-Host 'Node.js absent, trop ancien ou incompatible. Installation automatique...'
    # Archives officielles : installation pour cet utilisateur, sans droits administrateur.
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $releases = Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json' -TimeoutSec 60
    $release = $releases | Where-Object {
        $_.lts -and $_.version -match '^v\d+\.\d+\.\d+$' -and
        [version]$_.version.Substring(1) -ge $minimumVersion -and
        $_.files -contains "win-$architecture-zip"
    } | Sort-Object { [version]$_.version.Substring(1) } -Descending | Select-Object -First 1
    if (-not $release) { throw "Aucune version LTS compatible avec Windows $architecture n'est disponible." }

    $folderName = "node-$($release.version)-win-$architecture"
    $archiveName = "$folderName.zip"
    $releaseUrl = "https://nodejs.org/dist/$($release.version)"
    $downloadPath = Join-Path ([IO.Path]::GetTempPath()) ("gymtutor-node-$([guid]::NewGuid().ToString('N')).zip")
    try {
        Write-Host "Telechargement de Node.js $($release.version) ($architecture)..."
        $checksums = (Invoke-WebRequest -UseBasicParsing -Uri "$releaseUrl/SHASUMS256.txt" -TimeoutSec 60).Content
        $checksum = [regex]::Match($checksums, ('(?m)^([a-fA-F0-9]{64})\s+' + [regex]::Escape($archiveName) + '\r?$'))
        if (-not $checksum.Success) { throw "L'empreinte officielle de $archiveName est introuvable." }
        Invoke-WebRequest -UseBasicParsing -Uri "$releaseUrl/$archiveName" -OutFile $downloadPath -TimeoutSec 300
        if ((Get-FileHash -LiteralPath $downloadPath -Algorithm SHA256).Hash -ne $checksum.Groups[1].Value) {
            throw 'Le fichier telecharge est endommage (empreinte SHA256 incorrecte). Relance run.bat.'
        }

        Write-Host 'Verification reussie. Extraction de Node.js...'
        $null = New-Item -ItemType Directory -Path $runtimeRoot -Force
        Expand-Archive -LiteralPath $downloadPath -DestinationPath $runtimeRoot -Force
        $installedNode = Join-Path $runtimeRoot "$folderName\node.exe"
        if (-not (Test-NodeRuntime $installedNode)) { throw 'Node.js a ete extrait mais ne peut pas executer SQLite sur cet ordinateur.' }
        Write-Host "Node.js installe dans $runtimeRoot"
        return $installedNode
    } finally {
        if (Test-Path -LiteralPath $downloadPath) { Remove-Item -LiteralPath $downloadPath -Force }
    }
}

try {
    Set-Location -LiteralPath $appRoot
    Write-Host 'Verification des prerequis de GymTutor...'
    $candidates = @(Get-Command node.exe -CommandType Application -All -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
    if (Test-Path -LiteralPath $runtimeRoot) {
        $candidates += @(Get-ChildItem -LiteralPath $runtimeRoot -Directory -Filter 'node-v*-win-*' |
            Sort-Object LastWriteTime -Descending | ForEach-Object { Join-Path $_.FullName 'node.exe' })
    }
    $node = $null
    foreach ($candidate in $candidates) {
        if (Test-NodeRuntime $candidate) { $node = $candidate; break }
    }
    if (-not $node) { $node = Install-NodeRuntime }

    Write-Host 'Node.js et SQLite sont prets. Aucun paquet supplementaire a installer.'
    Write-Host 'Demarrage de GymTutor...'
    & $node (Join-Path $appRoot 'launcher.mjs')
    exit $LASTEXITCODE
} catch {
    Write-Host "Impossible de demarrer GymTutor : $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Si l'installation a echoue, verifie la connexion Internet puis relance run.bat."
    exit 1
}
