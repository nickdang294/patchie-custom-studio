create table public.patchie_asset_registry (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('base','patch','shopee','marketing','other')),
 catalog_id text not null check (length(catalog_id) between 1 and 300),
 sku text not null, item_name text not null,
 asset_role text not null check (length(asset_role) between 1 and 100),
 version integer not null check(version>0),
 catalog_url text,
 storage_bucket text, storage_path text,
 file_bytes bigint, mime_type text, width_px integer check(width_px>0), height_px integer check(height_px>0),
 drive_url text check(drive_url is null or drive_url ~ '^https://drive\.google\.com/file/d/[A-Za-z0-9_-]+(/view)?([?].*)?$'),
 drive_verified_at timestamptz,
 review_state text not null check(review_state in ('pending_review','approved','published','catalogued','archived')),
 notes text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(kind,catalog_id,asset_role,version),
 unique(kind,catalog_id,asset_role,catalog_url),
 unique(storage_bucket,storage_path,kind,catalog_id,asset_role)
);
alter table public.patchie_asset_registry enable row level security;
revoke all on public.patchie_asset_registry from public, anon, authenticated;
grant select on public.patchie_asset_registry to authenticated;
grant all on public.patchie_asset_registry to service_role;
create policy asset_registry_admin_read on public.patchie_asset_registry for select to authenticated using (public.is_patchie_admin());
create view public.patchie_catalog_asset_refs with (security_invoker=true) as
select 'base'::text kind,p.id catalog_id,coalesce(p.sku,p.id) sku,p.name||coalesce(' · '||p.color,'') item_name,p.active is_live,v.asset_role,v.url catalog_url
from public.products p cross join lateral (values ('front',coalesce(nullif(p.view_images->>'front',''),p.image_url)),('back',p.view_images->>'back'),('thumbnail',p.thumbnail_url)) v(asset_role,url) where nullif(v.url,'') is not null
union all
select 'patch',p.id,p.id,p.name,p.active and p.release_status='released',v.asset_role,v.url
from public.patches p cross join lateral (values ('image',p.image_url),('thumbnail',p.thumbnail_url)) v(asset_role,url) where nullif(v.url,'') is not null;
revoke all on public.patchie_catalog_asset_refs from public,anon,authenticated;
grant select on public.patchie_catalog_asset_refs to service_role;

create function public.patchie_asset_sync_internal() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 perform pg_advisory_xact_lock(771291);
 insert into public.patchie_asset_registry(kind,catalog_id,sku,item_name,asset_role,version,catalog_url,storage_bucket,storage_path,file_bytes,mime_type,review_state)
 select r.kind,r.catalog_id,r.sku,r.item_name,r.asset_role,coalesce((select max(a.version) from public.patchie_asset_registry a where a.kind=r.kind and a.catalog_id=r.catalog_id and a.asset_role=r.asset_role),0)+1,
 r.catalog_url,o.bucket_id,o.name,(o.metadata->>'size')::bigint,o.metadata->>'mimetype',case when r.is_live then 'published' else 'catalogued' end
 from public.patchie_catalog_asset_refs r
 left join storage.objects o on o.bucket_id='patch-assets' and r.catalog_url='https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/'||replace(o.name,' ','%20')
 on conflict(kind,catalog_id,asset_role,catalog_url) do update set sku=excluded.sku,item_name=excluded.item_name,storage_bucket=excluded.storage_bucket,storage_path=excluded.storage_path,file_bytes=excluded.file_bytes,mime_type=excluded.mime_type,review_state=excluded.review_state,updated_at=now()
 where (patchie_asset_registry.sku,patchie_asset_registry.item_name,patchie_asset_registry.storage_bucket,patchie_asset_registry.storage_path,patchie_asset_registry.file_bytes,patchie_asset_registry.mime_type,patchie_asset_registry.review_state) is distinct from (excluded.sku,excluded.item_name,excluded.storage_bucket,excluded.storage_path,excluded.file_bytes,excluded.mime_type,excluded.review_state);
 get diagnostics n=row_count;
 update public.patchie_asset_registry a set review_state='archived',updated_at=now() where a.catalog_url is not null and a.review_state<>'archived' and not exists (select 1 from public.patchie_catalog_asset_refs r where (r.kind,r.catalog_id,r.asset_role,r.catalog_url)=(a.kind,a.catalog_id,a.asset_role,a.catalog_url));
 return n;
end $$;
revoke all on function public.patchie_asset_sync_internal() from public,anon,authenticated;
grant execute on function public.patchie_asset_sync_internal() to service_role;

create function public.patchie_asset_sync() returns integer language plpgsql security definer set search_path='' as $$
begin
 if not public.is_patchie_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
 return public.patchie_asset_sync_internal();
end $$;
revoke all on function public.patchie_asset_sync() from public,anon;
grant execute on function public.patchie_asset_sync() to authenticated;

create function public.patchie_asset_list() returns table(asset jsonb,storage_exists boolean) language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_patchie_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
 return query select to_jsonb(a), exists(select 1 from storage.objects o where o.bucket_id=a.storage_bucket and o.name=a.storage_path) from public.patchie_asset_registry a order by a.created_at desc,a.id;
end $$;
revoke all on function public.patchie_asset_list() from public,anon;
grant execute on function public.patchie_asset_list() to authenticated;

create function public.patchie_asset_edit(p_id uuid,p_drive_url text,p_notes text,p_review_state text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_patchie_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_review_state not in ('pending_review','approved','archived','published','catalogued') then raise exception 'Invalid status'; end if;
 update public.patchie_asset_registry set drive_verified_at=case when drive_url is distinct from nullif(trim(p_drive_url),'') then null else drive_verified_at end,drive_url=nullif(trim(p_drive_url),''),notes=left(coalesce(p_notes,''),2000),review_state=case when catalog_url is null and p_review_state in ('pending_review','approved','archived') then p_review_state else review_state end,updated_at=now() where id=p_id;
 if not found then raise exception 'Asset not found'; end if;
end $$;
revoke all on function public.patchie_asset_edit(uuid,text,text,text) from public,anon;
grant execute on function public.patchie_asset_edit(uuid,text,text,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('patchie-asset-review','patchie-asset-review',false,4194304,array['image/webp','image/png','image/jpeg']) on conflict(id) do nothing;
create policy patchie_asset_review_admin_read on storage.objects for select to authenticated using(bucket_id='patchie-asset-review' and public.is_patchie_admin());
create policy patchie_asset_review_admin_insert on storage.objects for insert to authenticated with check(bucket_id='patchie-asset-review' and public.is_patchie_admin());

create function public.patchie_asset_register(p_kind text,p_catalog_id text,p_sku text,p_name text,p_role text,p_path text,p_drive_url text,p_width integer,p_height integer,p_notes text) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; obj storage.objects%rowtype;
begin
 if not public.is_patchie_admin() then raise exception 'Not authorized' using errcode='42501'; end if;
 if length(trim(p_catalog_id))=0 or length(trim(p_name))=0 then raise exception 'Missing asset name or ID'; end if;
 select * into obj from storage.objects where bucket_id='patchie-asset-review' and name=p_path;
 if not found then raise exception 'Storage object not found'; end if;
 perform pg_advisory_xact_lock(771291);
 insert into public.patchie_asset_registry(kind,catalog_id,sku,item_name,asset_role,version,storage_bucket,storage_path,file_bytes,mime_type,width_px,height_px,drive_url,review_state,notes)
 values (p_kind,trim(p_catalog_id),trim(p_sku),trim(p_name),trim(p_role),coalesce((select max(version) from public.patchie_asset_registry where kind=p_kind and catalog_id=trim(p_catalog_id) and asset_role=trim(p_role)),0)+1,obj.bucket_id,obj.name,(obj.metadata->>'size')::bigint,obj.metadata->>'mimetype',p_width,p_height,nullif(trim(p_drive_url),''),'pending_review',left(coalesce(p_notes,''),2000)) returning id into result;
 return result;
end $$;
revoke all on function public.patchie_asset_register(text,text,text,text,text,text,text,integer,integer,text) from public,anon;
grant execute on function public.patchie_asset_register(text,text,text,text,text,text,text,integer,integer,text) to authenticated;
select public.patchie_asset_sync_internal();