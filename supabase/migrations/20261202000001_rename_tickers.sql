-- Rename two club tickers so no ticker is derived from a club nickname.
--   AC  -> LA    (Los Angeles)
--   GTH -> NYNJ  (New York / New Jersey)
-- Safe on a fresh database (the clubs table is empty when migrations run, so the updates change nothing)
-- and on the hosted database, as long as no trades exist for these clubs: trades is append-only,
-- so rows there cannot be rewritten.

do $$
begin
  if exists (select 1 from public.trades where club_id in ('AC','GTH')) then
    raise exception 'trades exist for AC or GTH; the append-only ledger blocks a rename. Stop and review.';
  end if;
  if exists (select 1 from public.holdings where club_id in ('AC','GTH')) then
    raise exception 'holdings exist for AC or GTH; ask users to sell first, or migrate them deliberately.';
  end if;
end $$;

-- Let a ticker change flow through every table that references clubs(id).
do $$
declare r record;
begin
  for r in
    select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where contype = 'f' and confrelid = 'public.clubs'::regclass and confupdtype <> 'c'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s on update cascade', r.tbl, r.conname, r.def);
  end loop;
end $$;

update public.clubs set id = 'LA'   where id = 'AC';
update public.clubs set id = 'NYNJ' where id = 'GTH';
