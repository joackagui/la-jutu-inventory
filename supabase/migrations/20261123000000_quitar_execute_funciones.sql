-- Funciones security definer: nadie las llama por la API. Los triggers siguen funcionando sin EXECUTE.
revoke execute on function public.rls_auto_enable() from public, anon;
revoke execute on function public.registrar_movimiento() from public, anon;
