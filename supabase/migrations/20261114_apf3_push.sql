-- Ejecutar después de las migraciones S08/S09/S10.
-- Nunca exponer la service_role ni los tokens push a otras cuentas.
create table if not exists public.dispositivos_push (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  expo_token text not null check (length(expo_token) between 15 and 255),
  creado_en timestamptz not null default now(),
  primary key (usuario_id, expo_token)
);
alter table public.dispositivos_push enable row level security;
revoke all on public.dispositivos_push from public, anon, authenticated;
grant select, insert, update, delete on public.dispositivos_push to authenticated;
drop policy if exists "push_ver_propio" on public.dispositivos_push;
create policy "push_ver_propio" on public.dispositivos_push for select to authenticated
  using (usuario_id = (select auth.uid()));
drop policy if exists "push_guardar_propio" on public.dispositivos_push;
create policy "push_guardar_propio" on public.dispositivos_push for insert to authenticated
  with check (usuario_id = (select auth.uid()));
drop policy if exists "push_actualizar_propio" on public.dispositivos_push;
create policy "push_actualizar_propio" on public.dispositivos_push for update to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
drop policy if exists "push_eliminar_propio" on public.dispositivos_push;
create policy "push_eliminar_propio" on public.dispositivos_push for delete to authenticated
  using (usuario_id = (select auth.uid()));

-- Solo la Edge Function (service_role) debe acceder al historial de envíos.
create table if not exists public.push_ventas_enviadas (
  pedido_id bigint not null references public.pedidos(id) on delete cascade,
  vendedor_id uuid not null references auth.users(id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (pedido_id, vendedor_id)
);
alter table public.push_ventas_enviadas enable row level security;
revoke all on public.push_ventas_enviadas from public, anon, authenticated;
-- La función Edge usa service_role, nunca las credenciales del cliente.
grant select, insert, update, delete on public.dispositivos_push to service_role;
grant select, insert, delete on public.push_ventas_enviadas to service_role;
notify pgrst, 'reload schema';
