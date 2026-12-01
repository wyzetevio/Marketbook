# Marketbook APF3 — integración sobre tu avance LOCAL

Este parche fue creado a partir del ZIP local del 14-11-2026. **No es una app completa**: el ZIP proporcionado no incluyó `assets/`, `index.js` ni `.env`. Conserva esos archivos desde tu proyecto actual. No reemplaces `node_modules`, `.env` ni archivos no presentes en el parche.

## Aplicar con seguridad (PowerShell)

1. Haz respaldo de tu proyecto completo antes de sobrescribir cambios.
2. Descomprime `Marketbook_APF3_parche.zip` **dentro de la carpeta raíz** de tu Marketbook local, conservando la estructura `src/`, `supabase/`, `app.json`, etc. Los archivos modificados después de generar el ZIP necesitarán integración manual.
3. Desde la raíz de Marketbook ejecuta: `powershell -ExecutionPolicy Bypass -File .\scripts\instalar_apf3.ps1`. Esto usa Internet e instala dependencias compatibles con el Expo SDK de tu equipo. Actualiza `package.json` y `package-lock.json` automáticamente. No edites la versión de Expo por tu cuenta.
4. Comprueba `npx expo install --check` y ejecuta `npx expo start -c`.

## Supabase (pasos que NO se ejecutan en tu equipo automáticamente)

1. Verifica si ya ejecutaste `20261019_s10_imagenes_publicaciones.sql` en el SQL Editor. Si no, ejecútala; crea bucket `portadas`, la columna `portada` y políticas de almacenamiento.
2. Ejecuta **después** `20261114_apf3_push.sql` (solo una vez por versión del esquema). Crea tokens de dispositivos con RLS e historial de envíos restringido al servidor.
3. Despliega la Edge Function desde la raíz del proyecto (requiere Supabase CLI y sesión autenticada): `supabase functions deploy notify-sale`. Mantén **JWT verification activada**. Si usas el CLI y el proyecto no está enlazado, deberás hacer `supabase login` y `supabase link --project-ref TU_PROJECT_REF` primero. No coloques `service_role` en React Native ni en GitHub.

## Expo push externo (OBLIGATORIO para push real)

1. Configura el proyecto en EAS y el `projectId` de EAS (`eas init` crea este valor). Configura `android.package` y `ios.bundleIdentifier` únicos, que deben coincidir con los IDs usados al crear credenciales.
2. Configura las credenciales FCM v1 (Android) / APNs (iOS) con Expo/EAS y compila una development build. **Push remoto Android no funciona en Expo Go**; una prueba local no demuestra push real.
3. Inicia sesión en el dispositivo del vendedor > Perfil > Notificaciones > Activar. Comprueba que se registró el push token en `dispositivos_push` para su usuario. En otro dispositivo/cuenta, compra un libro de ese vendedor. El backend `notify-sale` valida que el comprador sea dueño del pedido y envía el aviso.
4. La función se invoca después de confirmar la compra y es de mejor esfuerzo; si se pierde la conexión después del pago, la venta puede persistir sin aviso. Para un entorno de producción, instala un evento/webhook fiable del servidor, control de reintentos y verificación de recibos push.
5. Cuando Expo acepta el envío devuelve un ticket, **no es garantía de entrega**. Comprueba la notificación en el teléfono y revisa los recibos según la guía de Expo.

## Pruebas por rúbrica (reales, no presumidas)

- [ ] Cámara: permitir, denegar, capturar, previsualizar, publicar, cerrar/reabrir y verificar portada en otro usuario. Corregida subida usando ArrayBuffer Base64 en React Native.
- [ ] Fotos: bucket y políticas aplicadas; galería; reemplazo y eliminación de portada; no rompe la publicación sin foto.
- [ ] GPS: Checkout > Usar mi ubicación actual; completar manualmente número/referencia; negar permiso no rompe checkout. El GPS sugiere una dirección aproximada, nunca una dirección física garantizada.
- [ ] Acelerómetro: Perfil > Sensores; mover el dispositivo, ver variar X/Y/Z, comprobar cancelación de la suscripción al salir.
- [ ] Permisos: cámara, galería, ubicación, movimiento y notificaciones; caso denegado/bloqueado, iOS y Android si están disponibles.
- [ ] Local: Perfil > Notificaciones > Probar notificación local; después publicar un libro con permiso concedido.
- [ ] Push: dos cuentas y teléfonos físicos, EAS + función desplegada, token guardado y notificación recibida.
- [ ] Errores: desactivar internet y probar cargar, publicar, comprar; los datos de compra deben mantenerse correctos.
- [ ] Rendimiento: comprobar listas con suficientes libros, ausencia de bloqueos, revisión de logs y manejo global de errores.

## Limitaciones de este ZIP y verificaciones pendientes

No se ejecutaron builds Expo ni pruebas móviles reales: el ZIP no incluyó `node_modules`, `assets`, `.env`, `index.js`, ni acceso al Supabase de tu cuenta. En este entorno tampoco está disponible el registro npm. **Código implementado no significa 20/20 garantizado**. Es necesario instalar dependencias, desplegar SQL/Edge Function y probar en dispositivo. Se conservaron los flujos de ventas existentes y el pago simulado. No se ha hecho commit/push.
