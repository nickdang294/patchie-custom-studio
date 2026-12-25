-- PATCHIE OS is the authoritative ledger. The storefront holds only a projection
-- of available patch stock. Do not backfill existing SKU quantities.
create function patchie_internal.sync_patch_available_stock()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $sync$
declare
  v_item record;
  v_available bigint;
begin
  -- The OS RPCs already lock the inventory row before posting movements.
  -- Reuse the same lock; no SKU outside this transaction is modified.
  select i.source_product_id, i.item_category, i.opening_stock, i.safety_buffer
    into v_item
    from public.patchie_inventory_items i
    where i.sku = new.sku
    for no key update;
  if not found or v_item.item_category <> 'patch' or v_item.source_product_id is null then
    return null;
  end if;

  -- Match patchie_os_balances: unknown stock remains unavailable for sale.
  if v_item.opening_stock is null then
    v_available := 0;
  else
    select greatest(0::bigint, v_item.opening_stock::bigint
      + coalesce(sum(m.on_hand_delta), 0)
      - coalesce(sum(m.reserved_delta), 0)
      - v_item.safety_buffer)
      into v_available
      from public.patchie_inventory_movements m
      where m.sku = new.sku;
  end if;

  update public.patches p
     set stock_quantity = least(v_available, 2147483647::bigint)::integer
   where p.id = v_item.source_product_id
     and p.stock_quantity is distinct from least(v_available, 2147483647::bigint)::integer;
  return null;
end;
$sync$;

revoke all on function patchie_internal.sync_patch_available_stock() from public, anon, authenticated;

create trigger patchie_sync_patch_after_movement
after insert on public.patchie_inventory_movements
for each row execute function patchie_internal.sync_patch_available_stock();

create trigger patchie_sync_patch_after_inventory_insert
after insert on public.patchie_inventory_items
for each row execute function patchie_internal.sync_patch_available_stock();

create trigger patchie_sync_patch_after_inventory_balance_change
after update of opening_stock, safety_buffer on public.patchie_inventory_items
for each row
when (old.opening_stock is distinct from new.opening_stock or old.safety_buffer is distinct from new.safety_buffer)
execute function patchie_internal.sync_patch_available_stock();

comment on function patchie_internal.sync_patch_available_stock() is
'One-way per-SKU projection: PATCHIE OS available = on hand - reserved - safety buffer; unknown = zero. Stock movements remain authoritative. No backfill.';

-- Transactional fixture: every fixture write is rolled back, even on success.
-- Any unexpected assertion error aborts the migration.
do $test$
declare
  s text := 'patchie-sync-test-' || replace(gen_random_uuid()::text, '-', '');
  control_id text := s || '-control';
  q integer;
begin
  begin
    insert into public.patches(id,name,image_url,active,stock_quantity)
      values (s,'Stock sync test (rolled back)','/test-only',false,99),
             (control_id,'Untouched control (rolled back)','/test-only',false,13);
    insert into public.patchie_inventory_items(sku,source_product_id,item_name,item_category,opening_stock)
      values(s,s,'Test only','patch',null);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 0 then raise exception 'Sync: unknown stock must be zero'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta)
      values(s||':unknown-receive',s,'RECEIVE',1);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 0 then raise exception 'Sync: uncounted receipt must stay unavailable'; end if;

    update public.patchie_inventory_items set opening_stock=0 where sku=s;
    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta)
      values(s||':count',s,'ADJUST',4);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 5 then raise exception 'Sync: first count must make five available'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta)
      values(s||':receive',s,'RECEIVE',3);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 8 then raise exception 'Sync: receipt must make eight available'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,reserved_delta)
      values(s||':confirm1',s,'RESERVE',2);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 6 then raise exception 'Sync: confirmed must reserve two'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta,reserved_delta)
      values(s||':ship1',s,'SHIP',-2,-2);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 6 then raise exception 'Sync: shipping must not deduct available twice'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,reserved_delta)
      values(s||':confirm2',s,'RESERVE',6);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 0 then raise exception 'Sync: sold-out stock must reach zero'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,reserved_delta)
      values(s||':cancel2',s,'RELEASE',-6);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 6 then raise exception 'Sync: cancellation must release six'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta)
      values(s||':return',s,'RETURN',1);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 7 then raise exception 'Sync: return must restore one'; end if;

    update public.patchie_inventory_items set safety_buffer=1 where sku=s;
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 6 then raise exception 'Sync: safety buffer must reduce available by one'; end if;

    insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta)
      values(s||':recount',s,'ADJUST',-2);
    select stock_quantity into q from public.patches where id=s;
    if q is distinct from 4 then raise exception 'Sync: recount must reduce available to four'; end if;

    select stock_quantity into q from public.patches where id=control_id;
    if q is distinct from 13 then raise exception 'Sync: unrelated SKU changed'; end if;

    raise exception using errcode='PZ001',message='Rollback successful stock sync fixture';
  exception when sqlstate 'PZ001' then
    null;
  end;
  if exists(select 1 from public.patches where id in (s,control_id))
    or exists(select 1 from public.patchie_inventory_items where sku=s)
    or exists(select 1 from public.patchie_inventory_movements where sku=s)
  then raise exception 'Sync fixture rollback failed'; end if;
end;
$test$;
