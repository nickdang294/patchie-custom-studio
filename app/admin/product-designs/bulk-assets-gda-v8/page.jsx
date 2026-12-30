'use client';
import { useState } from 'react';

export default function DesignBulkAssets() {
  const [files,setFiles]=useState([]), [busy,setBusy]=useState(false), [logs,setLogs]=useState([]), [done,setDone]=useState(0);
  async function upload() {
    setBusy(true); setLogs([]); setDone(0);
    const all=files.slice().sort((a,b)=>a.name.localeCompare(b.name));
    let count=0;
    try {
      for(const f of all) {
        if(f.size>2500000) throw new Error(f.name+': lô quá lớn');
        const response=await fetch('/api/admin/product-designs/bulk-assets-gda-v8',{method:'POST',headers:{'Content-Type':'application/json'},body:await f.text()});
        const data=await response.json();
        const ok=(data.results||[]).filter(r=>r.ok).length;
        const failed=(data.results||[]).filter(r=>!r.ok);
        count+=ok; setDone(count);
        setLogs(prev=>[...prev,f.name+': '+ok+' ảnh thành công'+(failed.length?' / '+failed.length+' lỗi':'')]);
        if(!response.ok||failed.length) throw new Error(data.error||failed.map(x=>x.name+': '+x.error).join('; ')||'Upload không thành công.');
      }
      setLogs(prev=>[...prev,'Đã xử lý toàn bộ '+all.length+' lô. '+count+' ảnh. Có thể chạy lại nếu cần; không ghi đè.']);
    } catch(e){setLogs(prev=>[...prev,'LỖI: '+e.message]);}
    finally{setBusy(false);}
  }
  return <main className="admin-shell">
    <header className="admin-top"><a href="/admin/product-designs">← Mẫu phối sẵn</a></header>
    <div className="admin-heading"><div><small>PATCHIE STUDIO</small><h1>Nhập ảnh mẫu phối GDA V8</h1></div></div>
    <section className="admin-card" style={{display:'grid',gap:16,maxWidth:800}}>
      <p>DESIGN-20261230-GDA-08 — Chỉ nhận 140 ảnh đã duyệt, không ghi đè, không chỉnh giá hoặc tồn kho. Chọn các file JSON lô GDA V8 đã chuẩn bị.</p>
      <label>File lô GDA V8<input type="file" accept=".json,application/json" multiple disabled={busy} onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>
      <p>{files.length} lô đã chọn</p>
      <button className="button" disabled={!files.length||busy} onClick={upload}>{busy?'Đang tải…':'Upload ảnh GDA V8'}</button>
      <p role="status">{done}/140 ảnh đã xử lý</p>
      <progress max={140} value={done}/>
      <pre style={{whiteSpace:'pre-wrap'}}>{logs.join('\n')}</pre>
    </section>
  </main>;
}
