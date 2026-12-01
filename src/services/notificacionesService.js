import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase/client';
import { logger } from '../utils/logger';

const CANAL = 'marketbook-ventas';
const PREFIJO = 'marketbook:notificaciones:';
// Expo Go incluye soporte parcial de notificaciones en Android.
// Identificamos Expo Go para no solicitar un canal nativo que puede fallar.
const ES_EXPO_GO = Constants.expoGoConfig != null || Constants.appOwnership === 'expo';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const claveOptIn = (id) => `${PREFIJO}${id}:habilitadas`;
const claveToken = (id) => `${PREFIJO}${id}:token`;

async function canalAndroid() {
  if (Platform.OS === 'android' && !ES_EXPO_GO) {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Compras y ventas',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

async function pedirPermiso() {
  await canalAndroid();
  let permiso = await Notifications.getPermissionsAsync();
  if (!permiso.granted && permiso.canAskAgain) {
    permiso = await Notifications.requestPermissionsAsync();
  }
  if (!permiso.granted) {
    const error = new Error('No se autorizó el envío de notificaciones.');
    error.permisoBloqueado = !permiso.canAskAgain;
    throw error;
  }
  return permiso;
}

async function registrarToken(userId) {
  if (ES_EXPO_GO) return {
    push: false,
    detalle: 'Notificaciones locales habilitadas. El push remoto no está disponible en Expo Go Android.',
  };
  if (Platform.OS === 'web' || !Device.isDevice) return {
    push: false, detalle: 'El push remoto necesita un teléfono físico con una development build.'
  };
  const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return {
    push: false, detalle: 'Falta el projectId de EAS en app.json para recibir push remoto.'
  };
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  const { error } = await supabase.from('dispositivos_push').upsert(
    { usuario_id: userId, expo_token: token },
    { onConflict: 'usuario_id,expo_token' },
  );
  if (error) throw new Error(`No se pudo guardar el token: ${error.message}`);
  await AsyncStorage.setItem(claveToken(userId), token);
  return { push: true, detalle: 'Push registrado para esta cuenta y dispositivo.' };
}

export async function activarNotificaciones(userId) {
  if (!userId) throw new Error('Inicia sesión para activar notificaciones.');
  if (Platform.OS === 'web') throw new Error('Prueba las notificaciones en Android o iOS.');
  await pedirPermiso();
  await AsyncStorage.setItem(claveOptIn(userId), 'si');
  try {
    return await registrarToken(userId);
  } catch (error) {
    logger.warn('registrar_push', error);
    return { push: false, detalle: `Notificaciones locales habilitadas; push pendiente: ${error.message}` };
  }
}

// Al volver a iniciar sesión, registrar el token existente sin pedir permisos otra vez.
export async function renovarPushSiAutorizado(userId) {
  if (!userId || Platform.OS === 'web') return;
  try {
    if (await AsyncStorage.getItem(claveOptIn(userId)) !== 'si') return;
    const permiso = await Notifications.getPermissionsAsync();
    if (!permiso.granted) return;
    await canalAndroid();
    await registrarToken(userId);
  } catch (error) { logger.warn('renovar_push', error); }
}

export async function desactivarNotificaciones(userId) {
  if (!userId) return;
  const token = await AsyncStorage.getItem(claveToken(userId));
  if (token) {
    const { error } = await supabase.from('dispositivos_push')
      .delete().eq('usuario_id', userId).eq('expo_token', token);
    if (error) throw new Error(`No se pudo eliminar el token remoto: ${error.message}`);
  }
  await AsyncStorage.multiRemove([claveOptIn(userId), claveToken(userId)]);
}

export async function estaHabilitado(userId) {
  if (!userId || Platform.OS === 'web') return false;
  const [preferencia, permiso] = await Promise.all([
    AsyncStorage.getItem(claveOptIn(userId)),
    Notifications.getPermissionsAsync(),
  ]);
  return preferencia === 'si' && permiso.granted;
}

export async function notificacionLibroPublicado(titulo, userId) {
  if (!(await estaHabilitado(userId))) return false; // no interrumpir la publicación solicitando permiso
  await canalAndroid();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Libro publicado', body: `«${titulo}» ya está disponible en Marketbook.` },
    trigger: null,
  });
  return true;
}

export async function notificacionCompra(userId) {
  if (!(await estaHabilitado(userId))) return false;
  await canalAndroid();
  await Notifications.scheduleNotificationAsync({content: {title: 'Compra confirmada', body: 'Tu compra simulada fue registrada. Revisa Mis compras.'}, trigger: null});
  return true;
}

export async function desvincularPushAlSalir(userId) {
  if (!userId || Platform.OS === 'web') return;
  const token = await AsyncStorage.getItem(claveToken(userId));
  if (!token) return;
  const { error } = await supabase.from('dispositivos_push').delete().eq('usuario_id', userId).eq('expo_token', token);
  if (error) throw new Error('No se pudo desvincular el dispositivo. Revisa tu conexión y vuelve a intentar.');
  await AsyncStorage.removeItem(claveToken(userId));
}

export async function notificacionDePrueba() {
  if (Platform.OS === 'web') throw new Error('Prueba los avisos en Android o iOS.');
  await pedirPermiso();
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Marketbook', body: 'Las notificaciones locales funcionan.' },
      trigger: null,
    });
  } catch (error) {
    if (ES_EXPO_GO) {
      throw new Error('Expo Go no pudo programar la notificación local en este dispositivo. La prueba sigue pendiente y debe verificarse en una compilación propia.');
    }
    throw error;
  }
}

// Servidor comprueba el pedido real y sus vendedores: el cliente NO elige destinatarios.
export async function notificarVenta(pedidoId) {
  if (!Number.isSafeInteger(Number(pedidoId)) || Number(pedidoId) <= 0) return;
  const { data, error } = await supabase.functions.invoke('notify-sale', {
    body: { pedido_id: Number(pedidoId) },
  });
  if (error) throw error;
  return data;
}

// En Expo Go los eventos reales se consultan de la bandeja al abrir la app.
// Si ya existe token push, se evita duplicar el aviso enviado por el servidor.
export async function avisarEventosPedido(userId, eventos) {
  if (!(await estaHabilitado(userId))) return false;
  if (!ES_EXPO_GO && await AsyncStorage.getItem(claveToken(userId))) return false;
  const nuevos=eventos.filter(e=>e.tipo!=='compra');
  if (!nuevos.length) return false;
  await canalAndroid();
  const ultimo=nuevos[nuevos.length-1];
  await Notifications.scheduleNotificationAsync({content:{title:nuevos.length===1?ultimo.titulo:'Novedades de tus pedidos',body:nuevos.length===1?ultimo.mensaje:`Tienes ${nuevos.length} avisos nuevos. Revisa Notificaciones.`,data:{tipo:'pedido',pedidoId:ultimo.pedido_id}},trigger:null});
  return true;
}
