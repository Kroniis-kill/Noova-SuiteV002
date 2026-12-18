# Cómo aplicar estos cambios

## 1. Base de datos (Supabase) — HACER PRIMERO
Antes de subir el código nuevo, corre el SQL en tu proyecto de Supabase, **en este orden**:

1. Entra al **SQL Editor** de tu proyecto (idealmente uno de staging/pruebas primero, no producción directo).
2. Pega y ejecuta `supabase/migrations/0001_transactional_rpcs.sql` completo.
3. Pega y ejecuta `supabase/migrations/0002_update_sale_sync.sql` completo (depende del anterior, va después).
4. Verifica que las funciones se crearon en Database → Functions: `create_sale_with_sync`, `delete_sale_with_sync`, `update_sale_with_sync`, `execute_transfer`, `recalculate_account_balance`, `execute_single_movement`, `_release_sale_profiles`, `_occupy_sale_profiles`.
5. Si el código nuevo se sube ANTES de correr este SQL, las ventas van a fallar (llaman a funciones que aún no existen). Orden correcto: **SQL primero, código después**.

## 2. Código
Sube el resto del proyecto a tu repo de GitHub (el que Lovable sincroniza). No hay pasos manuales adicionales — los cambios son retrocompatibles con el esquema de tablas existente, solo agregan funciones nuevas e índices.

## 3. Verificación después de desplegar
- Registra una venta "por pantalla" de prueba y confirma en la tabla `accounts` que el perfil asignado quedó marcado (columna `profiles`) y que `used_screens` subió.
- **Edita** esa venta de prueba (cambia el perfil asignado o la cuenta) y confirma que el perfil viejo se liberó y el nuevo quedó ocupado.
- Borra esa venta de prueba y confirma que el perfil volvió a "Disponible" y `used_screens` bajó.
- Revisa el dashboard / resumen financiero: los ingresos ya deberían reflejar las ventas reales (antes quedaban en $0).
- Haz una transferencia entre dos cuentas financieras y confirma que ambos balances se actualizaron.
- Provoca un error a propósito (por ejemplo, intenta guardar algo con datos inválidos) y confirma que aparece un toast de error — antes varias mutaciones fallaban en silencio.

## 4. Pendiente que requiere que tú lo hagas (no lo puedo hacer yo)
- **Confirmar RLS** (ahora versionado en `supabase/migrations/0006`–`0008`; aplícalas en orden, en staging primero, y revisa los avisos `AUDITORÍA`/`WARNING` que imprime 0008): entra a Authentication → Policies (o Database → Tables → cada tabla → RLS) y confirma que `sales`, `clients`, `accounts`, `movements`, `financial_accounts`, `resellers`, `providers`, `expenses`, `payable_expenses`, `expense_categories`, `services` tienen RLS **activo** con una policy que filtre por `user_id = auth.uid()`. Si alguna tabla no tiene RLS activo, cualquier usuario autenticado podría leer/escribir datos de otros usuarios.
- **Versionar el esquema**: de ahora en adelante, cualquier cambio de estructura de tablas debería ir como un archivo nuevo en `supabase/migrations/`, no hecho a mano en el SQL Editor sin registro.
- Recuperar o reconstruir `src/admin_setup.sql` (estaba vacío) si tenía lógica de administración que aún necesitas — no tengo forma de saber qué contenía originalmente.

## 5. Qué quedó pendiente de la auditoría original (no incluido en este paquete)
- Dividir otros archivos grandes que son pantallas completas (`DashboardMobile.tsx`, `WarrantyModal.tsx`, `SaleDetailPage.tsx`) — `SaleModal.tsx` ya se dividió porque era el peor caso (varios componentes redefiniéndose en cada render); estos otros son pantallas más normales en tamaño, menor prioridad.
- Resolución de conflictos en la sincronización offline (hoy sigue siendo "gana el último que escribe" al reconciliar; lo que sí se agregó es un chequeo real de conectividad antes de intentar sincronizar, para no fallar de entrada en redes falsamente "online"). Definir el comportamiento deseado (¿avisar al usuario? ¿fusionar cambios?) requiere una decisión de producto, no solo de código.

## 6. Corregido en esta última pasada
- **Un error real que cometí yo**: al limpiar Zustand, borré por accidente `src/store/uiStore.ts` (estado de UI real, usado en toda la app) junto con `useAppStore.ts` (que sí era código muerto). Ya está recuperado y restaurado; también reviertí la eliminación de `zustand` de `package.json`. Se verificó el árbol completo de archivos contra el original y todos los imports del proyecto para confirmar que no falta nada más.
- El mismo bug de sincronización de perfiles que se corrigió en crear/borrar ventas, ahora también en **editar** una venta existente (`update_sale_with_sync`, migración 0002).
- La sincronización offline ahora hace un chequeo real de conectividad (ping corto a Supabase) antes de vaciar la cola, en vez de confiar solo en `navigator.onLine` (que da falsos positivos en redes sin internet real).
- Manejo de errores unificado: se agregó un manejador global en react-query que muestra un toast ante cualquier mutación fallida que no lo tuviera ya cubierto (antes ~20 mutaciones del hook legacy fallaban en silencio).

## 7. Diseño visual / coherencia (esta pasada)
- **Causa raíz encontrada**: `index.html` cargaba un script de respaldo de Tailwind (`cdn.tailwindcss.com`) con su propia paleta de colores duplicada — y en el caso de "accent", con un valor DISTINTO al real (`#B621FF` morado vs el `brand-accent` real `#FF1493` rosa). 13-14 componentes de alta visibilidad (dashboard, resumen financiero, cuentas, login) dependían por completo de ese script externo para pintar sus colores. Se corrigieron todos para usar los tokens reales, se agregaron alias `shadow-glow`/`shadow-glow-sm` al `tailwind.config.js` real, y se eliminó el script del CDN de `index.html`.
- **Se formalizaron ~1100 usos de colores** que ya eran visualmente correctos pero usaban clases crudas de Tailwind (`text-red-500`, `bg-emerald-400`, etc.) en vez de los tokens semánticos del sistema (`status-danger`, `status-success-soft`, etc.). Todos los reemplazos se verificaron matemáticamente contra los valores RGB exactos de Tailwind antes de aplicarse — **cero cambio visual**, solo que ahora el color vive en un token centralizado en vez de estar repetido en cientos de lugares.
- Se descubrió y formalizó un **quinto estado semántico real** que la app ya usaba de forma consistente (`orange`, para "vence hoy") pero que no tenía token — se agregó `status-expiring`/`status-expiring-soft` en vez de forzarlo dentro de warning/danger y perder esa distinción.
- Se verificó con un script exhaustivo que los 162 archivos `.tsx` del proyecto siguen con llaves y paréntesis balanceados tras todos los reemplazos, y que ningún import quedó roto.
- **Pendiente de esta área**: variantes raras y aisladas de color (menos de 10 casos cada una, ej. `bg-red-900`, `text-blue-200`) que no siguen el patrón sistemático — se dejaron intactas por ser, muy probablemente, decisiones puntuales de contraste, no errores. También queda pendiente una revisión de tipografía, espaciado y radios de borde entre pantallas — no llegué a esa parte en esta pasada.

## 8. Variables de entorno y seguridad (pasada previa al rediseño)
- `supabaseClient.ts` ya NO tiene URL ni key de respaldo: si faltan `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` la app lanza un error claro al arrancar. Define ambas en **todos** los entornos de build (local, Vercel, y antes de `npx cap sync`/compilar el APK).
- `.env*` está en `.gitignore` (excepto `.env.example`). Copia `.env.example` a `.env` y rellénalo.
- `0006_user_roles.sql` y `0007_discount_codes.sql` son copias versionadas de `src/setup_user_roles.sql` y `src/setup_discount_codes.sql`; `0008_enable_rls_all_tables.sql` activa RLS en todas las tablas y crea policies solo donde no existía ninguna.
- `0009_protect_user_data_billing_columns.sql`: trigger que impide a un usuario normal cambiar `plan`, `plan_expiry`, `is_active`, `status`, `auto_renewal`, `client_limit` y `created_at` en `user_data` (error 42501). Los admins y el SQL Editor/service_role no tienen restricción. Al crear su propio perfil, un usuario normal siempre queda como plan `free`, límite 5. Si agregas columnas de facturación a `user_data`, añádelas en las dos listas de la función.
- Pendiente: el esquema base de las tablas (CREATE TABLE) sigue sin versionarse. Genera una línea base con `supabase db dump --schema public -f supabase/migrations/0000_baseline.sql`.

## 9. Sistema de diseño (tokens)
- Toda la identidad visual vive en `src/styles/tokens.css`. Guía y checklist de cambio de marca: `docs/DESIGN_TOKENS.md`.
- Ejecuta `npm run verify:design` antes de publicar y `npm run brand:sync` tras cambiar `--shell-bg` o `--splash-bg`.
