import { useCallback, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { subirPortada, eliminarPortada } from '../services/imagenesService';

/**
 * Acciones de portada para publicaciones.
 *  subirImagen(asset) -> Promise<string> URL pública de la imagen subida
 *  eliminarImagen(urlPublica) -> Promise<void> (mejor esfuerzo, no lanza)
 */
export function useImagenPortada() {
  const { user } = useAuth();

  const subirImagen = useCallback(
    (asset) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return subirPortada(asset, user.id);
    },
    [user?.id],
  );

  const eliminarImagen = useCallback((urlPublica) => eliminarPortada(urlPublica), []);

  return useMemo(
    () => ({ subirImagen, eliminarImagen }),
    [subirImagen, eliminarImagen],
  );
}
