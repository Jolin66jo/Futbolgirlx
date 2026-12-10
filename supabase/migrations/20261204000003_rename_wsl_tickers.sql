-- Rename WSL tickers to club or place abbreviations.
-- The requested 20261204000001 version is already used by the owner-valuation migration.

do $$
declare
  v_old_tickers text[] := array[
    'FUL', 'HOL', 'BRD', 'LEI', 'LEY', 'SHL', 'WAL', 'DAG', 'CRW',
    'BOR', 'SUT', 'BRM', 'CHA'
  ];
  v_new_tickers text[] := array[
    'CHEL', 'ARS', 'MANB', 'MANR', 'TOT', 'LIV', 'EVE', 'WHM', 'BRTN',
    'BIRM', 'CRYS', 'LCL', 'CHAR'
  ];
  v_count integer;
begin
  if exists (select 1 from public.trades where club_id = any(v_old_tickers)) then
    raise exception 'Cannot rename WSL tickers: trades exist for a ticker being renamed.';
  end if;
  if exists (select 1 from public.holdings where club_id = any(v_old_tickers)) then
    raise exception 'Cannot rename WSL tickers: holdings exist for a ticker being renamed.';
  end if;

  select count(*) into v_count
  from public.clubs
  where id = any(v_old_tickers)
    and league_id = 'WSL';
  if v_count <> cardinality(v_old_tickers) then
    raise exception 'Expected all 13 legacy WSL tickers before applying the rename.';
  end if;

  if exists (
    select 1
    from public.clubs
    where id = any(v_new_tickers)
      and id <> all(v_old_tickers)
  ) then
    raise exception 'Cannot rename WSL tickers: a target ticker is already in use.';
  end if;
end $$;

-- Update every foreign key to cascade primary-key changes, as in the original ticker migration.
do $$
declare
  r record;
begin
  for r in
    select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where contype = 'f'
      and confrelid = 'public.clubs'::regclass
      and confupdtype <> 'c'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s on update cascade', r.tbl, r.conname, r.def);
  end loop;
end $$;

update public.clubs as c
set id = rename.new_id
from (values
  ('FUL', 'CHEL'),
  ('HOL', 'ARS'),
  ('BRD', 'MANB'),
  ('LEI', 'MANR'),
  ('LEY', 'TOT'),
  ('SHL', 'LIV'),
  ('WAL', 'EVE'),
  ('DAG', 'WHM'),
  ('CRW', 'BRTN'),
  ('BOR', 'BIRM'),
  ('SUT', 'CRYS'),
  ('BRM', 'LCL'),
  ('CHA', 'CHAR')
) as rename(old_id, new_id)
where c.id = rename.old_id;
