do $$
begin
  if exists (
    select 1 from public.trades
    where club_id in ('AIK', 'BKH', 'BPK', 'DIF', 'FCR', 'HIF', 'IFE', 'IFKG', 'IFKN', 'KDF', 'MFF', 'PIF')
  ) then
    raise exception 'trades exist for Swedish tickers being renamed; the append-only ledger blocks a rename. Stop and review.';
  end if;
  if exists (
    select 1 from public.holdings
    where club_id in ('AIK', 'BKH', 'BPK', 'DIF', 'FCR', 'HIF', 'IFE', 'IFKG', 'IFKN', 'KDF', 'MFF', 'PIF')
  ) then
    raise exception 'holdings exist for Swedish tickers being renamed; ask users to sell first, or migrate them deliberately.';
  end if;
end $$;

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

update public.clubs set id = 'SOL' where id = 'AIK';
update public.clubs set id = 'HIS' where id = 'BKH';
update public.clubs set id = 'BRO' where id = 'BPK';
update public.clubs set id = 'DJU' where id = 'DIF';
update public.clubs set id = 'ROS' where id = 'FCR';
update public.clubs set id = 'HAM' where id = 'HIF';
update public.clubs set id = 'BRS' where id = 'IFE';
update public.clubs set id = 'GOT' where id = 'IFKG';
update public.clubs set id = 'NOR' where id = 'IFKN';
update public.clubs set id = 'KRI' where id = 'KDF';
update public.clubs set id = 'MAL' where id = 'MFF';
update public.clubs set id = 'PIT' where id = 'PIF';

update public.clubs
set valuation_source = case
  when valuation_source like 'Forbes 2026%' then 'Forbes 2026'
  else 'Futfex valuation'
end;
