#!/usr/bin/env node
// Copia a los activos que NO pueden leer CSS (PWA manifest, Capacitor, Android) los
// colores definidos en src/styles/tokens.css:  --shell-bg  y  --splash-bg  (tema oscuro).
//   node scripts/brand-sync.mjs          → aplica
//   node scripts/brand-sync.mjs --check  → solo verifica (exit 1 si hay desfase; útil en CI)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadTokens, channels, toHex, ROOT_DIR } from './lib/tokens.mjs';

const check = process.argv.includes('--check');
const { dark } = loadTokens();
const hex = (name) => { const c = channels(dark[name]); if (!c) throw new Error(`--${name} no es "R G B" en tokens.css`); return toHex(c); };
const shell = hex('shell-bg'), splash = hex('splash-bg');

const targets = [
  { file: 'public/manifest.json', apply: (s) => s.replace(/("theme_color"\s*:\s*")#[0-9a-fA-F]{6}(")/, `$1${shell}$2`).replace(/("background_color"\s*:\s*")#[0-9a-fA-F]{6}(")/, `$1${shell}$2`) },
  { file: 'android/app/src/main/res/values/ic_launcher_background.xml', apply: (s) => s.replace(/(<color name="ic_launcher_background">)#[0-9a-fA-F]{6}(<\/color>)/, `$1${shell}$2`) },
  { file: 'capacitor.config.ts', apply: (s) => s
      .replace(/(SplashScreen:\s*\{[^}]*?backgroundColor:\s*')#[0-9a-fA-F]{6}(')/, `$1${splash}$2`)
      .replace(/(StatusBar:\s*\{[^}]*?backgroundColor:\s*')#[0-9a-fA-F]{6}(')/, `$1${shell}$2`)
      .replace(/(^\s*backgroundColor:\s*')#[0-9a-fA-F]{6}(',)/m, `$1${shell}$2`) },
];

let drift = 0;
for (const t of targets) {
  const p = resolve(ROOT_DIR, t.file);
  if (!existsSync(p)) { console.log(`· omitido (no existe): ${t.file}`); continue; }
  const before = readFileSync(p, 'utf8'), after = t.apply(before);
  if (before === after) { console.log(`✓ al día        ${t.file}`); continue; }
  drift++;
  if (check) console.log(`✗ desfasado     ${t.file}`); else { writeFileSync(p, after); console.log(`↻ actualizado   ${t.file}`); }
}
console.log(`\n--shell-bg=${shell}  --splash-bg=${splash}`);
process.exit(check && drift ? 1 : 0);
