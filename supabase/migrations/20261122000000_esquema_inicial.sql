-- La Jut'u — esquema inicial
-- Solo usuarios autenticados leen y escriben; anónimos, nada.

-- ───────── Tablas ─────────

create table public.categorias (
  id text primary key check (id in ('mermelada','fruta_deshidratada','cuero_fruta','pulpa_fruta','miel')),
  nombre text not null,
  color_acento text not null check (color_acento ~ '^#[0-9A-Fa-f]{6}$'),
  unidad_por_defecto text not null check (unidad_por_defecto in ('g','ml','unidades')),
  tamanos_rapidos numeric[] not null default '{}',
  es_especial boolean not null default false,
  orden int not null default 0
);

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  categoria_id text not null references public.categorias(id) on delete restrict,
  nombre text not null check (length(trim(nombre)) > 0),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  foto_path text,
  nota text,
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (categoria_id, nombre)
);

create table public.presentaciones (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos(id) on delete cascade,
  cantidad numeric not null check (cantidad > 0),
  unidad text not null check (unidad in ('g','ml','unidades')),
  precio_bs numeric(8,2) not null default 0 check (precio_bs >= 0),
  stock int not null default 0 check (stock >= 0),
  orden int not null default 0,
  unique (producto_id, cantidad, unidad)
);
create index on public.presentaciones (producto_id);

-- Una sola fila: la columna id solo puede valer true.
create table public.ajustes (
  id boolean primary key default true check (id),
  whatsapp text not null,
  facebook text,
  puntos_entrega text[] not null default '{}',
  mensaje_catalogo text
);

-- Historial de stock. Si se borra una presentación, el historial se conserva (presentacion_id queda vacío).
create table public.movimientos (
  id bigint generated always as identity primary key,
  presentacion_id uuid references public.presentaciones(id) on delete set null,
  cambio int not null,
  stock_resultante int not null,
  usuario uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.movimientos (presentacion_id, created_at desc);

-- ───────── Triggers ─────────

create function public.tocar_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger productos_updated_at before update on public.productos
  for each row execute function public.tocar_updated_at();

-- security definer: escribe en movimientos aunque el cliente no tenga permiso de insertar ahí.
create function public.registrar_movimiento() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  antes int := case when tg_op = 'INSERT' then 0 else old.stock end;
begin
  if new.stock is distinct from antes then
    insert into public.movimientos (presentacion_id, cambio, stock_resultante, usuario)
    values (new.id, new.stock - antes, new.stock, auth.uid());
  end if;
  return new;
end $$;

create trigger presentaciones_movimiento after insert or update of stock on public.presentaciones
  for each row execute function public.registrar_movimiento();

-- ───────── RPC: cambiar_stock ─────────
-- Un solo UPDATE: atómico aunque dos personas toquen + o − al mismo tiempo. Nunca baja de 0.
create function public.cambiar_stock(presentacion_id uuid, delta int) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  nuevo int;
begin
  update public.presentaciones p
     set stock = greatest(p.stock + delta, 0)
   where p.id = cambiar_stock.presentacion_id
  returning p.stock into nuevo;
  if nuevo is null then
    raise exception 'No se encontró esa presentación' using errcode = 'P0002';
  end if;
  return nuevo;
end $$;

revoke execute on function public.cambiar_stock(uuid, int) from public, anon;
grant execute on function public.cambiar_stock(uuid, int) to authenticated;

-- ───────── RLS ─────────

alter table public.categorias     enable row level security;
alter table public.productos      enable row level security;
alter table public.presentaciones enable row level security;
alter table public.ajustes        enable row level security;
alter table public.movimientos    enable row level security;

revoke all on public.categorias, public.productos, public.presentaciones, public.ajustes, public.movimientos from anon;

create policy "autenticados todo" on public.categorias     for all to authenticated using (true) with check (true);
create policy "autenticados todo" on public.productos      for all to authenticated using (true) with check (true);
create policy "autenticados todo" on public.presentaciones for all to authenticated using (true) with check (true);
create policy "autenticados todo" on public.ajustes        for all to authenticated using (true) with check (true);
-- El historial solo se lee; lo escribe el trigger.
create policy "autenticados leen" on public.movimientos    for select to authenticated using (true);

-- ───────── Storage: fotos de productos ─────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', false, 2097152, array['image/jpeg','image/webp','image/png']);

-- Bucket privado: la lectura es por URL firmada (que exige poder leer el objeto).
create policy "fotos: autenticados leen"    on storage.objects for select to authenticated using (bucket_id = 'productos');
create policy "fotos: autenticados suben"   on storage.objects for insert to authenticated with check (bucket_id = 'productos');
create policy "fotos: autenticados cambian" on storage.objects for update to authenticated using (bucket_id = 'productos') with check (bucket_id = 'productos');
create policy "fotos: autenticados borran"  on storage.objects for delete to authenticated using (bucket_id = 'productos');

-- ───────── Datos iniciales ─────────

insert into public.categorias (id, nombre, color_acento, unidad_por_defecto, tamanos_rapidos, es_especial, orden) values
  ('mermelada',          'Mermeladas',         '#E8457E', 'g',        '{250,400,500,1000}', false, 1),
  ('fruta_deshidratada', 'Fruta deshidratada', '#7457D8', 'g',        '{50,100,250}',       false, 2),
  ('cuero_fruta',        'Cueros de fruta',    '#4E9A2E', 'unidades', '{1,5,10}',           false, 3),
  ('pulpa_fruta',        'Pulpa de fruta',     '#E07B39', 'g',        '{250,500,1000}',     false, 4),
  ('miel',               'Miel',               '#C9A15A', 'g',        '{250,500,1000}',     true,  5);

insert into public.ajustes (whatsapp, facebook, puntos_entrega) values
  ('59170000000', 'La Jut''u', '{"Punto de entrega 1","Punto de entrega 2","Punto de entrega 3","Punto de entrega 4"}');

-- Un producto de ejemplo por categoría, con 0 de stock. Precio en 0: falta el real.
with p as (
  insert into public.productos (categoria_id, nombre, color, orden) values
    ('mermelada',          'Frutilla', '#C8234A', 1),
    ('fruta_deshidratada', 'Durazno',  '#F4B26B', 1),
    ('cuero_fruta',        'Frutilla', '#C8234A', 1),
    ('pulpa_fruta',        'Maracuyá', '#F2C230', 1),
    ('miel',               'Miel',     '#C9A15A', 1)
  returning id, categoria_id
)
insert into public.presentaciones (producto_id, cantidad, unidad, precio_bs, stock)
select p.id, v.cantidad, v.unidad, 0, 0
from p join (values
  ('mermelada',          400, 'g'),
  ('fruta_deshidratada', 100, 'g'),
  ('cuero_fruta',          1, 'unidades'),
  ('pulpa_fruta',        500, 'g'),
  ('miel',               500, 'g')
) as v(categoria_id, cantidad, unidad) using (categoria_id);
