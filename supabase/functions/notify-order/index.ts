// Database webhook: INSERT public.avisos_pedido. Custom secret header; never callable by mobile clients.
import { createClient } from 'npm:@supabase/supabase-js@2';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
Deno.serve(async(req)=>{
 if(req.method!=='POST')return json({error:'Método no permitido'},405);
 const secret=Deno.env.get('MARKETBOOK_WEBHOOK_SECRET');
 if(!secret||req.headers.get('x-marketbook-secret')!==secret)return json({error:'No autorizado'},401);
 let id:number;
 try{const body=await req.json();if(body.type!=='INSERT'||body.table!=='avisos_pedido'||body.schema!=='public')return json({error:'Evento no permitido'},400);id=Number(body.record?.id);}catch{return json({error:'Datos inválidos'},400);}
 if(!Number.isSafeInteger(id)||id<=0)return json({error:'Aviso inválido'},400);
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
 const {data:aviso,error}=await admin.from('avisos_pedido').select('id,usuario_id,pedido_id,tipo,titulo,mensaje').eq('id',id).maybeSingle();
 if(error||!aviso)return json({error:'Aviso no disponible'},404);
 // Compra propia: ya se notifica inmediatamente en checkout, y permanece en la bandeja.
 if(aviso.tipo==='compra')return json({ok:true,aceptados:0});
 const {data:dispositivos,error:tokensError}=await admin.from('dispositivos_push').select('expo_token').eq('usuario_id',aviso.usuario_id);
 if(tokensError)return json({error:'No se pudieron consultar dispositivos'},500);
 let aceptados=0,fallos=0;
 for(const {expo_token:token} of dispositivos||[]){
  if(!/^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token))continue;
  const claim=await admin.from('avisos_push_envios').insert({aviso_id:id,expo_token:token});
  if(claim.error?.code==='23505')continue;
  if(claim.error){fallos++;continue;}
  try{
   const response=await fetch('https://exp.host/--/api/v2/push/send',{method:'POST',headers:{'Content-Type':'application/json',...(Deno.env.get('EXPO_ACCESS_TOKEN')?{Authorization:`Bearer ${Deno.env.get('EXPO_ACCESS_TOKEN')}`}:{})},body:JSON.stringify({to:token,title:aviso.titulo,body:aviso.mensaje,sound:'default',channelId:'marketbook-ventas',data:{tipo:aviso.tipo,pedidoId:aviso.pedido_id,avisoId:id}})});
   const result=await response.json();const ticket=Array.isArray(result.data)?result.data[0]:result.data;
   if(!response.ok||ticket?.status!=='ok'){if(ticket?.details?.error==='DeviceNotRegistered')await admin.from('dispositivos_push').delete().eq('usuario_id',aviso.usuario_id).eq('expo_token',token);throw Error('Expo rechazó el aviso');}
   await admin.from('avisos_push_envios').update({ticket_id:ticket.id??null}).eq('aviso_id',id).eq('expo_token',token);
   aceptados++;
  }catch{fallos++;await admin.from('avisos_push_envios').delete().eq('aviso_id',id).eq('expo_token',token);}
 }
 // Un ticket de Expo no prueba que el dispositivo lo haya recibido. Verificar receipts aparte.
 return json({ok:fallos===0,aceptados,fallos},fallos?502:200);
});
