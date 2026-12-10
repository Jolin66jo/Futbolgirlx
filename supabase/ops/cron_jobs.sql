-- Run manually after enabling pg_cron; the rollup must run before the nightly prune.

select cron.schedule('tick-prices', '* * * * *', $$select public.tick_prices()$$);
select cron.schedule('prune-ticks', '15 3 * * *', $$select public.prune_price_ticks()$$);
select cron.schedule('rollup-candles', '5 * * * *', $$select public.rollup_daily_candles()$$);
select cron.schedule('snapshot-portfolios', '5 * * * *', $$select public.snapshot_portfolios()$$);
select cron.schedule('prune-snapshots', '20 3 * * *', $$select public.prune_snapshots()$$);
