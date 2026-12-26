import test from 'node:test';
import assert from 'node:assert/strict';
import {selectProductDesignRecommendations as recommend} from '../lib/product-design-recommendations.js';
import {REVIEWED_COLOR_FACES, colorLayoutFits, patchDisplaySize} from '../lib/product-design-fit.mjs';

const model='phu-kien::id card holder';
const products=Object.entries(REVIEWED_COLOR_FACES).filter(([,v])=>v.base_key===model).map(([id,v])=>({id,base_key:model,product_type:'phu-kien',view_images:v.views,reference_width_cm:7.6,reference_height_cm:10.5,image_fit_percent:56,image_fit_height_percent:80,max_patch_width_cm:7,max_patch_height_cm:10}));
const [target,source,third]=products;
const patches=Array.from({length:15},(_,i)=>({id:'p'+i,active:true,stock_quantity:10,release_status:'released',width_cm:1,height_cm:1,image_url:'https://example.invalid/p'+i+'.webp'}));
const placement=(id,x=.5,y=.20,view='front')=>({patch_id:id,x,y,view,rotation:0});
function d(id,base,items,priority=0){return {id,product_id:base.id,active:true,name:id,placements:items,priority,thumbnail_url:'https://example.invalid/source.webp',shopee_url:'https://example.invalid/source-shopee'};}
const two=(id)=>[placement('p0'),placement(id,.5,.88)];
const get=(designs,ps=patches,prods=products)=>recommend(designs,ps,['p0'],target.id,prods);
test('use native matches before safe other colors; real color preview, same positions, no source URL',()=>{
  const native=d('same',target,two('p1')),alt=d('other',source,two('p2')), alt2=d('other2',third,two('p3'));
  const original=structuredClone(alt);
  const out=get([native,alt,alt2]);
  assert.equal(out.length,3);
  assert.equal(out[0].id,'same'); assert.equal(out[0].adapted,false);
  let item=out.find(x=>x.id==='other');
  assert.equal(item.product_id,target.id);assert.equal(item.source_product_id,source.id);
  assert.equal(item.thumbnail_url,null);assert.equal(item.shopee_url,'');assert.equal(item.preview.base_image_url,target.view_images.front);
  assert.deepEqual(item.placements,alt.placements);
  assert.equal(item.preview.items[0].width,patchDisplaySize(patches[0],target).width);
  assert.deepEqual(alt,original);
});
test('three native matches need no fallback',()=>{
  const out=get([d('a',target,two('p1')),d('b',target,two('p2')),d('c',target,two('p3')),d('d',source,two('p4'),100)]);
  assert.equal(out.length,3); assert.ok(out.every(x=>!x.adapted));
});
test('unrelated native filler cannot block real matches, duplicate component combos do not inflate',()=>{
  const out=get([d('native',target,two('p1')),d('dup',source,two('p1'),100),d('alt1',source,two('p2')),d('alt2',third,two('p3')),...patches.slice(4,14).map((p,i)=>d('filler'+i,target,[placement(p.id)]))]);
  assert.equal(out.length,3);assert.equal(out.filter(x=>x.match_count).length,3);assert.ok(out.slice(0,3).every(x=>x.match_count===1));assert.ok(!out.some(x=>x.id==='dup'));
});
test('reject wrong model, unknown photo, scale mismatch, card window, oversize, overlap and unavailable components',()=>{
  const wrong={...source,id:'wrong',base_key:'phu-kien::idol card holder'};
  assert.equal(get([d('wrong',wrong,two('p1'))],patches,[...products,wrong]).length,0);
  assert.equal(get([d('scale',source,two('p1'))],patches,[target,{...source,image_fit_percent:55}]).length,0);
  assert.equal(get([d('photo',source,two('p1'))],patches,[target,{...source,view_images:{...source.view_images,front:'new'}}]).length,0);
  assert.equal(get([d('window',source,[placement('p0',.5,.5)])]).length,0);
  assert.equal(get([d('edge',source,[placement('p0',.23,.5)])]).length,0);
  assert.equal(get([d('overlap',source,[placement('p0'),placement('p1')])]).length,0);
  assert.equal(get([d('big',source,[placement('p0')])],patches.map(p=>p.id==='p0'?{...p,width_cm:8}:p)).length,0);
  for(const override of [{stock_quantity:0},{stock_quantity:null},{release_status:'coming_soon'},{active:false}]){
    assert.equal(get([d('unavailable',target,two('p1')),d('unavailable2',source,two('p1'))],patches.map(p=>p.id==='p1'?{...p,...override}:p)).length,0);
  }
  assert.equal(get([d('repeat',source,[placement('p0'),placement('p0',.5,.88)])],patches.map(p=>p.id==='p0'?{...p,stock_quantity:1}:p)).length,0);
});
test('unrelated designs never appear; no selected patches means no results',()=>{
  assert.deepEqual(get([d('other',source,[placement('p2')]),d('native-filler',target,[placement('p3')])]),[]);
  assert.deepEqual(recommend([d('a',target,[placement('p0')])],patches,[],target.id,products),[]);
});
test('both front and back remain separate; back-only preview shows selected color back',()=>{
  const out=get([d('back',source,[placement('p0',.5,.5,'back')])]);
  assert.equal(out[0].preview.base_image_url,target.view_images.back); assert.equal(out[0].preview.view,'back');
  assert.equal(colorLayoutFits([placement('p0',.5,.20),placement('p0',.5,.20,'back')],new Map(patches.map(p=>[p.id,p])),source,target),true);
});

test('latest selected patch anchors results, even if earlier selections match',()=>{
  const list=[d('old-match',target,two('p1')),d('new-match',target,[placement('p4')])];
  assert.deepEqual(recommend(list,patches,['p0','p4'],target.id,products,'p4').map(x=>x.id),['new-match']);
  assert.deepEqual(recommend(list,patches,['p0','p5'],target.id,products,'p5'),[]);
});
