# Gera o APK de teste do AURUS GYM e copia para a pasta "apk\" na raiz do projeto.
# Uso (na pasta do projeto):  npm run android:apk
# Requisitos: Java 21 (Microsoft OpenJDK) e Android SDK em %LOCALAPPDATA%\Android\Sdk.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# Java: usa JAVA_HOME se existir; senão procura o OpenJDK 21 da Microsoft
if (-not $env:JAVA_HOME -or -not (Test-Path "$env:JAVA_HOME\bin\java.exe")) {
  $jdk = Get-ChildItem "$env:ProgramFiles\Microsoft" -Directory -Filter 'jdk-21*' -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending | Select-Object -First 1
  if (-not $jdk) { throw 'Java 21 não encontrado. Instale com: winget install Microsoft.OpenJDK.21' }
  $env:JAVA_HOME = $jdk.FullName
}

# Android SDK: grava o caminho em android\local.properties (arquivo local, fora do git)
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path "$sdk\platforms")) { throw "Android SDK não encontrado em $sdk" }
$sdkEscaped = $sdk.Replace('\', '\\').Replace(':', '\:')
[IO.File]::WriteAllText("$root\android\local.properties", "sdk.dir=$sdkEscaped`n")

Write-Host '1/3 Compilando o app web...'
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Falha no build web' }

Write-Host '2/3 Sincronizando com o projeto Android...'
npx cap sync android
if ($LASTEXITCODE -ne 0) { throw 'Falha no cap sync' }

Write-Host '3/3 Gerando o APK (a primeira vez demora mais)...'
Push-Location android
try {
  .\gradlew.bat assembleDebug --no-daemon
  if ($LASTEXITCODE -ne 0) { throw 'Falha no Gradle' }
} finally {
  Pop-Location
}

$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Force "$root\apk" | Out-Null
$dest = "$root\apk\AURUS-GYM-$version-teste.apk"
Copy-Item "$root\android\app\build\outputs\apk\debug\app-debug.apk" $dest -Force
Write-Host "APK pronto: $dest"
