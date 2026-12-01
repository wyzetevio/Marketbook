import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { logger } from '../utils/logger';

export default class AppErrorBoundary extends React.Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch(error) { logger.error('error_pantalla', error); }
  render() {
    if (!this.state.fallo) return this.props.children;
    return <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: '#222' }}>Ocurrió un error inesperado</Text>
      <Text style={{ fontSize: 14, color: '#555', marginTop: 12 }}>
        No se pudo mostrar esta pantalla. Puedes intentar abrirla de nuevo.
      </Text>
      <Pressable accessibilityRole="button" onPress={() => this.setState({ fallo: false })}
        style={{ backgroundColor: '#214d72', borderRadius: 10, padding: 14, marginTop: 16 }}>
        <Text style={{ color: '#fff', textAlign: 'center' }}>Reintentar</Text>
      </Pressable>
    </View>;
  }
}
