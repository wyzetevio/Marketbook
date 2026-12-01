import {apiRequest} from './apiClient';
export const direccionesService={
 listar:()=>apiRequest('/direcciones',{query:'?select=id,direccion&order=id.desc&limit=20'}),
 guardar:(uid,direccion)=>apiRequest('/direcciones',{method:'POST',body:{usuario_id:uid,direccion:direccion.trim()}}),
 quitar:(id)=>apiRequest('/direcciones',{method:'DELETE',query:`?id=eq.${encodeURIComponent(id)}`})
};
