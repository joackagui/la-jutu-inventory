-- Stock history with product, size and who made the change.
-- security definer: the app can't read auth.users, so the display name is resolved here.
-- Movements of variants that were permanently deleted (variant_id null) are left out.
create function public.stock_history(before_id bigint default null, max_rows int default 100)
returns table (
  id bigint, created_at timestamptz, delta int, resulting_stock int,
  product_name text, quantity numeric, unit text, user_name text
)
language sql stable security definer set search_path = '' as $$
  select m.id, m.created_at, m.delta, m.resulting_stock,
         p.name, v.quantity, v.unit,
         coalesce(nullif(trim(u.raw_user_meta_data->>'display_name'), ''), split_part(u.email, '@', 1))
  from public.stock_movements m
  join public.variants v on v.id = m.variant_id
  join public.products p on p.id = v.product_id
  left join auth.users u on u.id = m.user_id
  where before_id is null or m.id < before_id
  order by m.id desc
  limit least(greatest(max_rows, 1), 200)
$$;

revoke execute on function public.stock_history(bigint, int) from public, anon;
grant execute on function public.stock_history(bigint, int) to authenticated;
