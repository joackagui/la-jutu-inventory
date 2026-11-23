begin;

-- Rename the whole schema to English. Data, RLS and grants are kept.

-- ───────── Tables ─────────
alter table public.categorias     rename to categories;
alter table public.productos      rename to products;
alter table public.presentaciones rename to variants;
alter table public.movimientos    rename to stock_movements;
alter table public.ajustes        rename to settings;

-- ───────── Columns ─────────
alter table public.categories rename column nombre             to name;
alter table public.categories rename column color_acento       to accent_color;
alter table public.categories rename column unidad_por_defecto to default_unit;
alter table public.categories rename column tamanos_rapidos    to quick_sizes;
alter table public.categories rename column es_especial        to is_special;
alter table public.categories rename column orden              to sort_order;

alter table public.products rename column categoria_id to category_id;
alter table public.products rename column nombre       to name;
alter table public.products rename column foto_path    to photo_path;
alter table public.products rename column nota         to note;
alter table public.products rename column activo       to active;
alter table public.products rename column orden        to sort_order;

alter table public.variants rename column producto_id to product_id;
alter table public.variants rename column cantidad    to quantity;
alter table public.variants rename column unidad      to unit;
alter table public.variants rename column precio_bs   to price_bs;
alter table public.variants rename column orden       to sort_order;

alter table public.stock_movements rename column presentacion_id  to variant_id;
alter table public.stock_movements rename column cambio           to delta;
alter table public.stock_movements rename column stock_resultante to resulting_stock;
alter table public.stock_movements rename column usuario          to user_id;

alter table public.settings rename column puntos_entrega   to delivery_points;
alter table public.settings rename column mensaje_catalogo to catalog_message;

-- ───────── Category ids ─────────
alter table public.categories drop constraint categorias_id_check;
alter table public.products drop constraint productos_categoria_id_fkey;
update public.categories set id = case id
  when 'mermelada' then 'jam'
  when 'fruta_deshidratada' then 'dried_fruit'
  when 'cuero_fruta' then 'fruit_leather'
  when 'pulpa_fruta' then 'fruit_pulp'
  when 'miel' then 'honey' end;
update public.products set category_id = case category_id
  when 'mermelada' then 'jam'
  when 'fruta_deshidratada' then 'dried_fruit'
  when 'cuero_fruta' then 'fruit_leather'
  when 'pulpa_fruta' then 'fruit_pulp'
  when 'miel' then 'honey' end;
alter table public.categories add constraint categories_id_check
  check (id in ('jam','dried_fruit','fruit_leather','fruit_pulp','honey'));
alter table public.products add constraint products_category_id_fkey
  foreign key (category_id) references public.categories(id) on delete restrict;

-- ───────── Constraint and index names ─────────
alter table public.categories rename constraint categorias_pkey to categories_pkey;
alter table public.categories rename constraint categorias_color_acento_check to categories_accent_color_check;
alter table public.categories rename constraint categorias_unidad_por_defecto_check to categories_default_unit_check;
alter table public.products rename constraint productos_pkey to products_pkey;
alter table public.products rename constraint productos_nombre_check to products_name_check;
alter table public.products rename constraint productos_color_check to products_color_check;
alter table public.products rename constraint productos_categoria_id_nombre_key to products_category_id_name_key;
alter table public.variants rename constraint presentaciones_pkey to variants_pkey;
alter table public.variants rename constraint presentaciones_producto_id_fkey to variants_product_id_fkey;
alter table public.variants rename constraint presentaciones_cantidad_check to variants_quantity_check;
alter table public.variants rename constraint presentaciones_unidad_check to variants_unit_check;
alter table public.variants rename constraint presentaciones_precio_bs_check to variants_price_bs_check;
alter table public.variants rename constraint presentaciones_stock_check to variants_stock_check;
alter table public.variants rename constraint presentaciones_producto_id_cantidad_unidad_key to variants_product_id_quantity_unit_key;
alter table public.stock_movements rename constraint movimientos_pkey to stock_movements_pkey;
alter table public.stock_movements rename constraint movimientos_presentacion_id_fkey to stock_movements_variant_id_fkey;
alter table public.stock_movements rename constraint movimientos_usuario_fkey to stock_movements_user_id_fkey;
alter table public.settings rename constraint ajustes_pkey to settings_pkey;
alter table public.settings rename constraint ajustes_id_check to settings_id_check;
alter index public.presentaciones_producto_id_idx rename to variants_product_id_idx;
alter index public.movimientos_presentacion_id_created_at_idx rename to stock_movements_variant_id_created_at_idx;

-- ───────── Functions and triggers ─────────
-- Bodies reference table names, so they are recreated.
drop trigger productos_updated_at on public.products;
drop trigger presentaciones_movimiento on public.variants;
drop function public.tocar_updated_at();
drop function public.registrar_movimiento();
drop function public.cambiar_stock(uuid, int);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger products_updated_at before update on public.products
  for each row execute function public.touch_updated_at();

-- security definer: writes to stock_movements even though clients cannot insert there.
create function public.log_stock_movement() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  before_stock int := case when tg_op = 'INSERT' then 0 else old.stock end;
begin
  if new.stock is distinct from before_stock then
    insert into public.stock_movements (variant_id, delta, resulting_stock, user_id)
    values (new.id, new.stock - before_stock, new.stock, auth.uid());
  end if;
  return new;
end $$;

create trigger variants_stock_movement after insert or update of stock on public.variants
  for each row execute function public.log_stock_movement();

-- A single UPDATE: atomic even if two people tap + or − at once. Never goes below 0.
create function public.change_stock(variant_id uuid, delta int) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  new_stock int;
begin
  update public.variants v
     set stock = greatest(v.stock + change_stock.delta, 0)
   where v.id = change_stock.variant_id
  returning v.stock into new_stock;
  if new_stock is null then
    -- Shown to the user, so it stays in Spanish.
    raise exception 'No se encontró esa presentación' using errcode = 'P0002';
  end if;
  return new_stock;
end $$;

revoke execute on function public.touch_updated_at() from public, anon;
revoke execute on function public.log_stock_movement() from public, anon;
revoke execute on function public.change_stock(uuid, int) from public, anon;
grant execute on function public.change_stock(uuid, int) to authenticated;

-- ───────── Policies ─────────
alter policy "autenticados todo" on public.categories rename to "authenticated full access";
alter policy "autenticados todo" on public.products   rename to "authenticated full access";
alter policy "autenticados todo" on public.variants   rename to "authenticated full access";
alter policy "autenticados todo" on public.settings   rename to "authenticated full access";
alter policy "autenticados leen" on public.stock_movements rename to "authenticated read";

-- ───────── Storage: product photos ─────────
-- Buckets cannot be renamed: a new one is created. The old empty 'productos' bucket is deleted by hand from the dashboard.
drop policy "fotos: autenticados leen"    on storage.objects;
drop policy "fotos: autenticados suben"   on storage.objects;
drop policy "fotos: autenticados cambian" on storage.objects;
drop policy "fotos: autenticados borran"  on storage.objects;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', false, 2097152, array['image/jpeg','image/webp','image/png']);

-- Private bucket: reads go through signed URLs (which require read access to the object).
create policy "photos: authenticated read"   on storage.objects for select to authenticated using (bucket_id = 'products');
create policy "photos: authenticated upload" on storage.objects for insert to authenticated with check (bucket_id = 'products');
create policy "photos: authenticated update" on storage.objects for update to authenticated using (bucket_id = 'products') with check (bucket_id = 'products');
create policy "photos: authenticated delete" on storage.objects for delete to authenticated using (bucket_id = 'products');

commit;
