do $$
declare
  v_tickers text[] := array[
    'FUL', 'HOL', 'BRD', 'LEI', 'LEY', 'SHL', 'AST', 'WAL', 'DAG', 'CRW',
    'BOR', 'SUT', 'BRM', 'CHA',
    'HIS', 'HAM', 'MAL', 'ROS', 'SOL', 'DJU', 'KRI', 'GOT', 'PIT', 'VIT',
    'BRO', 'BRS', 'ESK', 'NOR'
  ];
begin
  if exists (select 1 from public.trades where club_id = any(v_tickers)) then
    raise exception 'Cannot change owner valuations: trades already exist for a target ticker.';
  end if;
  if exists (select 1 from public.holdings where club_id = any(v_tickers)) then
    raise exception 'Cannot change owner valuations: holdings already exist for a target ticker.';
  end if;
  if (select count(*) from public.clubs where id = any(v_tickers)) <> 28 then
    raise exception 'Expected all 28 WSL and Damallsvenskan target clubs before applying owner valuations.';
  end if;
  if exists (
    select 1
    from public.clubs
    where id = any(v_tickers)
      and float_shares <> 10000000
  ) then
    raise exception 'Owner valuation migration expects 10,000,000 shares for every target club.';
  end if;
end $$;

with owner_valuations (id, valuation_usd) as (
  values
    ('FUL', 500000000::bigint),
    ('HOL', 480000000::bigint),
    ('BRD', 450000000::bigint),
    ('LEI', 440000000::bigint),
    ('LEY', 340000000::bigint),
    ('SHL', 300000000::bigint),
    ('AST', 290000000::bigint),
    ('WAL', 270000000::bigint),
    ('DAG', 250000000::bigint),
    ('CRW', 240000000::bigint),
    ('BOR', 200000000::bigint),
    ('SUT', 190000000::bigint),
    ('BRM', 180000000::bigint),
    ('CHA', 170000000::bigint),
    ('HIS', 35000000::bigint),
    ('HAM', 33000000::bigint),
    ('MAL', 30000000::bigint),
    ('ROS', 28000000::bigint),
    ('SOL', 24000000::bigint),
    ('DJU', 22000000::bigint),
    ('KRI', 22000000::bigint),
    ('GOT', 20000000::bigint),
    ('PIT', 19000000::bigint),
    ('VIT', 18000000::bigint),
    ('BRO', 17000000::bigint),
    ('BRS', 15000000::bigint),
    ('ESK', 14000000::bigint),
    ('NOR', 13000000::bigint)
)
update public.clubs c
set valuation_usd = v.valuation_usd,
    valuation_source = 'Futfex valuation',
    initial_price = round(v.valuation_usd::numeric / 10000000, 6),
    anchor_price = round(
      (v.valuation_usd::numeric / 10000000) * (1 + c.position_adj),
      6
    ),
    data = (c.data - 'usdPerGbp' - 'valuationUsdPerSek') || jsonb_build_object(
      'valuationMethod', 'Owner-supplied valuation (USD)'
    )
from owner_valuations v
where c.id = v.id;

insert into public.price_ticks (club_id, price, source)
select c.id, c.anchor_price, 'seed'
from public.clubs c
where c.id in (
  'FUL', 'HOL', 'BRD', 'LEI', 'LEY', 'SHL', 'AST', 'WAL', 'DAG', 'CRW',
  'BOR', 'SUT', 'BRM', 'CHA',
  'HIS', 'HAM', 'MAL', 'ROS', 'SOL', 'DJU', 'KRI', 'GOT', 'PIT', 'VIT',
  'BRO', 'BRS', 'ESK', 'NOR'
);

select public.recompute_anchors();
