import {apiRequest} from './apiClient';
const campos='id,pedido_id,tipo,titulo,mensaje,fecha,leido';
export const avisosPedidoService={
 listar:()=>apiRequest('/avisos_pedido',{query:`?select=${campos}&order=id.desc&limit=100`}),
 nuevos:(id)=>apiRequest('/avisos_pedido',{query:`?select=${campos}&id=gt.${Number(id)||0}&order=id.asc&limit=100`}),
 leer:(id)=>apiRequest('/avisos_pedido',{method:'PATCH',query:`?id=eq.${Number(id)}&select=id,leido`,body:{leido:true}}),
};
