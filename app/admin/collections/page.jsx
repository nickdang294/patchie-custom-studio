'use client';
import {useEffect,useState} from 'react';
import '../../components/storefront/admin.css';
import './collections.css';
const api='/api/admin/collections';
const empty={id:'',name:'',active:true,sort:0,image:'',patchIds:[],designIds:[]};
async function request(options){const r=await fetch(api,{cache:'no-store',...options}),d=await r.json();if(!r.ok)throw Error(d.error);return d;}
export default function Collections(){
 const [patchLinkQuery,setPatchLinkQuery]=useState(''),[data,setData]=useState(null),[config,setConfig]=useState({collections:[],links:{}}),[form,setForm]=useState(empty),[query,setQuery]=useState(''),[tab,setTab]=useState('collections'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function load(){const d=await request();setData(d);setConfig(d.config);}
 useEffect(()=>{load().catch(e=>setMessage(e.message));},[]);
 const merged=data?[...new Map([...data.collections,...config.collections].map(c=>[c.id,c])).values()].sort((a,b)=>a.sort-b.sort):[];
 function edit(c){const saved=config.collections.find(x=>x.id===c.id);setForm(saved||{...empty,id:c.id,name:c.name,active:c.active,sort:c.sort});setQuery('');}
 function toggle(k,id){setForm(f=>({...f,[k]:f[k].includes(id)?f[k].filter(x=>x!==id):[...f[k],id]}));}
 async function save(next){setBusy(true);try{const d=await request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:data.version,config:next})});setConfig(d.config);setData(old=>({...old,version:d.version}));await load();setMessage('Đã lưu. Website đọc cấu hình mới khi tải lại.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 function saveCollection(e){e.preventDefault();const c={...form,id:form.id||'custom:'+crypto.randomUUID()};save({...config,collections:[...config.collections.filter(x=>x.id!==c.id),c]});setForm(empty);}
 const allItems=data?[...data.patches.map(p=>({...p,type:'patchIds'})),...data.designs.map(p=>({...p,type:'designIds'}))]:[];
 const results=allItems.filter(p=>!query||p.name.toLowerCase().includes(query.toLowerCase())||p.id.toLowerCase().includes(query.toLowerCase())).slice(0,80);
 return <main className="admin-shell sa"><h1>Quản lý bộ sưu tập</h1><p>Thêm BST, chọn ảnh bìa và gán sản phẩm; không thay đổi giá hoặc tồn kho.</p>{message&&<p role="status">{message} {!data&&<a href="/admin">Đăng nhập admin</a>}</p>}
 <div className="cm-tabs"><button type="button" aria-pressed={tab==='collections'} onClick={()=>setTab('collections')}>Bộ sưu tập</button><button type="button" aria-pressed={tab==='links'} onClick={()=>setTab('links')}>Link listing Shopee</button></div>
 {data&&tab==='collections'&&<div className="cm-layout"><div className="admin-card"><button onClick={()=>setForm(empty)}>+ Tạo BST mới</button>{merged.map(c=><button className="cm-row" key={c.id} onClick={()=>edit(c)}><strong>{c.name}</strong><small>{c.active===false?'Đã ẩn':'Đang hiện'} · {c.patchCount??c.patchIds?.length??0} patch · {c.designCount??c.designIds?.length??0} mẫu</small></button>)}</div>
 <form className="admin-card sa-form" onSubmit={saveCollection}><fieldset disabled={busy}><label>Tên BST<input required maxLength={80} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Thứ tự<input type="number" value={form.sort} onChange={e=>setForm({...form,sort:Number(e.target.value)})}/></label><label className="sa-check"><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> Hiển thị BST</label>
 <p>BST mặc định tự lấy sản phẩm theo dữ liệu hiện có; có thể thêm sản phẩm sau. BST mới dùng danh sách được chọn.</p>
 {form.image&&<img className="cm-cover" src={form.image} alt="Ảnh bìa đã chọn"/>}<button type="button" onClick={()=>setForm({...form,image:''})}>Dùng ảnh đại diện tự động</button>
 <label>Tìm sản phẩm để thêm hoặc chọn ảnh bìa<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên hoặc mã SKU/design"/></label>
 <p>Đã thêm {form.patchIds.length} patch · {form.designIds.length} mẫu phối</p>
 <div className="cm-results">{results.map(p=><div className="cm-item" key={p.type+p.id}>{p.image&&<img src={p.image} alt="" loading="lazy"/>}<label><input type="checkbox" checked={form[p.type].includes(p.id)} onChange={()=>toggle(p.type,p.id)}/>{p.name}</label><button type="button" disabled={!p.image} onClick={()=>setForm({...form,image:p.image})}>Ảnh bìa</button></div>)}</div>
 <button className="button dark" type="submit">{busy?'Đang lưu…':'Lưu BST'}</button></fieldset></form></div>}
 {data&&tab==='links'&&<form className="admin-card" onSubmit={e=>{e.preventDefault();save(config);}}><p>Gắn link sản phẩm Shopee thực tế theo nhóm × base. Chỉ link hợp lệ mới hiện. Link riêng đã lưu cho biến thể được ưu tiên.</p><div className="cm-links">{data.listingGroups.map(g=><label key={g.id}>{g.title} · {g.variants.length} mẫu<input type="url" placeholder="https://shopee.vn/product/..." value={config.links[g.id]||''} onChange={e=>setConfig(c=>({...c,links:{...c.links,[g.id]:e.target.value}}))}/><small>{g.variants.filter(v=>v.shopee_url).length}/{g.variants.length} có link hiện tại</small></label>)}</div><h2>Link patch riêng</h2><label>Tìm patch<input value={patchLinkQuery} onChange={e=>setPatchLinkQuery(e.target.value)} placeholder="Nhập tên patch"/></label>{patchLinkQuery&&<div className="cm-links">{data.patches.filter(p=>p.name.toLowerCase().includes(patchLinkQuery.toLowerCase())).slice(0,30).map(p=><label key={p.id}>{p.name}<input type="url" value={config.links["patch|"+p.id]||""} onChange={e=>setConfig(c=>({...c,links:{...c.links,["patch|"+p.id]:e.target.value}}))}/></label>)}</div>}<button className="button dark" disabled={busy}>{busy?'Đang lưu…':'Lưu link Shopee'}</button></form>}
 </main>;
}
