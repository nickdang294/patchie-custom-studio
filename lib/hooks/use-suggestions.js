'use client';
import {useCallback,useEffect,useRef,useState} from 'react';

// A request belongs to the exact base + selected patches + most recently
// added patch. Show no stale recommendations while a new selection resolves.
export function useSuggestions({productId,placed}){
  const signature=[...new Set(placed.map(item=>String(item.patchId)))].sort().join(',');
  const anchorPatchId=String(placed.at(-1)?.patchId||'');
  const key=JSON.stringify([productId,signature,anchorPatchId]);
  const latest=useRef(null);
  latest.current={key,productId,signature,anchorPatchId};
  const [snapshot,setSnapshot]=useState({key:'',designs:[],error:''});
  const [loadingKey,setLoadingKey]=useState('');
  const controller=useRef(null),generation=useRef(0),inFlight=useRef('');

  const refreshDesigns=useCallback(async()=>{
    const context=latest.current;
    if(!context.signature||inFlight.current===context.key)return;
    controller.current?.abort();
    const abort=new AbortController();controller.current=abort;
    const token=++generation.current;
    inFlight.current=context.key;
    setLoadingKey(context.key);
    setSnapshot({key:'',designs:[],error:''});
    try{
      const response=await fetch(`/api/product-designs?productId=${encodeURIComponent(context.productId)}&patchIds=${encodeURIComponent(context.signature)}&anchorPatchId=${encodeURIComponent(context.anchorPatchId)}`,{cache:'no-store',signal:abort.signal});
      if(!response.ok)throw new Error('Không tải được mẫu phối.');
      const data=await response.json();
      if(!Array.isArray(data.items))throw new Error('Dữ liệu mẫu phối không hợp lệ.');
      if(token!==generation.current||latest.current.key!==context.key)return;
      // Defensively reject filler rows, including an older backend response.
      const designs=data.items.filter(d=>d.available!==false&&Number(d.match_count)>0&&Array.isArray(d.placements)&&d.placements.some(p=>String(p.patch_id)===context.anchorPatchId));
      setSnapshot({key:context.key,designs,error:''});
    }catch(e){
      if(e?.name!=='AbortError'&&token===generation.current&&latest.current.key===context.key)setSnapshot({key:context.key,designs:[],error:'Chưa tải được mẫu phối. Bạn thử lại nhé.'});
    }finally{
      if(token===generation.current){inFlight.current='';setLoadingKey('');}
    }
  },[]);

  useEffect(()=>{
    controller.current?.abort();generation.current++;inFlight.current='';setLoadingKey('');
    if(signature)refreshDesigns();
    else setSnapshot({key:'',designs:[],error:''});
    return ()=>{controller.current?.abort();generation.current++;inFlight.current='';};
  },[key,signature,refreshDesigns]);

  const current=snapshot.key===key;
  const loading=Boolean(signature&&(loadingKey===key||!current));
  const resolved=Boolean(signature&&current&&loadingKey!==key);
  return {
    productDesigns:resolved?snapshot.designs:[],loading,error:current?snapshot.error:'',
    resolved,signature,anchorPatchId,refreshDesigns,
    canRefreshDesigns:Boolean(signature&&!loading&&snapshot.error),
  };
}
