create table if not exists public.patchie_finance_entries (
 id uuid primary key default gen_random_uuid(),
 entry_type text not null check (entry_type in ('payout','expense','refund','other_income')),
 channel text not null default 'other' check (channel in ('shopee','website','facebook','instagram','tiktok','other')),
 reference text not null default '',
 description text not null default '',
 amount_vnd bigint not null check (amount_vnd > 0),
 gross_vnd bigint,
 fee_vnd bigint,
 settlement_status text not null default 'received' check (settlement_status in ('pending','received')),
 transaction_date date not null default current_date,
 received_date date,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint patchie_finance_payout_fields check (
  (entry_type='payout' and gross_vnd is not null and gross_vnd>=0 and fee_vnd is not null and fee_vnd>=0 and amount_vnd = greatest(0,gross_vnd-fee_vnd))
  or (entry_type<>'payout' and gross_vnd is null and fee_vnd is null)
 ),
 constraint patchie_finance_received_date check (
  (entry_type='payout' and ((settlement_status='received' and received_date is not null) or (settlement_status='pending' and received_date is null)))
  or entry_type<>'payout'
 )
);
create index if not exists patchie_finance_entries_received_idx on public.patchie_finance_entries(received_date desc) where entry_type='payout' and settlement_status='received';
create index if not exists patchie_finance_entries_created_idx on public.patchie_finance_entries(transaction_date desc);
alter table public.patchie_finance_entries enable row level security;
drop policy if exists patchie_finance_admin_all on public.patchie_finance_entries;
create policy patchie_finance_admin_all on public.patchie_finance_entries for all to authenticated using(public.is_patchie_admin()) with check(public.is_patchie_admin());
grant select,insert,update,delete on public.patchie_finance_entries to authenticated;

create table if not exists public.patchie_finance_component_costs (
 sku text primary key,
 unit_cost_vnd bigint not null check(unit_cost_vnd>=0),
 note text not null default '',
 updated_at timestamptz not null default now()
);
alter table public.patchie_finance_component_costs enable row level security;
drop policy if exists patchie_finance_component_costs_admin_all on public.patchie_finance_component_costs;
create policy patchie_finance_component_costs_admin_all on public.patchie_finance_component_costs for all to authenticated using(public.is_patchie_admin()) with check(public.is_patchie_admin());
grant select,insert,update,delete on public.patchie_finance_component_costs to authenticated;