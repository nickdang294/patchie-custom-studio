alter function public.is_patchie_admin() set search_path='';
create index if not exists patchie_movements_sku_idx on public.patchie_inventory_movements(sku);
alter table public.patchie_inventory_bom enable row level security;
create policy patchie_os_bom_admin_read on public.patchie_inventory_bom for select to authenticated using(public.is_patchie_admin());
grant select on public.patchie_inventory_bom to authenticated;
create or replace function public.patchie_os_balances() returns table(sku text,item_name text,item_category text,opening_stock int,safety_buffer int,on_hand bigint,reserved bigint,available bigint) language sql stable security definer set search_path='' as $$
select i.sku,i.item_name,i.item_category,i.opening_stock,i.safety_buffer,i.opening_stock+coalesce(m.h,0),coalesce(m.r,0),case when i.opening_stock is null then null else greatest(0,i.opening_stock+coalesce(m.h,0)-coalesce(m.r,0)-i.safety_buffer) end
from public.patchie_inventory_items i left join (select sku,sum(on_hand_delta) h,sum(reserved_delta) r from public.patchie_inventory_movements group by sku) m on m.sku=i.sku where public.is_patchie_admin() order by i.sku $$;
CREATE OR REPLACE FUNCTION public.patchie_os_stock_in(p_sku text, p_quantity integer, p_key text, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>100000 or length(coalesce(p_key,''))<8 then raise exception 'Invalid input'; end if;
 perform 1 from public.patchie_inventory_items where sku=p_sku for update;
 if not found then raise exception 'Unknown SKU'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_key,0));
 if exists(select 1 from public.patchie_inventory_movements where transaction_key=p_key) then
 if exists(select 1 from public.patchie_inventory_movements where transaction_key=p_key and sku=p_sku and movement_type='RECEIVE' and on_hand_delta=p_quantity and note=left(coalesce(p_note,''),500)) then return jsonb_build_object('status','duplicate'); else raise exception 'Transaction key conflict'; end if; end if;
 insert into public.patchie_inventory_movements(transaction_key,sku,movement_type,on_hand_delta,reserved_delta,note) values(p_key,p_sku,'RECEIVE',p_quantity,0,left(coalesce(p_note,''),500));
 return jsonb_build_object('status','ok');
end $function$
;
CREATE OR REPLACE FUNCTION public.patchie_os_create_order(p_channel text, p_external_id text, p_components jsonb, p_note text DEFAULT ''::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid; v_item record;
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 if p_channel is null or p_channel not in ('shopee','facebook','instagram','tiktok','website','other') or length(trim(coalesce(p_external_id,'')))<1 or length(p_external_id)>120 then raise exception 'Invalid order'; end if;
 if p_components is null or jsonb_typeof(p_components)<>'array' or jsonb_array_length(p_components)=0 or jsonb_array_length(p_components)>200 then raise exception 'Components required'; end if;
 if exists(select 1 from jsonb_to_recordset(p_components) as x(sku text,qty int) where x.sku is null or x.qty is null or x.qty<=0 or x.qty>100000) then raise exception 'Invalid component'; end if;
 insert into public.patchie_os_orders(channel,external_order_id,note) values(p_channel,trim(p_external_id),left(coalesce(p_note,''),500)) returning id into v_id;
 for v_item in select x.sku,sum(x.qty)::int as qty from jsonb_to_recordset(p_components) as x(sku text,qty int) group by x.sku order by x.sku loop
  if v_item.sku is null or v_item.qty is null or v_item.qty<=0 then raise exception 'Invalid component'; end if;
  insert into public.patchie_os_order_components(order_id,sku,quantity) values(v_id,v_item.sku,v_item.qty);
 end loop;
 return v_id;
end $function$
;
CREATE OR REPLACE FUNCTION public.patchie_os_transition(p_order uuid, p_next text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_old text; v_item record; v_onhand bigint;v_reserved bigint;v_delta int;v_resdelta int;v_type text;v_count int:=0;
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 select status into v_old from public.patchie_os_orders where id=p_order for update;
 if not found then raise exception 'Order missing'; end if;
 if v_old=p_next then return jsonb_build_object('status','duplicate'); end if;
 if p_next is null or not ((v_old='draft' and p_next in ('confirmed','cancelled')) or (v_old='confirmed' and p_next in ('shipped','cancelled'))) then raise exception 'Invalid transition'; end if;
 for v_item in select c.sku,c.quantity,i.opening_stock,i.safety_buffer from public.patchie_os_order_components c join public.patchie_inventory_items i on i.sku=c.sku where c.order_id=p_order order by c.sku for update of i loop
  v_count:=v_count+1;
  select coalesce(sum(on_hand_delta),0),coalesce(sum(reserved_delta),0) into v_onhand,v_reserved from public.patchie_inventory_movements where sku=v_item.sku;
  v_onhand:=v_item.opening_stock+v_onhand;
  if v_old='draft' and p_next='confirmed' then
   if v_onhand is null or v_onhand-v_reserved-v_item.safety_buffer<v_item.quantity then raise exception 'Insufficient stock for %',v_item.sku; end if;
   v_delta:=0;v_resdelta:=v_item.quantity;v_type:='RESERVE';
  elsif v_old='confirmed' and p_next='shipped' then
   if v_onhand is null or v_onhand<v_item.quantity or v_reserved<v_item.quantity then raise exception 'Invalid stock balance'; end if;
   v_delta:=-v_item.quantity;v_resdelta:=-v_item.quantity;v_type:='SHIP';
  elsif v_old='confirmed' and p_next='cancelled' then
   if v_reserved<v_item.quantity then raise exception 'Invalid reservation'; end if;
   v_delta:=0;v_resdelta:=-v_item.quantity;v_type:='RELEASE';
  else v_delta:=0;v_resdelta:=0;
  end if;
  if v_delta<>0 or v_resdelta<>0 then
   insert into public.patchie_inventory_movements(transaction_key,sku,order_reference,movement_type,on_hand_delta,reserved_delta,note)
   values('os:'||p_order::text||':'||p_next||':'||v_item.sku,v_item.sku,p_order::text,v_type,v_delta,v_resdelta,'PATCHIE OS order transition');
  end if;
 end loop;
 if v_count=0 then raise exception 'Order has no components'; end if;
 update public.patchie_os_orders set status=p_next where id=p_order;
 return jsonb_build_object('status','ok','order_status',p_next);
end $function$
;
create or replace function public.patchie_os_save_bom(p_design text,p_components jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 if length(trim(coalesce(p_design,''))) not between 1 and 120 or p_components is null or jsonb_typeof(p_components)<>'array' or jsonb_array_length(p_components) not between 1 and 200 then raise exception 'Invalid BOM'; end if;
 if exists(select 1 from jsonb_to_recordset(p_components) as x(sku text,qty int) where x.sku is null or x.qty is null or x.qty<=0 or x.qty>100000) then raise exception 'Invalid component'; end if;
 perform pg_advisory_xact_lock(hashtextextended('bom:'||trim(p_design),0));
 delete from public.patchie_inventory_bom where design_sku=trim(p_design);
 insert into public.patchie_inventory_bom(design_sku,component_sku,quantity) select trim(p_design),sku,sum(qty)::int from jsonb_to_recordset(p_components) as x(sku text,qty int) group by sku;
end $$;
create or replace function public.patchie_os_return(p_order uuid,p_sku text,p_quantity int,p_key text,p_note text) returns void language plpgsql security definer set search_path='' as $$
declare v_limit int; v_returned bigint;
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 if p_quantity is null or p_quantity<=0 or length(coalesce(p_key,''))<8 or length(trim(coalesce(p_note,'')))=0 then raise exception 'Invalid return'; end if;
 perform 1 from public.patchie_os_orders where id=p_order and status='shipped' for update;
 if not found then raise exception 'Order not shipped'; end if;
 select quantity into v_limit from public.patchie_os_order_components where order_id=p_order and sku=p_sku;
 if not found then raise exception 'Component missing'; end if;
 perform 1 from public.patchie_inventory_items where sku=p_sku for update;
 perform pg_advisory_xact_lock(hashtextextended(p_key,0));
 if exists(select 1 from public.patchie_inventory_movements where transaction_key=p_key) then
 if exists(select 1 from public.patchie_inventory_movements where transaction_key=p_key and order_reference=p_order::text and sku=p_sku and movement_type='RETURN' and on_hand_delta=p_quantity and note=left(p_note,500)) then return; else raise exception 'Transaction key conflict'; end if; end if;
 select coalesce(sum(on_hand_delta),0) into v_returned from public.patchie_inventory_movements where order_reference=p_order::text and sku=p_sku and movement_type='RETURN';
 if v_returned+p_quantity>v_limit then raise exception 'Return exceeds shipped quantity'; end if;
 insert into public.patchie_inventory_movements(transaction_key,sku,order_reference,movement_type,on_hand_delta,reserved_delta,note) values(p_key,p_sku,p_order::text,'RETURN',p_quantity,0,left(p_note,500));
end $$;
create table public.patchie_os_templates(id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 1 and 150), kind text not null check(kind in ('patch','base','shopee','marketing','website')), reference_url text not null check(reference_url like 'https://%'), instructions text not null default '', created_at timestamptz not null default now());
create table public.patchie_os_jobs(id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('patch','base','shopee','marketing','website')), input_url text not null check(input_url like 'https://%'), template_id uuid references public.patchie_os_templates(id), prompt text not null check(length(prompt)>0), status text not null default 'queued' check(status in ('queued','running','review','approved','done','cancelled')), output_url text check(output_url like 'https://%'), qa_note text, created_at timestamptz not null default now());
alter table public.patchie_os_templates enable row level security;
alter table public.patchie_os_jobs enable row level security;
create policy patchie_template_admin on public.patchie_os_templates for all to authenticated using(public.is_patchie_admin()) with check(public.is_patchie_admin());
create policy patchie_job_read on public.patchie_os_jobs for select to authenticated using(public.is_patchie_admin());
create policy patchie_job_insert on public.patchie_os_jobs for insert to authenticated with check(public.is_patchie_admin() and status='queued' and output_url is null and qa_note is null);
create or replace function public.patchie_os_job_transition(p_id uuid,p_next text,p_output text default null,p_qa text default null) returns void language plpgsql security definer set search_path='' as $$
declare v public.patchie_os_jobs%rowtype;
begin
 if not public.is_patchie_admin() then raise exception 'Forbidden'; end if;
 select * into v from public.patchie_os_jobs where id=p_id for update;
 if not found then raise exception 'Job missing'; end if;
 if p_next is null or not ((v.status='queued' and p_next in ('running','cancelled')) or (v.status='running' and p_next in ('review','cancelled')) or (v.status='review' and p_next in ('approved','running','cancelled')) or (v.status='approved' and p_next='done')) then raise exception 'Invalid job transition'; end if;
 if p_next='review' and (coalesce(p_output,'') not like 'https://%' or length(trim(coalesce(p_qa,'')))=0) then raise exception 'Output and QA required'; end if;
 update public.patchie_os_jobs set status=p_next,output_url=case when p_next='review' then p_output when p_next='running' then null else output_url end,qa_note=case when p_next='review' then p_qa when p_next='running' then null else qa_note end where id=p_id;
end $$;
grant select,insert on public.patchie_os_templates,public.patchie_os_jobs to authenticated;
revoke insert,update,delete,truncate on public.patchie_inventory_items,public.patchie_inventory_movements,public.patchie_inventory_bom,public.patchie_os_orders,public.patchie_os_order_components from anon,authenticated;
revoke update,delete,truncate on public.patchie_os_jobs from anon,authenticated;
revoke update,delete,truncate on public.patchie_os_templates from anon,authenticated;
revoke all on function public.patchie_os_balances() from public,anon; grant execute on function public.patchie_os_balances() to authenticated;
revoke all on function public.patchie_os_save_bom(text,jsonb) from public,anon; grant execute on function public.patchie_os_save_bom(text,jsonb) to authenticated;
revoke all on function public.patchie_os_return(uuid,text,int,text,text) from public,anon; grant execute on function public.patchie_os_return(uuid,text,int,text,text) to authenticated;
revoke all on function public.patchie_os_job_transition(uuid,text,text,text) from public,anon; grant execute on function public.patchie_os_job_transition(uuid,text,text,text) to authenticated;
revoke all on function public.patchie_os_stock_in(text,int,text,text) from public,anon; grant execute on function public.patchie_os_stock_in(text,int,text,text) to authenticated;
revoke all on function public.patchie_os_create_order(text,text,jsonb,text) from public,anon; grant execute on function public.patchie_os_create_order(text,text,jsonb,text) to authenticated;
revoke all on function public.patchie_os_transition(uuid,text) from public,anon; grant execute on function public.patchie_os_transition(uuid,text) to authenticated;
