-- Atomic trade execution and the price tick. Lock order is always: club row, then wallet row.

create function public.execute_trade(p_club text, p_side text, p_qty bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_spread numeric := public.cfg('spread');
  v_club public.clubs%rowtype;
  v_h public.holdings%rowtype;
  v_price numeric; v_exec numeric; v_total numeric; v_cash numeric;
  v_impact numeric; v_new numeric; v_trade bigint; v_amount numeric;
begin
  if v_user is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_side not in ('buy','sell') then raise exception 'side must be buy or sell'; end if;
  if p_qty is null or p_qty < 1 then raise exception 'quantity must be a whole number of at least 1'; end if;
  if p_qty > public.cfg('max_order_qty') then raise exception 'order exceeds the maximum size'; end if;

  select * into v_club from public.clubs where id = p_club for update;
  if not found then raise exception 'unknown club'; end if;
  select price into v_price from public.price_ticks
    where club_id = p_club order by created_at desc, id desc limit 1;
  if v_price is null then raise exception 'no price available'; end if;
  select cash into v_cash from public.wallets where user_id = v_user for update;
  if not found then raise exception 'wallet missing'; end if;

  if p_side = 'buy' then
    v_exec := round(v_price * (1 + v_spread / 2), 6);
    v_total := round(v_exec * p_qty, 4);
    if v_total > v_cash then raise exception 'insufficient cash'; end if;
    insert into public.holdings (user_id, club_id, qty, avg_cost) values (v_user, p_club, p_qty, v_exec)
    on conflict (user_id, club_id) do update set
      qty = public.holdings.qty + excluded.qty,
      avg_cost = round((public.holdings.avg_cost * public.holdings.qty + excluded.avg_cost * excluded.qty)
                       / (public.holdings.qty + excluded.qty), 6),
      updated_at = now();
    v_amount := -v_total;
  else
    select * into v_h from public.holdings where user_id = v_user and club_id = p_club for update;
    if not found or v_h.qty < p_qty then raise exception 'you do not own that many shares'; end if;
    v_exec := round(v_price * (1 - v_spread / 2), 6);
    v_total := round(v_exec * p_qty, 4);
    if v_h.qty = p_qty then
      delete from public.holdings where user_id = v_user and club_id = p_club;
    else
      update public.holdings set qty = qty - p_qty, updated_at = now()
        where user_id = v_user and club_id = p_club;
    end if;
    v_amount := v_total;
  end if;

  v_cash := v_cash + v_amount;
  update public.wallets set cash = v_cash, updated_at = now() where user_id = v_user;
  insert into public.trades (user_id, club_id, side, qty, price, total)
    values (v_user, p_club, p_side, p_qty, v_exec, v_total) returning id into v_trade;
  insert into public.ledger (user_id, kind, amount, balance_after, trade_id)
    values (v_user, p_side, v_amount, v_cash, v_trade);

  -- Price impact: buys push up, sells push down. Part of it moves the anchor, within bounds.
  v_impact := least(public.cfg('impact_cap'), p_qty / public.cfg('impact_depth'))
              * case when p_side = 'buy' then 1 else -1 end;
  v_new := round(greatest(v_club.initial_price * public.cfg('price_floor_mult'),
            least(v_club.initial_price * public.cfg('price_cap_mult'), v_price * (1 + v_impact))), 6);
  insert into public.price_ticks (club_id, price, source) values (p_club, v_new, 'trade');
  update public.clubs set anchor_price = round(greatest(initial_price * public.cfg('price_floor_mult'),
      least(initial_price * public.cfg('price_cap_mult'),
            anchor_price * (1 + v_impact * public.cfg('anchor_impact_share')))), 6)
    where id = p_club;

  return jsonb_build_object('trade_id', v_trade, 'club', p_club, 'side', p_side, 'qty', p_qty,
    'price', v_exec, 'total', v_total, 'cash', v_cash, 'new_market_price', v_new);
end $$;
revoke all on function public.execute_trade(text, text, bigint) from public, anon;
grant execute on function public.execute_trade(text, text, bigint) to authenticated;

-- One price tick for all clubs: small noise plus a pull toward the club's anchor.
create function public.tick_prices() returns void
language plpgsql security definer set search_path = '' as $$
declare r record; v_new numeric;
begin
  for r in
    select c.id, c.anchor_price, c.initial_price, lp.price
    from public.clubs c join public.latest_prices lp on lp.club_id = c.id
    for update of c
  loop
    v_new := r.price * (1 + (random() - 0.5) * public.cfg('tick_noise')
                          + public.cfg('tick_pull') * (r.anchor_price / r.price - 1));
    v_new := greatest(r.initial_price * public.cfg('price_floor_mult'),
                      least(r.initial_price * public.cfg('price_cap_mult'), v_new));
    insert into public.price_ticks (club_id, price, source) values (r.id, round(v_new, 6), 'tick');
  end loop;
end $$;
revoke all on function public.tick_prices() from public, anon, authenticated;
grant execute on function public.tick_prices() to service_role;

create function public.prune_price_ticks(p_keep interval default interval '30 days') returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  delete from public.price_ticks t
   where t.created_at < now() - p_keep
     and t.id not in (select max(id) from public.price_ticks group by club_id);
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.prune_price_ticks(interval) from public, anon, authenticated;
grant execute on function public.prune_price_ticks(interval) to service_role;

-- Schedule (enable the pg_cron extension in the Supabase dashboard first, then run once):
--   select cron.schedule('tick-prices', '* * * * *', $$select public.tick_prices()$$);
--   select cron.schedule('prune-ticks', '15 3 * * *', $$select public.prune_price_ticks()$$);
-- Start with a 1-minute tick: a 4-second tick writes about 345,000 rows a day across 16 clubs.