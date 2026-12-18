import React, { useEffect, useState } from 'react';
import { isNativePlatform } from '../../utils/platformUtils';
import { markSplashDone } from '../../utils/splashState';

/**
 * Splash animada de Noova (solo app nativa / Capacitor).
 * Se muestra ~1.8s sobre la app (que ya va cargando por debajo) y se
 * desvanece. En web no hace nada. Respeta "reducir animaciones" del sistema.
 */
const SHOW_MS = 1800;
const FADE_MS = 450;

const CSS = `
@keyframes nv-pop{0%{opacity:0;transform:scale(.6) rotate(-8deg)}60%{opacity:1;transform:scale(1.06) rotate(1deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
@keyframes nv-glow{0%{opacity:0;transform:scale(.85)}100%{opacity:1;transform:scale(1)}}
@keyframes nv-ring{0%{opacity:.55;transform:scale(.6)}100%{opacity:0;transform:scale(1.5)}}
@keyframes nv-text{0%{opacity:0;transform:translateY(14px);letter-spacing:.7em}100%{opacity:1;transform:translateY(0);letter-spacing:.32em}}
@keyframes nv-sub{0%,40%{opacity:0}100%{opacity:1}}
@keyframes nv-bar{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
.nv-glow{animation:nv-glow 1s ease-out both}
.nv-ring{animation:nv-ring 1.6s ease-out .3s both}
.nv-ring2{animation:nv-ring 1.6s ease-out .8s both}
.nv-pop{animation:nv-pop 1s cubic-bezier(.2,.9,.3,1.2) both}
.nv-text{animation:nv-text .9s ease-out .5s both}
.nv-sub{animation:nv-sub 1.2s ease-out .5s both}
.nv-bar{animation:nv-bar 1.4s ease-in-out .2s both}
@media (prefers-reduced-motion: reduce){
  .nv-glow,.nv-ring,.nv-ring2,.nv-pop,.nv-text,.nv-sub,.nv-bar{animation:none!important}
  .nv-ring,.nv-ring2{opacity:0}
}
`;

const NativeSplash: React.FC = () => {
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>(
    isNativePlatform() ? 'show' : 'gone'
  );

  useEffect(() => {
    if (phase === 'gone') { markSplashDone(); return; }
    const t1 = setTimeout(() => setPhase('fade'), SHOW_MS);
    const t2 = setTimeout(() => { setPhase('gone'); markSplashDone(); }, SHOW_MS + FADE_MS);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 2147483647, background: 'rgb(var(--splash-bg))',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', opacity: phase === 'fade' ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-out`,
        pointerEvents: phase === 'fade' ? 'none' : 'auto',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <style>{CSS}</style>
      <div className="nv-glow" style={{ position: 'absolute', left: '50%', top: '50%', width: 520, height: 520, marginLeft: -260, marginTop: -300, background: 'radial-gradient(circle, rgb(var(--splash-glow) / .3) 0%, rgb(var(--brand-accent) / .1) 40%, rgb(var(--splash-bg) / 0) 70%)' }} />
      <div className="nv-ring" style={{ position: 'absolute', left: '50%', top: '50%', width: 240, height: 240, marginLeft: -120, marginTop: -250, borderRadius: 60, border: '2px solid rgb(var(--brand-accent) / .7)' }} />
      <div className="nv-ring2" style={{ position: 'absolute', left: '50%', top: '50%', width: 240, height: 240, marginLeft: -120, marginTop: -250, borderRadius: 60, border: '2px solid rgb(var(--splash-glow) / .7)' }} />
      <img
        className="nv-pop"
        src="/splash-logo.png"
        alt=""
        style={{ position: 'relative', display: 'block', width: 260, height: 260, objectFit: 'contain', WebkitMaskImage: 'radial-gradient(circle, #000 52%, transparent 71%)', maskImage: 'radial-gradient(circle, #000 52%, transparent 71%)' }}
      />
      <div className="nv-text" style={{ position: 'relative', marginTop: 8, fontSize: 22, fontWeight: 500, letterSpacing: '.32em', textIndent: '.32em', color: 'rgb(var(--splash-fg))' }}>NOOVA</div>
      <div className="nv-sub" style={{ position: 'relative', marginTop: 6, fontSize: 11, fontWeight: 300, letterSpacing: '.5em', textIndent: '.5em', color: 'rgb(var(--splash-fg-muted))' }}>SUITE</div>
      <div style={{ position: 'absolute', left: '50%', bottom: 96, width: 120, height: 3, marginLeft: -60, borderRadius: 3, background: 'rgb(var(--splash-fg) / .08)', overflow: 'hidden' }}>
        <div className="nv-bar" style={{ width: '40%', height: '100%', borderRadius: 3, background: 'linear-gradient(90deg, rgb(var(--brand-primary-hi)), rgb(var(--brand-accent)))' }} />
      </div>
    </div>
  );
};

export default NativeSplash;
