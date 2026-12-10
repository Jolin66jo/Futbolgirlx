do $$
begin
  if exists (
    select 1
    from public.trades t
    join public.clubs c on c.id = t.club_id
    where c.league_id = 'AUSW'
  ) or exists (
    select 1
    from public.holdings h
    join public.clubs c on c.id = h.club_id
    where c.league_id = 'AUSW'
  ) then
    raise exception 'Cannot remove unsupplied A-League Women names after trades or holdings exist';
  end if;
end $$;

update public.clubs
set name = 'n/a'
where league_id = 'AUSW';
