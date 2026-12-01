import {useEffect} from 'react';
import {AppState} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAuth} from './AuthContext';
import {avisosPedidoService} from '../services/avisosPedidoService';
import {avisarEventosPedido} from '../services/notificacionesService';
// Consulta solo con sesión y en primer plano. Conserva cursor por cuenta y dispositivo.
export default function MonitorAvisosPedido(){
 const {user,recuperando}=useAuth();
 useEffect(()=>{
  if(!user?.id||recuperando)return;
  let vivo=true,ocupado=false;
  const clave=`marketbook:avisos:${user.id}:cursor`;
  const consultar=async()=>{
   if(!vivo||ocupado||AppState.currentState==='background'||AppState.currentState==='inactive')return;
   ocupado=true;
   try{
    const anterior=await AsyncStorage.getItem(clave);
    const eventos=anterior===null?(await avisosPedidoService.listar()).reverse():await avisosPedidoService.nuevos(anterior);
    if(!vivo)return;
    if(eventos.length){await avisarEventosPedido(user.id,eventos.filter(e=>!e.leido));if(vivo)await AsyncStorage.setItem(clave,String(eventos[eventos.length-1].id));}
   }catch{/* Sin conexión: conservar cursor para reintentar al recuperar red. */}finally{ocupado=false;}
  };
  consultar();const intervalo=setInterval(consultar,20000);
  const sub=AppState.addEventListener('change',estado=>{if(estado==='active')consultar();});
  return()=>{vivo=false;clearInterval(intervalo);sub.remove();};
 },[user?.id,recuperando]);
 return null;
}
