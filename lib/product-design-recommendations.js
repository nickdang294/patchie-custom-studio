import {colorLayoutFits,makeColorPreview,patchFitsBase} from './product-design-fit.mjs';

const MATCH_TARGET=3;
const MAX_RESULTS=9;
// Identical component combinations across colors must not inflate the number of
// recommendations. Preserve one native-color version when both are available.
const signature=d=>JSON.stringify(d.placements.map(p=>String(p.patch_id)).sort());
function rank(a,b){
  return b.match_count-a.match_count || Number(a.adapted)-Number(b.adapted) || b.priority-a.priority || a.name.localeCompare(b.name,'vi') || a.id.localeCompare(b.id);
}
export function selectProductDesignRecommendations(designs,patches,selectedIds,productId,products=[]){
  const selected=new Set(selectedIds.map(String));
  if(!selected.size || !productId)return [];
  const patchMap=new Map(patches.map(p=>[String(p.id),p]));
  const productMap=new Map(products.map(p=>[String(p.id),p]));
  const target=productMap.get(String(productId));
  const candidates=[];
  for(const d of designs){
    if(!d.active||!Array.isArray(d.placements)||!d.placements.length||d.placements.length>12)continue;
    const adapted=String(d.product_id)!==String(productId);
    const quantities=new Map();
    for(const item of d.placements){
      const id=String(item.patch_id);quantities.set(id,(quantities.get(id)||0)+1);
    }
    const ids=[...quantities.keys()];
    if(!ids.every(id=>{
      const p=patchMap.get(id);
      return p&&p.active&&p.release_status==='released'&&Number(p.stock_quantity)>=quantities.get(id)&&(!target||patchFitsBase(p,target));
    }))continue;
    if(adapted&&!colorLayoutFits(d.placements,patchMap,productMap.get(String(d.product_id)),target))continue;
    const preview=adapted||!d.thumbnail_url?makeColorPreview(d.placements,patchMap,target):null;
    // Never show the source-color thumbnail or link for an adapted design.
    if(adapted&&!preview)continue;
    candidates.push({id:String(d.id),name:d.name||'Mẫu phối',shopee_url:adapted?'':d.shopee_url||'',product_id:productId,
      source_product_id:d.product_id,adapted,thumbnail_url:adapted?null:d.thumbnail_url,preview,placements:d.placements,
      priority:Number(d.priority)||0,match_count:ids.filter(id=>selected.has(id)).length,total_patches:ids.length,available:true});
  }
  const native=candidates.filter(x=>!x.adapted).sort(rank);
  const adapted=candidates.filter(x=>x.adapted).sort(rank);
  const results=[], signatures=new Set();
  const push=item=>{
    const key=signature(item);
    if(signatures.has(key)||results.length>=MAX_RESULTS)return false;
    signatures.add(key);results.push(item);return true;
  };
  // First count real matches, not unrelated filler designs. Adapt only enough
  // other colors to reach three matches, or as many as genuinely exist.
  native.filter(x=>x.match_count>0).forEach(push);
  let matches=results.length;
  if(matches<MATCH_TARGET){
    for(const item of adapted.filter(x=>x.match_count>0)){
      if(matches>=MATCH_TARGET)break;
      if(push(item))matches++;
    }
  }
  // Keep the previous same-color filler behavior, always after real matches.
  native.filter(x=>x.match_count===0).forEach(push);
  // If even the total list is short, show safe alternate-color inspirations
  // without claiming that they match the selected patch.
  if(results.length<MATCH_TARGET){
    for(const item of adapted.filter(x=>x.match_count===0)){
      if(results.length>=MATCH_TARGET)break;
      push(item);
    }
  }
  return results.sort(rank).slice(0,MAX_RESULTS);
}
