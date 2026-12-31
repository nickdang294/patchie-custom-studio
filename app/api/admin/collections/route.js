import {requireAdmin,serviceDb,jsonError} from '@/lib/supabase';
import {discoveryData} from '@/lib/discovery-server';
import {CONFIG_KEY,validateConfig} from '@/lib/discovery.mjs';
export const dynamic='force-dynamic';
export async function GET(){const auth=await requireAdmin();if(auth.error)return jsonError(auth.error,auth.status);try{return Response.json(await discoveryData(true),{headers:{'Cache-Control':'no-store'}});}catch(e){return jsonError(e.message,500);}}
export async function POST(request){const auth=await requireAdmin();if(auth.error)return jsonError(auth.error,auth.status);
 try{
 const b=await request.json(),d=await discoveryData(true);
 if((b.version||null)!==d.version)return jsonError('BST đã được sửa ở phiên khác. Hãy tải lại.',409);
 const config=validateConfig(b.config,{patchIds:new Set(d.patches.map(x=>x.id)),designIds:new Set(d.designs.map(x=>x.id))},new Set([...d.listingGroups.map(x=>x.id),...d.patches.map(p=>'patch|'+p.id)]),new Set([...d.patches,...d.designs].map(x=>x.image).filter(Boolean)));
 const db=serviceDb(),updated_at=new Date().toISOString();
 const result=d.version?await db.from('settings').update({value:config,updated_at}).eq('key',CONFIG_KEY).eq('updated_at',d.version).select('updated_at').maybeSingle():await db.from('settings').insert({key:CONFIG_KEY,value:config,updated_at}).select('updated_at').single();
 if(result.error)throw result.error;if(!result.data)return jsonError('BST đã được sửa ở phiên khác. Hãy tải lại.',409);
 return Response.json({version:result.data.updated_at,config});
 }catch(e){return jsonError(e.message||'Không lưu được BST.',400);}
}
