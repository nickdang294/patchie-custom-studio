import {serviceDb} from './supabase';
import {CONFIG_KEY,GDA,designMeta,filterDesigns,listingUrl} from './discovery.mjs';
import {lookCategories,lookCategory,lookSlug,lookScenes} from './lookbook.mjs';

export const PAGE_SIZE=12;
const aliases={'cosmetic-pouch':['Cosmetic Pouch','Square Pouch'],'passport-holder':['Passport Holder','Rectangle Cover'],'card-holder':['ID Card Holder','Card Holder','Regular ID Card Holder'],'bag-tag':['BAG TAG','Bag Tag']};
const batches=(a,n=70)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
const uniq=a=>[...new Set(a.filter(Boolean))];
async function rows(db,table,columns,filter=q=>q,order='id'){
 const out=[];
 for(let start=0;;start+=250){
  const {data,error}=await filter(db.from(table).select(columns)).order(order).range(start,start+249);
  if(error)throw error;out.push(...(data||[]));if((data||[]).length<250)return out;
 }
}
async function byIds(db,table,cols,key,ids,filter=q=>q,order='id'){
 return (await Promise.all(batches(uniq(ids)).map(b=>rows(db,table,cols,q=>filter(q.in(key,b)),order)))).flat();
}
async function configFor(db){
 const {data,error}=await db.from('settings').select('value').eq('key',CONFIG_KEY).maybeSingle();
 if(error)throw error;return data?.value||{collections:[],links:{}};
}
function membership(config,id){
 const groups=new Map();
 if(id.startsWith('GDA27-V8-'))groups.set(GDA,{id:GDA,name:'For my Bias — GDA 2027',active:true,sort:-100});
 for(const c of config.collections||[]){
  if(groups.has(c.id)||(c.designIds||[]).includes(id))groups.set(c.id,{...groups.get(c.id),...c});
 }
 const all=[...groups.values()];
 return {visible:!all.length||all.some(c=>c.active!==false),groups:all.filter(c=>c.active!==false)};
}
async function inventoryFor(db,ids){
 const items=await byIds(db,'patchie_inventory_items','sku,source_product_id,opening_stock,safety_buffer,stock_counted_at','source_product_id',ids,q=>q,'sku');
 const moves=await byIds(db,'patchie_inventory_movements','id,sku,on_hand_delta,reserved_delta','sku',items.map(x=>x.sku));
 const delta=new Map();for(const m of moves)delta.set(m.sku,(delta.get(m.sku)||0)+Number(m.on_hand_delta)-Number(m.reserved_delta));
 return new Map(items.map(i=>[String(i.source_product_id),{counted:!!i.stock_counted_at&&i.opening_stock!=null,available:Math.max(0,Number(i.opening_stock)+(delta.get(i.sku)||0)-Number(i.safety_buffer||0))}]));
}
async function scope(db,config,{category='',ids=null,needStock=true}={}){
 // Scope catalogue and inventory read to the selected base group, or exact scene/detail IDs.
 const productCols='id,name,color,price';
 const designCols='id,name,product_id,placements,created_at';
 const validDesign=q=>q.eq('active',true).not('thumbnail_url','is',null).neq('thumbnail_url','');
 let products,designs;
 if(ids){
  designs=await byIds(db,'product_designs',designCols,'id',ids,validDesign);
  products=await byIds(db,'products',productCols,'id',designs.map(d=>d.product_id),q=>q.eq('active',true));
 }else{
  products=await rows(db,'products',productCols,q=>category?q.eq('active',true).in('name',aliases[category]||[]):q.eq('active',true));
  designs=await byIds(db,'product_designs',designCols,'product_id',products.map(p=>p.id),validDesign);
 }
 const pm=new Map(products.map(p=>[p.id,p]));
 designs=designs.filter(d=>pm.has(d.product_id)&&Array.isArray(d.placements)&&d.placements.length&&membership(config,d.id).visible);
 const patchIds=uniq(designs.flatMap(d=>d.placements.map(p=>p.patch_id)));
 const patches=await byIds(db,'patches','id,price','id',patchIds,q=>q.eq('active',true).eq('release_status','released'));
 const patchMap=new Map(patches.map(p=>[p.id,p]));
 designs=designs.filter(d=>d.placements.every(p=>patchMap.has(p.patch_id)));
 const result=designs.map(d=>{
  const p=pm.get(d.product_id),meta=designMeta(d,p),needed=new Map([[p.id,1]]);
  for(const x of d.placements)needed.set(x.patch_id,(needed.get(x.patch_id)||0)+1);
  const price=Number(p.price)+d.placements.reduce((n,x)=>n+Number(patchMap.get(x.patch_id).price),0);
  return {id:d.id,name:d.name,...meta,collections:membership(config,d.id).groups.map(c=>c.id),color:p.color,price,created_at:d.created_at,available:false,required:[...needed]};
 }).sort((a,b)=>a.id.localeCompare(b.id));
 return needStock?attachAvailability(db,result):result;
}
async function attachAvailability(db,items){
 let stock=new Map();
 try{stock=await inventoryFor(db,uniq(items.flatMap(d=>d.required.map(([id])=>id))));}catch(e){console.error('Lookbook stock unavailable',e?.message);}
 return items.map(d=>({...d,available:d.required.every(([id,n])=>stock.get(id)?.counted&&stock.get(id).available>=n)}));
}
function collectionsFor(config,items){
 const counts=new Map();
 for(const d of items)for(const c of membership(config,d.id).groups){const prev=counts.get(c.id);counts.set(c.id,{id:c.id,name:c.name||c.id,sort:Number(c.sort)||0,designCount:(prev?.designCount||0)+1});}
 return [...counts.values()].sort((a,b)=>a.sort-b.sort||a.name.localeCompare(b.name));
}
async function withImages(db,config,items){
 const imageRows=await byIds(db,'product_designs','id,thumbnail_url,shopee_url','id',items.map(x=>x.id),q=>q.eq('active',true));
 const im=new Map(imageRows.map(x=>[x.id,x]));
 return items.filter(x=>im.has(x.id)).map(({required,...x})=>({...x,image:im.get(x.id).thumbnail_url,shopee_url:listingUrl(im.get(x.id).shopee_url)||listingUrl(config.links?.[x.listingKey])}));
}
export function parseLookParams(q={}){
 const str=k=>typeof q[k]==='string'?q[k].slice(0,160):'';
 const sort=str('sort');
 return {collection:str('bst'),band:str('band'),color:str('color'),price:['under100','100to150','over150'].includes(str('price'))?str('price'):'',sort:['new','price-asc','price-desc'].includes(sort)?sort:'default',inStock:str('inStock')==='1',offset:Math.min(100000,Math.max(0,Math.floor(Number(str('offset'))||0)))};
}
export async function lookbookLanding(db=serviceDb()){
 const config=await configFor(db);
 const items=await scope(db,config,{needStock:false});
 return {counts:Object.fromEntries(lookCategories.map(c=>[c.slug,items.filter(d=>lookSlug(d.base)===c.slug).length])),collections:collectionsFor(config,items)};
}
export async function lookbookPage(category,params,db=serviceDb()){
 const config=await configFor(db),f=parseLookParams(params);
 const raw=await scope(db,config,{category,needStock:f.inStock});
 const collections=collectionsFor(config,raw);
 const scoped=raw.filter(d=>!f.collection||d.collections.includes(f.collection));
 const filtered=filterDesigns(raw,f);
 const count=filtered.length,offset=f.offset;
 let selected=filtered.slice(offset,offset+PAGE_SIZE);
 if(!f.inStock)selected=await attachAvailability(db,selected);
 const page=await withImages(db,config,selected);
 // Scene links: exact approved ids, not extra catalogue thumbnail downloads.
 const sceneList=lookScenes(lookCategory(category));
 let scenes=[];
 if(offset===0&&sceneList.length&&!f.band&&!f.color&&!f.price&&!f.inStock){
  const ids=uniq(sceneList.flatMap(s=>s.ids)),indexed=new Map(raw.map(d=>[d.id,d]));
  const missing=ids.filter(id=>!indexed.has(id));
  if(missing.length)for(const d of await scope(db,config,{ids:missing,needStock:false}))indexed.set(d.id,d);
  scenes=sceneList.map(s=>({...s,products:s.ids.map(id=>indexed.get(id)).filter(d=>d&&(!f.collection||d.collections.includes(f.collection))).map(({id,member,base,price})=>({id,member,base,price}))})).filter(s=>!f.collection||s.products.length);
 }
 return {items:page,count,offset,nextOffset:offset+PAGE_SIZE,hasMore:offset+PAGE_SIZE<count,collections,colors:uniq(scoped.map(x=>x.color)).sort(),bands:uniq(scoped.map(x=>x.band)).sort(),scenes};
}
export async function lookbookDetail(id,db=serviceDb()){
 const config=await configFor(db);
 const target=(await scope(db,config,{ids:[id]}))[0];if(!target)return null;
 const category=lookSlug(target.base);
 const peers=category&&target.band?(await scope(db,config,{category})).filter(d=>d.listingKey===target.listingKey):[target];
 const variants=await withImages(db,config,peers);
 return {item:variants.find(x=>x.id===id)||null,variants};
}
