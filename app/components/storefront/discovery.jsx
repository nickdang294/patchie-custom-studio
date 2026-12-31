'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import LoadingImage from './loading-image';
import {filterPatches,filterDesigns,groupDesigns,listingUrl,collectionImages} from '@/lib/discovery.mjs';
import './discovery.css';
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
export default function Discovery({kind,initial,error:initialError,mode='collections',initialCollection='',initialDesign='',initialPatch='',initialBase=''}){
 const isPatch=kind==='collection';
 const [data,setData]=useState(initial),[error,setError]=useState(initialError||''),[f,setF]=useState({...empty,collection:initialCollection,base:initialBase}),[limit,setLimit]=useState(24),[selected,setSelected]=useState(initialPatch||null),[variant,setVariant]=useState(initialDesign||''),[busy,setBusy]=useState(false),[filtersOpen,setFiltersOpen]=useState(Boolean(initialBase));
 const dlg=useRef(null),previous=useRef(null);
 const change=(key,value)=>{setF(old=>({...old,[key]:value,...(key==='collection'?{band:'',base:'',color:'',size:''}:{})}));setLimit(24);};
 useEffect(()=>{if(!isPatch&&initialDesign){const d=data?.designs.find(x=>x.id===initialDesign);if(d){setSelected(d.listingKey);setVariant(d.id);}}},[initialDesign,data,isPatch]);
 async function reload(){setBusy(true);setError('');try{const r=await fetch('/api/discovery',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setData(d);}catch(e){setError(e.message);}finally{setBusy(false);}}
 const collections=(data?.collections||[]).filter(c=>isPatch?c.patchCount:c.designCount);
 const scopedPatches=(data?.patches||[]).filter(p=>!f.collection||p.collections.includes(f.collection));
 const patches=useMemo(()=>filterPatches(data?.patches||[],f),[data,f]);
 const designs=useMemo(()=>filterDesigns(data?.designs||[],f),[data,f]);
 const parents=useMemo(()=>groupDesigns(designs),[designs]);
 const allParents=useMemo(()=>groupDesigns(data?.designs||[]),[data]);
 const scoped=(data?.designs||[]).filter(d=>!f.collection||d.collections.includes(f.collection));
 const bands=uniq(scoped.map(d=>d.band)),bases=uniq(scoped.map(d=>d.base));
 const card=allParents.find(d=>d.id===selected),item=isPatch?data?.patches.find(p=>p.id===selected):card?.variants.find(d=>d.id===variant)||card?.variants[0];
 useEffect(()=>{if(!item||!dlg.current)return;const previousOverflow=document.documentElement.style.overflow;previous.current=document.activeElement;dlg.current.showModal();document.documentElement.style.overflow='hidden';return()=>{document.documentElement.style.overflow=previousOverflow;previous.current?.focus?.();};},[Boolean(item)]);
 function custom(){if(!item?.available)return;try{sessionStorage.setItem('patchie-workshop-incoming',JSON.stringify({id:item.id,discovery:isPatch?'patch':'design'}));location.assign('/?from=storefront');}catch{setError('Trình duyệt chưa cho lưu mẫu.');}}
 if(!data)return <section className="sd-shell"><p role="alert">{error||'Đang tải BST...'}</p><button onClick={reload} disabled={busy}>Thử lại</button></section>;
 if(mode==='collections')return <BrowsePanel data={data} isPatch={isPatch}/>;
 const resultCount=isPatch?patches.length:parents.length;
 const filterCount=[f.band,f.base,f.color,f.size,f.price,f.inStock].filter(Boolean).length;
 const current=collections.find(c=>c.id===f.collection);
 return <section className="sd-shell ed-browse">
 {current&&<div className="ed-collection-intro"><div className="ed-intro-images">{collectionImages(current,data,isPatch).map(src=><div key={src}>{photo(src,'')}</div>)}</div><div className="ed-intro-copy"><p>{isPatch?current.patchCount+' patch':current.designCount+' mẫu phối'}</p><Link href={isPatch?'/patches':'/looks'}>Khám phá BST khác →</Link></div></div>}
 <div className="ed-toolbar">
 <label className="ed-search"><span aria-hidden="true">⌕</span><input type="search" value={f.query} onChange={e=>change('query',e.target.value)} placeholder={isPatch?'Tìm patch…':'Tìm mẫu phối…'} aria-label="Tìm sản phẩm"/></label>
 <button type="button" className="ed-filter-toggle" onClick={()=>setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="ed-filter-panel">Bộ lọc{filterCount?' ('+filterCount+')':''} <span aria-hidden="true">{filtersOpen?'−':'+'}</span></button>
 <label className="ed-sort"><span className="sd-sr">Sắp xếp</span><select value={f.sort} onChange={e=>change('sort',e.target.value)}><option value="default">Sắp xếp</option><option value="new">Mới nhất</option><option value="price-asc">Giá thấp đến cao</option><option value="price-desc">Giá cao đến thấp</option></select></label>
 </div>
 {filtersOpen&&<div className="ed-filter-panel" id="ed-filter-panel">
 {!initialCollection&&<Select label={isPatch?'BST / chủ đề':'Bộ sưu tập'} value={f.collection} onChange={v=>change('collection',v)} options={collections}/>}
 {!isPatch?<><Select label="Loại sản phẩm" value={f.base} onChange={v=>change('base',v)} options={bases}/>{bands.length>0&&<Select label="Nhóm / chủ đề" value={f.band} onChange={v=>change('band',v)} options={bands}/>}</>:<>
 <Select label="Màu" value={f.color} onChange={v=>change('color',v)} options={uniq(scopedPatches.flatMap(p=>p.colors))}/><Select label="Kích thước" value={f.size} onChange={v=>change('size',v)} options={['Nhỏ','Vừa','Lớn']}/>
 <Select label="Giá" value={f.price} onChange={v=>change('price',v)} options={[{id:'under10',name:'Dưới 10k'},{id:'10to20',name:'10–20k'},{id:'over20',name:'Trên 20k'}]}/><label className="ed-check"><input type="checkbox" checked={f.inStock} onChange={e=>change('inStock',e.target.checked)}/> Còn hàng</label></>}
 <button className="ed-reset" onClick={()=>{setF({...empty,collection:initialCollection});setLimit(24);}}>Đặt lại bộ lọc</button>
 </div>}
 <div className="ed-results"><span role="status">{isPatch?patches.length+' patch':parents.length+' sản phẩm · '+designs.length+' mẫu phối'}</span>{(f.collection&&!initialCollection||filterCount>0||f.query)&&<button onClick={()=>{setF({...empty,collection:initialCollection});setLimit(24);}}>Xóa bộ lọc</button>}</div>
 {error&&<p role="alert">{error}</p>}
 <div className={'sd-grid '+(isPatch?'sd-patches':'')}>{(isPatch?patches:parents).slice(0,limit).map(x=>{const v=isPatch?x:x.variants[0];return <button key={x.id} className="sd-product" onClick={()=>{setSelected(x.id);setVariant(v.id);}}><div className="sd-product-photo">{photo(v.image,isPatch?x.name:x.title)}</div><strong>{isPatch?x.name:x.title}</strong><small>{isPatch?(x.width&&x.height?x.width+' × '+x.height+' cm':''):(x.variants.length+' mẫu phối')}</small><span>{isPatch?money(x.price):'Từ '+money(Math.min(...x.variants.map(p=>p.price)))}</span>{isPatch&&!x.available&&<small>Chưa khả dụng</small>}</button>;})}</div>
 {!resultCount&&<div className="sf-empty"><h3>Không tìm thấy mẫu phù hợp</h3><button onClick={()=>setF({...empty,collection:initialCollection})}>Xóa bộ lọc</button></div>}
 {resultCount>limit&&<button className="sf-more" onClick={()=>setLimit(n=>n+24)}>Xem thêm ↓</button>}
 {item&&<dialog ref={dlg} className="sf-dialog sd-dialog" aria-labelledby="sd-detail-title" onCancel={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)setSelected(null);}}><button className="sf-close" onClick={()=>setSelected(null)} aria-label="Đóng chi tiết">×</button><div className="sf-detail-main"><div className="sd-detail-photo">{photo(item.image,item.name,{loading:'eager'})}</div><div><h2 id="sd-detail-title">{isPatch?item.name:card.title}</h2>{!isPatch&&<>{card.variants.length>1&&<div className="sd-variants">{card.variants.map(v=><button key={v.id} aria-pressed={v.id===item.id} onClick={()=>setVariant(v.id)}>{photo(v.image,v.member)}<span>{v.member}</span></button>)}</div>}<p>{item.member} · {item.color}</p></>}{isPatch&&<p>{item.width} × {item.height} cm</p>}<p className="sd-price">{money(item.price)} <small>Giá website</small></p>{!item.available&&<p role="status">Chưa đủ tồn đã xác nhận để custom mẫu này.</p>}
 <div className="sd-actions">{listingUrl(item.shopee_url)&&<a className="sd-shopee" href={listingUrl(item.shopee_url)} target="_blank" rel="noopener noreferrer">Mua trên Shopee ↗</a>}<button className="sf-custom" disabled={!item.available} onClick={custom}>{isPatch?'Thử phối patch này':'Custom từ mẫu này'} →</button></div>
 {isPatch&&item.designs.length>0&&<section className="sf-related"><h3>Mẫu phối sử dụng patch này</h3><div>{item.designs.map(d=><a key={d.id} href={'/looks?design='+encodeURIComponent(d.id)}>{photo(d.image,d.member)}<span>{d.member} · {d.base}</span></a>)}</div></section>}
 </div></div></dialog>}
 </section>;
}
