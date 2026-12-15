'use client';
import {useEffect,useState} from 'react';
import {createBrowserClient} from '@supabase/ssr';
const sections=[
 ['Inventory','Stock In / Stock Out','Theo dõi tồn kho linh kiện và lịch sử giao dịch.'],
 ['Orders','Shopee / Facebook / Instagram','Một nơi nhập đơn, chống trùng mã đơn và giữ tồn theo BOM.'],
 ['AI Jobs','Patch / Base / Marketing','Hàng chờ xử lý ảnh, QA và duyệt trước khi xuất bản.'],
 ['Templates','Shopee / Social Media','Phôi hình và brand references từ Google Drive.']
];
export default function PatchieOS(){
 const [status,setStatus]=useState('checking'),[email,setEmail]=useState('');
 useEffect(()=>{let alive=true;const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key){setStatus('unconfigured');return;}
 const client=createBrowserClient(url,key);
 client.auth.getUser().then(({data,error})=>{if(!alive)return;if(error||!data?.user){setStatus('unauthenticated');return;}
 setEmail(data.user.email||'');setStatus('authenticated');
 }).catch(()=>alive&&setStatus('unconfigured'));
 return()=>{alive=false};},[]);
 return <main style={{fontFamily:'system-ui,sans-serif',maxWidth:1050,margin:'0 auto',padding:'32px 20px',color:'#232323'}}>
 <a href="/admin">← Quay lại trang quản trị</a>
 <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
 <div><p style={{letterSpacing:3,fontSize:12}}>PATCHIE / OPERATIONS</p><h1 style={{fontSize:36,margin:'8px 0'}}>PATCHIE OS</h1></div>
 <span style={{border:'1px solid #bbb',borderRadius:30,padding:'8px 14px'}}>Preview · Chưa ghi dữ liệu</span></div>
 {status==='checking'?<p>Đang kiểm tra đăng nhập…</p>:status==='unauthenticated'?<p>Vui lòng <a href="/admin">đăng nhập admin</a> để truy cập.</p>:status==='unconfigured'?<p>Chưa cấu hình kết nối Supabase cho môi trường này.</p>:<><p style={{color:'#666'}}>Đăng nhập: {email}. Đây là bản xem trước chức năng, chưa kết nối các thao tác ghi đơn/tồn kho.</p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:16,marginTop:28}}>
 {sections.map(([title,subtitle,description])=><section key={title} style={{padding:22,border:'1px solid #ddd',borderRadius:16,background:'#fafafa'}}><h2 style={{fontSize:22,margin:'0 0 8px'}}>{title}</h2><strong>{subtitle}</strong><p style={{fontSize:14,lineHeight:1.6,color:'#666'}}>{description}</p><span style={{fontSize:12}}>Chưa kích hoạt</span></section>)}</div>
 <section style={{marginTop:30,padding:20,borderRadius:14,background:'#f4f4f4'}}><h2>Quy trình duyệt</h2><p>Input → Processing → Review → Approved → Export. Không tự publish. Không gọi OpenAI API.</p></section>
 </>}
 </main>;
}
