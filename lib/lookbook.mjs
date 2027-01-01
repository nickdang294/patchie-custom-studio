export const lookCategories=[
 {slug:'cosmetic-pouch',name:'Cosmetic Pouch',title:'Everyday Essentials',description:'Một chút xinh cho những món đồ mang theo mỗi ngày.',ids:['GDA27-V8-RES-POUCH-WONI'],
  extra:{title:'Mang theo chút đáng yêu',description:'Túi đựng mỹ phẩm mang dấu ấn riêng, cho mỗi ngày ra ngoài.',ids:['GDA27-V8-IVE-POUCH-WONYOUNG']}},
 {slug:'passport-holder',name:'Passport Holder',title:'Ready to go',description:'Phối cùng Card Holder cho những chuyến đi của bạn.',ids:['GDA27-V8-H2H-PASS-STELLA','GDA27-V8-H2H-CARD-STELLA'],
  extra:{title:'Đi đâu cũng xinh',description:'Mang theo một chiếc bao hộ chiếu thật riêng trong những chuyến đi.',ids:['GDA27-V8-RES-PASS-WONI']}},
 {slug:'card-holder',name:'Card Holder',title:'Little everyday details',description:'Một chiếc thẻ nhỏ mang dấu ấn của riêng bạn.',ids:['GDA27-V8-COR-CARD-JAMES'],
  extra:{title:'Colorful Companions',description:'Ba sắc màu, ba cách phối cho chiếc bao thẻ của bạn.',ids:['GDA27-V8-H2H-CARD-ANA','GDA27-V8-H2H-CARD-CARMEN','GDA27-V8-H2H-CARD-YEON']}},
 {slug:'bag-tag',name:'Bag Tag',title:'Make it yours',description:'Thêm một điểm nhấn sắc màu cho chiếc túi yêu thích.',ids:['GDA27-V8-IVE-TAG-REI'],
  extra:{title:'Mỗi màu một cá tính',description:'Hai chiếc Bag Tag, hai cách thể hiện dấu ấn của riêng mình.',ids:['GDA27-V8-COR-TAG-JAMES','GDA27-V8-COR-TAG-JUHOON']}}
];
export const lookCategory=slug=>lookCategories.find(c=>c.slug===slug);
export const lookHref=slug=>'/looks/'+slug;
export const lookImage=(c,size=800)=>'/lookbook/2027-01/v2/'+c.slug+'-'+(c.imageIndex||'01')+'-'+size+'.webp';
export const lookScenes=c=>c?[{...c,imageIndex:'01'},{slug:c.slug,name:c.name,...c.extra,imageIndex:'02'}]:[];
export function lookSlug(base){
 const s=String(base||'').toLowerCase().replace(/[_-]/g,' ').trim();
 if(s==='cosmetic pouch'||s==='square pouch')return 'cosmetic-pouch';
 if(s==='passport holder'||s==='rectangle cover')return 'passport-holder';
 if(s==='card holder'||s==='id card holder'||s==='regular id card holder')return 'card-holder';
 if(s==='bag tag')return 'bag-tag';
 return '';
}
