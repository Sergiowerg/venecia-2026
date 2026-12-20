-- =====================================================================
--  Venezia a due · Esquema de base de datos (Supabase / PostgreSQL)
--  Ejecuta TODO este archivo una vez en: Supabase → SQL Editor → Run
--
--  Seguridad:
--   * Las tablas tienen RLS activado y NINGUNA política: la clave pública
--     (anon) no puede leer ni escribir tablas directamente.
--   * Todo pasa por funciones RPC (security definer) que exigen un token
--     de sesión obtenido con nombre + PIN.
--   * Máximo 2 usuarios (vosotros dos). El tercero que intente registrarse
--     recibe un error.
--   * Los PIN se guardan con bcrypt. 5 fallos seguidos bloquean 15 min.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.app_users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  color         text not null default '#ff5d73',
  pin_hash      text not null,
  failed        int  not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists public.app_sessions (
  token       text primary key,
  user_id     uuid not null references public.app_users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '60 days'
);

create table if not exists public.app_items (
  id          text primary key,
  kind        text not null,
  data        jsonb not null default '{}'::jsonb,
  deleted     boolean not null default false,
  updated_at  timestamptz not null default clock_timestamp(),
  updated_by  uuid references public.app_users(id) on delete set null
);
create index if not exists app_items_updated_idx on public.app_items(updated_at);

alter table public.app_users    enable row level security;
alter table public.app_sessions enable row level security;
alter table public.app_items    enable row level security;
revoke all on public.app_users, public.app_sessions, public.app_items from anon, authenticated;

-- ---------- helpers ----------
create or replace function public._app_auth(p_token text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid;
begin
  select user_id into uid from app_sessions where token = p_token and expires_at > now();
  if uid is null then raise exception 'SESSION_INVALID' using errcode = '28000'; end if;
  return uid;
end $$;

create or replace function public._app_new_session(p_user uuid)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
  delete from app_sessions where expires_at < now();
  insert into app_sessions(token, user_id) values (t, p_user);
  return t;
end $$;

-- ---------- API pública ----------
-- Estado: quién está registrado (solo nombre y color) y plazas libres.
create or replace function public.app_status()
returns json language sql security definer set search_path = public, extensions as $$
  select json_build_object(
    'users', coalesce((select json_agg(json_build_object('id', id, 'name', name, 'color', color) order by created_at) from app_users), '[]'::json),
    'slots', greatest(0, 2 - (select count(*) from app_users))
  );
$$;

create or replace function public.app_register(p_name text, p_pin text, p_color text default '#ff5d73')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid; n int;
begin
  perform pg_advisory_xact_lock(424242);
  select count(*) into n from app_users;
  if n >= 2 then raise exception 'FULL' using errcode = 'P0001'; end if;
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN_FORMAT' using errcode = 'P0001'; end if;
  if length(trim(p_name)) < 2 or length(trim(p_name)) > 24 then raise exception 'NAME_FORMAT' using errcode = 'P0001'; end if;
  insert into app_users(name, pin_hash, color)
    values (trim(p_name), crypt(p_pin, gen_salt('bf', 10)), coalesce(nullif(p_color, ''), '#ff5d73'))
    returning id into uid;
  return json_build_object('token', _app_new_session(uid), 'user', json_build_object('id', uid, 'name', trim(p_name), 'color', p_color));
end $$;

create or replace function public.app_login(p_user uuid, p_pin text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare u app_users;
begin
  select * into u from app_users where id = p_user for update;
  if not found then raise exception 'NO_USER' using errcode = 'P0001'; end if;
  if u.locked_until is not null and u.locked_until > now() then
    return json_build_object('error', 'LOCKED:' || ceil(extract(epoch from (u.locked_until - now())) / 60));
  end if;
  if u.pin_hash <> crypt(p_pin, u.pin_hash) then
    -- Se devuelve el error (no raise) para que el contador de fallos SÍ se guarde
    update app_users set
      locked_until = case when u.failed + 1 >= 5 then now() + interval '15 minutes' else null end,
      failed = case when u.failed + 1 >= 5 then 0 else u.failed + 1 end
    where id = u.id;
    return json_build_object('error', 'BAD_PIN');
  end if;
  update app_users set failed = 0, locked_until = null where id = u.id;
  return json_build_object('token', _app_new_session(u.id), 'user', json_build_object('id', u.id, 'name', u.name, 'color', u.color));
end $$;

create or replace function public.app_logout(p_token text)
returns void language sql security definer set search_path = public, extensions as $$
  delete from app_sessions where token = p_token;
$$;

create or replace function public.app_change_pin(p_token text, p_old text, p_new text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := _app_auth(p_token); h text;
begin
  select pin_hash into h from app_users where id = uid;
  if h <> crypt(p_old, h) then raise exception 'BAD_PIN' using errcode = 'P0001'; end if;
  if p_new !~ '^[0-9]{4,8}$' then raise exception 'PIN_FORMAT' using errcode = 'P0001'; end if;
  update app_users set pin_hash = crypt(p_new, gen_salt('bf', 10)) where id = uid;
  delete from app_sessions where user_id = uid and token <> p_token;
end $$;

-- Descarga cambios desde una fecha (null = todo)
create or replace function public.app_pull(p_token text, p_since timestamptz default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := _app_auth(p_token);
begin
  return json_build_object(
    'now', clock_timestamp(),
    'items', coalesce((
      select json_agg(json_build_object('id', id, 'kind', kind, 'data', data, 'deleted', deleted, 'updated_at', updated_at, 'updated_by', updated_by) order by updated_at)
      from app_items where p_since is null or updated_at > p_since
    ), '[]'::json)
  );
end $$;

-- Sube cambios. p_only_new = true: solo inserta si el id no existe (semillas).
create or replace function public.app_push(p_token text, p_items jsonb, p_only_new boolean default false)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := _app_auth(p_token); it jsonb; n int := 0;
begin
  if jsonb_array_length(p_items) > 500 then raise exception 'TOO_MANY' using errcode = 'P0001'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    if length(it->>'id') > 80 or length((it->'data')::text) > 20000 then continue; end if;
    if p_only_new then
      insert into app_items(id, kind, data, deleted, updated_at, updated_by)
      values (it->>'id', it->>'kind', coalesce(it->'data', '{}'::jsonb), coalesce((it->>'deleted')::boolean, false), clock_timestamp(), uid)
      on conflict (id) do nothing;
    else
      insert into app_items(id, kind, data, deleted, updated_at, updated_by)
      values (it->>'id', it->>'kind', coalesce(it->'data', '{}'::jsonb), coalesce((it->>'deleted')::boolean, false), clock_timestamp(), uid)
      on conflict (id) do update set kind = excluded.kind, data = excluded.data, deleted = excluded.deleted,
        updated_at = clock_timestamp(), updated_by = uid;
    end if;
    n := n + 1;
  end loop;
  return json_build_object('count', n, 'now', clock_timestamp());
end $$;

-- Solo las funciones públicas son invocables con la clave anon
revoke all on function public._app_auth(text), public._app_new_session(uuid) from public, anon, authenticated;
grant execute on function public.app_status(), public.app_register(text, text, text), public.app_login(uuid, text),
  public.app_logout(text), public.app_change_pin(text, text, text), public.app_pull(text, timestamptz),
  public.app_push(text, jsonb, boolean) to anon, authenticated;
