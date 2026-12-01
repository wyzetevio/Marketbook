# Marketbook — cierre del proyecto final (01/12/2026)

**Versión base:** ZIP completo Marketbook.zip, Expo 58.0.25 y RN 0.88.1. No aplicar el parche SDK 57 anterior. Se conserva el flujo de pago simulado, las migraciones originales y el módulo push. La aplicación no fue instalada en dispositivo durante esta auditoría.

## 1. Arranque en Windows
1. Respaldar la carpeta local original. Extraer este ZIP en una carpeta distinta. Copiar tu `.env` original de forma privada (no compartirlo ni subirlo a GitHub). Solo URL y clave pública; nunca `service_role`.
2. Desde la raíz: `npm ci`, `npm test`, `npm run check`, `npx expo-doctor`, `npm run export:android`. Para ejecutar: `npx expo start -c`.
3. Si Expo abre development build por defecto, usar `npx expo start --go -c` para una prueba con Expo Go compatible; la prueba de entrega se hace en APK independiente.
4. Verificar en Supabase que S08, S09, S10 y APF3 push ya estén aplicadas. No volver a aplicar migraciones antiguas indiscriminadamente ni borrar datos. Si falta alguna, revisarla en orden en SQL Editor con respaldo y autorización del dueño del proyecto. No se cambió la base remota en esta auditoría.

## 2. APK independiente (requisito obligatorio)
- `npx eas-cli@latest login`
- `npx eas-cli@latest init` (vincular al proyecto Expo del equipo; no crear uno duplicado si ya existe).
- `npx eas-cli@latest build:configure` (conservar perfil preview de eas.json).
- En Expo Dashboard, proyecto > Environment variables, entorno **preview**, configurar `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con valores públicos reales; también son visibles dentro del APK. No usar una clave secreta.
- `npx eas-cli@latest build --platform android --profile preview`
- Aceptar la configuración de keystore si es el primer build y conservar las credenciales en EAS, no en GitHub. Descargar e instalar el APK en Android, comprobar arranque sin Metro/Expo Go y ejecutar el registro de pruebas. El identificador propuesto `com.marketbook.utp` debe mantenerse o cambiarse antes de registrar el proyecto si el equipo ya tiene otro identificador.
- Documentación oficial: https://docs.expo.dev/build-reference/apk/ y https://docs.expo.dev/eas/environment-variables/usage/.

## 3. Push remoto (ampliación, no exigido explícitamente por la rúbrica)
Se conserva `notify-sale`. Para recepción remota hacen falta proyecto EAS, FCM v1, configuración Android `google-services.json` correspondiente al paquete (archivo suministrado por el equipo), migración push y función desplegada. No se incluyen credenciales. Verificar recepción física con dos cuentas; tickets Expo no son prueba de entrega. Los avisos locales funcionan independientemente de que el push se pueda registrar. Al cerrar sesión se intenta desvincular el token guardado antes de salir; si falla, se muestra error y se debe reintentar. Los cierres involuntarios de sesión y reintentos duraderos siguen siendo casos de mejora para producción.

## 4. Verificación y evidencias
- 12 pruebas automatizadas locales: validaciones, formato, REST con simulación de respuestas, opt-in de notificaciones, configuración APK y sintaxis. No son pruebas físicas ni nuevas consultas al backend real.
- Config pública e introspección nativa de Expo: correctas. `expo install --check` offline: sin discrepancias reportadas; repetir en línea.
- Expo export Android: correcto (Metro + Hermes, 1163 módulos, bundle 3.5 MB). Variables ficticias para compilación estática; no instalar ese bundle como APK.
- Backend: 30 pruebas históricas del 08/10/2026, no se repitieron. El proyecto Supabase de Marketbook no está disponible en la conexión del asistente.
- GitHub main remoto revisado: 0bd3130, SDK 57. No se pudo escribir (403). Integrar con una rama nueva y PR, sin forzar push ni sobrescribir cambios ajenos.
- GitHub Actions incluido: ejecución futura al publicar; no se afirma CI verde.

## 5. Publicación Git segura
Desde el repositorio Git original: `git status`, `git fetch origin`, `git switch -c feature/proyecto-final-sdk58 origin/main`. Respaldar primero cualquier cambio sin commit. Copiar el contenido de este ZIP sobre esa rama, conservando `.git` y `.env` privados. Revisar `git diff` y `git status`, comprobar que `.env`, node_modules y credenciales no figuran en cambios. `git add -A`, `git commit -m "feat: integrar proyecto final Marketbook SDK 58"`, `git push -u origin feature/proyecto-final-sdk58`. Abrir PR a main y fusionar solo después de revisar pruebas y cambios de compañeros. Si hay cambios recientes del equipo, integrarlos antes de copiar archivos.

## 6. Rúbrica 20 puntos
Ver `docs/registro_pruebas_final.csv`. Una función incluida en código no es una prueba en teléfono. No declarar 20/20 hasta completar instalación y demo. La rúbrica pide interfaz, arquitectura, REST, almacenamiento local, hardware, permisos/notificaciones, rendimiento/errores y despliegue/sustentación. Los requisitos de alcance original no terminados siguen registrados en el informe.

## Actualización 1.1
Este documento conserva el resultado de la primera auditoría SDK 58 (12 tests). La segunda auditoría implementó las ampliaciones de alcance y obtuvo 20 tests locales aprobados, exportación Android de 3.6 MB. Consulte `docs/CIERRE_V11.md` para la migración nueva, configuración de recuperación y validación. No confundir exportación con APK.
