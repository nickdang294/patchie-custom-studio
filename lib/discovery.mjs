export const CONFIG_KEY='storefrontDiscoveryV1';
export const GDA='gda-2027';
export const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
export const patchLabels={'Letters & Numbers':'Chữ cái & số','Food & Drink':'Đồ ăn & thức uống','Everyday Objects':'Đồ vật hằng ngày','Flowers & Nature':'Hoa & thiên nhiên','Best Seller':'Bán chạy','Cute Characters':'Nhân vật dễ thương','Travel & Summer':'Du lịch & mùa hè','Fashion & Clothes':'Thời trang','Badges & Words':'Huy hiệu & chữ'};
export function listingUrl(value){
 try {const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!['shopee.vn','www.shopee.vn'].includes(u.hostname))return '';return /\/product\/\d+\/\d+(?:\/|$)|-i\.\d+\.\d+(?:\/|$)|\/i\.\d+\.\d+(?:\/|$)/.test(u.pathname)?u.href:'';}catch{return '';}
}
export const colors={red:'Đỏ',pink:'Hồng',blue:'Xanh dương',green:'Xanh lá',yellow:'Vàng',white:'Trắng',black:'Đen',purple:'Tím',orange:'Cam',brown:'Nâu',beige:'Kem',cream:'Kem',gray:'Xám',grey:'Xám',multicolor:'Nhiều màu'};
export function designMeta(d,p){
 const parts=d.name.split(' • ');
 const gda=d.id.startsWith('GDA27-V8-')&&parts.length===4&&parts[0]==='GDA';
 const base=p.name.toUpperCase()==='BAG TAG'?'Bag Tag':p.name;
 const band=gda?parts[1]:'';
 return {collection:gda?GDA:'',band,member:gda?parts[2]:d.name,base,listingKey:gda?GDA+'|'+band+'|'+base:'design|'+d.id};
}
export function groupDesigns(items){
 const groups=new Map();
 for(const x of items){if(!groups.has(x.listingKey))groups.set(x.listingKey,{id:x.listingKey,band:x.band,base:x.base,title:x.band?x.band+' — '+x.base:x.name,variants:[]});groups.get(x.listingKey).variants.push(x);}
 return [...groups.values()].map(g=>({...g,variants:g.variants.sort((a,b)=>a.member.localeCompare(b.member))}));
}
export function filterPatches(items,{collection='',query='',color='',size='',price='',inStock=false,sort='default'}={}){
 const term=normalize(query).trim();
 const list=items.filter(p=>(!collection||p.collections.includes(collection))&&(!term||normalize([p.name,...p.labels,...p.tags].join(' ')).includes(term))&&(!color||p.colors.includes(color))&&(!size||p.size===size)&&(!price||(price==='under10'?p.price<10000:price==='10to20'?p.price>=10000&&p.price<=20000:p.price>20000))&&(!inStock||p.available));
 return list.sort((a,b)=>sort==='price-asc'?a.price-b.price:sort==='price-desc'?b.price-a.price:sort==='new'?String(b.created_at).localeCompare(String(a.created_at)):a.sort_order-b.sort_order||a.name.localeCompare(b.name));
}
export function filterDesigns(items,{collection='',band='',base='',query='',color='',price='',inStock=false,sort='default'}={}){
 const term=normalize(query).trim();return items.filter(d=>(!collection||d.collections.includes(collection))&&(!band||d.band===band)&&(!base||d.base===base)&&(!color||d.color===color)&&(!price||(price==='under100'?d.price<100000:price==='100to150'?d.price>=100000&&d.price<=150000:d.price>150000))&&(!inStock||d.available)&&(!term||normalize([d.name,d.member,d.band,d.base,d.color].join(' ')).includes(term))).sort((a,b)=>sort==='price-asc'?a.price-b.price:sort==='price-desc'?b.price-a.price:sort==='new'?String(b.created_at).localeCompare(String(a.created_at)):0);
}
export function validateConfig(input,allowedIds,availableKeys,imageUrls){
 if(!input||!Array.isArray(input.collections)||input.collections.length>100||!input.links||typeof input.links!=='object'||Array.isArray(input.links))throw Error('Cấu hình BST không hợp lệ.');
 const seen=new Set(); const collections=input.collections.map(x=>{
  if(typeof x.id!=='string'||!x.id||x.id.length>140||seen.has(x.id)||typeof x.name!=='string'||!x.name.trim()||x.name.length>80)throw Error('Tên hoặc mã BST không hợp lệ.');
  seen.add(x.id);const ids=k=>{const a=x[k]||[];if(!Array.isArray(a)||a.length>1000||a.some(id=>typeof id!=='string'||!allowedIds[k].has(id)))throw Error('Có mã sản phẩm không còn tồn tại.');return [...new Set(a)];};
  const image=x.image||'';if(image&&!imageUrls.has(image))throw Error('Chọn ảnh có trong danh mục.');
  return {id:x.id,name:x.name.trim(),active:x.active!==false,sort:Number.isFinite(Number(x.sort))?Math.min(10000,Math.max(-10000,Number(x.sort))):0,image,patchIds:ids('patchIds'),designIds:ids('designIds')};
 });
 const links={};for(const [k,v] of Object.entries(input.links)){if(!availableKeys.has(k))throw Error('Listing không tồn tại.');if(v){const url=listingUrl(v);if(!url)throw Error('Cần URL sản phẩm Shopee, không phải link shop.');links[k]=url;}}
 return {collections,links};
}

// Editorial imagery is derived from the existing collection membership only.
// Prefer different bases/design themes, then fill the remaining tiles with actual items.
export function collectionImages(collection,data,isPatch=false){
 const items=(isPatch?data.patches:data.designs).filter(x=>x.collections.includes(collection.id)&&x.image);
 const picked=[],seen=new Set(),keys=new Set();
 const add=x=>{if(x?.image&&!seen.has(x.image)&&picked.length<3){picked.push(x.image);seen.add(x.image);return true;}return false;};
 // A configured product cover is respected only when it depicts the same kind of item.
 const keyOf=x=>isPatch?(x.colors?.[0]||x.labels?.[0]||x.id):(x.base||x.band||x.id);
 const cover=items.find(x=>x.image===collection.image);if(add(cover))keys.add(keyOf(cover));
 for(const x of items){const key=keyOf(x);if(!keys.has(key)){keys.add(key);add(x);}}
 for(const x of items)add(x);
 return picked;
}
