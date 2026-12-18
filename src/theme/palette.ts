/**
 * Paleta de colores de ENTIDADES (proveedores, revendedores, avatares).
 *
 * Estos colores se GUARDAN en la base de datos como hex (#rrggbb) y se
 * concatenan con alpha (`${color}20`), por eso no pueden ser variables CSS.
 * Es el único lugar de la app donde viven hex literales; cualquier selector
 * de color de entidad debe importar de aquí.
 */
export const ENTITY_COLORS = [
  '#6366f1', // indigo
  '#8b5cf6', // violeta
  '#ec4899', // rosa
  '#10b981', // esmeralda
  '#f59e0b', // ámbar
  '#3b82f6', // azul
  '#f43f5e', // rose
  '#06b6d4', // cian
] as const;

/** Color por defecto al crear una entidad nueva. */
export const DEFAULT_ENTITY_COLOR: string = ENTITY_COLORS[0];

/** Pares [inicio, fin] del degradado de los avatares con iniciales. */
export const AVATAR_GRADIENTS: ReadonlyArray<readonly [string, string]> = [
  ['#6A2CFF', '#B621FF'],
  ['#FF1493', '#FF69B4'],
  ['#10b981', '#34d399'],
  ['#f59e0b', '#fbbf24'],
  ['#3b82f6', '#60a5fa'],
  ['#6366f1', '#8b5cf6'],
  ['#f43f5e', '#fb7185'],
  ['#06b6d4', '#22d3ee'],
];

/** Colores para categorías de gastos (se guardan como hex al crearlas). */
export const CATEGORY_COLORS = ['#6A2CFF', '#FF1493', '#10b981', '#f59e0b', '#3b82f6'] as const;
