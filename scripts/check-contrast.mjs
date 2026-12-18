#!/usr/bin/env node
// Verifica contraste WCAG (AA) de los pares de tokens críticos en AMBOS temas.
//   node scripts/check-contrast.mjs   → exit 1 si algún par obligatorio falla.
import { loadTokens, channels, contrast, mix } from './lib/tokens.mjs';
const T = loadTokens();
const ch = (theme, n) => { const c = channels(T[theme][n]); if (!c) throw new Error(`token --${n} no es R G B (${theme})`); return c; };

const SURFACES = ['bg', 'surface-1', 'surface-2', 'surface-3', 'surface-sunken'];
const checks = [];   // [descripción, tema|'both', fg, bg, mínimo, obligatorio]
const add = (d, theme, fg, bg, min, must = true) => checks.push({ d, theme, fg, bg, min, must });

for (const th of ['dark', 'light']) {
  for (const s of SURFACES) {
    add(`text-primary / ${s}`, th, 'text-primary', s, 7);
    add(`text-secondary / ${s}`, th, 'text-secondary', s, 4.5);
    add(`text-muted / ${s}`, th, 'text-muted', s, 4.5);
    add(`text-disabled / ${s}`, th, 'text-disabled', s, 4.5);
  }
  for (const k of ['success', 'danger', 'warning', 'info', 'neutral', 'expiring']) for (const s of ['bg', 'surface-1'])
    add(`status-${k}-soft (texto) / ${s}`, th, `status-${k}-soft`, s, 4.5);
  for (const k of ['indigo', 'violet', 'purple', 'pink', 'rose', 'cyan', 'teal']) for (const s of ['bg', 'surface-1'])
    add(`accent-${k}-soft (texto) / ${s}`, th, `accent-${k}-soft`, s, 4.5);
  add('brand-primary (UI) / bg', th, 'brand-primary', 'bg', 3);
  add('brand-primary-hi (énfasis; usar solo en textos grandes/negrita) / surface-1', th, 'brand-primary-hi', 'surface-1', 3);
  add('on-brand / brand-primary (botón)', th, 'on-brand', 'brand-primary', 4.5);
  add('on-brand / brand-accent (botón, texto grande)', th, 'on-brand', 'brand-accent', 3);
  for (const k of ['status-success', 'status-warning', 'status-expiring', 'brand-whatsapp']) add(`on-bright / ${k}`, th, 'on-bright', k, 4.5);
  add('on-inverse / inverse (CTA inverso)', th, 'inverse-fg', 'inverse-bg', 7);
  add('paper-fg / paper (recibo)', th, 'paper-fg', 'paper-bg', 7);
  add('paper-success / paper (recibo)', th, 'paper-success', 'paper-bg', 4.5);
  add('tooltip-text / tooltip-bg', th, 'tooltip-text', 'tooltip-bg', 7);
  add('chart-axis / bg (etiquetas de ejes)', th, 'chart-axis', 'bg', th === 'dark' ? 3 : 4.5, th === 'light');
}
add('splash-fg / splash-bg', 'dark', 'splash-fg', 'splash-bg', 7);
add('splash-fg-muted / splash-bg', 'dark', 'splash-fg-muted', 'splash-bg', 4.5);

let fail = 0, warn = 0;
const rows = [];
for (const c of checks) {
  const th = c.theme; const r = contrast(ch(th, c.fg), ch(th, c.bg));
  const ok = r >= c.min;
  if (!ok) c.must ? fail++ : warn++;
  rows.push({ ...c, r, ok });
}
const bad = rows.filter((r) => !r.ok);
console.log(`Pares evaluados: ${rows.length} · aprobados: ${rows.length - bad.length} · fallan: ${fail} (obligatorios) + ${warn} (informativos)\n`);
for (const r of bad) console.log(`${r.must ? '✗' : '·'} [${r.theme}] ${r.d.padEnd(52)} ${r.r.toFixed(2)}:1  (mín ${r.min}:1)`);
// resumen por tema de los principales
for (const th of ['dark', 'light']) {
  const pairs = [['text-primary', 'bg'], ['text-muted', 'surface-1'], ['text-disabled', 'bg'], ['on-brand', 'brand-primary']];
  console.log(`\n${th.padEnd(5)} ` + pairs.map(([f, b]) => `${f}/${b} ${contrast(ch(th, f), ch(th, b)).toFixed(1)}`).join(' · '));
}
process.exit(fail ? 1 : 0);
