-- =====================================================================
-- 0009 — Proteger columnas de plan/suscripción en public.user_data
-- =====================================================================
-- Problema: la policy `user_data_update_own` (0008) permite a cada usuario
-- actualizar SU fila completa, así que desde la consola del navegador podía
-- hacer `update user_data set plan='lifetime', plan_expiry='2099-01-01'`,
-- reactivarse tras un bloqueo (is_active/status), subir su client_limit o
-- reiniciar su prueba gratis (created_at).
--
-- Solución: trigger BEFORE INSERT OR UPDATE (RLS decide QUÉ filas; el trigger
-- decide QUÉ columnas). Se eligió trigger y no GRANT por columna porque el
-- cliente usa upsert (INSERT ... ON CONFLICT) para el perfil, y los grants por
-- columna obligarían a reescribirlo.
--
-- Reglas:
--   * Sin usuario (auth.uid() IS NULL: SQL Editor, service_role, edge
--     functions, trigger de auth.users) → sin restricción.
--   * Admin (has_role 'admin') → sin restricción (panel de plataforma).
--   * Usuario normal, INSERT → se fuerzan valores de cuenta nueva gratis.
--     (la prueba de 3 días se calcula en la app a partir de created_at).
--   * Usuario normal, UPDATE → puede cambiar full_name, avatar_url, email,
--     updated_at, etc.; si intenta CAMBIAR una columna protegida, error 42501.
--     (Reescribir el mismo valor no cuenta como cambio.)
--
-- Columnas protegidas: plan, plan_expiry, is_active, status, auto_renewal,
-- client_limit, created_at. Si añades columnas de facturación a user_data,
-- agrégalas en las dos listas de la función.
-- Requiere 0006 (has_role). Idempotente.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.has_role(uuid,public.app_role)') is null then
    raise exception 'Falta public.has_role(). Aplica antes 0006_user_roles.sql';
  end if;
end $$;

create or replace function public.protect_user_data_billing_columns()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  protected_cols constant text[] :=
    array['plan','plan_expiry','is_active','status','auto_renewal','client_limit','created_at'];
  changed text;
begin
  -- Contextos de servidor o administración: sin restricción.
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Valores de cuenta nueva gratis, decididos por el servidor (jsonb_populate_record
    -- convierte tipos solos e ignora columnas que no existan).
    new := jsonb_populate_record(
      new,
      jsonb_build_object(
        'plan', 'free',
        'plan_expiry', null,
        'is_active', true,
        'status', 'active',
        'auto_renewal', false,
        'client_limit', 5,
        'created_at', now()
      )
    );
    return new;
  end if;

  -- UPDATE: detectar columnas protegidas cuyo valor realmente cambia.
  select string_agg(c, ', ' order by c) into changed
  from unnest(protected_cols) as c
  where (to_jsonb(new) -> c) is distinct from (to_jsonb(old) -> c);

  if changed is not null then
    raise exception 'No tienes permiso para modificar: % (solo un administrador)', changed
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_user_data_billing_columns() from public, anon, authenticated;

do $$
begin
  if to_regclass('public.user_data') is null then
    raise notice 'public.user_data no existe en este proyecto; no se crea el trigger';
  else
    drop trigger if exists user_data_protect_billing_columns on public.user_data;
    create trigger user_data_protect_billing_columns
      before insert or update on public.user_data
      for each row execute function public.protect_user_data_billing_columns();
  end if;
end $$;

-- Verificación manual (como usuario normal, debe fallar con 42501):
--   update public.user_data set plan = 'lifetime' where id = auth.uid();
