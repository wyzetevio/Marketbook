# Marketbook V1.2 — fotografías, seguimiento y avisos

## Instalación (no reinstalar dependencias)
1. Detener Metro con Ctrl+C. Aplicar el parche desde la carpeta actual de Marketbook V1.1. Mantiene `.env`, `node_modules`, `package.json`, `package-lock.json` y configuración EAS; solo incrementa la versión de app y hace respaldo.
2. En el mismo proyecto Supabase donde pasaron las 39 pruebas, hacer respaldo y ejecutar únicamente `supabase/migrations/20261201_120000_notificaciones_pedidos.sql` en SQL Editor. No repetir migraciones anteriores. La nueva tabla y triggers se agregan dentro de una transacción. No se recrean avisos de pedidos históricos.
3. `npm test` (26 esperadas), luego `npx expo start --go -c`.

## Galería
- Formulario: portada con vista previa, botones de cámara y galería, cuatro espacios adicionales uniformes, quitar fotos desde cada miniatura. Hasta cinco fotos en total. Tap abre visor y botón 2× amplía; flechas cambian imagen; X o Atrás cierra.
- Detalle: imagen principal sin recorte, miniaturas cuadradas y visor. Si una imagen remota falla, se muestra un estado alternativo. La compresión preexistente se mantiene: no recupera detalle perdido de fotografías ya guardadas.

## Avisos persistentes y seguimiento
- Compra confirmada: comprador; nueva venta: vendedor; pedido completamente enviado: comprador; recepción confirmada: vendedores. El disparador se ejecuta en la misma transacción SQL de la compra/cambio de estado. RLS restringe acceso al dueño; solamente `leido` es editable. No se genera una fecha de entrega ni seguimiento GPS ficticio. Para pedidos de varios vendedores, el estado global pasa a enviado cuando todos los detalles se marcan enviados.
- Perfil > Notificaciones > Actividad de pedidos. Tocar un aviso marca leído y abre su historial. En Expo Go, con permisos habilitados, se consulta cada 20 segundos mientras la app está activa y al volver a abrirla; no recibe push remoto con app cerrada. Compra propia conserva aviso inmediato local. La bandeja se registra aunque se desactiven los avisos del sistema.
- Mis compras y Mis ventas: seguimiento visual de tres estados. Actualizar deslizando hacia abajo. Los envíos y recepción son simulados.

## Validación contra Supabase (47 esperadas; 39 base + 8 avisos)
Usar dos cuentas de prueba existentes. Crea otro pedido de prueba que queda en el historial. En PowerShell:
```powershell
$env:EMAIL_A = Read-Host 'Correo vendedor'
$env:EMAIL_B = Read-Host 'Correo comprador'
$env:PASS_A = (Get-Credential -UserName $env:EMAIL_A -Message 'Clave vendedor').GetNetworkCredential().Password
$env:PASS_B = (Get-Credential -UserName $env:EMAIL_B -Message 'Clave comprador').GetNetworkCredential().Password
$env:MARKETBOOK_FINAL = '1'
$env:MARKETBOOK_AVISOS = '1'
try { node scripts/probar_backend.mjs } finally { Remove-Item Env:EMAIL_A,Env:EMAIL_B,Env:PASS_A,Env:PASS_B,Env:MARKETBOOK_FINAL,Env:MARKETBOOK_AVISOS -ErrorAction SilentlyContinue }
```
El resultado se guarda en scripts/ultimo_resultado.txt. No declarar 47 aprobadas hasta ejecutar la suite. Después, probar una compra desde la UI con dos cuentas: vendedor publica, comprador compra, vendedor marca envío, comprador confirma recepción. Comprobar la bandeja de ambos y un aviso local con los permisos activos. Usar los botones de seguimiento solo para pedidos de prueba.

## Push remoto opcional (app cerrada)
Requiere APK propio, credenciales FCM v1 de Android, proyecto EAS vinculado y token push registrado por cada usuario. Configurar Firebase con el paquete exacto `com.marketbook.utp`, `google-services.json` en la raíz (referenciar `expo.android.googleServicesFile` en app.json), y credencial FCM v1 en EAS (no subir la clave privada de cuenta de servicio a Git). Seguir https://docs.expo.dev/push-notifications/fcm-credentials/ y https://docs.expo.dev/push-notifications/push-notifications-setup/ . Recompilar APK después de la configuración nativa.

Para el servidor, desplegar `supabase/functions/notify-order/index.ts` en el proyecto correcto. CLI: primero `supabase login`, `supabase link --project-ref <referencia real>` y consultar `supabase functions deploy --help`. La función está diseñada para invocación webhook con JWT gateway desactivado (`supabase functions deploy notify-order --no-verify-jwt`), **pero exige un secreto aleatorio fuerte `MARKETBOOK_WEBHOOK_SECRET`** configurado en Edge Function Secrets. Generarlo y guardarlo solo en el servidor, nunca en EXPO_PUBLIC ni en el repositorio. En Database Webhooks, crear webhook INSERT sobre `public.avisos_pedido`, HTTP POST a la URL de `notify-order`, header `Content-Type: application/json` y `x-marketbook-secret` con ese mismo secreto. Ver https://supabase.com/docs/guides/database/webhooks . Si se activó seguridad de acceso de Expo Push, configurar `EXPO_ACCESS_TOKEN` como secreto servidor.

La función consulta la fila real en Supabase, determina el destinatario en servidor, registra tickets por dispositivo y elimina tokens rechazados por DeviceNotRegistered. No envía compra propia (ya es local). El APK con token registrado evita duplicar los avisos locales del monitor; sin webhook configurado se conserva la bandeja pero no se garantiza aviso del sistema. La función no incluye cron de reintentos ni comprobación de receipts; una aceptación de Expo no garantiza entrega. Verificar recepción real en dos dispositivos/instalaciones y revisar tickets y receipts según https://docs.expo.dev/push-notifications/sending-notifications/ . No se ha desplegado esta función ni comprobado push remoto en este entorno. No habilitar el webhook sin haber configurado el secreto.

## Prueba sin internet
En Explorar, carga el catálogo. Activa modo avión y apaga Wi-Fi si sigue activo. Desliza hacia abajo para refrescar y espera hasta 15 segundos; debe mostrar aviso de catálogo sin actualizar o pantalla de error con Reintentar. Los libros ya cargados pueden seguir visibles en memoria, pero pueden estar desactualizados; no se promete compra offline ni caché persistente del catálogo. Desactiva modo avión, reconecta y pulsa Reintentar. No realices una compra mientras no hay conexión.

## Resultado de verificación
26/26 pruebas Node aprobadas en entorno de desarrollo y exportación Android Hermes (3.6 MB) exitosa, con variables de ejemplo solo para compilar. Se incluyen logs. No es un APK ni prueba visual en teléfono. El resultado anterior del usuario fue 20/20 local y 39/39 Supabase para V1.1; V1.2 requiere repetir suite contra la base real y verificar la UI. No se hicieron cambios remotos.
