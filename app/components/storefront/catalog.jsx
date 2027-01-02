'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import SiteHeader from '../site-header';
import SiteFooter from '../site-footer';
import {buyLabel} from '@/lib/storefront';
import {trackEvent} from '@/lib/analytics';
import ShopeeLink from './shopee-link';
import LoadingImage from './loading-image';
import './storefront.css';
import Discovery from './discovery';
import {lookCategory} from '@/lib/lookbook.mjs';
async function get(url,signal){const r=await fetch(url,{signal,cache:'no-store'}),b=await r.json();if(!r.ok)throw new Error(b.error||'Không tải được nội dung.');return b;}
export default function Catalog({kind,initial,initialGroup,brand,initialError,discovery,discoveryError,mode,collection,design,patch,base,category=''}){
 const [items,setItems]=useState(initial.items),[groups,setGroups]=useState(initial.groups),[group,setGroup]=useState(initialGroup),[more,setMore]=useState(initial.hasMore),[busy,setBusy]=useState(false),[error,setError]=useState(initialError),[selected,setSelected]=useState(null),[detail,setDetail]=useState(null),[detailError,setDetailError]=useState('');
 const dialog=useRef(null),request=useRef(null),version=useRef(0),scroll=useRef(0);
 const isPatch=kind==='collection',path=isPatch?'/patches':'/looks';
 const title=isPatch?'BST patch':'Mẫu sẵn';
 const collectionName=discovery?.collections?.find(c=>c.id===collection)?.name;
 const categoryName=lookCategory(category)?.name;
 const heading=categoryName|| (mode==='collections'?title:mode==='legacy'?(isPatch?'Bộ patch phối sẵn':'Ảnh cảm hứng'):collectionName||(isPatch?'Tất cả patch':'Tất cả mẫu phối'));
 const storageKey=`patchie-storefront-${kind}`;
 useEffect(()=>{try{const saved=JSON.parse(sessionStorage.getItem(storageKey));if(mode==='legacy'&&saved&&saved.group===initialGroup&&Date.now()-saved.time<300000){setItems(saved.items);setMore(saved.more);requestAnimationFrame(()=>window.scrollTo(0,saved.scroll||0));}}catch{};return()=>request.current?.abort();},[]);
 useEffect(()=>{const save=()=>{if(mode!=='legacy')return;try{sessionStorage.setItem(storageKey,JSON.stringify({items,more,group,time:Date.now(),scroll:window.scrollY}));}catch{}};window.addEventListener('pagehide',save);return()=>{save();window.removeEventListener('pagehide',save);};},[items,more,group]);
 async function load(nextGroup=group,append=false){request.current?.abort();const abort=new AbortController();request.current=abort;const token=++version.current;setBusy(true);setError('');if(!append){setGroup(nextGroup);setItems([]);setMore(false);const u=new URL(location.href);u.searchParams.set('view','legacy');nextGroup?u.searchParams.set('group',nextGroup):u.searchParams.delete('group');history.replaceState(null,'',u.pathname+u.search);}
  try{const data=await get(`/api/storefront?kind=${kind}&group=${encodeURIComponent(nextGroup)}&offset=${append?items.length:0}`,abort.signal);if(token!==version.current)return;setItems(prev=>append?[...prev,...data.items.filter(x=>!prev.some(p=>p.id===x.id))]:data.items);setGroups(data.groups);setMore(data.hasMore);}catch(e){if(e.name!=='AbortError')setError(e.message);}finally{if(token===version.current)setBusy(false);}}
 useEffect(()=>{if(!selected)return;const abort=new AbortController();setDetail(null);setDetailError('');get(`/api/storefront?id=${selected}`,abort.signal).then(result=>{setDetail(result);trackEvent('Storefront Detail Viewed',{item_id:String(result.item.id),kind:result.item.kind});}).catch(e=>{if(e.name!=='AbortError')setDetailError(e.message);});return()=>abort.abort();},[selected]);
 useEffect(()=>{if(!selected||!dialog.current)return;const previous=document.activeElement;dialog.current.showModal();const overflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';return()=>{document.documentElement.style.overflow=overflow;previous?.focus?.({preventScroll:true});};},[Boolean(selected)]);
 function custom(){if(!detail)return;try{sessionStorage.setItem('patchie-workshop-incoming',JSON.stringify({id:detail.item.id}));trackEvent('Storefront Custom Clicked',{item_id:String(detail.item.id),kind:detail.item.kind});location.assign('/?from=storefront');}catch{setDetailError('Trình duyệt chưa cho lưu mẫu. Hãy cho phép bộ nhớ trang rồi thử lại.');}}
 const item=detail?.item;
 return <main className={`sf-page sf-page-${kind}`}><SiteHeader brand={brand} active={kind==='collection'?'/patches':'/looks'}/>
 <section className={"ed-heading "+(mode!=='collections'?'ed-heading-compact':'')}>
 {(collectionName||categoryName)&&<Link href={path} className="ed-back">← {title}</Link>}
 <h1>{heading}{mode==='collections'&&<span className="ed-spark">✳</span>}</h1>
 {mode==='collections'&&<p>{isPatch?'Từng chiếc patch nhỏ, một chút cá tính riêng.':'Cảm hứng để tạo nên món đồ mang dấu ấn của bạn.'}</p>}
 </section>
 <nav className="ed-nav" aria-label="Khám phá cửa hàng">
 <Link href={path} aria-current={mode==='collections'?'page':undefined}>{isPatch?'Khám phá BST':'Nhóm sản phẩm'}</Link>
 <Link href={path+'?view=all'} aria-current={mode==='all'&&!collectionName&&!category?'page':undefined}>{isPatch?'Tất cả patch':'Tất cả mẫu phối'}</Link>
 {isPatch&&<Link href={path+'?view=legacy'} aria-current={mode==='legacy'?'page':undefined}>Bộ patch</Link>}
 </nav>
 {mode!=='legacy'?<Discovery kind={kind} initial={discovery} error={discoveryError} mode={mode} initialCollection={collection} initialDesign={design} initialPatch={patch} initialBase={base} category={category}/>:<>
 <div className="sf-filters" aria-label="Lọc theo nhóm">{[{id:'',name:'Tất cả'},...groups].map(g=><button key={g.id} type="button" aria-pressed={group===g.id} onClick={()=>load(g.id)}>{g.name}</button>)}</div>
 {error&&<p role="alert">{error} <button onClick={()=>load(group,items.length>0)}>Thử lại</button></p>}
 <section className="sf-grid" aria-label={title} aria-busy={busy}>{items.map((entry,i)=><button type="button" className="sf-card" key={entry.id} onClick={()=>{scroll.current=window.scrollY;setSelected(entry.id);}}><div className="sf-card-image"><LoadingImage src={entry.thumbnail_url} alt={entry.name} width="560" height="560" loading={i<2?'eager':'lazy'} fetchPriority={i===0?'high':'auto'} decoding="async"/></div><div className="sf-card-caption"><h2>{entry.name}</h2><span aria-hidden="true">↗</span></div><small>{kind==='collection'?'Khám phá bộ này':'Xem mẫu phối'}</small></button>)}</section>
 {!items.length&&!busy&&!error&&<div className="sf-empty"><span>✿</span><h2>Một chút xinh đang được chuẩn bị</h2><p>{group?'Nhóm này chưa có nội dung. Bạn xem nhóm khác nhé.':'Patchie sẽ cập nhật những bộ và mẫu mới tại đây.'}</p><Link href="/">Thử tự phối trước nha →</Link></div>}
 {busy&&<p className="sf-load-status" role="status">Đang gom những món xinh…</p>}{more&&!busy&&<button className="sf-more" onClick={()=>load(group,true)}>Xem thêm 12 {kind==='collection'?'bộ':'mẫu'} ↓</button>}
 {selected&&<dialog ref={dialog} className="sf-dialog" aria-labelledby="sf-detail-title" onCancel={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)setSelected(null);}}><button className="sf-close" onClick={()=>setSelected(null)} aria-label="Đóng chi tiết">×</button>{!detail?<div className="sf-loading"><h2 className={!detailError?"sf-load-status":undefined} id="sf-detail-title">{detailError||'Đang mở một chút xinh…'}</h2>{detailError&&<button onClick={()=>{setSelected(null);}}>Quay lại</button>}</div>:<><div className="sf-detail-main"><LoadingImage className="sf-detail-image" src={item.image_url} alt={item.name} width="1200" height="1200"/><div><small>{item.kind==='collection'?'BỘ PATCH CỐ ĐỊNH':'GÓC PHỐI XINH'}</small><h2 id="sf-detail-title">{item.name}</h2><p className="sf-description">{item.description}</p><p className="sf-includes">{item.kind==='collection'?(item.includes_base?'Bộ gồm patch và phôi như mô tả.':'Bộ chỉ gồm patch, không kèm phôi.'):(item.sale_type==='patch_set'?'Link mua bộ patch trong hình, không phải toàn bộ thành phẩm.':item.sale_type==='base'?'Link mua phôi, không bao gồm patch trang trí.':'Link mua mẫu thành phẩm có sẵn.')}</p>
 {item.kind==='collection'&&<><h3>Trong bộ có gì?</h3><div className="sf-patch-list">{item.patch_items.map(p=>{const patch=detail.patches.find(x=>x.id===p.patch_id);return <div key={p.patch_id}>{patch&&<LoadingImage src={patch.thumbnail_url||patch.image_url} alt="" width="60" height="60" loading="lazy"/>}<span>{patch?.name||'Patch đang cập nhật'}<small>× {p.quantity}</small></span></div>;})}</div></>}
 {detailError&&<p role="alert">{detailError}</p>}</div></div>
 <div className="sf-detail-actions"><div className="sf-action-group"><ShopeeLink className="sf-buy" url={item.shopee_url} id={item.id} kind={item.kind} location="storefront_detail">{buyLabel(item)}</ShopeeLink><small>Thanh toán an toàn qua Shopee của PATCHIE</small></div>{(item.kind==='collection'||detail.design)&&<div className="sf-action-group"><button className="sf-custom" onClick={custom}>{item.kind==='collection'?'Tự phối từ bộ này':'Custom từ mẫu này'} →</button><small>{item.kind==='collection'?'Bắt đầu từ các patch trong bộ, rồi phối theo gu bạn.':'Giữ mẫu gốc, đổi patch và bố cục theo gu bạn.'}</small></div>}</div>
 {(detail.related||detail.relatedLooks.length>0)&&<section className="sf-related"><h3>{detail.related?'Bộ patch liên quan':'Phối xinh cùng bộ này'}</h3><div>{[...(detail.related?[detail.related]:[]),...detail.relatedLooks].map(x=><button key={x.id} onClick={()=>{setSelected(x.id);dialog.current?.scrollTo(0,0);}}><LoadingImage src={x.thumbnail_url} alt="" width="120" height="120" loading="lazy"/><span>{x.name}</span></button>)}</div></section>}</>}</dialog>}
 </>}
 <SiteFooter active={kind==='collection'?'/patches':'/looks'}/></main>;
}

