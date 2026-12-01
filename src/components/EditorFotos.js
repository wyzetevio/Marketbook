import React, {useState} from 'react';
import {View,Text,Pressable,Image,ActivityIndicator} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppTheme} from '../theme';
import {VisorFotos} from './GaleriaFotos';
export default function EditorFotos({portada,extras,seleccionar,quitar,agregarExtra,quitarExtra,ocupado}){
 const t=useAppTheme();const [visor,setVisor]=useState(null);
 const fotos=[...(portada?[portada]:[]),...extras.map(x=>x.uri)];
 const accion=(icono,texto,onPress,disabled=false)=><Pressable accessibilityRole="button" accessibilityLabel={texto} disabled={ocupado||disabled} onPress={onPress} style={{flex:1,minHeight:52,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:6,borderRadius:10,borderWidth:1,borderColor:t.colors.borde,backgroundColor:t.colors.superficie,padding:6,opacity:ocupado||disabled?.5:1}}><Ionicons name={icono} size={19} color={t.colors.acento}/><Text style={{color:t.colors.texto,fontSize:12,fontWeight:'600',flexShrink:1,textAlign:'center'}}>{texto}</Text></Pressable>;
 return <View style={{gap:12,marginBottom:18}}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{color:t.colors.texto,fontWeight:'700',fontSize:17}}>Fotografías</Text><Text style={{color:t.colors.textoSecundario,fontSize:12}}>{fotos.length}/5</Text></View>
  <Text style={{color:t.colors.textoSecundario,fontSize:13,lineHeight:19}}>Muestra el estado real del ejemplar. La portada será la imagen principal del catálogo.</Text>
  <View style={{borderWidth:1,borderColor:t.colors.borde,borderRadius:14,padding:12,backgroundColor:t.colors.superficieAlt,gap:10}}>
   <Text style={{color:t.colors.texto,fontWeight:'600'}}>Portada principal</Text>
   {portada?<Pressable accessibilityRole="button" accessibilityLabel="Ver portada" onPress={()=>setVisor(0)} style={{height:180,backgroundColor:t.colors.superficie,borderRadius:10,overflow:'hidden'}}><Image source={{uri:portada}} resizeMode="contain" style={{width:'100%',height:'100%'}}/><View style={{position:'absolute',right:8,bottom:8,backgroundColor:t.colors.superficie,padding:7,borderRadius:8}}><Ionicons name="expand-outline" size={18} color={t.colors.texto}/></View></Pressable>:<View style={{height:94,justifyContent:'center',alignItems:'center',gap:5}}><Ionicons name="image-outline" size={34} color={t.colors.textoTenue}/><Text style={{color:t.colors.textoSecundario,fontSize:12}}>Añade una portada (opcional)</Text></View>}
   <View style={{flexDirection:'row',gap:8}}>{accion('camera-outline',portada?'Cambiar con cámara':'Tomar foto',()=>seleccionar('camara'))}{accion('images-outline','Galería',()=>seleccionar('galeria'))}</View>
   {portada&&<Pressable accessibilityRole="button" disabled={ocupado} onPress={quitar} style={{padding:8,alignSelf:'center'}}><Text style={{color:t.colors.peligro,fontWeight:'600',fontSize:12}}>Quitar portada</Text></Pressable>}
  </View>
  <View style={{gap:9}}><View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={{color:t.colors.texto,fontWeight:'600'}}>Fotos adicionales</Text><Text style={{color:t.colors.textoSecundario,fontSize:12}}>{extras.length}/4</Text></View>
   <View style={{flexDirection:'row',gap:8}}>{Array.from({length:4},(_,i)=>{const x=extras[i];return <View key={i} style={{flex:1,aspectRatio:1,maxWidth:110,borderRadius:10,backgroundColor:t.colors.superficieAlt,borderWidth:1,borderColor:t.colors.borde,overflow:'hidden'}}>{x?<><Pressable accessibilityRole="button" accessibilityLabel={`Ver foto adicional ${i+1}`} onPress={()=>setVisor(i+(portada?1:0))} style={{flex:1}}><Image source={{uri:x.uri}} style={{width:'100%',height:'100%'}} resizeMode="cover"/></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Quitar foto adicional ${i+1}`} disabled={ocupado} onPress={()=>quitarExtra(i)} style={{position:'absolute',right:2,top:2,padding:5,borderRadius:20,backgroundColor:'rgba(0,0,0,.7)'}}><Ionicons name="close" size={16} color="white"/></Pressable></>:<View style={{flex:1,justifyContent:'center',alignItems:'center'}}><Ionicons name="image-outline" size={22} color={t.colors.textoTenue}/></View>}</View>})}</View>
   <View style={{flexDirection:'row',gap:8}}>{accion('camera-outline','Tomar foto',()=>agregarExtra(true),extras.length>=4)}{accion('images-outline','Añadir de galería',()=>agregarExtra(false),extras.length>=4)}</View>
   <Text style={{color:t.colors.textoSecundario,fontSize:12}}>{extras.length>=4?'Límite de fotos alcanzado. Quita una para añadir otra.':'Incluye contraportada, páginas o detalles del estado.'}</Text>
  </View>
  {ocupado&&<ActivityIndicator color={t.colors.acento}/>}
  <VisorFotos fotos={fotos} indice={visor} cerrar={()=>setVisor(null)} cambiar={setVisor}/>
 </View>;
}
