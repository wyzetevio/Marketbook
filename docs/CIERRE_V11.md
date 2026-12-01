# Marketbook 1.1 — cierre funcional

Actualización sobre el proyecto SDK 58 local. No reemplaza la base de datos ni requiere crear usuarios nuevos si ya existen. El código nuevo requiere la migración aditiva antes de abrir el catálogo. Se mantienen pagos y envíos SIMULADOS.

## 1. Base de datos (imprescindible)
En el proyecto Supabase que usa el `.env` original, haz respaldo y verifica S08, S09 y S10 (si la cámara y portadas ya funcionaban, no repitas migraciones antiguas sin revisar). Abre SQL Editor → New query. Pega y ejecuta íntegro `supabase/migrations/20261201_cierre_final.sql`. Contiene `BEGIN/COMMIT`, crea direcciones con RLS privada, fotos adicionales, estado de envío por detalle y RPC restringidas por propiedad. No elimina tablas ni datos. Si falla, conserva el mensaje exacto; no continúes hasta resolverlo. Esta migración no fue ejecutada en la nube por el asistente.

Verificación de esquema, solo lectura:
```sql
select table_name,column_name from information_schema.columns where table_schema='public' and ((table_name='publicaciones' and column_name='fotos') or (table_name='detalle_pedido' and column_name='enviado') or table_name='direcciones');
select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in ('marketbook_marcar_envio','marketbook_confirmar_recepcion','marketbook_mis_ventas_final');
select schemaname,tablename,policyname from pg_policies where schemaname='public' and tablename='direcciones';
```

## 2. Actualización local sin perder `.env`
Preferir el parche incremental si ya tienes la edición SDK 58 corregida con las dependencias actualizadas por Expo. Cierra Metro, extrae el ZIP de parche fuera del proyecto y ejecuta `aplicar_actualizacion.ps1` desde la carpeta real que contiene package.json (guarda una copia de los archivos sustituidos). No altera package.json, lock ni `.env`. Si partes de cero, usa el ZIP completo y copia el `.env` original (solo URL y clave publicable).

`npm test` → esperado: 20 pruebas locales; `npm run check`; `npx expo-doctor`; `npx expo start --go -c`.

## 3. Recuperación de contraseña
Supabase Dashboard → Authentication → URL Configuration → Redirect URLs: añadir `marketbook-utp://recuperar`. Conservar la plantilla de restablecimiento que contiene `{{ .ConfirmationURL }}`. El enlace funciona con la app instalada y registrada para el esquema, no se acredita con Expo Go. Prueba con cuenta de prueba y correo accesible: solicita enlace, ábrelo en el APK, define una contraseña nueva, inicia sesión con ella. No compartas correo, contraseña ni enlace en capturas.

## 4. Prueba de los requisitos ampliados
- Buscar título/autor, categoría, condición y precio mín./máx.; probar rango invertido.
- Mi cuenta: cambiar nombre, foto de cámara o galería y quitarla. Las fotos de perfil son públicas; no usar datos privados.
- Publicar con portada y hasta cuatro fotos adicionales; editar y verificar detalle desde otra cuenta.
- Checkout: introducir dirección ficticia, guardar, elegir y quitar; verificar aislamiento entre dos cuentas. GPS sigue disponible.
- Elegir pago simulado/tarjeta/Yape/contra entrega. No solicita datos de tarjeta ni cobra dinero.
- Vendedor: Mis ventas → Marcar envío simulado. Si hay múltiples vendedores, cada uno confirma su detalle. Comprador: Mis compras → Confirmar recepción simulada una vez enviados todos los detalles.
- Avisos locales, acelerómetro, modo oscuro, sesión/carrito persistentes y error offline. Capturas sin datos privados.

## 5. Pruebas de backend en la laptop
Usa cuentas de prueba dedicadas; la prueba crea un pedido y libro vendido de prueba, no afecta compras existentes. En PowerShell:
```powershell
$env:EMAIL_A = Read-Host 'Correo vendedor de prueba'
$env:EMAIL_B = Read-Host 'Correo comprador de prueba'
$env:PASS_A = (Get-Credential -UserName $env:EMAIL_A -Message 'Contraseña vendedor').GetNetworkCredential().Password
$env:PASS_B = (Get-Credential -UserName $env:EMAIL_B -Message 'Contraseña comprador').GetNetworkCredential().Password
$env:MARKETBOOK_FINAL = '1'
node scripts/probar_backend.mjs
Remove-Item Env:PASS_A,Env:PASS_B,Env:EMAIL_A,Env:EMAIL_B,Env:MARKETBOOK_FINAL -ErrorAction SilentlyContinue
```
El script guarda `scripts/ultimo_resultado.txt`. La opción final incorpora 9 verificaciones (algunas dependen de las anteriores). No se ejecutó contra Supabase en este entorno.

## 6. APK y GitHub
`npx eas-cli@latest login`, `npx eas-cli@latest init`, `npx eas-cli@latest build:configure`. Configura las variables públicas `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en EAS preview. Para push remoto, además configura Firebase/FCM v1 correspondiente a `com.marketbook.utp`, `google-services.json` y EAS projectId; aplica la migración push si no está aplicada y despliega `notify-sale` con verificación JWT. El push remoto no se ha probado y no es un requisito explícito de la rúbrica. Guía: https://docs.expo.dev/push-notifications/push-notifications-setup/.

`npx eas-cli@latest build --platform android --profile preview`. Instala el APK descargado, detén Metro, ejecuta pruebas físicas. Publica en rama nueva sin `.env`, node_modules, claves ni credenciales. No fuerces push. Ver instrucciones Git en `docs/PROYECTO_FINAL.md`.

## 7. Resultados reales del entorno de revisión
20 pruebas locales OK, 0 fallos; exportación Android Metro/Hermes OK, 3.6 MB (variables ficticias, no APK). No se dispone de SDK Android/keystore ni acceso a Supabase Marketbook/EAS. No se ha comprobado la migración contra PostgreSQL real, el correo de recuperación, push remoto ni instalación del APK. No se ha publicado en GitHub. No presentar estos resultados como una calificación oficial.
