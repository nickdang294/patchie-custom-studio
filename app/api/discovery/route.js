import {discoveryData,discoveryDetail} from '@/lib/discovery-server';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store'};
export async function GET(request){
 try{const q=new URL(request.url).searchParams;
 if(q.has('id')){const detail=await discoveryDetail(q.get('kind'),q.get('id'));return detail?Response.json(detail,{headers}):Response.json({error:'Mẫu hoặc patch chưa khả dụng để custom.'},{status:404,headers});}
 return Response.json(await discoveryData(),{headers});
 }catch(e){console.error('Discovery',e?.message);return Response.json({error:'Chưa tải được BST. Bạn thử lại nhé.'},{status:503,headers});}
}
