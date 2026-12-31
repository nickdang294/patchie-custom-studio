'use client';
import {useEffect,useState,useRef} from 'react';
import {createBrowserClient} from '@supabase/ssr';
import './assets.css';

const kinds={base:'Base',patch:'Patch',shopee:'Shopee',marketing:'Marketing',other:'Khác'};
const roles={front:'Mặt trước',back:'Mặt sau',thumbnail:'Thumbnail',image:'Ảnh patch',listing:'Ảnh listing',social:'Ảnh social',other:'Khác'};
const states={pending_review:'Chờ duyệt',approved:'Đã duyệt',published:'Đang trên web',catalogued:'Catalog chưa công khai',archived:'Lưu trữ'};
const blank={kind:'base',catalog_id:'',sku:'',name:'',role:'front',drive:'',notes:''};
const drivePattern=/^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+(?:\/view)?(?:\?.*)?$/;
const formatBytes=n=>n===null||n===undefined?'—':n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
const fmtDate=d=>d?new Date(d).toLocaleDateString('vi-VN'):'—';
const driveState=a=>a.drive_verified_at?'verified':a.drive_url?'linked':'missing';
const driveLabel={verified:'Drive đã đối chiếu',linked:'Drive chưa kiểm chứng',missing:'Chưa có link Drive'};
function Preview({db,asset}){
 const [src,setSrc]=useState(''),[bad,setBad]=useState(false),[dims,setDims]=useState(null);
 useEffect(()=>{let alive=true;setBad(false);setDims(null);setSrc('');
 if(!asset.storage_exists)return;
 if(asset.storage_bucket==='patch-assets')setSrc(asset.catalog_url||db.storage.from(asset.storage_bucket).getPublicUrl(asset.storage_path).data.publicUrl);
 else if(asset.storage_bucket==='patchie-asset-review')db.storage.from(asset.storage_bucket).createSignedUrl(asset.storage_path,900).then(({data,error})=>{if(alive){if(error)setBad(true);else setSrc(data.signedUrl)}});
 return()=>{alive=false};},[db,asset.id,asset.catalog_url,asset.storage_bucket,asset.storage_path,asset.storage_exists]);
 return <div className="pa-preview">{src&&!bad?<img src={src} alt={asset.item_name+' '+(roles[asset.asset_role]||asset.asset_role)} onError={()=>setBad(true)} onLoad={e=>setDims([e.currentTarget.naturalWidth,e.currentTarget.naturalHeight])} loading="lazy"/>:<span>{bad?'Không tải được ảnh':asset.storage_exists?'Đang tải…':'Chưa có file'}</span>}{(asset.width_px&&asset.height_px||dims)&&<small>{asset.width_px||dims[0]} × {asset.height_px||dims[1]} px</small>}</div>
}
async function dimensions(file){const url=URL.createObjectURL(file);try{return await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve([img.naturalWidth,img.naturalHeight]);img.onerror=()=>reject(Error('File không phải ảnh hợp lệ'));img.src=url})}finally{URL.revokeObjectURL(url)}}
export default function Assets(){
 const [db,setDb]=useState(null),[status,setStatus]=useState('Đang kiểm tra quyền…'),[rows,setRows]=useState([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[kind,setKind]=useState(''),[review,setReview]=useState(''),[sync,setSync]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(0),[form,setForm]=useState(null),[file,setFile]=useState(null),[edit,setEdit]=useState(null);
 const uploadRef=useRef(null),flight=useRef(false);
 async function rpc(c,name,args){const {data,error}=await c.rpc(name,args);if(error)throw Error(error.message);return data}
 async function load(c){let all=[];for(let start=0;;start+=500){const {data,error}=await c.rpc('patchie_asset_list').range(start,start+499);if(error)throw Error(error.message);all.push(...data.map(x=>({...x.asset,storage_exists:x.storage_exists})));if(data.length<500)break}return all}
 useEffect(()=>{let alive=true;(async()=>{const c=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);const {data:{user}}=await c.auth.getUser();if(!user)throw Error('Cần đăng nhập tài khoản quản trị.');if(!await rpc(c,'is_patchie_admin'))throw Error('Tài khoản không có quyền quản lý thư viện ảnh.');await rpc(c,'patchie_asset_sync');const assets=await load(c);if(alive){setDb(c);setRows(assets);setStatus('ready')}})().catch(e=>{if(alive)setStatus(e.message)});return()=>{alive=false}},[]);
 async function run(fn){if(flight.current||!db)return;flight.current=true;setBusy(true);setMessage('');setError('');try{await fn();setRows(await load(db))}catch(e){setError(e.message||'Có lỗi, vui lòng thử lại.')}finally{setBusy(false);flight.current=false}}
 const filtered=rows.filter(a=>(!kind||kind===a.kind)&&(!review||review===a.review_state)&&(!sync||(sync==='noStorage'?!a.storage_exists:sync===driveState(a)))&&[a.sku,a.item_name,a.catalog_id,a.asset_role,a.storage_path].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const totalPages=Math.max(1,Math.ceil(filtered.length/24)),p=Math.min(page,totalPages-1);
 const counts=[['Tổng ảnh',rows.length],['Có file Supabase',rows.filter(a=>a.storage_exists).length],['Đã đối chiếu Drive',rows.filter(a=>a.drive_verified_at).length],['Chưa có link Drive',rows.filter(a=>!a.drive_url).length]];
 const setFilter=setter=>e=>{setter(e.target.value);setPage(0)};
 const change=(k,v)=>setForm(f=>({...f,[k]:v}));
 function startUpload(){setForm({...blank});setFile(null);setEdit(null);uploadRef.current=null}
 async function saveUpload(e){e.preventDefault();await run(async()=>{
  if(!file||!['image/webp','image/png','image/jpeg'].includes(file.type)||file.size>4194304)throw Error('Chọn ảnh WebP, PNG hoặc JPEG tối đa 4 MB.');
  if(!drivePattern.test(form.drive.trim()))throw Error('Dán link file Google Drive (không phải link thư mục).');
  const [w,h]=await dimensions(file);let path=uploadRef.current?.file===file?uploadRef.current.path:null;
  if(!path){path=crypto.randomUUID()+'.'+({ 'image/webp':'webp','image/png':'png','image/jpeg':'jpg'}[file.type]);const {error}=await db.storage.from('patchie-asset-review').upload(path,file,{contentType:file.type,upsert:false});if(error)throw Error(error.message);uploadRef.current={file,path}}
  await rpc(db,'patchie_asset_register',{p_kind:form.kind,p_catalog_id:form.catalog_id.trim(),p_sku:(form.sku||form.catalog_id).trim(),p_name:form.name.trim(),p_role:form.role,p_path:path,p_drive_url:form.drive.trim(),p_width:w,p_height:h,p_notes:form.notes});
  uploadRef.current=null;setForm(null);setFile(null);setMessage('Đã lưu file riêng tư và tạo phiên bản chờ duyệt. Không đăng lên website.');
 })}
 function startEdit(a){setForm(null);setEdit({...a,drive_url:a.drive_url||''})}
 function updateEdit(k,v){setEdit(f=>({...f,[k]:v}))}
 async function saveEdit(e){e.preventDefault();await run(async()=>{if(edit.drive_url.trim()&&!drivePattern.test(edit.drive_url.trim()))throw Error('Link Drive không hợp lệ.');await rpc(db,'patchie_asset_edit',{p_id:edit.id,p_drive_url:edit.drive_url,p_notes:edit.notes,p_review_state:edit.review_state});setEdit(null);setMessage('Đã cập nhật thông tin ảnh.')})}
 return <main className="pa-shell"><header className="pa-head"><div><a href="/admin/patchie-os" className="pa-back">← Tồn kho & đơn hàng</a><h1>Thư viện ảnh</h1><p>Quản lý ảnh gốc trên Drive và file đã lưu trên Supabase theo SKU, loại ảnh và phiên bản.</p></div>{status==='ready'&&<div className="pa-actions"><button disabled={busy} onClick={()=>run(async()=>{await rpc(db,'patchie_asset_sync');setMessage('Đã đối chiếu catalog. Không upload trùng ảnh.')})}>Đồng bộ catalog</button><a href="/admin/patchie-os/assets/bulk" className="pa-primary">Bulk ảnh Shopee</a><button disabled={busy} className="pa-primary" onClick={startUpload}>+ Lưu ảnh mới</button></div>}</header>
 {status!=='ready'?<div className="pa-panel" role="status">{status} <a href="/admin">Về trang quản trị</a></div>:<>
 <div className="pa-stats">{counts.map(([label,n])=><div key={label}><small>{label}</small><strong>{n}</strong></div>)}</div>
 {message&&<p role="status" className="pa-success">{message}</p>}{error&&<p role="alert" className="pa-error">{error}</p>}
 {form&&<form className="pa-panel pa-form" onSubmit={saveUpload}><h2>Lưu ảnh mới vào Supabase</h2><p>Ảnh được giữ riêng tư, không thay đổi catalog. Đính kèm link bản Drive đã có.</p><div className="pa-formgrid">
 <label>Loại<select value={form.kind} onChange={e=>change('kind',e.target.value)}>{Object.entries(kinds).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
 <label>ID sản phẩm / mã bộ ảnh<input required maxLength={300} value={form.catalog_id} onChange={e=>change('catalog_id',e.target.value)} placeholder="ID catalog hoặc mã bộ ảnh"/></label>
 <label>SKU<input maxLength={300} value={form.sku} onChange={e=>change('sku',e.target.value)}/></label>
 <label>Tên ảnh / sản phẩm<input required maxLength={300} value={form.name} onChange={e=>change('name',e.target.value)}/></label>
 <label>Vai trò<select value={form.role} onChange={e=>change('role',e.target.value)}>{Object.entries(roles).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
 <label>File ảnh (tối đa 4 MB)<input required type="file" accept="image/webp,image/png,image/jpeg" onChange={e=>{setFile(e.target.files[0]||null);uploadRef.current=null}}/></label>
 <label className="pa-wide">Link file Drive<input type="url" required value={form.drive} onChange={e=>change('drive',e.target.value)} placeholder="https://drive.google.com/file/d/…/view"/></label>
 <label className="pa-wide">Ghi chú<textarea maxLength={2000} value={form.notes} onChange={e=>change('notes',e.target.value)}/></label></div><div className="pa-actions"><button type="submit" disabled={busy} className="pa-primary">{busy?'Đang lưu…':'Lưu chờ duyệt'}</button><button type="button" disabled={busy} onClick={()=>setForm(null)}>Đóng</button></div></form>}
 {edit&&<form className="pa-panel pa-form" onSubmit={saveEdit}><h2>{edit.sku} · {roles[edit.asset_role]||edit.asset_role} · v{edit.version}</h2><div className="pa-formgrid"><label className="pa-wide">Link file Drive<input type="url" value={edit.drive_url} onChange={e=>updateEdit('drive_url',e.target.value)}/></label>
 <label>Trạng thái<select disabled={!!edit.catalog_url} value={edit.review_state} onChange={e=>updateEdit('review_state',e.target.value)}>{Object.entries(states).filter(([k])=>!edit.catalog_url?['pending_review','approved','archived'].includes(k):true).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>
 <label className="pa-wide">Ghi chú<textarea maxLength={2000} value={edit.notes} onChange={e=>updateEdit('notes',e.target.value)}/></label></div><p>Thay link Drive sẽ đặt lại trạng thái đối chiếu. Duyệt ảnh không tự động xuất bản.</p><div className="pa-actions"><button type="submit" disabled={busy} className="pa-primary">Lưu</button><button type="button" disabled={busy} onClick={()=>setEdit(null)}>Đóng</button></div></form>}
 <div className="pa-filters"><label>Tìm kiếm<input placeholder="Tên, SKU, tên file…" value={query} onChange={setFilter(setQuery)}/></label><label>Loại<select value={kind} onChange={setFilter(setKind)}><option value="">Tất cả</option>{Object.entries(kinds).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label><label>Trạng thái<select value={review} onChange={setFilter(setReview)}><option value="">Tất cả</option>{Object.entries(states).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label><label>Đồng bộ<select value={sync} onChange={setFilter(setSync)}><option value="">Tất cả</option>{Object.entries(driveLabel).map(([k,n])=><option key={k} value={k}>{n}</option>)}<option value="noStorage">Chưa có file Supabase</option></select></label></div>
 <div className="pa-result"><b>{filtered.length} ảnh</b><span>Trang {p+1} / {totalPages}</span></div>
 <div className="pa-grid">{filtered.slice(p*24,p*24+24).map(a=><article className="pa-card" key={a.id}><Preview db={db} asset={a}/><div className="pa-body"><div className="pa-title">{a.item_name}</div><small className="pa-sku">{a.sku}</small><div className="pa-tags"><span>{roles[a.asset_role]||a.asset_role} · v{a.version}</span><span className={a.review_state==='published'?'pa-green':''}>{states[a.review_state]}</span></div><div className="pa-meta">{formatBytes(a.file_bytes)} · {fmtDate(a.created_at)}</div><div className="pa-status"><span className={a.storage_exists?'pa-green':'pa-warn'}>{a.storage_exists?'✓ Supabase':'Chưa có file Supabase'}</span><span className={driveState(a)==='verified'?'pa-green':'pa-warn'}>{driveLabel[driveState(a)]}</span></div><div className="pa-linkrow">{a.drive_url&&<a href={a.drive_url} target="_blank" rel="noreferrer">Drive ↗</a>}{a.catalog_url&&a.storage_exists&&<a href={a.catalog_url} target="_blank" rel="noreferrer">Ảnh web ↗</a>}<button disabled={busy} onClick={()=>startEdit(a)}>Sửa thông tin</button></div></div></article>)}</div>
 {!filtered.length&&<div className="pa-panel">Không có ảnh phù hợp.</div>}<div className="pa-pagination"><button disabled={p===0} onClick={()=>setPage(p-1)}>Trước</button><span>{p+1} / {totalPages}</span><button disabled={p+1>=totalPages} onClick={()=>setPage(p+1)}>Sau</button></div>
 </>}</main>
}
