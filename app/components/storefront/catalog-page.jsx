import {serviceDb} from '@/lib/supabase';
import {listStorefront} from '@/lib/storefront-server';
import Catalog from './catalog';
import {discoveryData} from '@/lib/discovery-server';
import {lookbookLanding,lookbookPage,parseLookParams} from '@/lib/lookbook-server';
import LookbookV3 from './lookbook-v3';
import {lookSlug} from '@/lib/lookbook.mjs';
export default async function CatalogPage({kind,searchParams,category=''}){
 const params=(await searchParams)||{};
 if(kind==='look'){
  category=category||lookSlug(params.base);
  const landing=!category&&!params.view&&!params.bst&&!params.design&&!params.group&&!params.base;
  let initial=null,brand={},initialError='';
  const filters=parseLookParams({...params,offset:'0'});
  const [catalog,settings]=await Promise.allSettled([landing?lookbookLanding():lookbookPage(category,{...params,offset:'0'}),serviceDb().from('settings').select('value').eq('key','brand').maybeSingle()]);
  if(catalog.status==='fulfilled')initial=catalog.value;else initialError='Chưa tải được mẫu phối. Thử lại nhé.';
  if(settings.status==='fulfilled')brand=settings.value.data?.value||{};
  return <LookbookV3 key={[category,landing,params.bst,params.design].join('|')} brand={brand} category={category} landing={landing} initial={initial} initialFilters={filters} initialError={initialError} initialDesign={typeof params.design==='string'?params.design:''}/>;
 }
 const group=typeof params?.group==='string'?params.group:'';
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


