import {serviceDb} from './supabase';
import {CONFIG_KEY,GDA,patchLabels,colors,designMeta,groupDesigns,listingUrl} from './discovery.mjs';
import {filterVerifiedGda} from './gda-stock.mjs';

async function all(db,table,columns,filter=q=>q,order='id'){
 const rows=[];for(let start=0;;start+=250){const {data,error}=await filter(db.from(table).select(columns)).order(order).range(start,start+249);if(error)throw error;rows.push(...data);if(data.length<250)return rows;}
}
export async function discoveryData(admin=false){
 const db=serviceDb();
 const [products,patches,designs,setting,inventory,movements]=await Promise.all([
 all(db,'products','id,name,color,price,active,thumbnail_url,image_url',q=>q.eq('active',true)),
 all(db,'patches','id,name,price,active,thumbnail_url,image_url,width_cm,height_cm,patch_groups,patch_group,tags,release_status,stock_quantity,created_at,sort_order',q=>q.eq('active',true).eq('release_status','released')),
 all(db,'product_designs','id,name,product_id,placements,thumbnail_url,shopee_url,active,created_at',q=>q.eq('active',true)),
 db.from('settings').select('value,updated_at').eq('key',CONFIG_KEY).maybeSingle(),
 all(db,'patchie_inventory_items','sku,source_product_id,opening_stock,safety_buffer,stock_counted_at',q=>q,'sku'),
 all(db,'patchie_inventory_movements','id,sku,on_hand_delta,reserved_delta')
 ]);
 if(setting.error)throw setting.error;
 const config=setting.data?.value||{collections:[],links:{}};
 const patchMap=new Map(patches.map(p=>[p.id,p])),productMap=new Map(products.map(p=>[p.id,p]));
 const delta=new Map();for(const m of movements)delta.set(m.sku,(delta.get(m.sku)||0)+Number(m.on_hand_delta)-Number(m.reserved_delta));
 const stock=new Map(inventory.map(i=>[String(i.source_product_id),{counted:!!i.stock_counted_at&&i.opening_stock!=null,available:Math.max(0,Number(i.opening_stock)+(delta.get(i.sku)||0)-Number(i.safety_buffer||0))}]));
 const valid=designs.filter(d=>productMap.has(d.product_id)&&d.thumbnail_url&&Array.isArray(d.placements)&&d.placements.length&&d.placements.every(p=>patchMap.has(p.patch_id)));
 const gdaPatches=new Set(valid.filter(d=>d.id.startsWith('GDA27-V8-')).flatMap(d=>d.placements.map(p=>p.patch_id)));
 const verified=new Set(filterVerifiedGda(valid,stock).map(d=>d.id));
 const defaultGroups=[{id:GDA,name:'For my Bias — GDA 2027',sort:-100,patchIds:[...gdaPatches],designIds:valid.filter(d=>d.id.startsWith('GDA27-V8-')).map(d=>d.id)}];
 const categories=[...new Set(patches.flatMap(p=>p.patch_groups?.length?p.patch_groups:[p.patch_group]).filter(Boolean))];
 for(const name of categories)defaultGroups.push({id:'patch:'+name,name:patchLabels[name]||name,sort:10,patchIds:patches.filter(p=>(p.patch_groups?.length?p.patch_groups:[p.patch_group]).includes(name)).map(p=>p.id),designIds:[]});
 const map=new Map(defaultGroups.map(g=>[g.id,{...g,active:true}]));
 for(const c of config.collections||[]){const original=map.get(c.id);map.set(c.id,{...original,...c,patchIds:original?[...new Set([...original.patchIds,...(c.patchIds||[])])]:c.patchIds||[],designIds:original?[...new Set([...original.designIds,...(c.designIds||[])])]:c.designIds||[]});}
 const groups=[...map.values()].sort((a,b)=>a.sort-b.sort||a.name.localeCompare(b.name));
 const visible=groups.filter(c=>c.active!==false);
 const hiddenOnly=(id,k)=>groups.some(c=>c[k].includes(id))&&!visible.some(c=>c[k].includes(id));
 const membership=(id,k)=>visible.filter(c=>c[k].includes(id)).map(c=>c.id);
 const ds=valid.filter(d=>admin||!hiddenOnly(d.id,'designIds')).map(d=>{
  const p=productMap.get(d.product_id),meta=designMeta(d,p),price=Number(p.price)+d.placements.reduce((n,x)=>n+Number(patchMap.get(x.patch_id).price),0);
  const needed=new Map([[p.id,1]]);for(const x of d.placements)needed.set(x.patch_id,(needed.get(x.patch_id)||0)+1);
  const available=verified.has(d.id)&&[...needed].every(([id,n])=>stock.get(id)?.counted&&stock.get(id).available>=n);
  return {id:d.id,name:d.name,...meta,collections:membership(d.id,'designIds'),image:d.thumbnail_url,color:p.color,price,available,created_at:d.created_at,shopee_url:listingUrl(d.shopee_url)||listingUrl(config.links?.[meta.listingKey]),patchIds:[...new Set(d.placements.map(x=>x.patch_id))]};
 });
 const ps=patches.filter(p=>admin||!hiddenOnly(p.id,'patchIds')).map(p=>{
  const tags=p.tags||[],dim=Math.max(Number(p.width_cm),Number(p.height_cm));
  const labels=(p.patch_groups?.length?p.patch_groups:[p.patch_group]).filter(Boolean).map(x=>patchLabels[x]||x);
  return {id:p.id,name:p.name,image:p.thumbnail_url||p.image_url,price:Number(p.price),width:p.width_cm,height:p.height_cm,created_at:p.created_at,sort_order:p.sort_order||0,tags,labels,colors:tags.filter(t=>colors[t]).map(t=>colors[t]),size:dim>0?(dim<=2?'Nhỏ':dim<=3?'Vừa':'Lớn'):'',available:stock.get(p.id)?.counted===true&&stock.get(p.id).available>0,collections:membership(p.id,'patchIds'),shopee_url:listingUrl(config.links?.['patch|'+p.id]),designs:ds.filter(d=>d.patchIds.includes(p.id)).map(d=>({id:d.id,collection:d.collection,band:d.band,member:d.member,base:d.base,image:d.image})).slice(0,8)};
 });
 const cards=groups.filter(c=>admin||c.active!==false).map(c=>{
  const designs=ds.filter(d=>c.designIds.includes(d.id)),patches=ps.filter(p=>c.patchIds.includes(p.id));
  return {id:c.id,name:c.name,sort:c.sort,active:c.active!==false,image:c.image||designs[0]?.image||patches[0]?.image||'',patchCount:patches.length,designCount:designs.length, ...(admin?{patchIds:c.patchIds,designIds:c.designIds}: {})};
 });
 return {collections:cards,designs:ds,patches:ps,...(admin?{config,version:setting.data?.updated_at||null,listingGroups:groupDesigns(ds)}:{})};
}
export async function discoveryDetail(kind,id){
 const data=await discoveryData();
 if(kind==='design'){
  const d=data.designs.find(x=>x.id===id);if(!d||!d.available)return null;
  const {data:design,error}=await serviceDb().from('product_designs').select('id,name,product_id,placements,active').eq('id',id).eq('active',true).maybeSingle();if(error)throw error;if(!design)return null;
  return {item:{id:d.id,kind:'look',name:d.name,thumbnail_url:d.image,patch_items:[]},design};
 }
 if(kind==='patch'){
  const p=data.patches.find(x=>x.id===id);if(!p||!p.available)return null;
  return {item:{id:p.id,kind:'collection',name:p.name,thumbnail_url:p.image,patch_items:[{patch_id:p.id,quantity:1}]}};
 }
 return null;
}
