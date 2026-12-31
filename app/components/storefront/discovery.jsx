'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import LoadingImage from './loading-image';
import {filterPatches,filterDesigns,groupDesigns,listingUrl} from '@/lib/discovery.mjs';
import './discovery.css';
const money=n=>Number(n).toLocaleString('vi-VN')+'đ';
const uniq=a=>[...new Set(a.filter(Boolean))];
const empty={collection:'',band:'',base:'',query:'',color:'',size:'',price:'',sort:'default',inStock:false};
function Chips({items,value,onChange,label}){return <div className="sd-chips" aria-label={label}>{items.map(x=><button type="button" key={x.id} aria-pressed={value===x.id} onClick={()=>onChange(x.id)}>{x.name}</button>)}</div>;}
export default function Discovery({kind,initial,error:initialError}){
 const isPatch=kind==='collection';
 const [data,setData]=useState(initial),[error,setError]=useState(initialError||''),[f,setF]=useState(empty),[limit,setLimit]=useState(24),[selected,setSelected]=useState(null),[variant,setVariant]=useState(''),[busy,setBusy]=useState(false);
 const dlg=useRef(null),main=useRef(null),previous=useRef(null);
 const change=(key,value)=>{setF(old=>({...old,[key]:value,...(key==='collection'?{band:'',base:''}:{})}));setLimit(24);};
 useEffect(()=>{const q=new URLSearchParams(location.search),collection=q.get('bst')||'',patch=q.get('patch'),design=q.get('design');if(collection)setF(o=>({...o,collection}));if(isPatch&&patch)setSelected(patch);if(!isPatch&&design){const d=initial?.designs.find(x=>x.id===design);if(d){setSelected(d.listingKey);setVariant(d.id);}}},[]);
 async function reload(){setBusy(true);setError('');try{const r=await fetch('/api/discovery',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setData(d);}catch(e){setError(e.message);}finally{setBusy(false);}}
 const collections=(data?.collections||[]).filter(c=>isPatch?c.patchCount:c.designCount);
 const patches=useMemo(()=>filterPatches(data?.patches||[],f),[data,f]);
 const designs=useMemo(()=>filterDesigns(data?.designs||[],f),[data,f]);
 const parents=useMemo(()=>groupDesigns(designs),[designs]);
 const allParents=useMemo(()=>groupDesigns(data?.designs||[]),[data]);
 const scoped=(data?.designs||[]).filter(d=>!f.collection||d.collections.includes(f.collection));
 const bands=uniq(scoped.map(d=>d.band)),bases=uniq(scoped.map(d=>d.base));
 const card=allParents.find(d=>d.id===selected),item=isPatch?data?.patches.find(p=>p.id===selected):card?.variants.find(d=>d.id===variant)||card?.variants[0];
 useEffect(()=>{if(!item||!dlg.current)return;const previousOverflow=document.documentElement.style.overflow;previous.current=document.activeElement;dlg.current.showModal();document.documentElement.style.overflow='hidden';return()=>{document.documentElement.style.overflow=previousOverflow;previous.current?.focus?.();};},[Boolean(item)]);
 function custom(){if(!item?.available)return;try{sessionStorage.setItem('patchie-workshop-incoming',JSON.stringify({id:item.id,discovery:isPatch?'patch':'design'}));location.assign('/?from=storefront');}catch{setError('Trình duyệt chưa cho lưu mẫu.');}}
 function chooseCollection(id){change('collection',id);setTimeout(()=>main.current?.scrollIntoView({behavior:'smooth',block:'start'}),0);}
 const photo=(url,name,props={})=>url?<LoadingImage src={url} alt={name} width="480" height="480" loading="lazy" {...props}/>:<span className="sd-noimage">Ảnh đang cập nhật</span>;
 if(!data)return <section className="sd-shell"><p role="alert">{error||'Đang tải BST...'}</p><button onClick={reload} disabled={busy}>Thử lại</button></section>;
 return <section className="sd-shell">
 <div className="sd-section-head"><h2>Khám phá bộ sưu tập</h2><button onClick={()=>chooseCollection('')}>Xem tất cả ↗</button></div>
 <div className="sd-collections">{collections.map((c,i)=><button key={c.id} className={'sd-collection tone-'+i%4} aria-pressed={f.collection===c.id} onClick={()=>chooseCollection(c.id)}><div>{photo(c.image,c.name)}</div><span><strong>{c.name}</strong><small>{isPatch?c.patchCount+' patch':c.designCount+' mẫu phối'} · Khám phá ↗</small></span></button>)}</div>
 <div ref={main} className="sd-controls">
 <div className="sd-section-head"><h2>{collections.find(c=>c.id===f.collection)?.name||(isPatch?'Tất cả patch':'Tất cả mẫu phối')}</h2><button onClick={()=>{setF(empty);setLimit(24);}}>Đặt lại</button></div>
 <label className="sd-search"><span aria-hidden="true">⌕</span><input type="search" value={f.query} onChange={e=>change('query',e.target.value)} placeholder={isPatch?'Tìm tên hoặc chủ đề patch…':'Tìm nhóm nhạc, thành viên…'} aria-label="Tìm sản phẩm"/></label>
 {!isPatch?<><Chips label="Nhóm nhạc" value={f.band} onChange={v=>change('band',v)} items={[{id:'',name:'Tất cả nhóm'},...bands.map(b=>({id:b,name:b}))]}/><Chips label="Loại sản phẩm" value={f.base} onChange={v=>change('base',v)} items={[{id:'',name:'Tất cả base'},...bases.map(b=>({id:b,name:b}))]}/></>:<div className="sd-selects"><label>Màu<select value={f.color} onChange={e=>change('color',e.target.value)}><option value="">Tất cả</option>{uniq(data.patches.flatMap(p=>p.colors)).map(c=><option key={c}>{c}</option>)}</select></label><label>Kích thước<select value={f.size} onChange={e=>change('size',e.target.value)}><option value="">Tất cả</option>{['Nhỏ','Vừa','Lớn'].map(c=><option key={c}>{c}</option>)}</select></label><label>Giá<select value={f.price} onChange={e=>change('price',e.target.value)}><option value="">Tất cả</option><option value="under10">Dưới 10k</option><option value="10to20">10–20k</option><option value="over20">Trên 20k</option></select></label><label className="sd-check"><input type="checkbox" checked={f.inStock} onChange={e=>change('inStock',e.target.checked)}/> Còn hàng</label></div>}
 <div className="sd-results"><span role="status">{isPatch?patches.length+' patch':parents.length+' sản phẩm · '+designs.length+' mẫu phối'}</span><label><span className="sd-sr">Sắp xếp</span><select value={f.sort} onChange={e=>change('sort',e.target.value)}><option value="default">Mặc định</option><option value="new">Mới nhất</option><option value="price-asc">Giá thấp đến cao</option><option value="price-desc">Giá cao đến thấp</option></select></label></div>
 </div>
 {error&&<p role="alert">{error}</p>}
 <div className={'sd-grid '+(isPatch?'sd-patches':'')}>{(isPatch?patches:parents).slice(0,limit).map(x=>{const v=isPatch?x:x.variants[0];return <button key={x.id} className="sd-product" onClick={()=>{setSelected(x.id);setVariant(v.id);}}><div className="sd-product-photo">{photo(v.image,isPatch?x.name:x.title)}</div><strong>{isPatch?x.name:x.title}</strong><small>{isPatch?(x.width&&x.height?x.width+' × '+x.height+' cm':''):(x.variants.length+' mẫu phối')}</small><span>{isPatch?money(x.price):'Từ '+money(Math.min(...x.variants.map(p=>p.price)))}</span>{isPatch&&!x.available&&<small>Chưa khả dụng</small>}</button>;})}</div>
 {!(isPatch?patches:parents).length&&<div className="sf-empty"><h3>Không tìm thấy mẫu phù hợp</h3><button onClick={()=>setF(empty)}>Xóa bộ lọc</button></div>}
 {(isPatch?patches:parents).length>limit&&<button className="sf-more" onClick={()=>setLimit(n=>n+24)}>Xem thêm ↓</button>}
 {item&&<dialog ref={dlg} className="sf-dialog sd-dialog" aria-labelledby="sd-detail-title" onCancel={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)setSelected(null);}}><button className="sf-close" onClick={()=>setSelected(null)} aria-label="Đóng chi tiết">×</button><div className="sf-detail-main"><div className="sd-detail-photo">{photo(item.image,item.name)}</div><div><h2 id="sd-detail-title">{isPatch?item.name:card.title}</h2>{!isPatch&&<><div className="sd-variants">{card.variants.map(v=><button key={v.id} aria-pressed={v.id===item.id} onClick={()=>setVariant(v.id)}>{photo(v.image,v.member)}<span>{v.member}</span></button>)}</div><p>{item.member} · {item.color}</p></>}{isPatch&&<p>{item.width} × {item.height} cm</p>}<p className="sd-price">{money(item.price)} <small>Giá website</small></p>{!item.available&&<p role="status">Chưa đủ tồn đã xác nhận để custom mẫu này.</p>}
 <div className="sd-actions">{listingUrl(item.shopee_url)&&<a className="sd-shopee" href={listingUrl(item.shopee_url)} target="_blank" rel="noopener noreferrer">Mua trên Shopee ↗</a>}<button className="sf-custom" disabled={!item.available} onClick={custom}>{isPatch?'Thử phối patch này':'Custom từ mẫu này'} →</button></div>
 {isPatch&&item.designs.length>0&&<section className="sf-related"><h3>Mẫu phối sử dụng patch này</h3><div>{item.designs.map(d=><a key={d.id} href={'/looks?design='+encodeURIComponent(d.id)}>{photo(d.image,d.member)}<span>{d.member} · {d.base}</span></a>)}</div></section>}
 </div></div></dialog>}
 </section>;
}
