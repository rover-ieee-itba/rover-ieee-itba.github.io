// Textos de los estados de las piezas. Para cambiar cómo se lee un estado, editá acá.
export const ESTADOS = {
  disponible: { corto: 'Disponible', largo: 'Disponible para adoptar' },
  'en-conversacion': { corto: 'En conversación', largo: 'En conversación' },
  financiada: { corto: 'Financiada', largo: 'Financiada' },
} as const;

export type Estado = keyof typeof ESTADOS;
