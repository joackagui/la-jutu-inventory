-- Ping target for the keep-awake GitHub workflow: reaches the database without reading any table,
-- so anon gets execute on this function only and no access to data.
create function public.keep_alive() returns int
language sql stable security invoker set search_path = '' as $$ select 1 $$;

revoke execute on function public.keep_alive() from public, authenticated;
grant execute on function public.keep_alive() to anon;
