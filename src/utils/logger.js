// Mensajes útiles sin imprimir tokens, datos de compra ni información personal.
export const logger = {
  info(etiqueta, dato) { if (__DEV__) console.info(`[Marketbook] ${etiqueta}`, dato ?? ''); },
  warn(etiqueta, error) { if (__DEV__) console.warn(`[Marketbook] ${etiqueta}`, error?.message || String(error || '')); },
  error(etiqueta, error) { console.error(`[Marketbook] ${etiqueta}: ${error?.message || 'error inesperado'}`); },
};
