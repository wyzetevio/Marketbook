-- ============================================================================
-- Marketbook - S10 - Grupo 5
-- PORTADAS DE PUBLICACIONES (Supabase Storage + columna `portada`)
--
-- Requisito: haber ejecutado antes 20260928_s08_publicaciones.sql y
-- 20261008_s09_compra_venta.sql. Es idempotente (se puede ejecutar más de una vez).
-- Ejecutar completo en Supabase > SQL Editor > New query > Run.
--
-- Cambios:
--   1. Columna `portada` (text, opcional) en publicaciones: guarda la URL pública
--      de la portada en Storage. NO cambia las políticas RLS de la tabla, porque
--      los grants existentes son a nivel de tabla y ya cubren columnas nuevas.
--   2. Bucket público `portadas` para servir las portadas desde cualquier dispositivo.
--   3. Políticas de Storage: lectura pública del bucket; subida/actualización/borrado
--      solo del dueño (la carpeta raíz debe ser el `auth.uid()`).
--
-- NOTA de revisión: si tu versión de Supabase no incluye el helper
-- `storage.foldername(name)`, reemplaza cada comparación por:
--      name like (auth.uid()::text || '/%')
-- ============================================================================

-- 1. Columna de portada -------------------------------------------------------
alter table public.publicaciones
  add column if not exists portada text;

-- 2. Bucket público de portadas -----------------------------------------------
insert into storage.buckets (id, name, public)
values ('portadas', 'portadas', true)
on conflict (id) do nothing;

-- 3. Políticas de Storage (sobre storage.objects) -----------------------------
-- Lectura pública del bucket (las portadas son visibles para todos).
drop policy if exists "portadas_lectura_publica" on storage.objects;
create policy "portadas_lectura_publica"
  on storage.objects for select
  using (bucket_id = 'portadas');

-- Subir: solo el usuario autenticado, dentro de su propia carpeta {uid}/...
drop policy if exists "portadas_insertar_dueno" on storage.objects;
create policy "portadas_insertar_dueno"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'portadas'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Actualizar: solo el dueño de la carpeta.
drop policy if exists "portadas_actualizar_dueno" on storage.objects;
create policy "portadas_actualizar_dueno"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'portadas'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'portadas'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Borrar: solo el dueño de la carpeta.
drop policy if exists "portadas_eliminar_dueno" on storage.objects;
create policy "portadas_eliminar_dueno"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'portadas'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Recargar el esquema de PostgREST para que exponga la nueva columna.
notify pgrst, 'reload schema';
