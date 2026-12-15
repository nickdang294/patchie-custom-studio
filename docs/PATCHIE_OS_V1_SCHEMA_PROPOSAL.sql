-- REVIEW ONLY: DO NOT RUN AGAINST PRODUCTION.
-- Proposed staging schema; deliberately no GRANT to anon/authenticated.
-- Existing inventory items and movements remain authoritative.
-- Require server-side admin checks before exposing operations.
create table if not exists public.patchie_os_orders (
 id uuid primary key default gen_random_uuid(),
 channel text not null check(channel in ('shopee','facebook','instagram','tiktok','website','other')),
 external_order_id text not null,
 status text not null default 'draft' check(status in ('draft','confirmed','shipped','cancelled','returned')),
 customer_reference text,
 note text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(channel,external_order_id)
);
create table if not exists public.patchie_os_order_components (
 order_id uuid not null references public.patchie_os_orders(id) on delete restrict,
 sku text not null references public.patchie_inventory_items(sku),
 quantity integer not null check(quantity>0),
 primary key(order_id,sku)
);
create table if not exists public.patchie_os_order_events (
 id bigint generated always as identity primary key,
 order_id uuid not null references public.patchie_os_orders(id),
 previous_status text,
 new_status text not null,
 actor_id uuid,
 created_at timestamptz not null default now(),
 note text
);
create table if not exists public.patchie_os_asset_jobs (
 id uuid primary key default gen_random_uuid(),
 job_type text not null check(job_type in ('patch','base','shopee','social')),
 input_reference text not null,
 template_reference text,
 output_reference text,
 input_hash text,
 status text not null default 'queued' check(status in ('queued','processing','review','approved','rejected','exported')),
 qa_result jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.patchie_os_orders enable row level security;
alter table public.patchie_os_order_components enable row level security;
alter table public.patchie_os_order_events enable row level security;
alter table public.patchie_os_asset_jobs enable row level security;
revoke all on public.patchie_os_orders,public.patchie_os_order_components,public.patchie_os_order_events,public.patchie_os_asset_jobs from anon,authenticated;
-- No public RLS policies. Server-only writes after verifying allowed admin.
-- Before activating stock transitions: implement atomic transaction/locking on inventory
-- and unique transaction keys for movement ledger; test concurrent confirmation.
