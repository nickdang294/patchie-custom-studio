import { loadGdaStock, filterVerifiedGda } from '@/lib/gda-stock.mjs';
import { serviceDb } from '@/lib/supabase';
import { selectProductDesignRecommendations } from '@/lib/product-design-recommendations';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
const headers={'Cache-Control':'no-store, max-age=0'};
const productFields='id,base_key,product_type,image_url,view_images,reference_width_cm,reference_height_cm,image_fit_percent,image_fit_height_percent,min_patch_width_cm,max_patch_width_cm,min_patch_height_cm,max_patch_height_cm';
const designFields='id,name,shopee_url,product_id,thumbnail_url,placements,priority,active';
const patchFields='id,active,stock_quantity,release_status,width_cm,height_cm,image_url';
const PAGE=250;
async function fetchDesigns(db,ids){
  const rows=[];
  for(let start=0;;start+=PAGE){
    const {data,error}=await db.from('product_designs').select(designFields).in('product_id',ids).eq('active',true).order('id').range(start,start+PAGE-1);
    if(error)throw error;
    rows.push(...(data||[]));
    if(!data||data.length<PAGE)return rows;
  }
}
async function fetchPatches(db,ids){
  const rows=[];
  for(let i=0;i<ids.length;i+=60){
    const {data,error}=await db.from('patches').select(patchFields).in('id',ids.slice(i,i+60));
    if(error)throw error;
    rows.push(...(data||[]));
  }
  return rows;
}
export async function GET(request) {
  const url=new URL(request.url);
  const productId=url.searchParams.get('productId')||'';
  const selected=[...new Set((url.searchParams.get('patchIds')||'').split(',').filter(Boolean))].slice(0,12);
  const anchorPatchId=url.searchParams.get('anchorPatchId')||'';
  if(!productId||!selected.length||(anchorPatchId&&!selected.includes(anchorPatchId)))return Response.json({items:[]},{headers});
  try{
    const db=serviceDb();
    const {data:target,error:productError}=await db.from('products').select(productFields).eq('id',productId).eq('active',true).maybeSingle();
    if(productError)throw productError;
    if(!target)return Response.json({items:[]},{headers});
    let products=[target];
    if(target.base_key){
      const {data,error}=await db.from('products').select(productFields).eq('base_key',target.base_key).eq('product_type',target.product_type).eq('active',true);
      if(error)throw error;
      products=[target,...(data||[]).filter(p=>p.id!==target.id)];
    }
    const allDesigns=await fetchDesigns(db,products.map(p=>p.id));
    const stock=await loadGdaStock(db,allDesigns,productId);
    const designs=filterVerifiedGda(allDesigns,stock,productId);
    const ids=[...new Set(designs.flatMap(d=>(Array.isArray(d.placements)?d.placements:[]).map(p=>String(p.patch_id))))];
    const patches=await fetchPatches(db,ids);
    const items=selectProductDesignRecommendations(designs,patches,selected,productId,products,anchorPatchId);
    return Response.json({items},{headers});
  }catch{return Response.json({error:'Không tải được mẫu phối. Vui lòng thử lại.'},{status:503,headers});}
}
