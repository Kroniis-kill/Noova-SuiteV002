/** @type {import('tailwindcss').Config} */
/*
 * Mapa Tailwind → tokens (src/styles/tokens.css). NO se escriben valores aquí:
 * cada entrada apunta a una variable CSS. Para cambiar la identidad visual se
 * edita tokens.css, no este archivo.
 */
export default {
  // El tema lo controla la clase `light`/`dark` en <html>; los tokens ya cambian
  // solos, así que no se usan variantes `dark:` en los componentes.
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        'surface-1': 'rgb(var(--surface-1) / <alpha-value>)',
        'surface-2': 'rgb(var(--surface-2) / <alpha-value>)',
        'surface-3': 'rgb(var(--surface-3) / <alpha-value>)',
        'surface-4': 'rgb(var(--surface-4) / <alpha-value>)',
        'surface-sunken': 'rgb(var(--surface-sunken) / <alpha-value>)',
        'surface-zinc': 'rgb(var(--surface-zinc) / <alpha-value>)',
        'brand-whatsapp': 'rgb(var(--brand-whatsapp) / <alpha-value>)',
        'brand-telegram': 'rgb(var(--brand-telegram) / <alpha-value>)',

        'text-primary': 'rgb(var(--text-primary) / <alpha-value>)',
        'text-secondary': 'rgb(var(--text-secondary) / <alpha-value>)',
        'text-muted': 'rgb(var(--text-muted) / <alpha-value>)',
        'text-disabled': 'rgb(var(--text-disabled) / <alpha-value>)',
        'text-faint': 'rgb(var(--text-faint) / <alpha-value>)',

        'brand-primary': 'rgb(var(--brand-primary) / <alpha-value>)',
        'brand-primary-hi': 'rgb(var(--brand-primary-hi) / <alpha-value>)',
        'brand-accent': 'rgb(var(--brand-accent) / <alpha-value>)',
        'brand-lime': 'rgb(var(--brand-lime) / <alpha-value>)',

        'status-success': 'rgb(var(--status-success) / <alpha-value>)',
        'status-danger': 'rgb(var(--status-danger) / <alpha-value>)',
        'status-warning': 'rgb(var(--status-warning) / <alpha-value>)',
        'status-info': 'rgb(var(--status-info) / <alpha-value>)',
        'status-success-soft': 'rgb(var(--status-success-soft) / <alpha-value>)',
        'status-danger-soft': 'rgb(var(--status-danger-soft) / <alpha-value>)',
        'status-warning-soft': 'rgb(var(--status-warning-soft) / <alpha-value>)',
        'status-info-soft': 'rgb(var(--status-info-soft) / <alpha-value>)',
        'status-expiring': 'rgb(var(--status-expiring) / <alpha-value>)',
        'status-expiring-soft': 'rgb(var(--status-expiring-soft) / <alpha-value>)',

        // Texto sobre rellenos de color, overlays y tinte de primer plano
        'on-brand': 'rgb(var(--on-brand) / <alpha-value>)',
        'on-bright': 'rgb(var(--on-bright) / <alpha-value>)',
        inverse: 'rgb(var(--inverse-bg) / <alpha-value>)',
        'on-inverse': 'rgb(var(--inverse-fg) / <alpha-value>)',
        'switch-thumb': 'rgb(var(--switch-thumb) / <alpha-value>)',
        'preview-dark': 'rgb(var(--preview-dark-bg) / <alpha-value>)',
        'preview-dark-fg': 'rgb(var(--preview-dark-fg) / <alpha-value>)',
        'preview-light': 'rgb(var(--preview-light-bg) / <alpha-value>)',
        'preview-light-fg': 'rgb(var(--preview-light-fg) / <alpha-value>)',
        paper: 'rgb(var(--paper-bg) / <alpha-value>)',
        'paper-fg': 'rgb(var(--paper-fg) / <alpha-value>)',
        'paper-border': 'rgb(var(--paper-border) / <alpha-value>)',
        'paper-border-strong': 'rgb(var(--paper-border-strong) / <alpha-value>)',
        'paper-hairline': 'rgb(var(--paper-hairline) / <alpha-value>)',
        'paper-success': 'rgb(var(--paper-success) / <alpha-value>)',
        scrim: 'rgb(var(--scrim) / <alpha-value>)',
        focus: 'rgb(var(--focus-ring) / <alpha-value>)',
        tint: 'rgb(var(--fg-rgb) / <alpha-value>)',

        'status-neutral': 'rgb(var(--status-neutral) / <alpha-value>)',
        'status-neutral-soft': 'rgb(var(--status-neutral-soft) / <alpha-value>)',

        // Acentos categóricos (etiquetas, series). `-soft` = tono para texto.
        'accent-indigo': 'rgb(var(--accent-indigo) / <alpha-value>)',
        'accent-indigo-soft': 'rgb(var(--accent-indigo-soft) / <alpha-value>)',
        'accent-violet': 'rgb(var(--accent-violet) / <alpha-value>)',
        'accent-violet-soft': 'rgb(var(--accent-violet-soft) / <alpha-value>)',
        'accent-purple': 'rgb(var(--accent-purple) / <alpha-value>)',
        'accent-purple-soft': 'rgb(var(--accent-purple-soft) / <alpha-value>)',
        'accent-pink': 'rgb(var(--accent-pink) / <alpha-value>)',
        'accent-pink-soft': 'rgb(var(--accent-pink-soft) / <alpha-value>)',
        'accent-rose': 'rgb(var(--accent-rose) / <alpha-value>)',
        'accent-rose-soft': 'rgb(var(--accent-rose-soft) / <alpha-value>)',
        'accent-cyan': 'rgb(var(--accent-cyan) / <alpha-value>)',
        'accent-cyan-soft': 'rgb(var(--accent-cyan-soft) / <alpha-value>)',
        'accent-teal': 'rgb(var(--accent-teal) / <alpha-value>)',
        'accent-teal-soft': 'rgb(var(--accent-teal-soft) / <alpha-value>)',

        hairline: 'var(--border-hairline)',
        'border-subtle': 'var(--border-subtle)',
        'border-strong': 'var(--border-strong)',
      },
      zIndex: {
        nav: 'var(--z-nav)',
        header: 'var(--z-header)',
        dropdown: 'var(--z-dropdown)',
        page: 'var(--z-page)',
        fullscreen: 'var(--z-fullscreen)',
        banner: 'var(--z-banner)',
        blocking: 'var(--z-blocking)',
        'modal-base': 'var(--z-modal-base)',
        'modal-overlay': 'var(--z-modal-overlay)',
        'modal-content': 'var(--z-modal-content)',
        'modal-top': 'var(--z-modal-top)',
        lockout: 'var(--z-lockout)',
        toast: 'var(--z-toast)',
        'alert-overlay': 'var(--z-alert-overlay)',
        alert: 'var(--z-alert)',
      },
      // Escala tipográfica para tamaños que no cubre Tailwind. Son solo
      // font-size (sin line-height), igual que antes con text-[Npx].
      fontFamily: {
        sans: 'var(--font-sans)',
        mono: 'var(--font-mono)',
      },
      fontSize: {
        nano: 'var(--text-nano)',
        micro: 'var(--text-micro)',
        tiny: 'var(--text-tiny)',
        caption: 'var(--text-caption)',
        label: 'var(--text-label)',
        'body-sm': 'var(--text-body-sm)',
        body: 'var(--text-body)',
        'body-lg': 'var(--text-body-lg)',
        'title-sm': 'var(--text-title-sm)',
        'title-xs': 'var(--text-title-xs)',
        title: 'var(--text-title)',
        'display-sm': 'var(--text-display-sm)',
        display: 'var(--text-display)',
      },
      // Espaciado semántico (la escala base de 4px sigue siendo la de Tailwind)
      spacing: {
        'card-sm': 'var(--space-card-sm)',
        'card-md': 'var(--space-card-md)',
        'card-lg': 'var(--space-card-lg)',
        'field-gap': 'var(--space-field-gap)',
        'modal-x': 'var(--space-modal-x)',
        'side-m': 'var(--mobile-side-pad)',
        'side-d': 'var(--desktop-side-pad)',
      },
      // Alturas de control compartidas por botón, campo y pestaña
      height: {
        'control-sm': 'var(--control-sm)',
        'control-md': 'var(--control-md)',
        'control-lg': 'var(--control-lg)',
      },
      width: {
        'control-sm': 'var(--control-sm)',
        'control-md': 'var(--control-md)',
        'control-lg': 'var(--control-lg)',
      },
      minHeight: {
        'control-sm': 'var(--control-sm)',
        'control-md': 'var(--control-md)',
        'control-lg': 'var(--control-lg)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        slow: 'var(--duration-slow)',
      },
      borderRadius: {
        xs: 'var(--radius-xs)',
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        pill: 'var(--radius-pill)',
        control: 'var(--radius-control)',
        card: 'var(--radius-card)',
        modal: 'var(--radius-modal)',
        chip: 'var(--radius-chip)',
      },
      boxShadow: {
        // La escala cruda de Tailwind (shadow-sm … shadow-2xl) usa los tokens del tema:
        // en claro se suaviza y en oscuro se refuerza, sin tocar cada componente.
        DEFAULT: 'var(--shadow-sm)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-lg)',
        '2xl': 'var(--shadow-modal)',
        inner: 'var(--shadow-inner)',
        'elev-sm': 'var(--shadow-sm)',
        'elev-md': 'var(--shadow-md)',
        'elev-lg': 'var(--shadow-lg)',
        modal: 'var(--shadow-modal)',
        'glow-primary': 'var(--glow-primary)',
        'glow-primary-sm': 'var(--glow-primary-sm)',
        'glow-accent': 'var(--glow-accent)',
        'glow-md': 'var(--glow-primary-md)',
        'glow-danger': 'var(--glow-danger)',
        // Puntos de estado luminosos (antes shadow-[0_0_8px_#hex])
        'dot-primary': '0 0 8px rgb(var(--brand-primary))',
        'dot-accent': '0 0 10px rgb(var(--brand-accent))',
        'dot-accent-sm': '0 0 5px rgb(var(--brand-accent))',
        'dot-success': '0 0 8px rgb(var(--status-success))',
        'dot-success-sm': '0 0 5px rgb(var(--status-success))',
        'dot-warning-sm': '0 0 5px rgb(var(--status-warning))',
        'dot-danger-sm': '0 0 5px rgb(var(--status-danger))',
        // Alias: antes `shadow-glow`/`shadow-glow-sm` solo existían en el
        // script de respaldo de Tailwind cargado en index.html (ya
        // eliminado). Se agregan acá, apuntando a los mismos tokens
        // oficiales de marca, para que las ~83 clases que ya los usan en
        // toda la app sigan funcionando exactamente igual sin depender de
        // un script externo.
        glow: 'var(--glow-primary)',
        'glow-sm': 'var(--glow-primary-sm)',
      },
      backgroundImage: {
        'brand-gradient': 'var(--brand-gradient)',
      },
      letterSpacing: {
        widest: 'var(--tracking-caps)',
        premium: 'var(--tracking-tight)',
        wider: 'var(--tracking-wider)',
        loose: 'var(--tracking-loose)',
        eyebrow: 'var(--tracking-uppercase)',
        ultra: 'var(--tracking-ultra)',
        max: 'var(--tracking-max)',
      },
      transitionTimingFunction: {
        'out-soft': 'var(--ease-out-soft)',
      },
    },
  },
  plugins: [],
};
