export const lookCategories=[
 {slug:'cosmetic-pouch',name:'Cosmetic Pouch',title:'Everyday Essentials',description:'Một chút xinh cho những món đồ mang theo mỗi ngày.',ids:['GDA27-V8-RES-POUCH-WONI']},
 {slug:'passport-holder',name:'Passport Holder',title:'Ready to go',description:'Phối cùng Card Holder cho những chuyến đi của bạn.',ids:['GDA27-V8-H2H-PASS-STELLA','GDA27-V8-H2H-CARD-STELLA']},
 {slug:'card-holder',name:'Card Holder',title:'Little everyday details',description:'Một chiếc thẻ nhỏ mang dấu ấn của riêng bạn.',ids:['GDA27-V8-COR-CARD-JAMES']},
 {slug:'bag-tag',name:'Bag Tag',title:'Make it yours',description:'Thêm một điểm nhấn sắc màu cho chiếc túi yêu thích.',ids:['GDA27-V8-IVE-TAG-REI']}
];
export const lookCategory=slug=>lookCategories.find(c=>c.slug===slug);
export const lookHref=slug=>'/looks/'+slug;
export const lookImage=(c,size=800)=>'/lookbook/2027-01/'+c.slug+'-'+size+'.webp';
export function lookSlug(base){
 const s=String(base||'').toLowerCase().replace(/[_-]/g,' ').trim();
 if(s==='cosmetic pouch'||s==='square pouch')return 'cosmetic-pouch';
 if(s==='passport holder'||s==='rectangle cover')return 'passport-holder';
 if(s==='card holder'||s==='id card holder'||s==='regular id card holder')return 'card-holder';
 if(s==='bag tag')return 'bag-tag';
 return '';
}
