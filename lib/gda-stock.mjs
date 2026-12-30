const isGda = d => typeof d?.id === 'string' && d.id.startsWith('GDA27-V8-');
function required(d, baseId=d.product_id) {
  const counts=new Map([[String(baseId),1]]);
  for (const p of d.placements||[]) counts.set(String(p.patch_id),(counts.get(String(p.patch_id))||0)+1);
  return counts;
}
export function filterVerifiedGda(designs,stock,targetProductId=null){
  return designs.filter(d=>!isGda(d) || [...required(d,targetProductId||d.product_id)].every(([id,qty])=>{
    const item=stock.get(id);
    return item?.counted===true && Number.isFinite(item.available) && item.available>=qty;
  }));
}
const batches=(a,n=60)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
export async function loadGdaStock(db,designs,targetProductId=null){
  const stock=new Map();
  const ids=[...new Set(designs.filter(isGda).flatMap(d=>[...required(d,targetProductId||d.product_id).keys()]))];
  if(!ids.length) return stock;
  try{
    const items=[];
    for(const group of batches(ids)){
      const {data,error}=await db.from('patchie_inventory_items').select('sku,source_product_id,opening_stock,safety_buffer,stock_counted_at').in('source_product_id',group);
      if(error)throw error;
      items.push(...(data||[]));
    }
    const deltas=new Map();
    for(const group of batches(items.map(i=>i.sku))){
      for(let start=0;;start+=500){
        const {data,error}=await db.from('patchie_inventory_movements').select('id,sku,on_hand_delta,reserved_delta').in('sku',group).order('id').range(start,start+499);
        if(error)throw error;
        for(const m of data||[])deltas.set(m.sku,(deltas.get(m.sku)||0)+Number(m.on_hand_delta)-Number(m.reserved_delta));
        if(!data||data.length<500)break;
      }
    }
    for(const i of items){
      stock.set(String(i.source_product_id),{counted:!!i.stock_counted_at&&i.opening_stock!=null,available:Math.max(0,Number(i.opening_stock)+(deltas.get(i.sku)||0)-Number(i.safety_buffer||0))});
    }
    return stock;
  }catch(err){
    // No unconfirmed GDA inventory is advertised if inventory cannot be read.
    console.error('GDA stock verification unavailable',String(err?.message||err));
    return new Map();
  }
}
