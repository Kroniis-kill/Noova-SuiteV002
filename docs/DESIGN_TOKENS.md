# Sistema de diseño de Noova Suite

**Una sola fuente de verdad: `src/styles/tokens.css`.** Ningún componente escribe colores, radios,
sombras ni tamaños sueltos: usa clases de Tailwind que apuntan a esas variables (`tailwind.config.js`).

## Cómo cambiar la identidad visual (checklist)

| Quiero cambiar… | Dónde | Qué más se actualiza solo |
|---|---|---|
| Colores de marca | `tokens.css` §1: `--brand-primary`, `--brand-primary-hi`, `--brand-accent`, `--brand-lime` (canales `R G B`) | degradado, botones, interruptores, foco, brillos (glow), gráficos, sombras de color |
| Fondos / texto / bordes | §2, bloque oscuro (`:root`) **y** claro (`:root.light`) | todas las pantallas |
| Tipografía | §3: `--font-sans`, `--font-mono` (Inter ya se descarga en `index.html`: anteponerla aquí) | toda la app |
| Redondeo | §4: `--radius-control` (botón, campo, pestañas), `--radius-card`, `--radius-modal` | |
| Alto de botones y campos | §4: `--control-sm/md/lg` | botón, campo y pestaña siempre miden lo mismo |
| Espaciado de tarjetas y modales | §4: `--space-card-*`, `--space-modal-x`, `--space-field-gap` | |
| Fondo nativo / PWA | `--shell-bg`, `--splash-bg` y luego `npm run brand:sync` | `manifest.json`, Android, `capacitor.config.ts` |
| Logo e íconos de la app | Archivos en `public/` y `android/…/res` (binarios: no son tokens) | |

Después de cambiar tokens: `npm run verify:design` (auditoría + contraste WCAG + activos nativos al día)
y revisa `npm run design:lab` → `/design-system.html` (tema claro y oscuro a la vez).

## Capas

1. **Primitivas de marca**: canales RGB. Los derivados (`--brand-gradient`, glows, `--focus-ring`) salen de aquí.
2. **Semánticos por tema**: superficies, texto, estado (`status-*` y `-soft` para texto), acentos, gráficos, sombras.
   Ambos temas definen **las mismas variables** (lo verifica el auditor).
3. **Componente**: `--radius-control|card|modal|chip`, `--control-*`, `--space-*`, `--font-*`, `--text-*`.

## Uso en componentes

```tsx
<div className="bg-surface-1 border border-border-subtle rounded-card p-card-md shadow-md">
  <p className="text-text-primary text-body">…</p>
  <span className="bg-status-success/10 text-status-success-soft border border-status-success/20 rounded-chip">Activa</span>
  <div className="bg-tint/5 border-tint/10" />   {/* overlay que se invierte con el tema */}
  <button className="bg-brand-gradient text-on-brand h-control-md rounded-control" />
</div>
```

| Necesito… | Usar |
|---|---|
| texto sobre relleno de color | `text-on-brand` (o `text-on-bright` sobre verde, ámbar o WhatsApp) |
| overlay / hairline translúcido | `bg-tint/5`, `border-tint/10` (no `white/5`) |
| fondo que oscurece bajo un modal | `bg-scrim/60` |
| CTA de alto contraste | `<Button variant="inverse">` o `bg-inverse text-on-inverse` |
| texto de estado legible | `text-status-danger-soft` (se oscurece solo en tema claro) |
| color en gráfico / SVG / canvas | `cssColor('status-success')`, `CHART_COLORS`, `useThemeTokens()` (`src/theme/tokens.ts`) |
| color guardado en base de datos (proveedor, categoría) | `src/theme/palette.ts` (único lugar con hex) |
| fijar un tema en una región | clase `theme-light` / `theme-dark` en el contenedor |

**No usar:** `dark:`, `bg-white`, `text-black`, `zinc-*` u otra paleta cruda, `#hex`, `rgba(...)`, `text-[13px]`.
Para una excepción justificada, añade `// design-audit-ignore: motivo` en esa línea.

## Componentes base (`src/components/ui`)

`Button` · `Card` · `Input/Select/Textarea/SearchInput` (`Field`) · `Modal` · `Switch` · `Checkbox/RadioGroup` ·
`SegmentedTabs` (`segmented`, `chips`, `pill`). Comparten alturas (`--control-*`), radio (`--radius-control`),
foco (`--focus-ring`) y transiciones (`--duration-*`). En tema claro y oscuro conservan proporciones,
tipografía y jerarquía.

## Herramientas

| Comando | Qué hace |
|---|---|
| `npm run audit:design` | Falla si hay valores visuales fuera de tokens, variables inexistentes o temas desalineados; informa la adopción de componentes |
| `npm run check:contrast` | Contraste WCAG AA de los pares de tokens críticos en ambos temas (120 pares) |
| `npm run brand:sync` | Copia `--shell-bg` y `--splash-bg` a manifest, Android y Capacitor (`--check` solo verifica) |
| `npm run design:lab` | Laboratorio visual (solo desarrollo) |
| `npm run verify:design` | Las tres verificaciones juntas (apto para CI) |

## Migración pendiente (informativa)

El auditor reporta cuántos `<button>`, `<input>` y modales propios siguen sin usar los componentes base.
Ya comparten tokens (colores, radios, sombras, foco), pero conviene migrarlos a `Button`, `Input` y `Modal`
de forma gradual, pantalla por pantalla, empezando por las más usadas.
