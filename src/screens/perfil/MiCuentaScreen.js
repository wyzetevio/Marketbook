import * as ImagePicker from "expo-image-picker";
import { useImagenPortada } from "../../hooks";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { usePerfil } from '../../hooks';
import { useEstilos } from '../../theme';
import { Aviso, Button, ErrorView, Header, Input, LoadingView } from '../../components';

const MAX_NOMBRE = 80;

function validarNombre(nombre) {
  const limpio = nombre.trim();
  if (limpio.length < 1) return 'Ingresa tu nombre.';
  if (limpio.length > MAX_NOMBRE) return `El nombre no puede tener más de ${MAX_NOMBRE} caracteres.`;
  return '';
}

export default function MiCuentaScreen({ navigation }) {
  const { perfil, cargando, error, actualizar, refrescar } = usePerfil();
  const styles = useEstilos(crearEstilos);
  const { subirImagen } = useImagenPortada();
  const [foto,setFoto]=useState(undefined);
  const [asset,setAsset]=useState(null);
  const [eligiendo,setEligiendo]=useState(false);
  const elegir=async(camara)=>{
    if(guardando||eligiendo)return;setEligiendo(true);setErrorGuardar('');
    try { const p=camara?await ImagePicker.requestCameraPermissionsAsync():await ImagePicker.requestMediaLibraryPermissionsAsync(); if(!p.granted)throw Error('Permiso denegado. Revisa los ajustes.'); const r=camara?await ImagePicker.launchCameraAsync({mediaTypes:['images'],quality:0.8}):await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.8}); if(!r.canceled&&r.assets?.length){setAsset(r.assets[0]);setFoto(undefined);}}catch(e){setErrorGuardar(e.message);}finally{setEligiendo(false);}
  };
  const [nombre, setNombre] = useState('');
  const [inicializado, setInicializado] = useState(false);
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState('');
  const [exito, setExito] = useState('');
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  // El formulario se llena una sola vez: si el perfil se recarga, no se pisa lo que el usuario escribió.
  useEffect(() => {
    if (perfil && !inicializado) {
      setNombre(perfil.nombre ?? '');
      setInicializado(true);
    }
  }, [perfil, inicializado]);

  const errorNombre = useMemo(() => (intentoGuardar ? validarNombre(nombre) : ''), [intentoGuardar, nombre]);
  const sinCambios = nombre.trim() === (perfil?.nombre ?? '').trim() && !asset && foto===undefined;

  const cambiarNombre = (valor) => {
    setNombre(valor);
    // Al editar, los mensajes del guardado anterior dejan de aplicar.
    setErrorGuardar('');
    setExito('');
  };

  const guardar = async () => {
    setIntentoGuardar(true);
    if (validarNombre(nombre) || sinCambios || guardando || eligiendo) return;
    setGuardando(true);
    setErrorGuardar('');
    setExito('');
    try {
      const url = asset ? await subirImagen(asset) : foto;
      const nuevo = await actualizar({ nombre, foto_perfil:url });
      if (!montado.current) return;
      setNombre(nuevo?.nombre ?? nombre.trim());
      setIntentoGuardar(false);
      setAsset(null);setFoto(undefined);setExito('Tu perfil se actualizó correctamente.');
    } catch (e) {
      if (montado.current) setErrorGuardar(e.message);
    } finally {
      if (montado.current) setGuardando(false);
    }
  };

  const volver = () => navigation.goBack();

  if (cargando && !perfil) {
    return (
      <View style={styles.pantalla}>
        <Header titulo="Mi cuenta" onAtras={volver} />
        <LoadingView mensaje="Cargando tus datos..." />
      </View>
    );
  }

  if (!perfil) {
    return (
      <View style={styles.pantalla}>
        <Header titulo="Mi cuenta" onAtras={volver} />
        <ErrorView titulo="No se pudo cargar tu cuenta" mensaje={error} onReintentar={refrescar} />
      </View>
    );
  }

  return (
    <View style={styles.pantalla}>
      <Header titulo="Mi cuenta" onAtras={volver} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          {/* Si falla una recarga posterior, se avisa pero se puede seguir editando */}
          {error ? <Aviso mensaje={`No se pudieron actualizar tus datos: ${error}`} /> : null}
          {errorGuardar ? <Aviso mensaje={errorGuardar} /> : <Aviso tono="exito" mensaje={exito} />}

          {(asset?.uri || (foto===undefined?perfil.foto_perfil:foto)) ? <Image source={{uri:asset?.uri || (foto===undefined?perfil.foto_perfil:foto)}} style={{width:96,height:96,borderRadius:48,alignSelf:'center'}} accessibilityLabel="Foto de perfil"/>:null}
          <Aviso tono="info" mensaje="La foto de perfil es pública. Evita incluir información privada."/>
          <Button titulo="Tomar foto de perfil" variante="contorno" deshabilitado={guardando||eligiendo} onPress={()=>elegir(true)}/>
          <Button titulo="Elegir foto de perfil" variante="contorno" deshabilitado={guardando||eligiendo} onPress={()=>elegir(false)}/>
          <Button titulo="Quitar foto" variante="texto" deshabilitado={guardando||eligiendo} onPress={()=>{setAsset(null);setFoto(null);}}/>
          <Input
            label="Nombre"
            placeholder="Tu nombre"
            value={nombre}
            onChangeText={cambiarNombre}
            maxLength={MAX_NOMBRE}
            autoCapitalize="words"
            autoComplete="name"
            returnKeyType="done"
            onSubmitEditing={guardar}
            editable={!guardando}
            error={errorNombre}
            ayuda={`${nombre.trim().length}/${MAX_NOMBRE} caracteres`}
          />
          <Input
            label="Correo electrónico"
            value={perfil.correo}
            editable={false}
            ayuda="El correo no se puede cambiar."
          />

          <Button
            titulo="Guardar cambios"
            onPress={guardar}
            cargando={guardando}
            deshabilitado={sinCambios||eligiendo}
            estilo={styles.boton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const crearEstilos = (t) => ({
  pantalla: { flex: 1, backgroundColor: t.colors.fondo },
  flex: { flex: 1 },
  contenido: { padding: t.spacing.lg },
  boton: { marginTop: t.spacing.sm },
});
