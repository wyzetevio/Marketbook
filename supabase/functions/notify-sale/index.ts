// Supabase Edge Function: notify-sale. Deploy with JWT verification enabled.
// Triggered after confirmed checkout. Never accepts seller IDs or arbitrary messages.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' },
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const url = Deno.env.get('SUPABASE_URL');
  const roleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !roleKey || !anonKey) return json({ error: 'Servidor sin configurar' }, 500);
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return json({ error: 'No autorizado' }, 401);
  const admin = createClient(url, roleKey, { auth: { persistSession: false } });
  const jwt = authHeader.slice(7);
  const { data: { user }, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !user) return json({ error: 'No autorizado' }, 401);
  let pedidoId: number;
  try { pedidoId = Number((await req.json()).pedido_id); }
  catch { return json({ error: 'Datos inválidos' }, 400); }
  if (!Number.isSafeInteger(pedidoId) || pedidoId <= 0) return json({ error: 'Pedido inválido' }, 400);

  const { data: pedido, error: pedidoError } = await admin.from('pedidos')
    .select('id,comprador_id').eq('id', pedidoId).maybeSingle();
  if (pedidoError) return json({ error: 'Error consultando pedido' }, 500);
  if (!pedido || pedido.comprador_id !== user.id) return json({ error: 'Pedido no autorizado' }, 403);
  const { data: detalles, error: detallesError } = await admin.from('detalle_pedido')
    .select('vendedor_id').eq('pedido_id', pedidoId);
  if (detallesError) return json({ error: 'Error consultando detalle' }, 500);
  const vendedores = [...new Set((detalles || []).map((d) => d.vendedor_id).filter(Boolean))];
  let enviados = 0;
  for (const vendedorId of vendedores) {
    const { data: dispositivos, error: tokError } = await admin.from('dispositivos_push')
      .select('expo_token').eq('usuario_id', vendedorId);
    if (tokError) return json({ error: 'Error consultando dispositivos' }, 500);
    if (!dispositivos?.length) continue;
    // Reintentos del cliente no deben duplicar notificaciones de una misma venta.
    const { error: claimError } = await admin.from('push_ventas_enviadas')
      .insert({ pedido_id: pedidoId, vendedor_id: vendedorId });
    if (claimError?.code === '23505') continue;
    if (claimError) return json({ error: 'Error registrando notificación' }, 500);
    try {
      const mensajes = dispositivos.map((d) => ({
        to: d.expo_token, title: '¡Vendiste un libro!',
        body: 'Tienes una nueva venta en Marketbook. Revisa Mis ventas.',
        data: { tipo: 'venta', pedidoId },
        sound: 'default', channelId: 'marketbook-ventas',
      }));
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mensajes),
      });
      const respuesta = await response.json();
      const tickets = Array.isArray(respuesta?.data) ? respuesta.data : [respuesta?.data];
      if (!response.ok || tickets.length !== mensajes.length || tickets.some((t) => t?.status !== 'ok')) {
        throw new Error('Expo no aceptó todos los mensajes');
      }
      enviados += mensajes.length;
    } catch (error) {
      // Permitir reintento si Expo rechazó el envío; no exponer tokens en logs.
      await admin.from('push_ventas_enviadas').delete()
        .eq('pedido_id', pedidoId).eq('vendedor_id', vendedorId);
      console.warn('Fallo al enviar notificación de venta:', (error as Error).message);
    }
  }
  return json({ ok: true, enviados });
});
