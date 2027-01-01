import {serviceDb} from '@/lib/supabase';
import {listStorefront} from '@/lib/storefront-server';
import Catalog from './catalog';
import {discoveryData} from '@/lib/discovery-server';
export default async function CatalogPage({kind,searchParams,category=''}){
 const params=await searchParams;const group=typeof params?.group==='string'?params.group:'';
 let initial={items:[],groups:[],hasMore:false},brand={},error='',discovery=null,discoveryError='';
 const discoveryTask=discoveryData().then(v=>{discovery=v;}).catch(()=>{discoveryError='Chưa tải được bộ sưu tập.';});
 try{const [list,settings]=await Promise.all([listStorefront({kind,group}),serviceDb().from('settings').select('value').eq('key','brand').maybeSingle()]);initial=list;brand=settings.data?.value||{};}catch{error='Chưa tải được nội dung. Bạn thử lại nhé.';}
 await discoveryTask;
 const requested=typeof params?.view==='string'?params.view:'';
 const requestedCollection=typeof params?.bst==='string'?params.bst:'';
 const collection=discovery?.collections?.some(c=>c.id===requestedCollection&&(kind==='look'?c.designCount:c.patchCount))?requestedCollection:'';
 const design=kind==='look'&&typeof params?.design==='string'?params.design:'';
 const patch=kind==='collection'&&typeof params?.patch==='string'?params.patch:'';
 const mode=kind==='look'?(category||requested==='all'||requested==='legacy'||collection||design||group||params?.base?'all':'collections'):(requested==='legacy'||(!requested&&group&&!collection&&!design&&!patch)?'legacy':requested==='all'||collection||design||patch?'all':'collections');
 const base=category?'':typeof params?.base==='string'?params.base:'';
 return <Catalog key={[kind,mode,collection,design,patch,base,category].join('|')} mode={mode} category={category} collection={collection} design={design} patch={patch} base={base} discovery={discovery} discoveryError={discoveryError} kind={kind} initial={initial} initialGroup={group} brand={brand} initialError={error}/>;
}

