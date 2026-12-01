import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { Platform } from 'react-native';
import { supabase, supabaseUrl } from './supabase/client';

// Subida/borrado de portadas sobre Supabase Storage.
// Las portadas viven en el bucket público `portadas`, organizadas por carpeta
// del usuario (`{uid}/{nombre}`) para que las políticas RLS de Storage puedan
// restringir la escritura al dueño.

export const BUCKET_PORTADAS = 'portadas';

const TIPOS_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const TAMANO_MAXIMO = 20 * 1024 * 1024; // 20 MB antes de comprimir

const EXTENSIONES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

function extensionDe(mime) {
  return EXTENSIONES[(mime || '').toLowerCase()] || 'jpg';
}

// Redimensiona y convierte a JPEG (mejor esfuerzo). Convierte HEIC/HEIF a un
// formato legible en todos los dispositivos y reduce el peso antes de subir.
async function prepararImagen(asset) {
  try {
    const resultado = await ImageManipulator.manipulateAsync(
      asset.uri,
      asset.width > 1280 || !asset.width ? [{ resize: { width: 1280 } }] : [],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
    );
    return { uri: resultado.uri, mimeType: 'image/jpeg' };
  } catch {
    // En entornos sin soporte (p. ej. web) usamos el archivo original.
    return asset;
  }
}

/**
 * Sube la imagen seleccionada y devuelve su URL pública (duradera, visible en
 * cualquier dispositivo). Lanza Error con mensaje en español si algo falla.
 *  asset: { uri, mimeType, fileSize } (resultado de expo-image-picker).
 */
export async function subirPortada(asset, userId) {
  if (!asset?.uri) throw new Error('No se seleccionó ninguna imagen.');

  // Algunas cámaras no proporcionan mimeType aunque entreguen un JPEG válido.
  const mime = (asset.mimeType || (asset.uri?.toLowerCase().match(/\.(png|webp|heic|heif)(?:\?|$)/)?.[1] === 'png' ? 'image/png' : 'image/jpeg')).toLowerCase();
  if (!TIPOS_PERMITIDOS.has(mime)) {
    throw new Error('Formato no permitido. Usa una imagen JPG, PNG o WebP.');
  }

  if (asset.fileSize && asset.fileSize > TAMANO_MAXIMO) {
    throw new Error('La imagen es demasiado grande. Usa una de menos de 20 MB.');
  }

  if (!userId) throw new Error('Debes iniciar sesión para subir imágenes.');

  const preparada = await prepararImagen({ ...asset, mimeType: mime });
  const extension = extensionDe(preparada.mimeType);
  const nombre = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const ruta = `${userId}/${nombre}`;

  let contenido;
  try {
    if (Platform.OS === 'web') {
      const respuesta = await fetch(preparada.uri);
      if (!respuesta.ok) throw new Error('No se pudo leer la imagen.');
      contenido = await respuesta.blob();
    } else {
      // React Native: Supabase Storage requiere ArrayBuffer, no Blob.
      const base64 = await FileSystem.readAsStringAsync(preparada.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      contenido = decode(base64);
    }
  } catch {
    throw new Error('No se pudo leer la imagen seleccionada. Inténtalo de nuevo.');
  }

  const { error } = await supabase.storage
    .from(BUCKET_PORTADAS)
    .upload(ruta, contenido, { contentType: preparada.mimeType, upsert: false });

  if (error) throw new Error(`No se pudo subir la imagen: ${error.message || 'revisa el bucket portadas y sus políticas'}`);

  const { data } = supabase.storage.from(BUCKET_PORTADAS).getPublicUrl(ruta);
  if (!data?.publicUrl) throw new Error('No se pudo obtener la URL de la imagen subida.');

  return data.publicUrl;
}

// Extrae la ruta del objeto a partir de su URL pública (para poder borrarlo).
export function pathDeUrlPublica(urlPublica) {
  if (!urlPublica) return null;
  const base = `${supabaseUrl}/storage/v1/object/public/${BUCKET_PORTADAS}/`;
  if (urlPublica.startsWith(base)) return urlPublica.slice(base.length);
  const marca = `/object/public/${BUCKET_PORTADAS}/`;
  const indice = urlPublica.indexOf(marca);
  if (indice !== -1) return urlPublica.slice(indice + marca.length);
  return null;
}

/**
 * Elimina la portada por su URL pública. Mejor esfuerzo: nunca lanza, para no
 * romper el flujo principal si la limpieza falla.
 */
export async function eliminarPortada(urlPublica) {
  const ruta = pathDeUrlPublica(urlPublica);
  if (!ruta) return;
  try {
    await supabase.storage.from(BUCKET_PORTADAS).remove([ruta]);
  } catch {
    // Limpieza opcional: se ignora cualquier error.
  }
}
