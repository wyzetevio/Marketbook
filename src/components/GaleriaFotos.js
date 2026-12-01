import React, { useEffect, useState } from 'react';
import { Modal, View, Text, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { fotosValidas } from '../utils/galeria';

function Foto({uri, style, ...props}) {
  const [error,setError]=useState(false);
  useEffect(()=>setError(false),[uri]);
  return error ? <View style={[style,{alignItems:'center',justifyContent:'center'}]}><Ionicons name="image-outline" size={30} color="#999"/><Text style={{color:'#999',fontSize:11}}>Imagen no disponible</Text></View> : <Image source={{uri}} style={style} onError={()=>setError(true)} {...props}/>;
}
export function VisorFotos({fotos, indice, cerrar, cambiar}) {
  const {width,height}=useWindowDimensions();
  const [zoom,setZoom]=useState(false);
  useEffect(()=>setZoom(false),[indice]);
  const visible=indice!==null && !!fotos[indice];
  return <Modal visible={visible} animationType="fade" onRequestClose={cerrar} statusBarTranslucent>
    <SafeAreaView style={s.visor}>
      <View style={s.barra}><Text style={s.blanco}>{(indice??0)+1} / {fotos.length}</Text><Pressable accessibilityRole="button" accessibilityLabel="Cerrar visor" hitSlop={10} onPress={cerrar} style={s.control}><Ionicons name="close" size={28} color="white"/></Pressable></View>
      {visible && <ScrollView key={`${indice}-${zoom}`} style={{flex:1}} contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center'}} horizontal={zoom} nestedScrollEnabled centerContent>
        {zoom ? <ScrollView nestedScrollEnabled contentContainerStyle={{width:width*2,height:height*1.6,justifyContent:'center'}}><Foto uri={fotos[indice]} style={{width:width*2,height:height*1.6}} resizeMode="contain"/></ScrollView> : <Foto uri={fotos[indice]} style={{width:width-16,height:Math.max(180,height*0.65)}} resizeMode="contain"/>}
      </ScrollView>}
      <View style={s.barra}>
        <Pressable accessibilityRole="button" accessibilityLabel="Foto anterior" disabled={!visible||indice===0} onPress={()=>cambiar(indice-1)} style={[s.control,{opacity:indice===0?.3:1}]}><Ionicons name="chevron-back" size={26} color="white"/></Pressable>
        <Pressable accessibilityRole="button" onPress={()=>setZoom(v=>!v)} style={s.control}><Ionicons name={zoom?'remove-circle-outline':'add-circle-outline'} size={21} color="white"/><Text style={s.blanco}>{zoom?'Ajustar':'Ampliar 2×'}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Foto siguiente" disabled={!visible||indice>=fotos.length-1} onPress={()=>cambiar(indice+1)} style={[s.control,{opacity:indice>=fotos.length-1?.3:1}]}><Ionicons name="chevron-forward" size={26} color="white"/></Pressable>
      </View>
    </SafeAreaView>
  </Modal>;
}
export default function GaleriaFotos({portada,fotos,titulo}) {
  const t=useAppTheme(), {width}=useWindowDimensions();
  const imagenes=fotosValidas(portada,fotos);
  const [seleccion,setSeleccion]=useState(0), [visor,setVisor]=useState(null);
  useEffect(()=>{setSeleccion(0);setVisor(null);},[portada,titulo]);
  const actual=Math.min(seleccion,Math.max(0,imagenes.length-1));
  return <View style={{gap:10,marginTop:12,marginBottom:12}}>
    <View style={{height:Math.min(310,Math.max(205,width*.70)),borderRadius:16,backgroundColor:t.colors.superficieAlt,borderWidth:1,borderColor:t.colors.borde,overflow:'hidden',justifyContent:'center',alignItems:'center'}}>
      {imagenes.length ? <><Foto uri={imagenes[actual]} style={{width:'100%',height:'100%'}} resizeMode="contain"/><View style={[s.etiqueta,{left:10}]}><Text style={s.blanco}>{actual+1}/{imagenes.length}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Ampliar fotografía" onPress={()=>setVisor(actual)} style={[s.etiqueta,{right:10,minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center"}]}><Ionicons name="expand-outline" size={20} color="white"/></Pressable></> : <><Ionicons name="book-outline" size={54} color={t.colors.textoTenue}/><Text style={{color:t.colors.textoSecundario,marginTop:8}}>Sin fotografías</Text></>}
    </View>
    {imagenes.length>1 && <View style={{flexDirection:'row',gap:8}}>{imagenes.map((uri,i)=><Pressable key={uri} accessibilityRole="button" accessibilityLabel={`Fotografía ${i+1}`} accessibilityState={{selected:i===actual}} onPress={()=>setSeleccion(i)} style={{flex:1,maxWidth:88,aspectRatio:1,borderRadius:9,borderWidth:i===actual?2:1,borderColor:i===actual?t.colors.acento:t.colors.borde,backgroundColor:t.colors.superficieAlt,overflow:'hidden'}}><Foto uri={uri} resizeMode="cover" style={{width:'100%',height:'100%'}}/></Pressable>)}</View>}
    {!!imagenes.length && <Text style={{color:t.colors.textoSecundario,fontSize:12,textAlign:'center'}}>Usa el icono de ampliar para ver la fotografía a pantalla completa.</Text>}
    <VisorFotos fotos={imagenes} indice={visor} cerrar={()=>setVisor(null)} cambiar={setVisor}/>
  </View>;
}
const s=StyleSheet.create({visor:{flex:1,backgroundColor:'#101010'},barra:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:12},control:{flexDirection:'row',alignItems:'center',gap:6,padding:10,minHeight:44},blanco:{color:'white',fontWeight:'600',fontSize:13},etiqueta:{position:'absolute',top:10,padding:8,borderRadius:10,backgroundColor:'rgba(0,0,0,.65)'}});
