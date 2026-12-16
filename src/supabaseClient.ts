import { createClient } from '@supabase/supabase-js';

// ---------------------------------------------------------------------------
// LOCK PROPIO (reemplaza a `processLock` de supabase-js)
// ---------------------------------------------------------------------------
// `processLock` usa la Web Locks API (navigator.locks) para serializar las
// operaciones de auth (getSession/refreshSession/signIn...). Este mecanismo
// tiene un bug ampliamente reportado (supabase-js #1594, #2111, #2013,
// supabase/supabase#43565): si la app pasa a segundo plano (o el WebView se
// suspende) justo mientras se sostiene el lock, este queda "zombie" y NUNCA
// se libera. A partir de ahí, TODAS las llamadas siguientes a supabase.auth.*
// y a supabase.from(...) quedan esperando ese lock para siempre -> la app se
// congela y solo se recupera cerrando y reabriendo el proceso (que crea un
// WebView nuevo y borra el lock).
//
// En Noova, al ser una app Capacitor (un único WebView, sin pestañas reales
// que coordinar), no necesitamos el lock a nivel de sistema operativo: nos
// alcanza con serializar dentro del mismo contexto de JS, con un timeout de
// seguridad para que jamás quede colgado.
let lockChain: Promise<void> = Promise.resolve();

async function inMemoryLock<R>(
  _name: string,
  acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> {
  // Nos "enganchamos" a la cadena anterior, pero con un timeout: si el paso
  // previo tarda demasiado, seguimos igual en vez de esperar indefinidamente.
  const previous = lockChain;
  let release: () => void;
  lockChain = new Promise<void>((resolve) => { release = resolve; });

  const timeoutMs = acquireTimeout > 0 ? acquireTimeout : 10000;
  await Promise.race([
    previous,
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);

  try {
    return await fn();
  } finally {
    release!();
  }
}

// ---------------------------------------------------------------------------
// CONFIGURACIÓN (solo variables de entorno, sin valores de respaldo en código)
// ---------------------------------------------------------------------------
// Vite inlinea estas variables en el build. Si faltan, fallamos de inmediato con
// un mensaje claro en vez de conectar silenciosamente a un proyecto equivocado.
// Ver `.env.example`.
const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawSupabaseAnonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
)?.trim();

const missingEnvVars: string[] = [];
if (!rawSupabaseUrl) missingEnvVars.push('VITE_SUPABASE_URL');
if (!rawSupabaseAnonKey) missingEnvVars.push('VITE_SUPABASE_ANON_KEY (o VITE_SUPABASE_PUBLISHABLE_KEY)');

if (missingEnvVars.length > 0) {
  throw new Error(
    `[Noova] Falta configurar Supabase. Variables de entorno no definidas: ${missingEnvVars.join(', ')}. ` +
      'Copia `.env.example` a `.env`, rellena los valores y vuelve a compilar ' +
      '(en Vercel/Capacitor deben existir también en el entorno de build).'
  );
}

export const supabaseUrl: string = rawSupabaseUrl as string;
export const supabaseAnonKey: string = rawSupabaseAnonKey as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'noova_auth_token_v3',
    storage: window.localStorage,
    // Ver comentario arriba: mutex propio en memoria en vez de `processLock`
    // (que usa navigator.locks y puede quedar bloqueado para siempre en
    // apps móviles/Capacitor al pasar a segundo plano).
    lock: inMemoryLock,
  },
});
