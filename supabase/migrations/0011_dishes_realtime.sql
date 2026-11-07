-- Enable public-menu realtime updates for dish availability and content.
-- Dish rows are already readable by anon clients through the existing SELECT policy.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'dishes'
  ) then
    alter publication supabase_realtime add table public.dishes;
  end if;
end $$;