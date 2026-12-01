import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Accelerometer } from 'expo-sensors';
import { Header } from '../../components';
import { useAppTheme } from '../../theme';

export default function SensoresScreen({ navigation }) {
  const t = useAppTheme();
  const [valores, setValores] = useState(null);
  const [estado, setEstado] = useState('Verificando acelerómetro...');
  const [bloqueado, setBloqueado] = useState(false);
  useFocusEffect(useCallback(() => {
    let vivo = true;
    let suscripcion;
    (async () => {
      try {
        const permiso = await Accelerometer.requestPermissionsAsync();
        if (!vivo) return;
        if (!permiso.granted) {
          setBloqueado(permiso.canAskAgain === false);
          setEstado('No se autorizó el sensor de movimiento.');
          return;
        }
        const disponible = await Accelerometer.isAvailableAsync();
        if (!vivo) return;
        if (!disponible) { setEstado('Acelerómetro no disponible en este dispositivo.'); return; }
        Accelerometer.setUpdateInterval(300);
        setEstado('Mueve suavemente el teléfono: los valores deben cambiar.');
        suscripcion = Accelerometer.addListener((medida) => {
          if (vivo) setValores({ x: medida.x, y: medida.y, z: medida.z });
        });
      } catch (error) { if (vivo) setEstado(error.message || 'No se pudo leer el acelerómetro.'); }
    })();
    return () => { vivo = false; suscripcion?.remove(); };
  }, []));
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.fondo }}>
      <Header titulo="Sensores del dispositivo" onAtras={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: t.spacing.lg, gap: t.spacing.md }}>
        <Text style={{ color: t.colors.texto }}>{estado}</Text>
        {valores ? (
          <View style={{ gap: t.spacing.md, padding: t.spacing.lg, backgroundColor: t.colors.superficie, borderRadius: t.radius.md }}>
            {['x', 'y', 'z'].map((eje) => (
              <Text key={eje} style={{ fontSize: 20, color: t.colors.texto }}>
                {eje.toUpperCase()}: {valores[eje].toFixed(3)} g
              </Text>
            ))}
          </View>
        ) : null}
        {bloqueado ? <Pressable accessibilityRole="button" onPress={() => Linking.openSettings().catch(() => {})}>
          <Text style={{ color: t.colors.acento }}>Abrir Ajustes</Text>
        </Pressable> : null}
      </ScrollView>
    </View>
  );
}
