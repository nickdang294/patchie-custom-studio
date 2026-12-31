import {serviceDb} from '@/lib/supabase';
import {listStorefront} from '@/lib/storefront-server';
import Catalog from './catalog';
import {discoveryData} from '@/lib/discovery-server';
export default async function CatalogPage({kind,searchParams}){
 const params=await searchParams;const group=typeof params?.group==='string'?params.group:'';
 let initial={items:[],groups:[],hasMore:false},brand={},error='',discovery=null,discoveryError='';
 const discoveryTask=discoveryData().then(v=>{discovery=v;}).catch(()=>{discoveryError='Chưa tải được bộ sưu tập.';});
 try{const [list,settings]=await Promise.all([listStorefront({kind,group}),serviceDb().from('settings').select('value').eq('key','brand').maybeSingle()]);initial=list;brand=settings.data?.value||{};}catch{error='Chưa tải được nội dung. Bạn thử lại nhé.';}
 await discoveryTask;
 return <Catalog discovery={discovery} discoveryError={discoveryError} kind={kind} initial={initial} initialGroup={group} brand={brand} initialError={error}/>;
}

