import * as Location from 'expo-location';

// Solo ubicación en primer plano, bajo acción explícita del usuario.
export async function obtenerDireccionActual() {
  const disponible = await Location.hasServicesEnabledAsync();
  if (!disponible) throw new Error('Activa la ubicación del teléfono para continuar.');
  const permiso = await Location.requestForegroundPermissionsAsync();
  if (!permiso.granted) {
    const error = new Error('Permiso de ubicación denegado. Puedes escribir tu dirección manualmente.');
    error.permisoBloqueado = permiso.canAskAgain === false;
    throw error;
  }
  const posicion = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const { latitude, longitude } = posicion.coords;
  let direccion = '';
  try {
    const [dato] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (dato) {
      direccion = [dato.street && [dato.street, dato.streetNumber].filter(Boolean).join(' '),
        dato.district || dato.subregion, dato.city, dato.region]
        .filter(Boolean).join(', ');
    }
  } catch { /* GPS sigue válido aunque falle la geocodificación. */ }
  return { latitude, longitude, direccion };
}
