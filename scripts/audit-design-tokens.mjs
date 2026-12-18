#!/usr/bin/env node
// Auditor del sistema de diseño. `npm run audit:design`
//  ERRORES (exit 1)  → valores visuales escritos fuera de tokens.css, variables inexistentes, temas desalineados.
//  AVISOS (informan) → progreso de adopción de componentes del sistema (Button/Input/Modal) y medidas sueltas.
// Para permitir una línea concreta: añade al final  // design-audit-ignore: motivo
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { loadTokens, ROOT_DIR } from './lib/tokens.mjs';

const SRC = resolve(ROOT_DIR, 'src');
const rel = (p) => relative(ROOT_DIR, p);
const walk = (d, out = []) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; };
const files = walk(SRC);
const code = files.filter((f) => /\.(tsx?|jsx?)$/.test(f));
const css = files.filter((f) => f.endsWith('.css') && !f.endsWith('styles/tokens.css'));
const ALLOW_FILES = new Set([rel(resolve(SRC, 'theme/palette.ts'))]);   // hex persistidos en BD (ver palette.ts)

const PAL = 'zinc|slate|gray|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const PREFIX = 'bg|text|border|ring|from|to|via|fill|stroke|divide|shadow|outline|decoration|accent|caret|placeholder';
const rules = [
  { id: 'color-literal',   msg: 'color hex/rgb/rgba escrito a mano (usa un token: clase Tailwind o cssColor())', re: /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\brgba?\(\s*\d/g, files: code, skip: (l) => /^\s*(\/\/|\*|\/\*)/.test(l) || /mask(Image)?\s*[:=]/i.test(l) || /&#\d|\bid="#|href="#|#[0-9a-fA-F]{3,6}['"]\s*\)\s*\)?\s*;?\s*$/.test(l) && /url\(/.test(l) },
  { id: 'css-literal',     msg: 'color literal en CSS fuera de tokens.css', re: /#[0-9a-fA-F]{3,8}\b(?![\w-])|\brgba?\(\s*\d/g, files: css, skip: (l) => /^\s*(\/\*|\*)/.test(l) },
  { id: 'raw-palette',     msg: 'paleta cruda de Tailwind (usa status-*, accent-*, surface-*…)', re: new RegExp(`(?<![\\w-])(?:${PREFIX})-(?:${PAL})-\\d{2,3}(?![\\w-])`, 'g'), files: code },
  { id: 'white-black',     msg: 'white/black crudos (usa on-brand, on-bright, tint, scrim, inverse, paper…)', re: new RegExp(`(?<![\\w-])(?:${PREFIX})-(?:white|black)(?![\\w-])`, 'g'), files: code },
  { id: 'arbitrary-color', msg: 'color arbitrario entre corchetes con literal', re: /-\[(?:#[0-9a-fA-F]{3,8}|rgba?\(\d[^\]]*)\]/g, files: code },
  { id: 'shadow-literal',  msg: 'sombra arbitraria con color literal (usa var(--token))', re: /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba?\(\d)[^\]]*\]/g, files: code },
  { id: 'dark-variant',    msg: 'variante dark:/light: (los tokens ya cambian con el tema)', re: /(?<![\w-])(?:dark|light):[a-z!\[]/g, files: code },
  { id: 'inline-color',    msg: 'style inline con color literal', re: /(?:color|background|backgroundColor|borderColor|fill|stroke)\s*:\s*['"`](?:#|rgba?\(\d|white\b|black\b)/g, files: code },
];

const errors = {}; let total = 0;
for (const r of rules) for (const f of r.files) {
  if (ALLOW_FILES.has(rel(f))) continue;
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (line.includes('design-audit-ignore')) return;
    if (r.skip && r.skip(line)) return;
    const m = line.match(r.re); if (!m) return;
    (errors[r.id] ??= { msg: r.msg, hits: [] }).hits.push(...m.map((x) => ({ f: rel(f), l: i + 1, x })));
    total += m.length;
  });
}

// ── Integridad de tokens
const T = loadTokens();
const integrity = [];
for (const k of T.lightOverrides) if (!T.darkKeys.includes(k)) integrity.push(`--${k} está en :root.light pero no en :root (los temas deben definir las mismas variables)`);
const defined = new Set(T.darkKeys);
const usedVars = (text) => [...text.matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]);
const dynamic = new Set(['tw-', 'safe-', 'sat', 'sab', 'sal', 'sar', 'kb-', 'vh', 'app-', 'bottom-nav-height', 'header-height', 'color-', 'sidebar-']);
const checkRefs = (path, text) => { for (const v of new Set(usedVars(text))) if (!defined.has(v) && ![...dynamic].some((d) => v.startsWith(d))) integrity.push(`${path}: usa var(--${v}) pero tokens.css no la define`); };
checkRefs('tailwind.config.js', readFileSync(resolve(ROOT_DIR, 'tailwind.config.js'), 'utf8'));
for (const f of [...css, ...code]) checkRefs(rel(f), readFileSync(f, 'utf8').replace(/\.setProperty\(\s*['"]--[\w-]+['"]/g, ''));
const tokensCss = readFileSync(resolve(ROOT_DIR, 'src/styles/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
for (const v of new Set(usedVars(tokensCss))) if (!defined.has(v)) integrity.push(`tokens.css: var(--${v}) sin definir`);

// ── Avisos de adopción (no fallan)
const count = (re, list = code) => list.reduce((n, f) => n + (readFileSync(f, 'utf8').match(re) || []).length, 0);
const info = {
  '<button> sin primitivo':            count(/<button\b/g),
  '<Button> del sistema':              count(/<Button\b/g),
  '<input>/<select>/<textarea> crudos': count(/<(input|select|textarea)\b/g),
  'Input/Select/Textarea del sistema': count(/<(Input|Select|Textarea|SearchInput|Field)\b/g),
  'modales propios (fixed inset-0)':   code.filter((f) => /fixed inset-0/.test(readFileSync(f, 'utf8'))).length,
  '<Modal> del sistema':               count(/<Modal\b/g),
  'text-[Npx] sueltos':                count(/text-\[[\d.]+(px|rem)\]/g),
  'rounded-[..] sueltos':              count(/rounded(-[a-z]{1,2})?-\[[^\]]+\]/g),
};

console.log('═══ AUDITORÍA DE TOKENS DE DISEÑO ═══\n');
for (const [id, e] of Object.entries(errors)) {
  console.log(`✗ ${id}: ${e.hits.length} — ${e.msg}`);
  for (const h of e.hits.slice(0, 6)) console.log(`    ${h.f}:${h.l}  ${h.x}`);
  if (e.hits.length > 6) console.log(`    … y ${e.hits.length - 6} más`);
}
for (const m of integrity) console.log(`✗ integridad: ${m}`);
const bad = total + integrity.length;
console.log(`\n${bad ? '✗' : '✓'} ${bad ? bad + ' problema(s)' : 'Sin valores visuales fuera de tokens.css · temas alineados · variables existentes'}`);
console.log('\nAdopción de componentes (informativo):');
for (const [k, v] of Object.entries(info)) console.log(`  ${k.padEnd(38)} ${v}`);
process.exit(bad ? 1 : 0);
