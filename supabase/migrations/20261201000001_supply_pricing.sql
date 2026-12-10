alter table public.clubs
  add column shares_held bigint not null default 0 check (shares_held >= 0),
  add column base_anchor_price numeric(18,6)
    generated always as (round(initial_price * (1 + position_adj), 6)) stored;

update public.clubs c
set shares_held = coalesce((
  select sum(h.qty) from public.holdings h where h.club_id = c.id
), 0);

insert into public.market_config (key, value, note)
values (
  'supply_depth',
  5000,
  'shares held in a club that lift its long-run price level by 100 percent. Also the divisor for the instant price impact of a trade'
)
on conflict (key) do update
set value = excluded.value, note = excluded.note;

update public.market_config
set note = 'unused'
where key in ('impact_depth', 'anchor_impact_share');

create or replace function public.demand_anchor(p_club text) returns numeric
language sql stable set search_path = '' as $$
  select round(greatest(
    c.initial_price * public.cfg('price_floor_mult'),
    least(
      c.initial_price * public.cfg('price_cap_mult'),
      c.base_anchor_price * (1 + c.shares_held / public.cfg('supply_depth'))
    )
  ), 6)
  from public.clubs c
  where c.id = p_club
$$;

create or replace function public.adjust_shares_held() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_club text;
  v_delta bigint;
begin
  if tg_op = 'INSERT' then
    v_club := new.club_id;
    v_delta := new.qty;
    update public.clubs set shares_held = shares_held + v_delta where id = v_club;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = v_club;
  elsif tg_op = 'DELETE' then
    v_club := old.club_id;
    v_delta := -old.qty;
    update public.clubs set shares_held = shares_held + v_delta where id = v_club;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = v_club;
  elsif old.club_id = new.club_id then
    v_club := new.club_id;
    v_delta := new.qty - old.qty;
    update public.clubs set shares_held = shares_held + v_delta where id = v_club;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = v_club;
  elsif old.club_id < new.club_id then
    update public.clubs set shares_held = shares_held - old.qty where id = old.club_id;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = old.club_id;
    update public.clubs set shares_held = shares_held + new.qty where id = new.club_id;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = new.club_id;
  else
    update public.clubs set shares_held = shares_held + new.qty where id = new.club_id;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = new.club_id;
    update public.clubs set shares_held = shares_held - old.qty where id = old.club_id;
    update public.clubs set anchor_price = public.demand_anchor(id) where id = old.club_id;
  end if;
  return null;
end $$;

create trigger holdings_adjust_shares_held
  after insert or update or delete on public.holdings
  for each row execute function public.adjust_shares_held();

-- Preserve append-only behavior for direct mutations while allowing auth-user FK cascades.
create or replace function public.block_changes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  raise exception '% is append-only', tg_table_name;
end $$;

create or replace function public.execute_trade(p_club text, p_side text, p_qty bigint)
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

  v_impact := least(public.cfg('impact_cap'), p_qty / public.cfg('supply_depth'))
              * case when p_side = 'buy' then 1 else -1 end;
  v_new := round(greatest(v_club.initial_price * public.cfg('price_floor_mult'),
            least(v_club.initial_price * public.cfg('price_cap_mult'), v_price * (1 + v_impact))), 6);
  insert into public.price_ticks (club_id, price, source) values (p_club, v_new, 'trade');

  return jsonb_build_object('trade_id', v_trade, 'club', p_club, 'side', p_side, 'qty', p_qty,
    'price', v_exec, 'total', v_total, 'cash', v_cash, 'new_market_price', v_new);
end $$;
revoke all on function public.execute_trade(text, text, bigint) from public, anon;
grant execute on function public.execute_trade(text, text, bigint) to authenticated;

create or replace function public.recompute_anchors() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.clubs c
  set anchor_price = public.demand_anchor(c.id);
end $$;
revoke all on function public.recompute_anchors() from public, anon, authenticated;
grant execute on function public.recompute_anchors() to service_role;

select public.recompute_anchors();
