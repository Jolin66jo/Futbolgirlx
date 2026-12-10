-- FutbolX schema. Virtual currency (FXD) only. There are NO cash-out fields anywhere.
-- Pricing rule: valuation sets the starting price; final regular-season league position sets the
-- long-run anchor. Playoff results do NOT affect price.

create table public.market_config (
  key text primary key, value numeric not null, note text
);
insert into public.market_config (key, value, note) values
  ('starting_cash', 10000, 'FXD granted at signup'),
  ('spread', 0.002, 'total bid/ask spread (half each side)'),
  ('impact_depth', 150000, 'shares that would move the price 100% (before cap)'),
  ('impact_cap', 0.05, 'max price impact of one trade'),
  ('anchor_impact_share', 0.5, 'share of a trade''s impact that also moves the anchor'),
  ('tick_noise', 0.008, 'random noise range per tick'),
  ('tick_pull', 0.01, 'pull toward the anchor per tick'),
  ('price_floor_mult', 0.5, 'price and anchor never fall below initial_price x this'),
  ('price_cap_mult', 2, 'price and anchor never rise above initial_price x this'),
  ('max_order_qty', 100000, 'max shares per order');

create function public.cfg(k text) returns numeric
language sql stable set search_path = '' as $$
  select value from public.market_config where key = k
$$;

create table public.leagues (
  id text primary key,                         -- e.g. 'NWSL', 'WSL'
  name text not null,
  country text,
  season_label text not null,                  -- e.g. '2026' or '2026-27' (some leagues span two calendar years)
  club_count int not null check (club_count > 1)
);

-- The club id is its TICKER, like a stock symbol. It is unique across ALL leagues, never changes,
-- and is what the UI shows first. The city or club name is only a label.
create table public.clubs (
  id text primary key check (id ~ '^[A-Z0-9]{2,5}$'),
  league_id text not null references public.leagues(id),
  name text not null,                          -- official name: kept as data, never shown in the UI
  display_name text not null,                  -- city label shown beside the ticker
  city text,
  stadium text,
  capacity int,
  founded int,
  first_season int,
  valuation_usd bigint not null,
  valuation_source text not null,
  valuation_confidence text not null check (valuation_confidence in ('High','Low')),
  float_shares bigint not null default 1000000,
  initial_price numeric(18,6) not null check (initial_price > 0),
  anchor_price numeric(18,6) not null check (anchor_price > 0),
  final_rank int,                              -- final regular-season rank in season_label
  season_label text,
  position_adj numeric(8,5) not null default 0,
  data jsonb not null default '{}'::jsonb   -- display data: seasons, attendance, players, form, etc.
);

create table public.price_ticks (
  id bigint generated always as identity primary key,
  club_id text not null references public.clubs(id),
  price numeric(18,6) not null check (price > 0),
  source text not null default 'tick' check (source in ('seed','tick','trade')),
  created_at timestamptz not null default now()
);
create index price_ticks_club_time on public.price_ticks (club_id, created_at desc, id desc);

create view public.latest_prices with (security_invoker = on) as
  select distinct on (club_id) club_id, price, created_at
  from public.price_ticks order by club_id, created_at desc, id desc;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'trader',
  created_at timestamptz not null default now()
);

create table public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cash numeric(18,4) not null check (cash >= 0),
  updated_at timestamptz not null default now()
);

create table public.holdings (
  user_id uuid not null references auth.users(id) on delete cascade,
  club_id text not null references public.clubs(id),
  qty bigint not null check (qty > 0),
  avg_cost numeric(18,6) not null check (avg_cost > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

create table public.trades (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  club_id text not null references public.clubs(id),
  side text not null check (side in ('buy','sell')),
  qty bigint not null check (qty > 0),
  price numeric(18,6) not null,
  total numeric(18,4) not null,
  created_at timestamptz not null default now()
);
create index trades_user_time on public.trades (user_id, created_at desc);

-- Append-only ledger: every cash movement. wallets.cash must equal the sum of a user's ledger.
create table public.ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('grant','buy','sell')),
  amount numeric(18,4) not null,           -- signed change in cash
  balance_after numeric(18,4) not null,
  trade_id bigint references public.trades(id),
  created_at timestamptz not null default now()
);
create index ledger_user_time on public.ledger (user_id, created_at desc);

create table public.watchlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  club_id text not null references public.clubs(id),
  created_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

create function public.block_changes() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception '% is append-only', tg_table_name; end $$;
create trigger trades_append_only before update or delete on public.trades
  for each row execute function public.block_changes();
create trigger ledger_append_only before update or delete on public.ledger
  for each row execute function public.block_changes();

create view public.wallet_reconciliation with (security_invoker = on) as
  select w.user_id, w.cash, coalesce(sum(l.amount), 0) as ledger_sum,
         w.cash - coalesce(sum(l.amount), 0) as difference
  from public.wallets w left join public.ledger l on l.user_id = w.user_id
  group by w.user_id, w.cash;

-- New users get a profile, a wallet and a ledger grant.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_cash numeric := public.cfg('starting_cash');
begin
  insert into public.profiles (id, display_name)
    values (new.id, coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'trader'));
  insert into public.wallets (user_id, cash) values (new.id, v_cash);
  insert into public.ledger (user_id, kind, amount, balance_after) values (new.id, 'grant', v_cash, v_cash);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row-level security: users read only their own data; all writes go through functions.
alter table public.market_config enable row level security;
alter table public.leagues enable row level security;
alter table public.clubs enable row level security;
alter table public.price_ticks enable row level security;
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.holdings enable row level security;
alter table public.trades enable row level security;
alter table public.ledger enable row level security;
alter table public.watchlists enable row level security;

create policy "public read config" on public.market_config for select to anon, authenticated using (true);
create policy "public read leagues" on public.leagues for select to anon, authenticated using (true);
create policy "public read clubs" on public.clubs for select to anon, authenticated using (true);
create policy "public read prices" on public.price_ticks for select to anon, authenticated using (true);
create policy "own profile read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own wallet read" on public.wallets for select to authenticated using (user_id = (select auth.uid()));
create policy "own holdings read" on public.holdings for select to authenticated using (user_id = (select auth.uid()));
create policy "own trades read" on public.trades for select to authenticated using (user_id = (select auth.uid()));
create policy "own ledger read" on public.ledger for select to authenticated using (user_id = (select auth.uid()));
create policy "own watchlist read" on public.watchlists for select to authenticated using (user_id = (select auth.uid()));
create policy "own watchlist add" on public.watchlists for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own watchlist remove" on public.watchlists for delete to authenticated using (user_id = (select auth.uid()));

revoke all on all tables in schema public from anon, authenticated;
grant select on public.market_config, public.leagues, public.clubs, public.price_ticks, public.latest_prices to anon, authenticated;
grant select on public.profiles, public.wallets, public.holdings, public.trades, public.ledger,
                public.wallet_reconciliation to authenticated;
grant select, insert, delete on public.watchlists to authenticated;
grant update (display_name) on public.profiles to authenticated;