import assert from 'node:assert/strict';
import {inventoryRows,filterInventory,inventoryCounts,INITIAL_FILTERS} from '../lib/patchie-inventory-filters.mjs';

const now=Date.parse('2026-12-25T12:00:00Z');
const item=(sku,extra={})=>({sku,item_name:sku,item_category:'Patch',opening_stock:0,on_hand:0,available:0,reserved:0,stock_counted_at:'2026-11-04T00:00:00Z',image_url:'https://example.com/'+sku,...extra});
const items=[
 item('reset',{available:0}), item('low',{available:2,on_hand:3,reserved:1,stock_counted_at:'2026-12-25T11:00:00Z'}),
 item('normal',{available:3,on_hand:3}),item('unknown',{opening_stock:null,on_hand:null,available:null,stock_counted_at:null}),
 item('missing',{item_category:'Holder',image_url:null,available:1,on_hand:1,stock_counted_at:null}),
 item('disabled',{available:4,on_hand:4}),item('soldout',{available:0,on_hand:0}),
];
const move=(sku,movement_type,on_hand_delta,created_at='2026-12-24T00:00:00Z',transaction_key='x')=>({sku,movement_type,on_hand_delta,created_at,transaction_key});
const moves=[
 move('reset','ADJUST',-5,'2026-12-25T05:34:38Z','PCH-INV-RESET-20261225-01:reset'),
 move('low','ADJUST',0,'2026-12-25T05:34:38Z','PCH-INV-RESET-20261225-01:low'),
 move('low','SHIP',-4),move('low','RETURN',1),move('normal','SHIP',-7,'2026-11-01T00:00:00Z'),
 move('normal','RECEIVE',10),move('normal','ADJUST',-100),move('normal','RESERVE',0),
 move('soldout','SHIP',-2),move('soldout','RETURN',2),move('disabled','SHIP',-3,'2026-12-26T00:00:00Z')
];
const web={sources:items.filter(i=>i.item_category==='Patch').map(i=>({sku:i.sku,source_product_id:i.sku})),patches:[
 {id:'reset',stock_quantity:0,active:true,release_status:'released'}, {id:'low',stock_quantity:9,active:true,release_status:'released'},
 {id:'normal',stock_quantity:3,active:true,release_status:'released'}, {id:'unknown',stock_quantity:0,active:true,release_status:'released'},
 {id:'disabled',stock_quantity:4,active:false,release_status:'released'}
]};
const rows=inventoryRows(items,moves,web,'30',now);
const names=filters=>filterInventory(rows,{...INITIAL_FILTERS,...filters}).map(x=>x.sku);
assert.deepEqual(names({stock:'low'}),['low','missing']);
assert.deepEqual(names({stock:'out'}),['reset','soldout']);
assert.deepEqual(names({stock:'unknown'}),['unknown']);
assert.deepEqual(names({stock:'normal'}),['disabled','normal']);
assert.deepEqual(names({stock:'reserved'}),['low']);
assert.deepEqual(names({count:'pending'}),['missing','reset','unknown']);
assert.deepEqual(names({count:'counted',stock:'low',category:'Patch'}),['low']);
assert.deepEqual(names({sales:'sold',sort:'best'}),['low']);
assert.equal(rows.find(x=>x.sku==='low').soldNet,3);
assert.equal(rows.find(x=>x.sku==='soldout').soldNet,0);
assert.equal(rows.find(x=>x.sku==='normal').soldNet,0);
assert.equal(rows.find(x=>x.sku==='disabled').soldNet,0);
assert.equal(inventoryRows(items,moves,web,'all',now).find(x=>x.sku==='normal').soldNet,7);
assert.deepEqual(names({health:'web-mismatch'}),['low','soldout']);
assert.deepEqual(names({health:'web-disabled'}),['disabled']);
assert.deepEqual(names({health:'missing-photo'}),['missing']);
assert.deepEqual(names({query:'  LOW  ',category:'Patch'}),['low']);
assert.equal(names({sort:'low'}).at(-1),'unknown');
assert.equal(names({sort:'high'}).at(-1),'unknown');
assert.equal(inventoryCounts(rows).pending,3);
assert.equal(inventoryCounts(rows).low,2);
assert.equal(inventoryCounts(rows).out,2);
assert.equal(inventoryCounts(rows).sold,1);
assert.equal(inventoryRows(items,moves,null,'30',now).find(x=>x.sku==='low').webStatus,'unavailable');
assert.equal(inventoryRows(items,moves,web,'30',now).find(x=>x.sku==='missing').webStatus,'not-applicable');
// After the reset, all historical-count rows stay pending until individually counted.
assert.equal(inventoryRows([item('x')],[move('x','ADJUST',0,'2026-12-25T05:34:38Z','PCH-INV-RESET-20261225-01:x')],null,'7',now)[0].needsCount,true);
console.log('PATCHIE inventory filters: all assertions passed.');
