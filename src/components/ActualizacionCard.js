import React,{useEffect,useRef,useState} from 'react';
import {Alert,AppState,Linking,Platform,Text,View} from 'react-native';
import Constants from 'expo-constants';
import app from '../../app.json';
import Button from './Button';
import {useAppTheme} from '../theme';
import {consultarRelease} from '../utils/actualizaciones';
const INSTALADA=app.expo.version;
const esAndroid=Platform.OS==='android';
let ultimaAlerta=null;
let ultimaConsulta=0;
let pendiente=null;
function consultar(){
  if(!pendiente) pendiente=consultarRelease(INSTALADA).finally(()=>{pendiente=null;});
  return pendiente;
}
function mostrar(r){
  ultimaAlerta=r.version;
  Alert.alert('Actualizacion de Marketbook',`Version ${r.version} disponible.\n\n${r.notas || 'Descarga el APK e instalalo sobre la version actual.'}`,[
    {text:'Ahora no',style:'cancel'},
    {text:'Descargar',onPress:()=>Linking.openURL(r.url).catch(()=>Alert.alert('No se pudo abrir el navegador','Vuelve a intentarlo desde Perfil.'))}
  ]);
}
export function MonitorActualizaciones(){
  useEffect(()=>{
    if(!esAndroid || __DEV__ || Constants.executionEnvironment==='storeClient') return;
    let activo=true;
    const revisar=async()=>{
      if(Date.now()-ultimaConsulta<3600000) return;
      ultimaConsulta=Date.now();
      try{const r=await consultar(); if(activo && AppState.currentState==='active' && r.tipo==='nueva' && ultimaAlerta!==r.version) mostrar(r);}catch{/* No bloquear el arranque. */}
    };
    const timer=setTimeout(revisar,1500);
    const sub=AppState.addEventListener('change',s=>{if(s==='active') void revisar();});
    return()=>{activo=false;clearTimeout(timer);sub.remove();};
  },[]);
  return null;
}
export default function ActualizacionCard(){
  const t=useAppTheme();
  const [ocupado,setOcupado]=useState(false);
  const [mensaje,setMensaje]=useState('');
  const ocupadoRef=useRef(false);
  const revisar=async()=>{
    if(ocupadoRef.current)return;
    ocupadoRef.current=true;setOcupado(true);setMensaje('');
    try{
      const r=await consultar();
      if(r.tipo==='nueva' && esAndroid) mostrar(r);
      else if(r.tipo==='nueva') setMensaje('Hay una version Android disponible.');
      else setMensaje(r.tipo==='actual'?'Ya tienes la ultima version publicada.':'Todavia no hay un APK publicado en GitHub.');
    }catch{setMensaje('No se pudo buscar actualizaciones. Comprueba internet o intenta mas tarde.');}
    finally{ocupadoRef.current=false;setOcupado(false);}
  };
  return <View style={{padding:16,gap:8,borderColor:t.colors.borde,borderWidth:1,borderRadius:12,marginTop:12}}>
    <Text style={{color:t.colors.texto,fontWeight:'600'}}>Acerca de Marketbook</Text>
    <Text style={{color:t.colors.textoSecundario}}>Version instalada: {INSTALADA}</Text>
    <Button titulo="Buscar actualizaciones" icono="cloud-download-outline" variante="contorno" cargando={ocupado} onPress={revisar}/>
    {mensaje?<Text accessibilityRole="alert" style={{color:t.colors.textoSecundario}}>{mensaje}</Text>:null}
  </View>;
}
