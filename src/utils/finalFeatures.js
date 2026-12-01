export function filtrarPrecio(libro, minimo, maximo) {
 const min = minimo.trim() === '' ? 0 : Number(minimo.replace(',', '.'));
 const max = maximo.trim() === '' ? Infinity : Number(maximo.replace(',', '.'));
 return !errorRango(minimo,maximo) && Number.isFinite(min) && min >= 0 && (Number.isFinite(max) || max === Infinity) && max >= min && Number(libro.precio) >= min && Number(libro.precio) <= max;
}
export function errorRango(minimo,maximo){
 const min=minimo.trim()===''?0:Number(minimo.replace(',','.'));
 const max=maximo.trim()===''?Infinity:Number(maximo.replace(',','.'));
 return !Number.isFinite(min)||min<0||Number.isNaN(max)||max<min||(!Number.isFinite(max)&&maximo.trim()!=='')?'Rango de precios inválido.':'';
}
export const METODOS = [['simulado','Pago simulado'],['tarjeta','Tarjeta (simulada)'],['yape','Yape (simulado)'],['contra_entrega','Contra entrega (simulada)']];
export function normalizarFotos(portada, fotos){return [...new Set([portada,...(Array.isArray(fotos)?fotos:[])].filter(x=>typeof x==='string'&&x.trim()))].slice(0,5);}
