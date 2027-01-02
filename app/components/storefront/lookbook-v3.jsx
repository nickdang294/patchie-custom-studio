'use client';
import {Fragment,useEffect,useRef,useState,useTransition} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import SiteHeader from '../site-header';
import SiteFooter from '../site-footer';
import LoadingImage from './loading-image';
import {lookCategories,lookCategory,lookHref,lookImage} from '@/lib/lookbook.mjs';
import './storefront.css';
import './discovery.css';
import './lookbook-v3.css';
const money=n=>Number(n).toLocaleString('vi-VN')+'đ';
const empty={collection:'',band:'',color:'',price:'',sort:'default',inStock:false};
const sortLabels={default:'Mặc định',new:'Mới nhất','price-asc':'Giá thấp đến cao','price-desc':'Giá cao đến thấp'};
function Lifestyle({scene,priority=false,landing=false}){
 return <img className="look-lifestyle-image" src={lookImage(scene,800)} srcSet={lookImage(scene,400)+' 400w, '+lookImage(scene,800)+' 800w'} sizes={landing?'(max-width: 800px) 46vw, 25vw':'(max-width: 800px) 92vw, 420px'} width="800" height="1000" alt={scene.name+' — '+scene.title} loading={priority?'eager':'lazy'} decoding="async"/>;
}
function Product({item,onSelect}){
 return <article className="look-product lb3-product"><button className="sd-product" type="button" onClick={()=>onSelect(item.id)}><div className="sd-product-photo">{item.image?<LoadingImage src={item.image} alt={item.name} width="480" height="480" loading="lazy" decoding="async"/>:<span className="sd-noimage">Ảnh đang cập nhật</span>}</div><strong>{item.member||item.name}</strong><small>{item.base}{item.color?' · '+item.color:''}</small><span>{money(item.price)}</span></button></article>;
}
function Banner({scene,onSelect}){
 return <article className="look-banner lb3-banner"><Lifestyle scene={scene}/><div className="look-banner-copy"><h2>{scene.title}</h2><p>{scene.description}</p>{scene.products.length>0&&<div className="lb3-scene-links">{scene.products.map(d=><button type="button" key={d.id} onClick={()=>onSelect(d.id)}><span><b>{d.member}</b><small>{d.base} · {money(d.price)}</small></span><span aria-hidden="true">↗</span></button>)}</div>}</div></article>;
}
function Icon({name}){
 return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name==='filter'?<><path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></>:<><path d="M7 4v16m-3-3 3 3 3-3M17 20V4m-3 3 3-3 3 3"/></>}</svg>;
}
function Select({name,value,onChange,options}){return <label>{name}<select value={value} onChange={e=>onChange(e.target.value)}><option value="">Tất cả</option>{options.map(x=>typeof x==='string'?<option key={x} value={x}>{x}</option>:<option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
function paramsFor(category,f,offset=0){
 const q=new URLSearchParams();if(category)q.set('category',category);if(f.collection)q.set('bst',f.collection);
 for(const k of ['band','color','price'])if(f[k])q.set(k,f[k]);
 if(f.sort!=='default')q.set('sort',f.sort);if(f.inStock)q.set('inStock','1');if(offset)q.set('offset',String(offset));return q;
}
async function getData(q,signal){const r=await fetch('/api/lookbook?'+q.toString(),{signal,cache:'no-store'});const data=await r.json();if(!r.ok)throw Error(data.error||'Không tải được mẫu.');return data;}
function Landing({data}){
 const router=useRouter(),[navigating,startNavigation]=useTransition(),[targetSlug,setTargetSlug]=useState('');
 const pending=navigating?targetSlug:'';
 function go(e,slug){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();if(pending)return;
  setTargetSlug(slug);startNavigation(()=>router.push(lookHref(slug)));
 }
 return <div className="look-landing" data-navigation-pending={pending?'true':undefined}>
 <div className="look-category-grid">{lookCategories.map((c,i)=><Link key={c.slug} prefetch={false} href={lookHref(c.slug)} onClick={e=>go(e,c.slug)} aria-busy={pending===c.slug?true:undefined} data-pending={pending===c.slug?true:undefined} className="look-category-card"><Lifestyle scene={c} priority={i<2} landing/><div><h2>{c.name}</h2><span>{data.counts[c.slug]||0} mẫu phối</span><span aria-hidden="true">↗</span>{pending===c.slug&&<i className="lb32-landing-spinner" aria-hidden="true"/>}</div></Link>)}</div>
 <div className="look-all-action"><Link prefetch={false} href="/looks?view=all">Xem tất cả mẫu phối →</Link></div>
 {data.collections.length>0&&<section className="look-collections"><h2>Bộ sưu tập</h2><div className="look-collection-links">{data.collections.map(c=><Link prefetch={false} key={c.id} href={'/looks?bst='+encodeURIComponent(c.id)}>{c.name} <span>→</span></Link>)}</div></section>}
 </div>}
function Browse({category,initial,initialFilters,initialError,initialDesign}){
 const [data,setData]=useState(initial),[f,setF]=useState(initialFilters),[error,setError]=useState(initialError),[busy,setBusy]=useState(false),[panel,setPanel]=useState(''),[detailId,setDetailId]=useState(initialDesign||''),[detail,setDetail]=useState(null),[detailError,setDetailError]=useState('');
 const req=useRef(null),version=useRef(0),dialog=useRef(null),previous=useRef(null);
 const router=useRouter(),[navigating,startNavigation]=useTransition(),[targetSlug,setTargetSlug]=useState('');
 const pendingCategory=navigating?lookCategory(targetSlug):undefined;
 function navigateCategory(event,slug){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if((slug===category&&!location.search&&!pendingCategory)||pendingCategory?.slug===slug){event.preventDefault();return;}
  event.preventDefault();
  setTargetSlug(slug);
  startNavigation(()=>router.push(lookHref(slug)));
 }
 const countFilters=[f.band,f.color,f.price,f.inStock].filter(Boolean).length;
 async function load(next,append=false){
  req.current?.abort();const controller=new AbortController();req.current=controller;const token=++version.current;
  setBusy(true);setError('');
  try{const result=await getData(paramsFor(category,next,append?data.nextOffset:0),controller.signal);
   if(token!==version.current)return;
   setData(old=>append?{...result,items:[...old.items,...result.items.filter(x=>!old.items.some(y=>y.id===x.id))],scenes:old.scenes}:result);
   setF(next);
   if(!append){const q=paramsFor('',next);if(!category)q.set('view','all');const url=location.pathname+(q.size?'?'+q.toString():'');history.replaceState(history.state,'',url);}
  }catch(e){if(e.name!=='AbortError'&&token===version.current)setError(e.message);}
  finally{if(token===version.current)setBusy(false);}
 }
 useEffect(()=>()=>req.current?.abort(),[]);
 useEffect(()=>{if(!detailId)return;const ac=new AbortController();setDetail(null);setDetailError('');getData(new URLSearchParams({id:detailId}),ac.signal).then(setDetail).catch(e=>{if(e.name!=='AbortError')setDetailError(e.message);});return()=>ac.abort();},[detailId]);
 useEffect(()=>{if(!detailId||!dialog.current)return;previous.current=document.activeElement;dialog.current.showModal();const old=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';return()=>{document.documentElement.style.overflow=old;previous.current?.focus?.({preventScroll:true});};},[Boolean(detailId)]);
 function custom(item){if(!item?.available)return;try{sessionStorage.setItem('patchie-workshop-incoming',JSON.stringify({id:item.id,discovery:'design'}));location.assign('/?from=storefront');}catch{setError('Trình duyệt chưa cho lưu mẫu.');}}
 function change(key,value){load({...f,[key]:value,...(key==='collection'?{band:'',color:''}:{})});}
 const cards=data?.items||[],scenes=data?.scenes||[];
 return <section className="sd-shell lb3" data-navigation-pending={pendingCategory?true:undefined}>
 <nav className="look-category-strip lb31-category" aria-label="Nhóm sản phẩm">{lookCategories.map(c=><Link prefetch={false} key={c.slug} href={lookHref(c.slug)} onClick={e=>navigateCategory(e,c.slug)} aria-current={category===c.slug?'page':undefined} data-pending={pendingCategory?.slug===c.slug?true:undefined} aria-busy={pendingCategory?.slug===c.slug?true:undefined}><img src={lookImage(c,400)} alt="" width="56" height="70" loading="lazy" decoding="async"/><span>{c.name}</span>{pendingCategory?.slug===c.slug&&<i className="lb32-card-spinner" aria-hidden="true"/>}</Link>)}</nav>
 <div className="lb3-sticky" inert={pendingCategory?true:undefined}>
 <div className="lb3-toolbar"><label className="lb31-collection" htmlFor="lb31-collection"><span className="lb31-collection-label">Lọc theo bộ sưu tập</span><select id="lb31-collection" value={f.collection} disabled={busy} onChange={e=>change('collection',e.target.value)}><option value="">Tất cả bộ sưu tập</option>{(data?.collections||[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="lb3-tools">
 <button type="button" className="lb3-icon" aria-label={'Bộ lọc'+(countFilters?' ('+countFilters+')':'')} title="Bộ lọc" aria-expanded={panel==='filter'} aria-controls="lb3-filter" onClick={()=>setPanel(v=>v==='filter'?'':'filter')}><Icon name="filter"/>{countFilters>0&&<small>{countFilters}</small>}</button>
 <button type="button" className="lb3-icon" aria-label="Sắp xếp" title="Sắp xếp" aria-expanded={panel==='sort'} aria-controls="lb3-sort" onClick={()=>setPanel(v=>v==='sort'?'':'sort')}><Icon name="sort"/>{f.sort!=='default'&&<i/>}</button></div></div>
 {panel==='filter'&&<div className="ed-filter-panel lb3-panel" id="lb3-filter"><Select name="Màu phôi" value={f.color} onChange={v=>change('color',v)} options={data?.colors||[]}/><Select name="Giá" value={f.price} onChange={v=>change('price',v)} options={[{id:'under100',name:'Dưới 100k'},{id:'100to150',name:'100–150k'},{id:'over150',name:'Trên 150k'}]}/>{!!data?.bands?.length&&<Select name="Nhóm / chủ đề" value={f.band} onChange={v=>change('band',v)} options={data.bands}/>}<label className="ed-check"><input type="checkbox" checked={f.inStock} onChange={e=>change('inStock',e.target.checked)}/> Còn hàng</label><button className="ed-reset" onClick={()=>load({...empty,collection:f.collection,sort:f.sort})}>Đặt lại bộ lọc</button><button className="look-quick" onClick={()=>setPanel('')}>Đóng</button></div>}
 {panel==='sort'&&<div id="lb3-sort" className="lb3-sort-panel">{Object.entries(sortLabels).map(([value,label])=><button type="button" key={value} aria-pressed={f.sort===value} disabled={busy} onClick={()=>{change('sort',value);setPanel('');}}>{label}{f.sort===value&&<span aria-hidden="true">✓</span>}</button>)}</div>}
 </div>
 <div className="ed-results"><span role="status">{pendingCategory?<><i className="lb32-spinner" aria-hidden="true"/> Đang tải {pendingCategory.name}…</>:busy?'Đang tải mẫu phối…':data?data.count+' mẫu phối':''}</span>{countFilters>0&&<button disabled={!!pendingCategory} onClick={()=>load({...empty,collection:f.collection,sort:f.sort})}>Xóa bộ lọc</button>}</div>
 {error&&<p role="alert">{error} <button onClick={()=>load(f)}>Thử lại</button></p>}
 <div className="sd-grid look-grid lb3-grid" inert={pendingCategory?true:undefined} aria-busy={!!pendingCategory||busy}>{cards.map((item,i)=><Fragment key={item.id}><Product item={item} onSelect={setDetailId}/>{i===3&&scenes[0]&&<Banner scene={scenes[0]} onSelect={setDetailId}/>} {i===7&&scenes[1]&&<Banner scene={scenes[1]} onSelect={setDetailId}/>}</Fragment>)}{cards.length>0&&cards.length<8&&scenes.slice(cards.length>=4?1:0).map(scene=><Banner key={scene.imageIndex} scene={scene} onSelect={setDetailId}/>)}</div>
 {!cards.length&&!error&&!busy&&<div className="sf-empty"><h3>Không tìm thấy mẫu phù hợp</h3><button className="look-quick" onClick={()=>load({...empty,collection:f.collection})}>Xóa bộ lọc</button></div>}
 {data?.hasMore&&<button className="sf-more" disabled={busy||!!pendingCategory} onClick={()=>load(f,true)}>{busy?'Đang tải…':'Xem thêm '+Math.min(12,Math.max(0,data.count-data.items.length))+' mẫu ↓'}</button>}
 {detailId&&<dialog ref={dialog} className="sf-dialog sd-dialog" aria-labelledby="lb3-detail-name" onCancel={()=>setDetailId('')} onClick={e=>{if(e.target===e.currentTarget)setDetailId('')}}><button className="sf-close" onClick={()=>setDetailId('')} aria-label="Đóng chi tiết">×</button>{!detail?.item?<div className="sf-loading"><h2 id="lb3-detail-name">{detailError||'Đang mở mẫu phối…'}</h2></div>:<div className="sf-detail-main"><div className="sd-detail-photo"><LoadingImage src={detail.item.image} width="600" height="600" alt={detail.item.name} loading="eager"/></div><div><h2 id="lb3-detail-name">{detail.item.member||detail.item.name}</h2>{detail.variants.length>1&&<div className="sd-variants">{detail.variants.map(v=><button key={v.id} type="button" aria-pressed={v.id===detailId} onClick={()=>setDetailId(v.id)}><LoadingImage src={v.image} alt={v.member} width="90" height="90" loading="lazy"/><span>{v.member}</span></button>)}</div>}<p>{detail.item.base} · {detail.item.color}</p><p className="sd-price">{money(detail.item.price)} <small>Giá website</small></p>{!detail.item.available&&<p role="status">Chưa đủ tồn đã xác nhận để custom mẫu này.</p>}<div className="sd-actions">{detail.item.shopee_url&&<div className="sd-action-group"><a className="sd-shopee" href={detail.item.shopee_url} target="_blank" rel="noopener noreferrer">Đặt mẫu này ↗</a><small><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 13 3.4v3.8c0 3.1-2 5.4-5 7.3-3-1.9-5-4.2-5-7.3V3.4L8 1.5Z"/><path d="m5.6 7.8 1.6 1.6 3.3-3.3"/></svg>Thanh toán an toàn qua Shopee của PATCHIE</small></div>}<div className="sd-action-group"><button className="sf-custom" disabled={!detail.item.available} onClick={()=>custom(detail.item)}>Custom từ mẫu này →</button><small><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m8 1 1.6 5.2L15 8l-5.4 1.8L8 15 6.4 9.8 1 8l5.4-1.8L8 1Z"/></svg>Giữ mẫu gốc, đổi patch và bố cục theo gu bạn.</small></div></div></div></div>}</dialog>}
 </section>;
}
export default function LookbookV3({brand,category,landing,initial,initialFilters,initialError,initialDesign}){
 const c=lookCategory(category);
 return <main className="sf-page sf-page-look lb3-page"><SiteHeader brand={brand} active="/looks"/><section className={'ed-heading '+(!landing?'ed-heading-compact':'')}>{!landing&&<Link prefetch={false} href="/looks" className="ed-back">← Mẫu sẵn</Link>}<h1>{c?.name||(landing?'Mẫu sẵn':'Tất cả mẫu phối')}{landing&&<span className="ed-spark">✳</span>}</h1>{landing&&<p>Cảm hứng để tạo nên món đồ mang dấu ấn của bạn.</p>}</section><nav className="ed-nav" aria-label="Khám phá cửa hàng"><Link prefetch={false} href="/looks" aria-current={landing?'page':undefined}>Nhóm sản phẩm</Link><Link prefetch={false} href="/looks?view=all" aria-current={!category&&!landing&&!initialFilters?.collection?'page':undefined}>Tất cả mẫu phối</Link></nav>{landing?(initial?<Landing data={initial}/>:<p role="alert">{initialError}</p>):<Browse category={category} initial={initial} initialFilters={initialFilters} initialError={initialError} initialDesign={initialDesign}/>}<SiteFooter active="/looks"/></main>;
}
