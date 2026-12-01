export function fotosValidas(portada, fotos) {
  return [...new Set([portada,...(Array.isArray(fotos)?fotos:[])].filter(x=>typeof x==='string'&&x.trim()))].slice(0,5);
}
