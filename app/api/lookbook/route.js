import {lookbookPage,lookbookDetail} from '@/lib/lookbook-server';
import {lookCategory} from '@/lib/lookbook.mjs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store'};
export async function GET(request){
 const p=Object.fromEntries(new URL(request.url).searchParams),category=p.category||'';
 if(category&&!lookCategory(category))return Response.json({error:'Nhóm sản phẩm không tồn tại.'},{status:404,headers});
 try{
  if(p.id){const d=await lookbookDetail(p.id.slice(0,160));return d?.item?Response.json(d,{headers}):Response.json({error:'Mẫu không còn hiển thị.'},{status:404,headers});}
  return Response.json(await lookbookPage(category,p),{headers});
 }catch(e){console.error('Lookbook',e?.message);return Response.json({error:'Chưa tải được mẫu phối. Thử lại nhé.'},{status:503,headers});}
}
