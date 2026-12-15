do $$ declare s text:='__PATCHIE_COUNT_TEST_'||gen_random_uuid()::text; k uuid:=gen_random_uuid(); o uuid; b record; begin
 begin
 perform set_config('request.jwt.claims','{"email":"nick.dang294@gmail.com","role":"authenticated"}',true);
 insert into public.patchie_inventory_items(sku,item_name,item_category,opening_stock,safety_buffer) values(s,'Count test','Patch',10,0);
 perform public.patchie_os_count_stock(s,10,8,k,'kiểm thử');
 perform public.patchie_os_count_stock(s,10,8,k,'kiểm thử');
 select * into b from public.patchie_os_inventory() where sku=s; assert b.on_hand=8 and b.reserved=0 and b.stock_counted_at is not null,'count and retry';
 begin perform public.patchie_os_count_stock(s,10,6,gen_random_uuid(),'stale'); raise exception using errcode='XX001',message='stale accepted'; exception when raise_exception then if sqlerrm not like 'Tồn đã thay đổi%' then raise; end if; end;
 o:=public.patchie_os_create_order('other',s,jsonb_build_array(jsonb_build_object('sku',s,'qty',4)),'test');
 perform public.patchie_os_transition(o,'confirmed');
 begin perform public.patchie_os_count_stock(s,8,3,gen_random_uuid(),'below held'); raise exception using errcode='XX001',message='below held accepted'; exception when raise_exception then if sqlerrm not like 'Tồn kiểm đếm thấp hơn%' then raise; end if; end;
 perform public.patchie_os_count_stock(s,8,5,gen_random_uuid(),'count while held');
 select * into b from public.patchie_os_inventory() where sku=s; assert b.on_hand=5 and b.reserved=4 and b.available=1,'count with hold';
 perform public.patchie_os_transition(o,'shipped');
 select * into b from public.patchie_os_inventory() where sku=s; assert b.on_hand=1 and b.reserved=0,'ship after count';
 perform set_config('request.jwt.claims','{"email":"no@example.com","role":"authenticated"}',true);
 assert not exists(select 1 from public.patchie_os_inventory()),'nonadmin';
 begin perform public.patchie_os_count_stock(s,1,2,gen_random_uuid(),'unauthorized'); raise exception using errcode='XX001',message='guard failed'; exception when raise_exception then if sqlerrm<>'Forbidden' then raise; end if; end;
 raise exception using errcode='P0002',message='intentional rollback';
 exception when sqlstate 'P0002' then if sqlerrm<>'intentional rollback' then raise; end if; end;
end $$; select 'PASS adjustment, retry, stale count, hold protection, ship, admin guard; all test writes rolled back' result;