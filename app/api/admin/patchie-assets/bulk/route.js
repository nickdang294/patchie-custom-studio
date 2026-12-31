import { requireAdmin, serviceDb, jsonError } from '@/lib/supabase';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const BUCKET='patch-assets';
const sha=b=>createHash('sha256').update(b).digest('hex');
const batchPattern=/^[a-z0-9][a-z0-9-]{0,69}$/;
const filePattern=/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}\.(jpg|jpeg|png|webp)$/i;
const drivePattern=/^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+(?:\/view)?(?:\?.*)?$/;
export async function POST(request){
 const auth=await requireAdmin();
 if(auth.error)return jsonError(auth.error,auth.status);
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return jsonError('Origin không hợp lệ.',403);
 if(Number(request.headers.get('content-length')||0)>2150000)return jsonError('Tối đa 2 MB/ảnh.',413);
 try{
  const form=await request.formData(),file=form.get('file'),batch=String(form.get('batch')||''),drive=String(form.get('drive')||'').trim();
  if(!batchPattern.test(batch)||!file||typeof file.arrayBuffer!=='function'||!filePattern.test(file.name)||file.size<1||file.size>2000000)return jsonError('Tên, lô hoặc dung lượng không hợp lệ.');
  if(drive&&(!drivePattern.test(drive)||drive.length>1000))return jsonError('Link Drive không hợp lệ.');
  const bytes=Buffer.from(await file.arrayBuffer()),hash=sha(bytes),meta=await sharp(bytes,{limitInputPixels:4194304}).metadata();
  const type={jpeg:'image/jpeg',png:'image/png',webp:'image/webp'}[meta.format];
  const ext=file.name.split('.').pop().toLowerCase();
  if(!type||!meta.width||meta.width!==meta.height||meta.width>2048||meta.width<320||meta.pages>1||({jpg:'jpeg',jpeg:'jpeg',png:'png',webp:'webp'}[ext]!==meta.format))return jsonError('Ảnh phải vuông, JPEG/PNG/WebP, từ 320 đến 2048 px.');
  const db=serviceDb(),store=db.storage.from(BUCKET),path='shopee/'+batch+'/'+hash+'/'+file.name;
  const {error:uploadError}=await store.upload(path,bytes,{contentType:type,cacheControl:'31536000',upsert:false});
  if(uploadError){
   const {data,error}=await store.download(path);
   if(error||!data||sha(Buffer.from(await data.arrayBuffer()))!==hash)return jsonError('Upload lỗi hoặc file trùng không khớp.',409);
  }
  const url=store.getPublicUrl(path).data.publicUrl;
  const check=await fetch(url,{cache:'no-store'});
  if(!check.ok||sha(Buffer.from(await check.arrayBuffer()))!==hash)return jsonError('Chưa xác minh được URL công khai; thử lại.',502);
  const stem=file.name.replace(/\.[^.]+$/,''),catalogId=batch+':'+stem+':'+hash;
  const row={kind:'shopee',catalog_id:catalogId,sku:stem,item_name:file.name,asset_role:'listing',version:1,storage_bucket:BUCKET,storage_path:path,file_bytes:bytes.length,mime_type:type,width_px:meta.width,height_px:meta.height,drive_url:drive||null,review_state:'approved',notes:'Approved listing; SHA-256 '+hash+'; public URL '+url};
  const {error:registryError}=await db.from('patchie_asset_registry').upsert(row,{onConflict:'kind,catalog_id,asset_role,version',ignoreDuplicates:true});
  if(registryError)return jsonError('File đã lưu nhưng đăng ký thư viện chưa thành công; thử lại.',503);
  return Response.json({name:file.name,ok:true,path,url,sha256:hash,bytes:bytes.length,width:meta.width,height:meta.height});
 }catch{return jsonError('Ảnh lỗi hoặc Storage chưa sẵn sàng; thử lại.',422);}
}