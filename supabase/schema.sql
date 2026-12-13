-- Cuenca Viva: esquema de base de datos para Supabase (Postgres)
-- Cómo usarlo: Supabase > SQL Editor > New query > pega todo este archivo > Run.
-- Es seguro correrlo una sola vez en un proyecto nuevo.

create extension if not exists pgcrypto;

-- ============ PERFILES Y ROLES ============
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  rol text not null default 'ciudadano' check (rol in ('ciudadano','gestor','admin')),
  institucion text,
  created_at timestamptz not null default now()
);

create or replace function public.rol_actual()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select rol from public.perfiles where id = auth.uid()), 'anonimo');
$$;

create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
for each row execute function public.crear_perfil();

-- ============ CATÁLOGO ============
create table if not exists public.cuerpos_agua (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null check (tipo in ('rio','lago','humedal','subterranea','costa')),
  ubicacion text,
  lat double precision not null,
  lng double precision not null,
  zoom int not null default 15,
  created_at timestamptz not null default now()
);

create table if not exists public.tramos (
  id uuid primary key default gen_random_uuid(),
  cuerpo_id uuid not null references public.cuerpos_agua(id) on delete cascade,
  nombre text not null,
  orden int not null default 0
);

create table if not exists public.entidades (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  contacto text
);

create table if not exists public.responsables (
  id uuid primary key default gen_random_uuid(),
  cuerpo_id uuid not null references public.cuerpos_agua(id) on delete cascade,
  tipo_problema text not null,
  entidad_id uuid not null references public.entidades(id) on delete cascade,
  plazo_dias int not null default 30,
  unique (cuerpo_id, tipo_problema)
);

-- ============ CASOS ============
create table if not exists public.casos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  cuerpo_id uuid not null references public.cuerpos_agua(id) on delete cascade,
  tramo_id uuid references public.tramos(id) on delete set null,
  tipo_problema text not null check (tipo_problema in (
    'aguas_negras','escombros','residuos','hidrocarburos','quimicos','metales',
    'emergentes','termica','sedimentos','nutrientes','microbiologica','organica')),
  descripcion text not null,
  lat double precision,
  lng double precision,
  distancia smallint not null default 2 check (distancia between 1 and 3),
  recurrencia smallint not null default 1 check (recurrencia between 1 and 3),
  lluvia boolean not null default false,
  estado text not null default 'reportado' check (estado in ('reportado','entregado','en_ejecucion','cerrado','verificado')),
  entidad_id uuid references public.entidades(id) on delete set null,
  plazo_dias int not null default 30,
  prioridad int not null default 0,
  foto_url text,
  origen text not null default 'reporte' check (origen in ('reporte','medicion','whatsapp')),
  creado_por uuid default auth.uid() references auth.users(id) on delete set null,
  estado_desde timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists casos_cuerpo_idx on public.casos (cuerpo_id, estado);

create table if not exists public.eventos_caso (
  id uuid primary key default gen_random_uuid(),
  caso_id uuid not null references public.casos(id) on delete cascade,
  estado text not null,
  nota text,
  actor uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists eventos_caso_idx on public.eventos_caso (caso_id, created_at);

-- Peso por tipo para la prioridad (gravedad x cercanía al agua x recurrencia)
create or replace function public.peso_tipo(t text)
returns int language sql immutable as $$
  select case
    when t in ('aguas_negras','hidrocarburos','quimicos','metales','microbiologica') then 3
    when t in ('escombros','sedimentos','nutrientes','organica','termica','emergentes') then 2
    else 1 end;
$$;

-- Al crear un caso: asignar entidad responsable, plazo y prioridad
create or replace function public.preparar_caso()
returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select entidad_id, plazo_dias into r from public.responsables
   where cuerpo_id = new.cuerpo_id and tipo_problema = new.tipo_problema;
  if found then
    new.entidad_id := r.entidad_id;
    new.plazo_dias := r.plazo_dias;
    new.estado := 'entregado';
  else
    new.estado := 'reportado';
  end if;
  new.prioridad := public.peso_tipo(new.tipo_problema) * new.distancia * new.recurrencia;
  new.estado_desde := now();
  return new;
end; $$;

drop trigger if exists antes_crear_caso on public.casos;
create trigger antes_crear_caso before insert on public.casos
for each row execute function public.preparar_caso();

create or replace function public.registrar_evento_caso()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.eventos_caso (caso_id, estado, nota, actor)
    values (new.id, new.estado,
      case when new.estado = 'entregado' then 'Caso creado y entregado automáticamente a la entidad responsable'
           else 'Caso creado; falta configurar la entidad responsable para este tipo de problema' end,
      new.creado_por);
  elsif new.estado is distinct from old.estado then
    insert into public.eventos_caso (caso_id, estado, nota) values (new.id, new.estado, null);
  end if;
  return new;
end; $$;

create or replace function public.actualizar_estado_desde()
returns trigger language plpgsql as $$
begin
  if new.estado is distinct from old.estado then new.estado_desde := now(); end if;
  return new;
end; $$;

drop trigger if exists antes_actualizar_caso on public.casos;
create trigger antes_actualizar_caso before update on public.casos
for each row execute function public.actualizar_estado_desde();

drop trigger if exists despues_caso on public.casos;
create trigger despues_caso after insert or update on public.casos
for each row execute function public.registrar_evento_caso();

-- ============ MEDICIONES DE CALIDAD DEL AGUA ============
create table if not exists public.mediciones (
  id uuid primary key default gen_random_uuid(),
  cuerpo_id uuid not null references public.cuerpos_agua(id) on delete cascade,
  punto text not null,
  lat double precision,
  lng double precision,
  origen text not null check (origen in ('sensor','kit','laboratorio')),
  ph numeric, od numeric, cond numeric, cond_ref numeric,
  turb numeric, turb_ref numeric, amonio numeric, dtemp numeric,
  lluvia boolean not null default false,
  observaciones text[] not null default '{}',
  analisis text,
  resultado text,
  hallazgos jsonb not null default '[]',
  creado_por uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ SEGURIDAD (RLS) ============
alter table public.perfiles enable row level security;
alter table public.cuerpos_agua enable row level security;
alter table public.tramos enable row level security;
alter table public.entidades enable row level security;
alter table public.responsables enable row level security;
alter table public.casos enable row level security;
alter table public.eventos_caso enable row level security;
alter table public.mediciones enable row level security;

-- Perfiles: cada quien ve y edita su nombre; el admin gestiona roles
drop policy if exists perfiles_ver on public.perfiles;
create policy perfiles_ver on public.perfiles for select to authenticated using (true);
drop policy if exists perfiles_editar_propio on public.perfiles;
create policy perfiles_editar_propio on public.perfiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and rol = public.rol_actual());
drop policy if exists perfiles_admin on public.perfiles;
create policy perfiles_admin on public.perfiles for update to authenticated
  using (public.rol_actual() = 'admin') with check (public.rol_actual() = 'admin');

-- Catálogo: lectura pública, escritura solo admin
do $$ declare t text; begin
  foreach t in array array['cuerpos_agua','tramos','entidades','responsables'] loop
    execute format('drop policy if exists %1$s_ver on public.%1$s', t);
    execute format('create policy %1$s_ver on public.%1$s for select to anon, authenticated using (true)', t);
    execute format('drop policy if exists %1$s_admin on public.%1$s', t);
    execute format('create policy %1$s_admin on public.%1$s for all to authenticated using (public.rol_actual() = ''admin'') with check (public.rol_actual() = ''admin'')', t);
  end loop;
end $$;

-- Casos: lectura pública (tablero transparente); crear con sesión; cambiar estado gestor o admin
drop policy if exists casos_ver on public.casos;
create policy casos_ver on public.casos for select to anon, authenticated using (true);
drop policy if exists casos_crear on public.casos;
create policy casos_crear on public.casos for insert to authenticated with check (creado_por = auth.uid());
drop policy if exists casos_gestionar on public.casos;
create policy casos_gestionar on public.casos for update to authenticated
  using (public.rol_actual() in ('gestor','admin')) with check (public.rol_actual() in ('gestor','admin'));
drop policy if exists casos_borrar on public.casos;
create policy casos_borrar on public.casos for delete to authenticated using (public.rol_actual() = 'admin');

drop policy if exists eventos_ver on public.eventos_caso;
create policy eventos_ver on public.eventos_caso for select to anon, authenticated using (true);
drop policy if exists eventos_nota on public.eventos_caso;
create policy eventos_nota on public.eventos_caso for insert to authenticated
  with check (public.rol_actual() in ('gestor','admin'));

drop policy if exists mediciones_ver on public.mediciones;
create policy mediciones_ver on public.mediciones for select to anon, authenticated using (true);
drop policy if exists mediciones_crear on public.mediciones;
create policy mediciones_crear on public.mediciones for insert to authenticated with check (creado_por = auth.uid());

-- ============ FOTOS (Storage) ============
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true)
on conflict (id) do nothing;

drop policy if exists fotos_ver on storage.objects;
create policy fotos_ver on storage.objects for select to anon, authenticated using (bucket_id = 'fotos');
drop policy if exists fotos_subir on storage.objects;
create policy fotos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============ DATOS INICIALES: piloto quebrada La Nutria ============
do $$
declare c uuid; acu uuid; aseo uuid; amb uuid; alc uuid;
begin
  if not exists (select 1 from public.cuerpos_agua where nombre = 'Quebrada La Nutria') then
    insert into public.cuerpos_agua (nombre, tipo, ubicacion, lat, lng, zoom)
    values ('Quebrada La Nutria', 'rio', 'Localidad San Cristóbal, Bogotá (ubicación aproximada; ajústala desde Cuerpos de agua)', 4.5400, -74.0780, 15)
    returning id into c;

    insert into public.tramos (cuerpo_id, nombre, orden) values
      (c, 'El Nacimiento – La Belleza', 1),
      (c, 'La Belleza – El Triunfo', 2),
      (c, 'El Triunfo – Península Guacamayas', 3),
      (c, 'Península Guacamayas – Chiguaza', 4);

    insert into public.entidades (nombre, descripcion) values
      ('Empresa de Acueducto y Alcantarillado de Bogotá', 'Conexiones erradas, aguas negras y redes de alcantarillado') returning id into acu;
    insert into public.entidades (nombre, descripcion) values
      ('Operador de aseo y Alcaldía Local de San Cristóbal', 'Basuras, escombros, jornadas de recolección y comparendos') returning id into aseo;
    insert into public.entidades (nombre, descripcion) values
      ('Secretaría Distrital de Ambiente', 'Autoridad ambiental urbana: vertimientos, químicos, rondas y calidad del agua') returning id into amb;
    insert into public.entidades (nombre, descripcion) values
      ('Alcaldía Local de San Cristóbal', 'Espacio público, ocupación de rondas y control policivo') returning id into alc;

    insert into public.responsables (cuerpo_id, tipo_problema, entidad_id, plazo_dias) values
      (c, 'aguas_negras', acu, 60),
      (c, 'microbiologica', acu, 60),
      (c, 'organica', acu, 60),
      (c, 'escombros', aseo, 30),
      (c, 'residuos', aseo, 30),
      (c, 'sedimentos', amb, 30),
      (c, 'hidrocarburos', amb, 15),
      (c, 'quimicos', amb, 15),
      (c, 'metales', amb, 15),
      (c, 'emergentes', amb, 60),
      (c, 'termica', amb, 15),
      (c, 'nutrientes', amb, 30);
  end if;
end $$;

-- Para volverte administrador después de crear tu cuenta en la app, corre (cambiando el correo):
-- update public.perfiles set rol = 'admin' where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
