# Ejecutar en PowerShell DESDE la carpeta raíz del proyecto, con Internet.
$ErrorActionPreference = 'Stop'
Write-Host 'Instalando dependencias compatibles con Expo (sin reemplazar tu codigo local)...'
npx expo install expo-file-system expo-location expo-sensors expo-notifications expo-device expo-constants
if ($LASTEXITCODE -ne 0) { throw 'Fallo expo install' }
npm install base64-arraybuffer
if ($LASTEXITCODE -ne 0) { throw 'Fallo npm install' }
npx expo install --check
if ($LASTEXITCODE -ne 0) { Write-Warning 'Revisar compatibilidad de versiones' }
Write-Host 'Dependencias preparadas. Ejecuta npx expo start -c para pruebas locales.'
