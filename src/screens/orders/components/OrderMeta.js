import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '../../../components';
import { useAppTheme, useEstilos } from '../../../theme';

const ESTADOS = {
  pagado: { texto: 'Pagado', tono: 'acento' },
  enviado: { texto: 'Enviado', tono: 'aviso' },
  entregado: { texto: 'Entregado', tono: 'exito' },
  cancelado: { texto: 'Cancelado', tono: 'peligro' },
};

const METODOS_PAGO = {
  simulado: 'Pago simulado',
  tarjeta: 'Tarjeta (simulada)',
  yape: 'Yape (simulado)',
  contra_entrega: 'Contra entrega (simulada)',
};

export function formatearFechaPedido(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(fecha);
  } catch {
    return fecha.toLocaleString();
  }
}

export function etiquetaMetodoPago(valor) {
  if (!valor) return '';
  return METODOS_PAGO[valor] ?? String(valor);
}

export function EstadoPedidoBadge({ estado }) {
  if (!estado) return null;
  const presentacion = ESTADOS[estado] ?? { texto: String(estado), tono: 'neutro' };
  return <Badge texto={presentacion.texto} tono={presentacion.tono} />;
}

export function DatoPedido({ icono, etiqueta, valor, multilinea = false }) {
  const t = useAppTheme();
  const styles = useEstilos(crearEstilos);
  if (valor === undefined || valor === null || String(valor).trim() === '') return null;

  return (
    <View style={styles.fila}>
      <Ionicons name={icono} size={18} color={t.colors.textoTenue} style={styles.icono} />
      <View style={styles.textos}>
        <Text style={styles.etiqueta}>{etiqueta}</Text>
        <Text style={styles.valor} numberOfLines={multilinea ? undefined : 1}>{String(valor)}</Text>
      </View>
    </View>
  );
}

const crearEstilos = (t) => ({
  fila: { flexDirection: 'row', alignItems: 'flex-start', marginTop: t.spacing.sm },
  icono: { width: 24, marginTop: 1 },
  textos: { flex: 1 },
  etiqueta: { ...t.typography.pequeno, color: t.colors.textoTenue },
  valor: { ...t.typography.cuerpo, fontSize: 14, color: t.colors.texto, marginTop: 1 },
});

export function SeguimientoPedido({estado, enviado, vendedor=false}) {
  const t=useAppTheme();
  const paso=estado==='entregado'?2:estado==='enviado'||enviado?1:0;
  const etapas=[['checkmark-circle-outline','Confirmado'],['cube-outline','Enviado'],['checkmark-done-outline','Recibido']];
  if(estado==='cancelado')return null;
  return <View style={{padding:12,borderWidth:1,borderColor:t.colors.borde,borderRadius:12,gap:10,marginVertical:10,backgroundColor:t.colors.superficieAlt}}>
    <Text style={{fontWeight:'700',color:t.colors.texto}}>Seguimiento del pedido</Text>
    <View style={{flexDirection:'row',alignItems:'flex-start'}}>{etapas.map(([icono,label],i)=><View key={label} style={{flex:1,alignItems:'center',gap:5}}><View style={{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:i<=paso?t.colors.acentoSuave:t.colors.superficie,borderWidth:1,borderColor:i<=paso?t.colors.acento:t.colors.borde}}><Ionicons name={icono} size={20} color={i<=paso?t.colors.acento:t.colors.textoTenue}/></View><Text style={{color:i<=paso?t.colors.texto:t.colors.textoSecundario,fontSize:11,textAlign:'center',fontWeight:i===paso?'700':'400'}}>{label}</Text></View>)}</View>
    <Text style={{color:t.colors.textoSecundario,fontSize:12,lineHeight:18}}>{paso===2?'El comprador confirmó la recepción.':paso===1?(vendedor&&estado==='pagado'?'Tu libro fue marcado como enviado. Faltan otros ejemplares del pedido.':'Enviado: pendiente de confirmar recepción.'):(vendedor?'La venta está confirmada. Marca el envío cuando corresponda.':'Compra confirmada. Esperando que el vendedor marque el envío.')}</Text>
    <Text style={{color:t.colors.textoTenue,fontSize:11}}>Seguimiento simulado, sin transporte ni fecha de llegada real.</Text>
  </View>;
}
