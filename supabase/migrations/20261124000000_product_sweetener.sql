-- Sweetener per product; unique names only among active products, per sweetener; new Locoto color.

alter table public.products
  add column sweetener text not null default 'none'
  check (sweetener in ('brown_sugar', 'white_sugar', 'stevia', 'none'));

update public.products set sweetener = 'brown_sugar' where category_id = 'jam';

alter table public.products drop constraint products_category_id_name_key;
create unique index products_active_name_sweetener_key
  on public.products (category_id, name, sweetener) where active;

update public.products set color = '#7A1F1A' where upper(color) = '#4E8F2A';
