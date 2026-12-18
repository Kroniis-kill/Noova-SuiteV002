// Lector de src/styles/tokens.css para scripts de Node (vite, brand-sync, auditorías).
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TOKENS_FILE = resolve(ROOT, 'src/styles/tokens.css');
export const ROOT_DIR = ROOT;

function block(css, selector) {
  // Bloques de primer nivel (columna 0): `:root {` y `:root.light {`
  const re = new RegExp('(?:^|\\n)' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/,\\s*/g, ',\\s*') + '\\s*\\{([\\s\\S]*?)\\n\\}', 'g');
  const out = {};
  let m;
  while ((m = re.exec(css))) {
    for (const d of m[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) out[d[1]] = d[2].trim().replace(/\s+/g, ' ');
  }
  return out;
}

/** Devuelve { dark, light } con todas las variables (light hereda de dark) y var() resueltas. */
export function loadTokens(file = TOKENS_FILE) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const dark = block(css, ':root,\n.theme-dark,\n.theme-light');
  const lightOnly = block(css, ':root.light,\n.theme-light');
  const light = { ...dark, ...lightOnly };
  const resolveAll = (map) => {
    const get = (name, depth = 0) => {
      let v = map[name];
      if (v === undefined || depth > 8) return v;
      const ref = v.match(/^var\(--([\w-]+)\)$/);
      return ref ? get(ref[1], depth + 1) : v;
    };
    return Object.fromEntries(Object.keys(map).map((k) => [k, get(k)]));
  };
  return { dark: resolveAll(dark), light: resolveAll(light), lightOverrides: Object.keys(lightOnly), darkKeys: Object.keys(dark) };
}

/** '106 44 255' → [106,44,255] (o null si el valor no son 3 canales). */
export function channels(value) {
  const m = value && value.match(/^(\d{1,3}) (\d{1,3}) (\d{1,3})$/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
export const toHex = ([r, g, b]) => '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');

// Contraste WCAG 2.x
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const contrast = (a, b) => { const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); };
export const mix = (fg, bg, a) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));
