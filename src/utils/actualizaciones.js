export const REPO = 'wyzetevio/Marketbook';
export const API = `https://api.github.com/repos/${REPO}/releases/latest`;
const version = v => {
  const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(v || '');
  if (!match) return null;
  const parts = match.slice(1).map(Number);
  return parts.every(Number.isSafeInteger) ? parts : null;
};
export function compararVersiones(a,b) {
  const x=version(a), y=version(b);
  if (!x || !y) throw new Error('Formato de version no valido.');
  for(let i=0;i<3;i++) if(x[i]!==y[i]) return x[i]>y[i]?1:-1;
  return 0;
}
export function evaluarRelease(release, instalada) {
  if (!release || release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(release.tag_name || '')) throw new Error('No se encontro una version estable valida.');
  const tag=release.tag_name;
  if (compararVersiones(tag, instalada)<=0) return {tipo:'actual', version:instalada};
  const url=`https://github.com/${REPO}/releases/download/${tag}/Marketbook.apk`;
  if (!Array.isArray(release.assets) || !release.assets.some(a=>a.name==='Marketbook.apk' && a.browser_download_url===url && a.state==='uploaded')) throw new Error('La nueva version aun no tiene un APK publicado.');
  return {tipo:'nueva', version:tag.slice(1), url, notas: typeof release.body==='string'?release.body.trim().slice(0,500):''};
}
export async function consultarRelease(instalada, fetcher=fetch) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  try {
    const r=await fetcher(API,{headers:{Accept:'application/vnd.github+json'},signal:controller.signal});
    if(r.status===404) return {tipo:'sin_publicar'};
    if(!r.ok) throw new Error('No se pudo consultar GitHub. Intenta mas tarde.');
    return evaluarRelease(await r.json(),instalada);
  } finally {clearTimeout(timer);}
}
