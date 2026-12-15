create or replace function public.patchie_os_inventory() returns table(sku text,item_name text,item_category text,opening_stock integer,safety_buffer integer,on_hand bigint,reserved bigint,available bigint,image_url text,stock_counted_at timestamptz)
language sql stable security definer set search_path='' as $$
select v.sku,v.item_name,v.item_category,v.opening_stock,v.safety_buffer,v.on_hand,v.reserved,v.available,
case when lower(i.item_category)='patch' then coalesce(nullif(p.thumbnail_url,''),nullif(p.image_url,'')) else coalesce(nullif(b.thumbnail_url,''),nullif(b.image_url,'')) end,
i.stock_counted_at
from public.patchie_os_balances() v join public.patchie_inventory_items i on i.sku=v.sku
left join public.patches p on p.id=i.source_product_id and lower(i.item_category)='patch'
left join public.products b on b.id=i.source_product_id and lower(i.item_category)<>'patch'
where public.is_patchie_admin() order by v.sku
$$;
create or replace function public.patchie_os_count_stock(p_sku text,p_expected bigint,p_actual integer,p_key uuid,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_open int; v_delta bigint; v_reserved bigint; v_current bigint; v_change bigint; v_note text; v_key text; 
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 if p_actual is null or p_actual<0 or p_actual>1000000 or p_key is null or length(trim(coalesce(p_reason,''))) not between 1 and 400 then raise exception 'Invalid count or reason'; end if;
 v_key:='count:'||p_key::text;
 v_note:='Kiểm kho: '||coalesce(p_expected::text,'chưa biết')||' → '||p_actual::text||'; '||trim(p_reason);
 select opening_stock into v_open from public.patchie_inventory_items where sku=p_sku for update;
 if not found then raise exception 'Unknown SKU'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_key,0));
 if exists(select 1 from public.patchie_inventory_movements where transaction_key=v_key) then
  if exists(select 1 from public.patchie_inventory_movements where transaction_key=v_key and sku=p_sku and movement_type='ADJUST' and note=v_note) then return jsonb_build_object('status','duplicate'); end if;
  raise exception 'Transaction key conflict';
 end if;
 select coalesce(sum(on_hand_delta),0),coalesce(sum(reserved_delta),0) into v_delta,v_reserved from public.patchie_inventory_movements where sku=p_sku;
 v_current:=v_open+v_delta;
 if v_current is distinct from p_expected then raise exception 'Tồn đã thay đổi. Tải lại và kiểm tra trước khi lưu.'; end if;
 if p_actual<v_reserved then raise exception 'Tồn kiểm đếm thấp hơn số đang giữ (%). Xử lý đơn giữ tồn trước.',v_reserved; end if;
 if v_reserved<0 then raise exception 'Invalid reservation balance'; end if;
 if v_open is null then 
  v_change:=p_actual-v_delta;
  update public.patchie_inventory_items set opening_stock=0 where sku=p_sku;
 else v_change:=p_actual-v_current; end if;
 insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta,reserved_delta,note) values(v_key,p_sku,'ADJUST',v_change::int,0,v_note);
 update public.patchie_inventory_items set stock_counted_at=now(),updated_at=now() where sku=p_sku;
 return jsonb_build_object('status','ok','on_hand',p_actual,'reserved',v_reserved,'delta',v_change);
end $$;
revoke all on function public.patchie_os_inventory() from public,anon;
grant execute on function public.patchie_os_inventory() to authenticated;
revoke all on function public.patchie_os_count_stock(text,bigint,integer,uuid,text) from public,anon;
grant execute on function public.patchie_os_count_stock(text,bigint,integer,uuid,text) to authenticated;