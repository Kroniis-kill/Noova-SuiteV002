/**
 * Puente TypeScript ↔ tokens CSS (src/styles/tokens.css).
 *
 * Úsalo SOLO donde una clase de Tailwind no puede: atributos de gráficos
 * (Recharts), canvas, exportación a imagen, meta theme-color. En JSX normal
 * usa clases (bg-brand-primary, text-text-muted…).
 *
 * Los valores se resuelven del tema ACTIVO (claro/oscuro) y useThemeTokens()
 * se vuelve a calcular cuando cambia la clase de <html>.
 */
import { useEffect, useState } from 'react';

/** Canales "R G B" crudos de un token (p. ej. 'brand-primary' → '106 44 255'). */
export function tokenChannels(name: string): string {
  if (typeof document === 'undefined') return '0 0 0';
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/** Color CSS listo para usar: tokenColor('status-success', 0.2) → 'rgb(16 185 129 / 0.2)'. */
export function tokenColor(name: string, alpha?: number): string {
  const ch = tokenChannels(name);
  return alpha === undefined ? `rgb(${ch})` : `rgb(${ch} / ${alpha})`;
}

/** Token → '#rrggbb' (para APIs nativas que no entienden rgb(), p. ej. barra de estado). */
export function tokenHex(name: string): string {
  const [r, g, b] = tokenChannels(name).split(/\s+/).map((n) => Math.max(0, Math.min(255, parseInt(n, 10) || 0)));
  return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
}

/**
 * Color como expresión CSS viva: cssColor('status-success', 0.2) → 'rgb(var(--status-success) / 0.2)'.
 * Funciona en atributos SVG y en `style`, y se actualiza solo al cambiar de tema
 * (no hace falta re-renderizar). Para canvas / exportar a imagen usa useThemeTokens().
 */
export const cssColor = (name: string, alpha?: number): string =>
  alpha === undefined ? `rgb(var(--${name}))` : `rgb(var(--${name}) / ${alpha})`;

/** Serie de colores de gráficos (--chart-1 … --chart-8). */
export const CHART_COLORS: string[] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => cssColor(`chart-${n}`));

/** Estilo común de ejes y tooltips de Recharts. */
export const CHART_AXIS_TICK = { fill: cssColor('chart-axis') } as const;
export const CHART_TOOLTIP_STYLE = {
  backgroundColor: cssColor('tooltip-bg'),
  border: `1px solid ${cssColor('tooltip-border')}`,
  color: cssColor('tooltip-text'),
} as const;

export interface ThemeTokens {
  brandPrimary: string;
  brandAccent: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  /** Serie de colores para gráficos, en orden. */
  chart: string[];
  axis: string;
  grid: string;
  tooltip: { backgroundColor: string; borderColor: string; color: string };
}

export function readThemeTokens(): ThemeTokens {
  return {
    brandPrimary: tokenColor('brand-primary'),
    brandAccent: tokenColor('brand-accent'),
    success: tokenColor('status-success'),
    danger: tokenColor('status-danger'),
    warning: tokenColor('status-warning'),
    info: tokenColor('status-info'),
    chart: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => tokenColor(`chart-${n}`)),
    axis: tokenColor('chart-axis'),
    grid: tokenColor('fg-rgb', 0.06),
    tooltip: {
      backgroundColor: tokenColor('tooltip-bg'),
      borderColor: tokenColor('tooltip-border'),
      color: tokenColor('tooltip-text'),
    },
  };
}

/** Tokens del tema activo; se actualiza solo al cambiar entre claro y oscuro. */
export function useThemeTokens(): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>(readThemeTokens);
  useEffect(() => {
    const update = () => setTokens(readThemeTokens());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return tokens;
}
