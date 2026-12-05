-- 0012: máx. de contornos ajustable por plato (1–3; default 3).
-- Se ejecuta en el SQL Editor de Supabase antes de desplegar el código que
-- selecciona esta columna (saveOrder).

alter table public.dishes
  add column if not exists max_sides smallint not null default 3;

alter table public.dishes
  drop constraint if exists dishes_max_sides_check;

alter table public.dishes
  add constraint dishes_max_sides_check
  check (max_sides between 1 and 3);
