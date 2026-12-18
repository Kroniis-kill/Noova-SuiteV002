
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, ArrowRight, ArrowLeft, AlertTriangle } from 'lucide-react';
import AnimatedLogo from '../components/ui/AnimatedLogo';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import SegmentedTabs from '../components/ui/SegmentedTabs';
import { useIsMobile } from '../hooks/useIsMobile';
import { APP_VERSION } from '../version';

/**
 * Pantalla de acceso. Móvil y escritorio comparten EXACTAMENTE los mismos
 * primitivos (Input, Button, SegmentedTabs) y tokens: alturas (--control-md),
 * radios (--radius-control / --radius-card), espaciado (--space-field-gap) y
 * jerarquía de color. Lo único que cambia entre vistas es la composición.
 * Funciona igual en tema claro y oscuro: no hay ningún color escrito aquí.
 */

interface LoginProps {
    isRegistering: boolean;
    isRecovering: boolean;
    setIsRegistering: (val: boolean) => void;
    setIsRecovering: (val: boolean) => void;
    loading: boolean;
    error: string | null;
    onSubmit: (e: React.FormEvent) => void;
    name: string; setName: (val: string) => void;
    email: string; setEmail: (val: string) => void;
    password: string; setPassword: (val: string) => void;
    showPassword: boolean; setShowPassword: (val: boolean) => void;
}

type AuthMode = 'login' | 'register';
const AUTH_TABS: { id: AuthMode; label: string }[] = [
    { id: 'login', label: 'Iniciar sesión' },
    { id: 'register', label: 'Crear cuenta' },
];

// Rejilla decorativa de fondo: usa el color de primer plano del tema (blanca en oscuro, negra en claro).
const gridBackground = (size: number): React.CSSProperties => ({
    backgroundImage: 'linear-gradient(rgb(var(--fg-rgb)) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--fg-rgb)) 1px, transparent 1px)',
    backgroundSize: `${size}px ${size}px`,
});

const PasswordToggle: React.FC<{ shown: boolean; onToggle: () => void }> = ({ shown, onToggle }) => (
    <button
        type="button"
        onClick={onToggle}
        aria-label={shown ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="tap-44 -mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-pill text-text-muted transition-colors hover:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
    >
        {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
);

const ErrorBanner: React.FC<{ error: string | null }> = ({ error }) => (
    <AnimatePresence>
        {error && (
            <motion.div
                role="alert"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full bg-status-danger/10 border border-status-danger/20 rounded-control p-4 flex gap-3 shrink-0"
            >
                <AlertTriangle size={18} className="text-status-danger shrink-0" aria-hidden="true" />
                <p className="text-xs text-status-danger-soft font-medium">{error}</p>
            </motion.div>
        )}
    </AnimatePresence>
);

const getHeadline = (isRegistering: boolean, isRecovering: boolean) => {
    if (isRecovering) return { title: 'Recuperar acceso', subtitle: 'Ingresa tu correo para continuar' };
    if (isRegistering) return { title: 'Crea tu cuenta', subtitle: 'Empieza a gestionar tu negocio' };
    return { title: 'Bienvenido de nuevo', subtitle: 'Ingresa a tu cuenta para continuar' };
};

const submitLabel = (isRegistering: boolean, isRecovering: boolean) =>
    isRecovering ? 'Enviar enlace' : isRegistering ? 'Crear cuenta' : 'Acceder ahora';

/** Pestañas Iniciar sesión / Crear cuenta (se ocultan durante la recuperación). */
const AuthTabs: React.FC<Pick<LoginProps, 'isRegistering' | 'setIsRegistering' | 'setIsRecovering'>> = ({ isRegistering, setIsRegistering, setIsRecovering }) => (
    <SegmentedTabs
        variant="pill"
        ariaLabel="Modo de acceso"
        tabs={AUTH_TABS}
        value={isRegistering ? 'register' : 'login'}
        onChange={(id) => { setIsRegistering(id === 'register'); setIsRecovering(false); }}
        className="shrink-0"
    />
);

/**
 * Campos del formulario — compartidos por móvil y escritorio.
 * `labels` (solo escritorio) muestra la etiqueta encima de cada campo.
 */
const AuthFields: React.FC<LoginProps & { labels?: boolean }> = (p) => (
    <>
        {p.isRegistering && (
            <Input
                label={p.labels ? 'Nombre' : undefined}
                aria-label="Nombre completo"
                leftIcon={<UserIcon size={18} />}
                value={p.name}
                onChange={(e) => p.setName(e.target.value)}
                placeholder={p.labels ? 'Juan Pérez' : 'Nombre completo'}
                autoComplete="name"
            />
        )}
        <Input
            label={p.labels ? 'Correo electrónico' : undefined}
            aria-label="Correo electrónico"
            leftIcon={<Mail size={18} />}
            type="email"
            value={p.email}
            onChange={(e) => p.setEmail(e.target.value)}
            placeholder="admin@empresa.com"
            autoComplete="email"
        />
        {!p.isRecovering && (
            <Input
                label={p.labels ? 'Contraseña' : undefined}
                aria-label="Contraseña"
                leftIcon={<Lock size={18} />}
                type={p.showPassword ? 'text' : 'password'}
                value={p.password}
                onChange={(e) => p.setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={p.isRegistering ? 'new-password' : 'current-password'}
                rightSlot={<PasswordToggle shown={p.showPassword} onToggle={() => p.setShowPassword(!p.showPassword)} />}
            />
        )}
        {!p.isRegistering && !p.isRecovering && (
            <div className="flex justify-end -mt-1">
                <button
                    type="button"
                    onClick={() => p.setIsRecovering(true)}
                    className="text-caption font-semibold text-text-muted hover:text-text-primary transition-colors"
                >
                    ¿Olvidaste tu contraseña?
                </button>
            </div>
        )}
        {p.isRegistering && (
            <p className="text-caption text-text-muted leading-tight px-1">
                Al crear una cuenta, aceptas nuestros <span className="text-brand-primary-hi font-semibold">Términos y condiciones</span>
            </p>
        )}
        <Button type="submit" fullWidth loading={p.loading} rightIcon={<ArrowRight size={18} />} className="mt-1">
            {submitLabel(p.isRegistering, p.isRecovering)}
        </Button>
    </>
);

const BackButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button
        type="button"
        aria-label="Volver"
        onClick={onClick}
        className="tap-44 -ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-pill text-text-muted transition-colors hover:text-text-primary active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
    >
        <ArrowLeft size={20} aria-hidden="true" />
    </button>
);

const MobileLogin: React.FC<LoginProps> = (props) => {
    const { title, subtitle } = getHeadline(props.isRegistering, props.isRecovering);

    return (
        <div className="fixed inset-0 bg-bg flex items-center justify-center p-5 overflow-hidden">
            <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" style={gridBackground(40)} />

            <div className="relative z-10 w-full max-h-full overflow-y-auto custom-scrollbar">
                <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="w-full bg-surface-1 border border-border-subtle rounded-card p-card-lg flex flex-col shadow-lg gap-5"
                >
                    {props.isRecovering && <div className="-mb-2"><BackButton onClick={() => props.setIsRecovering(false)} /></div>}

                    <div className="flex flex-col items-center text-center shrink-0">
                        <AnimatedLogo size={48} isStatic showFill={true} />
                        <h1 className="text-title font-bold text-text-primary mt-3">{title}</h1>
                        <p className="text-text-muted text-xs mt-1">{subtitle}</p>
                    </div>

                    {!props.isRecovering && <AuthTabs {...props} />}

                    <ErrorBanner error={props.error} />

                    <form onSubmit={props.onSubmit} className="w-full flex flex-col gap-field-gap shrink-0">
                        <AuthFields {...props} />
                    </form>
                </motion.div>
            </div>
        </div>
    );
};

const DesktopLogin: React.FC<LoginProps> = (props) => {
    const { title, subtitle } = getHeadline(props.isRegistering, props.isRecovering);

    return (
        <div className="fixed inset-0 bg-bg flex items-center justify-center p-6 overflow-hidden">
            <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" style={gridBackground(60)} />

            <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative z-10 w-full max-w-[860px] h-[560px] bg-surface-1 border border-border-subtle rounded-card shadow-lg overflow-hidden flex"
            >
                {/* Lado de marca */}
                <div className="w-2/5 bg-surface-sunken border-r border-hairline flex flex-col items-center justify-center p-8 relative overflow-hidden text-center">
                    <div className="absolute top-0 left-0 w-32 h-32 bg-brand-primary/10 blur-[60px] rounded-full -translate-x-1/2 -translate-y-1/2" />

                    <div className="relative z-10 flex flex-col items-center">
                        <AnimatedLogo size={100} showFill={true} isStatic={true} />
                        <h1 className="text-display-sm font-black text-text-primary tracking-tighter mt-4 uppercase">NOOVA</h1>
                        <p className="text-text-muted font-bold tracking-max uppercase text-micro mt-1">Suite Manager</p>
                    </div>

                    <div className="absolute bottom-6 text-text-disabled text-micro font-mono uppercase tracking-widest">
                        Build {APP_VERSION} • Secure Core
                    </div>
                </div>

                {/* Lado del formulario */}
                <div className="flex-1 p-10 flex flex-col justify-center bg-surface-1">
                    <div className="max-w-[340px] mx-auto w-full flex flex-col gap-5">
                        <div className="flex items-center gap-2 -mb-1">
                            {props.isRecovering && <BackButton onClick={() => props.setIsRecovering(false)} />}
                            <div>
                                <h2 className="text-display-sm font-bold text-text-primary tracking-tight leading-tight">{title}</h2>
                                <p className="text-text-muted mt-1 text-sm">{subtitle}</p>
                            </div>
                        </div>

                        {!props.isRecovering && <AuthTabs {...props} />}

                        <ErrorBanner error={props.error} />

                        <form onSubmit={props.onSubmit} className="flex flex-col gap-field-gap">
                            <AuthFields {...props} labels />
                        </form>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

const AuthPage: React.FC = () => {
  const { login, register, resetPassword } = useAuth();
  const { showToast } = useToast();
  const isMobile = useIsMobile();

  const [isRecovering, setIsRecovering] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (loading) return;
    if (!email || !email.includes('@')) { setError('Ingresa un correo electrónico válido'); return; }
    if (!isRecovering && password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }

    setLoading(true);
    try {
      if (isRecovering) {
        await resetPassword(email);
        showToast('Correo de recuperación enviado.', 'info');
        setIsRecovering(false);
      } else if (isRegistering) {
        if (!name.trim()) throw new Error("El nombre es requerido.");
        await register(email, password, name);
        showToast('Cuenta creada con éxito', 'success');
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      let msg = 'Error de conexión. Intenta de nuevo.';
      if (err.message?.includes("Invalid login")) msg = "Credenciales incorrectas. Verifica tu email y contraseña.";
      else if (err.message) msg = err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const props = {
      isRegistering, isRecovering, setIsRegistering, setIsRecovering,
      loading, error, onSubmit: handleSubmit,
      name, setName, email, setEmail, password, setPassword,
      showPassword, setShowPassword
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div key="auth-container" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full">
          {isMobile ? <MobileLogin {...props} /> : <DesktopLogin {...props} />}
      </motion.div>
    </AnimatePresence>
  );
};

export default AuthPage;
