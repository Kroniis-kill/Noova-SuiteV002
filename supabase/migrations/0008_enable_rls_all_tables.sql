-- =====================================================================
-- 0008 — RLS activo y documentado en todas las tablas de la app
-- =====================================================================
-- Contexto: las migraciones 0001–0005 solo definen funciones (RPC) e índices;
-- el esquema base de las tablas se creó a mano y no está versionado, y ninguna
-- migración activaba RLS. Esta migración lo deja explícito y auditable.
--
-- Diseño (seguro de ejecutar varias veces y sobre producción):
--   1. ENABLE ROW LEVEL SECURITY en cada tabla de la app (idempotente).
--      No se usa FORCE (las funciones SECURITY DEFINER como has_role() deben
--      poder leer user_roles; service_role siempre omite RLS).
--   2. Solo se CREAN policies en tablas que hoy NO tienen ninguna. Nunca se
--      borran ni se modifican policies existentes: si ya configuraste RLS a
--      mano en el dashboard, tu configuración se respeta.
--   3. Las funciones RPC son SECURITY INVOKER, así que ya corren sujetas a
--      estas policies (create_sale_with_sync, etc. tocan accounts,
--      financial_accounts, movements, sales y settings: todas por user_id).
--
-- Modelos de acceso:
--   A) Tablas "del dueño" (user_id = auth.uid()): datos de cada negocio.
--   B) user_data: fila propia (id = auth.uid()) + admins ven/editan todo.
--   C) Tablas de suscripción: el usuario solo LEE lo suyo; escribe solo admin.
--   D) feedback: el usuario crea/lee lo suyo; admin gestiona todo.
--   E) announcements / app_config / app_admins: lectura acotada + admin.
--   F) discount_codes, discount_code_redemptions, user_roles: ver 0006 y 0007.
--
-- Requiere 0006 (has_role). Aplicar en staging antes que en producción.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.has_role(uuid,public.app_role)') is null then
    raise exception 'Falta public.has_role(). Aplica antes 0006_user_roles.sql';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1) Activar RLS en todas las tablas conocidas de la app
-- ---------------------------------------------------------------------
do $$
declare
  t text;
  all_tables text[] := array[
    -- A) del dueño
    'accounts','clients','sales','movements','expenses','payable_expenses',
    'expense_categories','financial_accounts','services','providers','resellers',
    'supplies','service_failures','profile_history','activity_logs','settings',
    -- B) usuarios
    'user_data',
    -- C) suscripciones
    'user_subscriptions','subscription_history','subscription_invoices',
    -- D) feedback
    'feedback',
    -- E) globales
    'announcements','app_config','app_admins',
    -- F) definidas en 0006/0007
    'user_roles','discount_codes','discount_code_redemptions'
  ];
begin
  foreach t in array all_tables loop
    if to_regclass(format('public.%I', t)) is null then
      raise notice 'public.% no existe en este proyecto; se omite', t;
    else
      execute format('alter table public.%I enable row level security', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 2) A) Tablas del dueño: acceso total solo a filas con user_id = auth.uid()
-- ---------------------------------------------------------------------
do $$
declare
  t text;
  owner_tables text[] := array[
    'accounts','clients','sales','movements','expenses','payable_expenses',
    'expense_categories','financial_accounts','services','providers','resellers',
    'supplies','service_failures','profile_history','activity_logs','settings'
  ];
begin
  foreach t in array owner_tables loop
    continue when to_regclass(format('public.%I', t)) is null;
    continue when exists (select 1 from pg_policies where schemaname = 'public' and tablename = t);

    if not exists (select 1 from information_schema.columns
                   where table_schema = 'public' and table_name = t and column_name = 'user_id') then
      raise warning 'public.% no tiene columna user_id: queda con RLS activo y SIN policies (acceso denegado). Define su policy a mano.', t;
      continue;
    end if;

    execute format(
      'create policy %I on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t || '_owner_all', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3) B) user_data: cada usuario su fila; admins todas
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.user_data') is not null
     and not exists (select 1 from pg_policies where schemaname='public' and tablename='user_data') then

    create policy user_data_select_own on public.user_data
      for select to authenticated using (id = auth.uid());
    create policy user_data_insert_own on public.user_data
      for insert to authenticated with check (id = auth.uid());
    create policy user_data_update_own on public.user_data
      for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
    create policy user_data_admin_all on public.user_data
      for all to authenticated
      using (public.has_role(auth.uid(), 'admin'))
      with check (public.has_role(auth.uid(), 'admin'));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 4) C) Suscripciones: el usuario solo lee lo suyo; escribe solo admin
-- ---------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['user_subscriptions','subscription_history','subscription_invoices'] loop
    continue when to_regclass(format('public.%I', t)) is null;
    continue when exists (select 1 from pg_policies where schemaname = 'public' and tablename = t);

    if not exists (select 1 from information_schema.columns
                   where table_schema = 'public' and table_name = t and column_name = 'user_id') then
      raise warning 'public.% no tiene columna user_id: queda con RLS activo y SIN policies (acceso denegado). Define su policy a mano.', t;
      continue;
    end if;

    execute format('create policy %I on public.%I for select to authenticated using (user_id = auth.uid())',
                   t || '_select_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (public.has_role(auth.uid(), ''admin''))
         with check (public.has_role(auth.uid(), ''admin''))',
      t || '_admin_all', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 5) D) feedback: el usuario crea y lee el suyo; admin gestiona todo
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.feedback') is not null
     and not exists (select 1 from pg_policies where schemaname='public' and tablename='feedback') then

    create policy feedback_insert_own on public.feedback
      for insert to authenticated with check (user_id = auth.uid());
    create policy feedback_select_own on public.feedback
      for select to authenticated using (user_id = auth.uid());
    create policy feedback_admin_all on public.feedback
      for all to authenticated
      using (public.has_role(auth.uid(), 'admin'))
      with check (public.has_role(auth.uid(), 'admin'));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 6) E) Tablas globales
-- ---------------------------------------------------------------------
do $$
begin
  -- announcements: cualquier usuario autenticado lee; solo admin escribe.
  if to_regclass('public.announcements') is not null
     and not exists (select 1 from pg_policies where schemaname='public' and tablename='announcements') then
    create policy announcements_select_auth on public.announcements
      for select to authenticated using (true);
    create policy announcements_admin_all on public.announcements
      for all to authenticated
      using (public.has_role(auth.uid(), 'admin'))
      with check (public.has_role(auth.uid(), 'admin'));
  end if;

  -- app_config: los portales (PortalPage/ClientPortalPage) pueden abrirse sin
  -- sesión y leen 'support_phone'. anon SOLO ve esa clave; autenticados ven
  -- todo; solo admin escribe.
  if to_regclass('public.app_config') is not null
     and not exists (select 1 from pg_policies where schemaname='public' and tablename='app_config') then
    create policy app_config_select_public_phone on public.app_config
      for select to anon using (key = 'support_phone');
    create policy app_config_select_auth on public.app_config
      for select to authenticated using (true);
    create policy app_config_admin_all on public.app_config
      for all to authenticated
      using (public.has_role(auth.uid(), 'admin'))
      with check (public.has_role(auth.uid(), 'admin'));
  end if;

  -- app_admins (legacy, reemplazada por user_roles/has_role): cada admin ve y
  -- actualiza solo su propia fila (por email del JWT); admin gestiona todo.
  if to_regclass('public.app_admins') is not null
     and not exists (select 1 from pg_policies where schemaname='public' and tablename='app_admins') then
    create policy app_admins_select_own on public.app_admins
      for select to authenticated using (email = (auth.jwt() ->> 'email'));
    create policy app_admins_update_own on public.app_admins
      for update to authenticated
      using (email = (auth.jwt() ->> 'email')) with check (email = (auth.jwt() ->> 'email'));
    create policy app_admins_admin_all on public.app_admins
      for all to authenticated
      using (public.has_role(auth.uid(), 'admin'))
      with check (public.has_role(auth.uid(), 'admin'));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 7) Auditoría final (solo avisos; no cambia nada)
-- ---------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
    order by 1
  loop
    raise warning 'AUDITORÍA: public.% sigue SIN RLS (tabla no contemplada en esta migración)', r.relname;
  end loop;

  for r in
    select c.relname
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
      and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
    order by 1
  loop
    raise notice 'AUDITORÍA: public.% tiene RLS pero ninguna policy (acceso denegado salvo service_role)', r.relname;
  end loop;
end $$;

-- Verificación manual:
--   select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1;
--   select tablename, policyname, cmd, roles from pg_policies where schemaname = 'public' order by 1, 2;
