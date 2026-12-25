'use client';
import {useEffect,useRef} from 'react';

function DesignThumbnail({design}){
  if(design.preview){
    const preview=design.preview;
    return <span className="product-design-image" style={{containerType:'size'}}><span style={{position:'relative',display:'block',width:'min(100cqw, 100cqh)',height:'min(100cqw, 100cqh)'}}>
      <img key={preview.base_image_url} data-thumbnail-src={preview.base_image_url} alt="" decoding="async" fetchPriority="low" style={{position:'absolute',inset:0,width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',objectFit:'contain',pointerEvents:'none'}}/>
      {preview.items.map((item,i)=><img key={item.patch_id+'-'+i+'-'+item.image_url} data-thumbnail-src={item.image_url} alt="" decoding="async" fetchPriority="low" style={{position:'absolute',left:(item.x*100)+'%',top:(item.y*100)+'%',width:(item.width*100)+'%',height:(item.height*100)+'%',maxWidth:'none',maxHeight:'none',objectFit:'fill',transform:'translate(-50%,-50%) rotate('+item.rotation+'deg)',pointerEvents:'none'}}/>)}
    </span></span>;
  }
  return <span className="product-design-image">{design.thumbnail_url?<img key={design.thumbnail_url} data-thumbnail-src={design.thumbnail_url} alt="" loading="lazy" decoding="async" fetchPriority="low"/>:<span>Chưa có ảnh</span>}</span>;
}

function DesignCards({designs,loading,onPreview,active=true}){
  const strip=useRef(null);
  useEffect(()=>{
    if(!active||!strip.current)return;
    const images=[...strip.current.querySelectorAll('img[data-thumbnail-src]')];
    const load=img=>{if(img.getAttribute('src')!==img.dataset.thumbnailSrc)img.src=img.dataset.thumbnailSrc;};
    // The viewport and scroll-container clipping both apply. Hidden desktop
    // cards and thumbnails beyond the horizontal strip get no image URL yet.
    if(!('IntersectionObserver' in window)){images.forEach(load);return;}
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{if(entry.isIntersecting){load(entry.target);observer.unobserve(entry.target);}});
    },{rootMargin:'0px',threshold:0.01});
    images.forEach(img=>observer.observe(img));
    return()=>observer.disconnect();
  },[designs,active]);
  return <div ref={strip} className="product-design-strip">{designs.map(design=><button type="button" key={design.id} className="product-design-card" disabled={loading} onClick={()=>onPreview(design)}><DesignThumbnail design={design}/><b className="design-card-name" title={design.name}><i aria-hidden="true">✦</i><span>{design.name}</span></b></button>)}</div>;
}

export default function DesignSuggestions({mobile=false,active=true,loading,error,designs,onPreview,onRefresh,canRefresh}){
  const status=loading?'Đang tìm mẫu phối…':error?'Chưa tải được mẫu phối. Bấm thử lại nhé.':designs.length?'Đã tải gợi ý mẫu phối.':'Chưa có mẫu phối sẵn.';
  return <section className={`product-design-suggestions ${mobile?'mobile-product-design-suggestions':''}`}>
    <p className="design-suggestion-announcement" role="status">{status}</p>
    <div className="design-result-slot" aria-busy={loading}>
      {designs.length>0?<DesignCards designs={designs} loading={loading} onPreview={onPreview} active={active}/>:loading?<div className="design-skeleton" aria-hidden="true"><i/><i/></div>:!error?<p className="admin-help product-design-empty">Chưa có mẫu phối sẵn.</p>:null}
      {loading&&<div className="suggestion-status-overlay" aria-hidden="true"><b>Patchie đang tìm mẫu phối…</b></div>}
      {error&&!loading&&<div className="suggestion-error"><span>{error}</span><button type="button" onClick={onRefresh}>Thử lại</button></div>}
    </div>
    <button type="button" className="mobile-more-suggestions product-design-refresh" disabled={!canRefresh} onClick={onRefresh}>{loading?'Đang tìm mẫu phối…':error?'Thử lại gợi ý mẫu phối':'✦ Gợi ý thêm mẫu phối'}</button>
  </section>;
}

