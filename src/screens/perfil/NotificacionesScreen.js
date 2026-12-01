import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { avisosPedidoService } from "../../services/avisosPedidoService";
import { Header } from '../../components';
import { useAuth } from '../../hooks';
import { useAppTheme } from '../../theme';
import {
  activarNotificaciones, desactivarNotificaciones,
  estaHabilitado, notificacionDePrueba,
} from '../../services/notificacionesService';

export default function NotificacionesScreen({ navigation }) {
  const { user } = useAuth();
  const t = useAppTheme();
  const [avisos,setAvisos]=useState([]),[errorAvisos,setErrorAvisos]=useState(""),[cargandoAvisos,setCargandoAvisos]=useState(false);
  const cargarAvisos=useCallback(async()=>{setCargandoAvisos(true);try{setAvisos(await avisosPedidoService.listar());setErrorAvisos("");}catch(e){setErrorAvisos(e.message);}finally{setCargandoAvisos(false);}},[]);
  useFocusEffect(useCallback(()=>{cargarAvisos();const id=setInterval(cargarAvisos,20000);return()=>clearInterval(id);},[cargarAvisos]));
  const abrirAviso=async(a)=>{try{if(!a.leido){await avisosPedidoService.leer(a.id);setAvisos(prev=>prev.map(x=>x.id===a.id?{...x,leido:true}:x));}navigation.navigate(a.tipo==="venta"||a.tipo==="entregado"?"MisVentas":"MisCompras");}catch(e){setErrorAvisos(e.message);}};
  const [activo, setActivo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('Permisos opcionales; puedes continuar usando Marketbook sin activarlos.');
  useEffect(() => {
    let vivo = true;
    estaHabilitado(user?.id).then((valor) => { if (vivo) setActivo(valor); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [user?.id]);
  const ejecutar = async (accion) => {
    if (ocupado || !user?.id) return;
    setOcupado(true);
    try {
      if (accion === 'activar') {
        const resultado = await activarNotificaciones(user.id);
        setActivo(true);
        setMensaje(resultado.detalle);
      } else if (accion === 'desactivar') {
        await desactivarNotificaciones(user.id);
        setActivo(false);
        setMensaje('Desactivadas en tu cuenta. El permiso del sistema se cambia en Ajustes.');
      } else {
        if (!activo) {
          const resultado = await activarNotificaciones(user.id);
          setActivo(true);
          setMensaje(resultado.detalle);
        }
        await notificacionDePrueba();
        setMensaje('Se programó una notificación local de prueba.');
      }
    } catch (error) {
      setMensaje(error.message || 'No se pudo completar la acción.');
      if (error.permisoBloqueado) {
        Alert.alert('Permiso bloqueado', 'Puedes cambiarlo en Ajustes.', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Abrir Ajustes', onPress: () => Linking.openSettings().catch(() => {}) },
        ]);
      }
    } finally { setOcupado(false); }
  };
  const boton = (titulo, accion) => (
    <Pressable
      key={accion} disabled={ocupado} accessibilityRole="button"
      onPress={() => ejecutar(accion)}
      style={{ backgroundColor: t.colors.primario, borderRadius: t.radius.md, padding: t.spacing.md }}
    >
      <Text style={{ color: t.colors.textoSobrePrimario, textAlign: 'center' }}>{titulo}</Text>
    </Pressable>
  );
  return <View style={{ flex: 1, backgroundColor: t.colors.fondo }}>
    <Header titulo="Notificaciones" onAtras={() => navigation.goBack()} />
    <ScrollView contentContainerStyle={{ padding: t.spacing.lg, gap: t.spacing.md }}>
      <Text style={{ color: t.colors.texto }}>{activo ? 'Notificaciones habilitadas' : 'Notificaciones desactivadas'}</Text>
      <Text style={{ color: t.colors.textoSecundario }}>{mensaje}</Text>
      {boton('Activar notificaciones', 'activar')}
      {boton('Probar notificación local', 'probar')}
      {activo ? boton('Desactivar en mi cuenta', 'desactivar') : null}
      <Text style={{ color: t.colors.textoSecundario }}>
        Los avisos de pedidos se guardan en tu cuenta. En Expo Go se consultan al abrir la app; los avisos con la app cerrada necesitan una compilación propia y push configurado.
      </Text>
      <View style={{height:1,backgroundColor:t.colors.borde,marginVertical:6}}/>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{color:t.colors.texto,fontSize:18,fontWeight:'700'}}>Actividad de pedidos</Text><Pressable accessibilityRole="button" onPress={cargarAvisos} disabled={cargandoAvisos}><Text style={{color:t.colors.acento,padding:10}}>{cargandoAvisos?'Cargando…':'Actualizar'}</Text></Pressable></View>
      {!!errorAvisos && <Text style={{color:t.colors.peligro}}>{errorAvisos}</Text>}
      {!avisos.length&&!cargandoAvisos&&!errorAvisos&&<Text style={{color:t.colors.textoSecundario}}>Aún no hay avisos nuevos. Las compras y los cambios de estado aparecerán aquí.</Text>}
      {avisos.map(a=><Pressable key={a.id} accessibilityRole="button" onPress={()=>abrirAviso(a)} style={{flexDirection:'row',gap:12,padding:14,borderWidth:1,borderColor:t.colors.borde,borderRadius:12,backgroundColor:a.leido?t.colors.superficie:t.colors.acentoSuave}}><Ionicons name={a.tipo==='venta'?'pricetag-outline':a.tipo==='enviado'?'cube-outline':'receipt-outline'} size={22} color={t.colors.acento}/><View style={{flex:1,gap:4}}><Text style={{color:t.colors.texto,fontWeight:a.leido?'500':'700'}}>{a.titulo}{a.leido?'':' •'}</Text><Text style={{color:t.colors.textoSecundario,fontSize:13,lineHeight:19}}>{a.mensaje}</Text><Text style={{color:t.colors.textoTenue,fontSize:11}}>{new Date(a.fecha).toLocaleString('es-PE')}</Text></View><Ionicons name="chevron-forward" size={18} color={t.colors.textoTenue}/></Pressable>)}
    </ScrollView>
  </View>;
}
