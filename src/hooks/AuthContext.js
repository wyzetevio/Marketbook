import {Linking} from "react-native";
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/supabase/client';
import * as auth from '../services/supabase/authService';
import { renovarPushSiAutorizado, desvincularPushAlSalir } from '../services/notificacionesService';

const AuthContext = createContext(null);

// Mantiene la sesión real de Supabase en un solo lugar para toda la app.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recuperando,setRecuperando]=useState(false);
  const [errorRecuperacion,setErrorRecuperacion]=useState('');
  const [recuperacionVerificada,setRecuperacionVerificada]=useState(false);
  useEffect(()=>{
    let active=true;let ultimo='';
    const recibir=async(url)=>{
      if(!active||!url||!url.startsWith('marketbook-utp://recuperar')||url===ultimo)return;
      ultimo=url;setRecuperando(true);setRecuperacionVerificada(false);setErrorRecuperacion('');
      try{const parsed=new URL(url);if(parsed.hostname!=='recuperar'||(parsed.pathname&&parsed.pathname!=='/'))throw Error('Enlace inválido.');const params=new URLSearchParams(parsed.hash.slice(1));if(params.get('type')!=='recovery'||!params.get('access_token')||!params.get('refresh_token'))throw Error('El enlace ha caducado o no es válido. Solicita uno nuevo.');const {error}=await supabase.auth.setSession({access_token:params.get('access_token'),refresh_token:params.get('refresh_token')});if(error)throw Error('No se pudo verificar el enlace. Solicita uno nuevo.');if(active)setRecuperacionVerificada(true);}catch(e){if(active)setErrorRecuperacion(e.message);}
    };
    Linking.getInitialURL().then(recibir).catch(()=>{});const sub=Linking.addEventListener('url',({url})=>recibir(url));return()=>{active=false;sub.remove();};
  },[]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.warn(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, actual) => {
      if (active) setSession(actual);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!recuperando && session?.user?.id) renovarPushSiAutorizado(session.user.id);
  }, [session?.user?.id,recuperando]);

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    loading,
    recuperando,errorRecuperacion,recuperacionVerificada,
    solicitarRecuperacion:auth.solicitarRecuperacion,
    finalizarRecuperacion:async(password)=>{if(!recuperacionVerificada)throw Error('Enlace no verificado.');await auth.cambiarPassword(password);await auth.signOut();setRecuperando(false);setRecuperacionVerificada(false);setErrorRecuperacion('');},
    cancelarRecuperacion:async()=>{await auth.signOut();setRecuperando(false);setRecuperacionVerificada(false);setErrorRecuperacion('');},
    signIn: auth.signIn,   // (correo, password)
    signUp: auth.signUp,   // (nombre, correo, password)
    signOut: async () => {
      await desvincularPushAlSalir(session?.user?.id);
      await auth.signOut();
    },
  }), [session, loading,recuperando,errorRecuperacion,recuperacionVerificada]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  return ctx;
}
