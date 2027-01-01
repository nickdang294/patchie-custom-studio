'use client';
import {Fragment,useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import LoadingImage from './loading-image';
import {filterPatches,filterDesigns,groupDesigns,listingUrl,collectionImages} from '@/lib/discovery.mjs';
import './discovery.css';
import {lookCategories,lookCategory,lookSlug,lookHref,lookImage,lookScenes} from '@/lib/lookbook.mjs';
function LifestyleImage({category,priority=false,sizes="(max-width: 800px) 92vw, 420px"}){return <img className="look-lifestyle-image" src={lookImage(category,800)} srcSet={lookImage(category,400)+' 400w, '+lookImage(category,800)+' 800w'} sizes={sizes} width="800" height="1000" alt={category.name+' — '+category.title} loading={priority?'eager':'lazy'} decoding="async"/>}
function LookLanding({data}){return <div className="look-landing"><div className="look-category-grid">{lookCategories.map((c,i)=><Link key={c.slug} href={lookHref(c.slug)} className="look-category-card"><LifestyleImage category={c} priority={i<2} sizes="(max-width: 800px) 46vw, 25vw"/><div><h2>{c.name}</h2><span>{data.designs.filter(d=>lookSlug(d.base)===c.slug).length} mẫu phối</span><span aria-hidden="true">↗</span></div></Link>)}</div><div className="look-all-action"><Link href="/looks?view=all">Xem tất cả mẫu phối →</Link></div>{data.collections.some(c=>c.designCount>0)&&<section className="look-collections"><h2>Bộ sưu tập</h2><div className="look-collection-links">{data.collections.filter(c=>c.designCount>0).map(c=><Link key={c.id} href={'/looks?bst='+encodeURIComponent(c.id)}>{c.name} <span>→</span></Link>)}</div></section>}</div>}
function LookBanner({category,data,onSelect}){const designs=category.ids.map(id=>data.designs.find(x=>x.id===id)).filter(Boolean);return <article className="look-banner"><LifestyleImage category={category}/><div className="look-banner-copy"><h2>{category.title}</h2><p>{category.description}</p>{designs.length>0?<div className="look-banner-products">{designs.map(d=><button type="button" key={d.id} onClick={()=>onSelect(d)}>{photo(d.image,d.member)}<span>{d.member} · {d.base}<small>{money(d.price)}</small></span><span aria-hidden="true">↗</span></button>)}</div>:<Link href={lookHref(category.slug)}>Khám phá mẫu phối →</Link>}</div></article>}
function LookProduct({item,onSelect,onCustom,showPhoto}){const [lifestyle,setLifestyle]=useState(false);return <article className="look-product"><button className="sd-product" onClick={()=>onSelect(item)}><div className="sd-product-photo">{showPhoto&&lifestyle?<LifestyleImage category={showPhoto}/>:photo(item.image,item.name)}</div><strong>{item.member||item.name}</strong><small>{item.base}{item.color?' · '+item.color:''}</small><span>{money(item.price)}</span></button>{showPhoto&&<div className="look-photo-toggle" aria-label="Chọn ảnh"><button type="button" aria-pressed={!lifestyle} onClick={()=>setLifestyle(false)}>Ảnh mẫu</button><button type="button" aria-pressed={lifestyle} onClick={()=>setLifestyle(true)}>Lifestyle</button></div>}<button type="button" className="look-quick" disabled={!item.available} onClick={()=>onCustom(item)} aria-label={'Custom '+item.member}>{item.available?'＋ Tự phối':'Chưa đủ tồn'}</button></article>}

const money=n=>Number(n).toLocaleString('vi-VN')+'đ';
const uniq=a=>[...new Set(a.filter(Boolean))];
const empty={collection:'',band:'',base:'',query:'',color:'',size:'',price:'',sort:'default',inStock:false};
const photo=(url,name,props={})=>url?<LoadingImage src={url} alt={name} width="480" height="480" loading="lazy" {...props}/>:<span className="sd-noimage">Ảnh đang cập nhật</span>;
function CollectionCard({collection,data,isPatch,theme=false,priority=false}){
 const pics=collectionImages(collection,data,isPatch);
 return <Link href={(isPatch?'/patches':'/looks')+'?bst='+encodeURIComponent(collection.id)} className={'ed-collection '+(theme?'ed-theme':'')} aria-label={'Khám phá '+collection.name}>
  <div className={'ed-mosaic ed-mosaic-'+pics.length}>{pics.map((image,i)=><div className={'ed-tile ed-tile-'+i} key={image}>{photo(image,'',{loading:priority&&i===0?'eager':'lazy',fetchPriority:priority&&i===0?'high':'auto'})}</div>)}</div>
  <div className="ed-card-text"><div><h2>{collection.name}</h2><p>{isPatch?collection.patchCount+' patch':collection.designCount+' mẫu phối'}</p></div><span aria-hidden="true">↗</span></div>
 </Link>;
}
function BrowsePanel({data,isPatch}){
 const available=(data.collections||[]).filter(c=>isPatch?c.patchCount:c.designCount);
 const themes=isPatch?available.filter(c=>c.id.startsWith('patch:')):[];
 const campaigns=isPatch?available.filter(c=>!c.id.startsWith('patch:')):available;
 return <div className="ed-landing">
  {isPatch&&themes.length>0&&<section aria-label="Chủ đề patch"><div className="ed-section-title"><h2>Khám phá theo chủ đề</h2><Link href="/patches?view=all">Xem tất cả patch →</Link></div><div className="ed-theme-grid">{themes.map((c,i)=><CollectionCard key={c.id} collection={c} data={data} isPatch theme priority={i===0}/>)}</div></section>}
  {campaigns.length>0&&<section aria-label="Các bộ sưu tập" className={isPatch?'ed-second-section':''}>{isPatch&&<div className="ed-section-title"><h2>Bộ sưu tập đặc biệt</h2></div>}<div className="ed-collections-grid">{campaigns.map((c,i)=><CollectionCard key={c.id} collection={c} data={data} isPatch={isPatch} priority={!isPatch&&i===0}/>)}</div></section>}
  {available.length===0&&<p>BST mới đang được chuẩn bị. <Link href={(isPatch?'/patches':'/looks')+'?view=all'}>Xem tất cả {isPatch?'patch':'mẫu phối'} →</Link></p>}
 </div>;
}
function Select({label,value,onChange,options,all='Tất cả'}){return <label>{label}<select value={value} onChange={e=>onChange(e.target.value)}><option value="">{all}</option>{options.map(x=>typeof x==='string'?<option key={x} value={x}>{x}</option>:<option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
export default function Discovery({kind,initial,error:initialError,mode='collections',initialCollection='',initialDesign='',initialPatch='',initialBase='',category=''}){
 const isPatch=kind==='collection';
 const [data,setData]=useState(initial),[error,setError]=useState(initialError||''),[f,setF]=useState({...empty,collection:initialCollection,base:initialBase}),[limit,setLimit]=useState(24),[selected,setSelected]=useState(initialPatch||null),[variant,setVariant]=useState(initialDesign||''),[busy,setBusy]=useState(false),[filtersOpen,setFiltersOpen]=useState(Boolean(initialBase));
 const dlg=useRef(null),previous=useRef(null);
 const change=(key,value)=>{setF(old=>({...old,[key]:value,...(key==='collection'?{band:'',base:'',color:'',size:''}:{})}));setLimit(24);};
 useEffect(()=>{if(!isPatch&&initialDesign){const d=data?.designs.find(x=>x.id===initialDesign);if(d){setSelected(d.listingKey);setVariant(d.id);}}},[initialDesign,data,isPatch]);
 async function reload(){setBusy(true);setError('');try{const r=await fetch('/api/discovery',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setData(d);}catch(e){setError(e.message);}finally{setBusy(false);}}
 const collections=(data?.collections||[]).filter(c=>isPatch?c.patchCount:c.designCount);
 const scopedPatches=(data?.patches||[]).filter(p=>!f.collection||p.collections.includes(f.collection));
 const patches=useMemo(()=>filterPatches(data?.patches||[],f),[data,f]);
 const categoryDesigns=useMemo(()=>(data?.designs||[]).filter(d=>!category||lookSlug(d.base)===category),[data,category]);
 const designs=useMemo(()=>filterDesigns(categoryDesigns,f),[categoryDesigns,f]);
 const parents=useMemo(()=>groupDesigns(designs),[designs]);
 const allParents=useMemo(()=>groupDesigns(data?.designs||[]),[data]);
 const scoped=categoryDesigns.filter(d=>!f.collection||d.collections.includes(f.collection));
 const bands=uniq(scoped.map(d=>d.band)),bases=uniq(scoped.map(d=>d.base));
 const card=allParents.find(d=>d.id===selected),item=isPatch?data?.patches.find(p=>p.id===selected):card?.variants.find(d=>d.id===variant)||card?.variants[0];
 useEffect(()=>{if(!item||!dlg.current)return;const previousOverflow=document.documentElement.style.overflow;previous.current=document.activeElement;dlg.current.showModal();document.documentElement.style.overflow='hidden';return()=>{document.documentElement.style.overflow=previousOverflow;previous.current?.focus?.();};},[Boolean(item)]);
 function custom(target=item){if(!target?.available)return;try{sessionStorage.setItem('patchie-workshop-incoming',JSON.stringify({id:target.id,discovery:isPatch?'patch':'design'}));location.assign('/?from=storefront');}catch{setError('Trình duyệt chưa cho lưu mẫu.');}}
 if(!data)return <section className="sd-shell"><p role="alert">{error||'Đang tải BST...'}</p><button onClick={reload} disabled={busy}>Thử lại</button></section>;
 if(mode==='collections')return isPatch?<BrowsePanel data={data} isPatch/>:<LookLanding data={data}/>;
 const resultCount=isPatch?patches.length:designs.length;
 const selectLook=d=>{setSelected(d.listingKey);setVariant(d.id)};
 const editorialGroups=(category?[lookCategory(category)]:lookCategories).filter(Boolean);
 const editorial=(category?editorialGroups.flatMap(lookScenes):[...editorialGroups.map(c=>lookScenes(c)[0]),...editorialGroups.map(c=>lookScenes(c)[1])]).filter(c=>!f.collection||c.ids.some(id=>data.designs.some(d=>d.id===id&&d.collections.includes(f.collection))));
 const shownDesigns=designs.slice(0,limit);
 const inlineEditorialCount=Math.min(Math.floor(shownDesigns.length/8),editorial.length);
 const trailingEditorial=category&&shownDesigns.length===designs.length?editorial.slice(inlineEditorialCount):shownDesigns.length<8?editorial.slice(0,1):[];
 const displayEditorial=!f.query&&!f.band&&!f.color&&!f.price&&!f.inStock&&!f.base;
 const categoryStrip=!isPatch&&<nav className="look-category-strip" aria-label="Nhóm sản phẩm">{lookCategories.map(c=><Link key={c.slug} href={lookHref(c.slug)} aria-current={category===c.slug?'page':undefined}><img src={lookImage(c,400)} alt="" width="56" height="70"/><span>{c.name}</span></Link>)}</nav>;
 const filterCount=[f.band,f.base,f.color,f.size,f.price,f.inStock].filter(Boolean).length;
 const current=collections.find(c=>c.id===f.collection);
 return <section className="sd-shell ed-browse">
 {current&&<div className="ed-collection-intro"><div className="ed-intro-images">{collectionImages(current,data,isPatch).map(src=><div key={src}>{photo(src,'')}</div>)}</div><div className="ed-intro-copy"><p>{isPatch?current.patchCount+' patch':current.designCount+' mẫu phối'}</p><Link href={isPatch?'/patches':'/looks'}>Khám phá BST khác →</Link></div></div>}
 {categoryStrip}
 <div className={'ed-toolbar '+(!isPatch?'look-sticky':'')}>
 <label className="ed-search"><span aria-hidden="true">⌕</span><input type="search" value={f.query} onChange={e=>change('query',e.target.value)} placeholder={isPatch?'Tìm patch…':'Tìm mẫu phối…'} aria-label="Tìm sản phẩm"/></label>
 <button type="button" className="ed-filter-toggle" onClick={()=>setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="ed-filter-panel">Bộ lọc{filterCount?' ('+filterCount+')':''} <span aria-hidden="true">{filtersOpen?'−':'+'}</span></button>
 <label className="ed-sort"><span className="sd-sr">Sắp xếp</span><select value={f.sort} onChange={e=>change('sort',e.target.value)}><option value="default">Sắp xếp</option><option value="new">Mới nhất</option><option value="price-asc">Giá thấp đến cao</option><option value="price-desc">Giá cao đến thấp</option></select></label>
 </div>
 {filtersOpen&&<div className="ed-filter-panel" id="ed-filter-panel">
 {!initialCollection&&<Select label={isPatch?'BST / chủ đề':'Bộ sưu tập'} value={f.collection} onChange={v=>change('collection',v)} options={collections}/>}
 {!isPatch?<>{!category&&<Select label="Loại sản phẩm" value={f.base} onChange={v=>change('base',v)} options={bases}/>}<Select label="Màu phôi" value={f.color} onChange={v=>change('color',v)} options={uniq(scoped.map(d=>d.color))}/><Select label="Giá" value={f.price} onChange={v=>change('price',v)} options={[{id:'under100',name:'Dưới 100k'},{id:'100to150',name:'100–150k'},{id:'over150',name:'Trên 150k'}]}/><label className="ed-check"><input type="checkbox" checked={f.inStock} onChange={e=>change('inStock',e.target.checked)}/> Còn hàng</label>{bands.length>0&&<Select label="Nhóm / chủ đề" value={f.band} onChange={v=>change('band',v)} options={bands}/>}</>:<>
 <Select label="Màu" value={f.color} onChange={v=>change('color',v)} options={uniq(scopedPatches.flatMap(p=>p.colors))}/><Select label="Kích thước" value={f.size} onChange={v=>change('size',v)} options={['Nhỏ','Vừa','Lớn']}/>
 <Select label="Giá" value={f.price} onChange={v=>change('price',v)} options={[{id:'under10',name:'Dưới 10k'},{id:'10to20',name:'10–20k'},{id:'over20',name:'Trên 20k'}]}/><label className="ed-check"><input type="checkbox" checked={f.inStock} onChange={e=>change('inStock',e.target.checked)}/> Còn hàng</label></>}
 <button className="ed-reset" onClick={()=>{setF({...empty,collection:initialCollection});setLimit(24);}}>Đặt lại bộ lọc</button>
 </div>}
 <div className="ed-results"><span role="status">{isPatch?patches.length+' patch':designs.length+' mẫu phối'}</span>{(f.collection&&!initialCollection||filterCount>0||f.query)&&<button onClick={()=>{setF({...empty,collection:initialCollection});setLimit(24);}}>Xóa bộ lọc</button>}</div>
 {error&&<p role="alert">{error}</p>}
 {isPatch?<div className={'sd-grid '+(isPatch?'sd-patches':'')}>{(isPatch?patches:parents).slice(0,limit).map(x=>{const v=isPatch?x:x.variants[0];return <button key={x.id} className="sd-product" onClick={()=>{setSelected(x.id);setVariant(v.id);}}><div className="sd-product-photo">{photo(v.image,isPatch?x.name:x.title)}</div><strong>{isPatch?x.name:x.title}</strong><small>{isPatch?(x.width&&x.height?x.width+' × '+x.height+' cm':''):(x.variants.length+' mẫu phối')}</small><span>{isPatch?money(x.price):'Từ '+money(Math.min(...x.variants.map(p=>p.price)))}</span>{isPatch&&!x.available&&<small>Chưa khả dụng</small>}</button>;})}</div>:<div className="sd-grid look-grid">{shownDesigns.map((item,i)=><Fragment key={item.id}><LookProduct item={item} onSelect={selectLook} onCustom={custom} showPhoto={lookCategories.flatMap(lookScenes).find(c=>c.ids[0]===item.id&&(c.imageIndex==="01"||c.ids.length===1))}/>{displayEditorial&&(i+1)%8===0&&editorial[(i+1)/8-1]&&<LookBanner category={editorial[(i+1)/8-1]} data={data} onSelect={selectLook}/>}</Fragment>)}{displayEditorial&&shownDesigns.length>0&&trailingEditorial.map(c=><LookBanner key={c.slug+"-"+c.imageIndex} category={c} data={data} onSelect={selectLook}/>)}</div>}

 {!resultCount&&<div className="sf-empty"><h3>Không tìm thấy mẫu phù hợp</h3><button onClick={()=>setF({...empty,collection:initialCollection})}>Xóa bộ lọc</button></div>}
 {resultCount>limit&&<button className="sf-more" onClick={()=>setLimit(n=>n+24)}>Xem thêm ↓</button>}
 {item&&<dialog ref={dlg} className="sf-dialog sd-dialog" aria-labelledby="sd-detail-title" onCancel={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)setSelected(null);}}><button className="sf-close" onClick={()=>setSelected(null)} aria-label="Đóng chi tiết">×</button><div className="sf-detail-main"><div className="sd-detail-photo">{photo(item.image,item.name,{loading:'eager'})}</div><div><h2 id="sd-detail-title">{isPatch?item.name:card.title}</h2>{!isPatch&&<>{card.variants.length>1&&<div className="sd-variants">{card.variants.map(v=><button key={v.id} aria-pressed={v.id===item.id} onClick={()=>setVariant(v.id)}>{photo(v.image,v.member)}<span>{v.member}</span></button>)}</div>}<p>{item.member} · {item.color}</p></>}{isPatch&&<p>{item.width} × {item.height} cm</p>}<p className="sd-price">{money(item.price)} <small>Giá website</small></p>{!item.available&&<p role="status">Chưa đủ tồn đã xác nhận để custom mẫu này.</p>}
 <div className="sd-actions">{listingUrl(item.shopee_url)&&<a className="sd-shopee" href={listingUrl(item.shopee_url)} target="_blank" rel="noopener noreferrer">Mua trên Shopee ↗</a>}<button className="sf-custom" disabled={!item.available} onClick={()=>custom()}>{isPatch?'Thử phối patch này':'Custom từ mẫu này'} →</button></div>
 {isPatch&&item.designs.length>0&&<section className="sf-related"><h3>Mẫu phối sử dụng patch này</h3><div>{item.designs.map(d=><a key={d.id} href={'/looks?design='+encodeURIComponent(d.id)}>{photo(d.image,d.member)}<span>{d.member} · {d.base}</span></a>)}</div></section>}
 </div></div></dialog>}
 </section>;
}
